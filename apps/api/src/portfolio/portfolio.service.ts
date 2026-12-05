import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import {
  CoingeckoService,
  OnchainPoolResource,
  OnchainTokenResource,
} from '../coingecko/coingecko.service';
import {
  SolanaService,
  WRAPPED_SOL_MINT,
} from '../solana/solana.service';
import { TokensService } from '../tokens/tokens.service';
import {
  PortfolioAssetItem,
  RiskAssessment,
  RiskEngineService,
} from '../risk-engine/risk-engine.service';

export interface PortfolioAnalysisResponse {
  wallet: string;
  isDemo: boolean;
  analyzedAt: string;
  totalValueUsd: number;
  longTailTokensCount: number;
  unpricedTokensCount: number;
  assets: PortfolioAssetItem[];
  risk: RiskAssessment;
  attribution: string;
}

@Injectable()
export class PortfolioService {
  private readonly logger = new Logger(PortfolioService.name);

  constructor(
    private readonly solanaService: SolanaService,
    private readonly coingeckoService: CoingeckoService,
    private readonly tokensService: TokensService,
    private readonly riskEngineService: RiskEngineService,
  ) {}

  async analyzeWallet(
    walletAddress: string,
    forceRefresh = false,
  ): Promise<PortfolioAnalysisResponse> {
    const isDemo = walletAddress.toLowerCase() === 'demo';

    let nativeSol = 0;
    let splTokens: Array<{ mint: string; amount: number }> = [];

    if (isDemo) {
      // Realistic Solana portfolio mixing major + long-tail tokens, priced live via CoinGecko
      nativeSol = 38; // ~60% SOL
      splTokens = [
        {
          mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
          amount: 1600,
        },
        {
          mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', // BONK
          amount: 45_000_000,
        },
        {
          mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', // JUP
          amount: 750,
        },
        {
          mint: 'nosXBVoaCTtYdLvKY6Csb4AC8JCdQKKAaWYtx2ZMoo7', // NOS (Nosana - AI/DePIN)
          amount: 260,
        },
      ];
    } else {
      if (!this.solanaService.isValidAddress(walletAddress)) {
        throw new BadRequestException('Invalid Solana wallet address');
      }
      const holdings = await this.solanaService.getWalletHoldings(walletAddress);
      nativeSol = holdings.nativeSol;
      splTokens = holdings.tokens.map((t) => ({
        mint: t.mint,
        amount: t.amount,
      }));
    }

    // Always include Wrapped SOL mint so we get live SOL price & pool stats
    const mintsToLookup = [
      ...(nativeSol > 0 ? [WRAPPED_SOL_MINT] : []),
      ...splTokens.map((t) => t.mint),
    ];

    const { tokens: cgTokens, includedPools } =
      await this.coingeckoService.getOnchainTokensMulti(
        mintsToLookup,
        forceRefresh,
      );

    const tokenByMint = new Map<string, OnchainTokenResource>();
    for (const t of cgTokens) {
      tokenByMint.set(t.attributes.address, t);
    }

    const poolById = new Map<string, OnchainPoolResource>();
    for (const p of includedPools) {
      poolById.set(p.id, p);
    }

    const rawAssets: PortfolioAssetItem[] = [];

    const buildAsset = (
      mint: string,
      amount: number,
      overrideSymbol?: string,
      overrideName?: string,
    ): PortfolioAssetItem => {
      const cg = tokenByMint.get(mint);
      const attrs = cg?.attributes;

      const symbol = overrideSymbol || attrs?.symbol || `${mint.slice(0, 4)}...${mint.slice(-4)}`;
      const name = overrideName || attrs?.name || 'Unknown Solana Token';
      const priceUsd = attrs?.price_usd ? Number(attrs.price_usd) : 0;
      const valueUsd = priceUsd > 0 ? amount * priceUsd : 0;
      const priceChange24hPct = attrs?.price_change_percentage?.h24
        ? Number(attrs.price_change_percentage.h24)
        : 0;
      const volume24hUsd = attrs?.volume_usd?.h24
        ? Number(attrs.volume_usd.h24)
        : 0;

      const topPoolRefs = cg?.relationships?.top_pools?.data ?? [];
      const topPool = topPoolRefs.length > 0 ? poolById.get(topPoolRefs[0].id) : undefined;

      const poolLiquidityUsd = topPool?.attributes?.reserve_in_usd
        ? Number(topPool.attributes.reserve_in_usd)
        : attrs?.total_reserve_in_usd
          ? Number(attrs.total_reserve_in_usd)
          : 0;

      const pricingStatus: PortfolioAssetItem['pricingStatus'] =
        priceUsd <= 0
          ? 'UNPRICED'
          : attrs?.coingecko_coin_id
            ? 'MAJOR'
            : 'ONCHAIN_POOL';

      const sector = this.tokensService.classifySector(
        mint,
        symbol,
        name,
        Boolean(attrs?.coingecko_coin_id),
      );

      return {
        mint,
        symbol,
        name,
        imageUrl: attrs?.image_url,
        sector,
        amount,
        priceUsd,
        valueUsd,
        allocationPct: 0,
        priceChange24hPct,
        poolLiquidityUsd,
        volume24hUsd,
        poolsCount: topPoolRefs.length,
        topPoolAddress: topPool?.attributes?.address,
        primaryDex: topPool?.relationships?.dex?.data?.id,
        pricingStatus,
        coingeckoCoinId: attrs?.coingecko_coin_id ?? null,
        riskLevel: 'LOW',
        riskNotes: [],
      };
    };

    if (nativeSol > 0) {
      rawAssets.push(buildAsset(WRAPPED_SOL_MINT, nativeSol, 'SOL', 'Solana'));
    }

    for (const t of splTokens) {
      if (t.mint === WRAPPED_SOL_MINT && nativeSol > 0) {
        // Combine wrapped SOL with native SOL if both exist
        const solItem = rawAssets.find((a) => a.mint === WRAPPED_SOL_MINT);
        if (solItem) {
          solItem.amount += t.amount;
          solItem.valueUsd = solItem.amount * solItem.priceUsd;
          continue;
        }
      }
      rawAssets.push(buildAsset(t.mint, t.amount));
    }

    // Sort by USD value descending
    rawAssets.sort((a, b) => b.valueUsd - a.valueUsd);

    const totalValueUsd = rawAssets.reduce((sum, a) => sum + a.valueUsd, 0);
    for (const a of rawAssets) {
      a.allocationPct =
        totalValueUsd > 0 ? (a.valueUsd / totalValueUsd) * 100 : 0;
    }

    const risk = this.riskEngineService.evaluate(rawAssets, totalValueUsd);

    const longTailTokensCount = rawAssets.filter(
      (a) => a.pricingStatus === 'ONCHAIN_POOL' || a.sector === 'Long-Tail',
    ).length;
    const unpricedTokensCount = rawAssets.filter(
      (a) => a.pricingStatus === 'UNPRICED',
    ).length;

    return {
      wallet: isDemo ? 'Demo Solana Portfolio (Live CoinGecko Data)' : walletAddress,
      isDemo,
      analyzedAt: new Date().toISOString(),
      totalValueUsd,
      longTailTokensCount,
      unpricedTokensCount,
      assets: rawAssets,
      risk,
      attribution: 'Data powered by CoinGecko API',
    };
  }
}
