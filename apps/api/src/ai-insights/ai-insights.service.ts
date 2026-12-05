import { Injectable, Logger } from '@nestjs/common';
import {
  PortfolioAnalysisResponse,
  PortfolioService,
} from '../portfolio/portfolio.service';
import {
  ActiveAiProvider,
  AiProviderService,
} from './ai-provider.service';

export interface MarketBriefingResponse {
  wallet: string;
  provider: ActiveAiProvider;
  dataGrounded: true;
  generatedAt: string;
  overview: string;
  riskFindings: string[];
  watchList: string[];
}

export interface XThreadResponse {
  wallet: string;
  provider: ActiveAiProvider;
  generatedAt: string;
  tweets: string[];
}

@Injectable()
export class AiInsightsService {
  private readonly logger = new Logger(AiInsightsService.name);
  private readonly briefingCache = new Map<
    string,
    { expiresAt: number; data: MarketBriefingResponse }
  >();

  constructor(
    private readonly portfolioService: PortfolioService,
    private readonly aiProvider: AiProviderService,
  ) {}

  private buildGroundedContext(portfolio: PortfolioAnalysisResponse) {
    return {
      wallet: portfolio.wallet,
      portfolio_value_usd: Number(portfolio.totalValueUsd.toFixed(2)),
      risk_score: portfolio.risk.riskScore,
      risk_level: portfolio.risk.riskLevel,
      liquidity_warnings_count: portfolio.risk.liquidityWarningsCount,
      long_tail_tokens_count: portfolio.longTailTokensCount,
      assets: portfolio.assets.slice(0, 10).map((a) => ({
        symbol: a.symbol,
        sector: a.sector,
        allocation_pct: Number(a.allocationPct.toFixed(2)),
        value_usd: Number(a.valueUsd.toFixed(2)),
        price_usd: a.priceUsd,
        change_24h_pct: Number(a.priceChange24hPct.toFixed(2)),
        pool_liquidity_usd: Number(a.poolLiquidityUsd.toFixed(0)),
        pricing_status: a.pricingStatus,
      })),
      risk_flags: portfolio.risk.riskFlags.map((f) => ({
        code: f.code,
        severity: f.severity,
        impact: f.impactNote,
      })),
      sector_breakdown: portfolio.risk.sectorBreakdown.map((s) => ({
        sector: s.sector,
        allocation_pct: Number(s.allocationPct.toFixed(2)),
      })),
    };
  }

  async getMarketBriefing(
    wallet: string,
    refresh = false,
  ): Promise<MarketBriefingResponse> {
    const cacheKey = wallet.toLowerCase();
    const now = Date.now();
    if (!refresh) {
      const cached = this.briefingCache.get(cacheKey);
      if (cached && cached.expiresAt > now) {
        return cached.data;
      }
    }

    const portfolio = await this.portfolioService.analyzeWallet(wallet);
    const contextJson = JSON.stringify(this.buildGroundedContext(portfolio));

    const systemPrompt = [
      'You are Crypto Intelligence Analyst.',
      'STRICT RULE: Only cite numbers, token symbols, sectors, and risk_flags present in the provided JSON.',
      'NEVER invent prices, percentages, or tokens not in the JSON.',
      'Return valid JSON with exact keys: "overview" (string, 1-2 concise sentences), "riskFindings" (array of 2-4 concise bullet strings), "watchList" (array of 3 concise actionable items to monitor).',
    ].join(' ');

    const userPrompt = `Analyze this Solana portfolio JSON and generate the Market Briefing:\n${contextJson}`;

    const aiRes = await this.aiProvider.generateText(
      systemPrompt,
      userPrompt,
      true,
    );

    let result: MarketBriefingResponse | null = null;
    if (aiRes) {
      try {
        const parsed = JSON.parse(aiRes.text) as {
          overview?: string;
          riskFindings?: string[];
          watchList?: string[];
        };
        if (
          parsed.overview &&
          Array.isArray(parsed.riskFindings) &&
          Array.isArray(parsed.watchList)
        ) {
          result = {
            wallet: portfolio.wallet,
            provider: aiRes.provider,
            dataGrounded: true,
            generatedAt: new Date().toISOString(),
            overview: parsed.overview,
            riskFindings: parsed.riskFindings.slice(0, 4),
            watchList: parsed.watchList.slice(0, 3),
          };
        }
      } catch (err) {
        this.logger.warn(
          `Failed to parse AI JSON briefing, using deterministic fallback: ${err}`,
        );
      }
    }

    if (!result) {
      result = this.buildDeterministicBriefing(portfolio);
    }

    this.briefingCache.set(cacheKey, {
      expiresAt: now + 10 * 60 * 1000,
      data: result,
    });

    return result;
  }

  private buildDeterministicBriefing(
    portfolio: PortfolioAnalysisResponse,
  ): MarketBriefingResponse {
    const top = portfolio.assets[0];
    const overview = top
      ? `Total portfolio value is $${portfolio.totalValueUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })}, led by ${top.symbol} at ${top.allocationPct.toFixed(1)}% allocation (Risk Score: ${portfolio.risk.riskScore}/100 - ${portfolio.risk.riskLevel}).`
      : 'No priced Solana assets were detected in this wallet.';

    const riskFindings =
      portfolio.risk.riskFlags.length > 0
        ? portfolio.risk.riskFlags.slice(0, 4).map((f) => f.impactNote)
        : [
            'No severe concentration or thin-liquidity flags detected across current holdings.',
          ];

    const watchList = [
      top
        ? `Monitor ${top.symbol} 24h price action (${top.priceChange24hPct.toFixed(1)}%) due to ${top.allocationPct.toFixed(1)}% portfolio weight.`
        : 'Monitor Solana ecosystem liquidity shifts.',
      portfolio.longTailTokensCount > 0
        ? `Track DEX pool depth for ${portfolio.longTailTokensCount} long-tail/onchain-priced token(s) before executing large swaps.`
        : 'Track onchain DEX volume across top Solana pools.',
      'Review stablecoin buffer relative to high-volatility sector exposure.',
    ];

    return {
      wallet: portfolio.wallet,
      provider: 'deterministic-fallback',
      dataGrounded: true,
      generatedAt: new Date().toISOString(),
      overview,
      riskFindings,
      watchList,
    };
  }

  async askAnalyst(
    wallet: string,
    question: string,
  ): Promise<{
    answer: string;
    provider: ActiveAiProvider;
    dataGrounded: true;
  }> {
    const portfolio = await this.portfolioService.analyzeWallet(wallet);
    const contextJson = JSON.stringify(this.buildGroundedContext(portfolio));

    const systemPrompt = [
      'You are Crypto Intelligence AI Analyst.',
      'Answer the user question concisely using ONLY the provided Solana portfolio & CoinGecko JSON data.',
      'Do not fabricate numbers. Highlight liquidity risk, concentration impact, and sector exposure where relevant.',
    ].join(' ');

    const userPrompt = `Portfolio Data:\n${contextJson}\n\nUser Question: ${question}`;
    const aiRes = await this.aiProvider.generateText(
      systemPrompt,
      userPrompt,
      false,
    );

    if (aiRes) {
      return {
        answer: aiRes.text,
        provider: aiRes.provider,
        dataGrounded: true,
      };
    }

    const fallback = this.buildDeterministicBriefing(portfolio);
    return {
      answer: `${fallback.overview}\n\nKey Risk Findings:\n- ${fallback.riskFindings.join('\n- ')}`,
      provider: 'deterministic-fallback',
      dataGrounded: true,
    };
  }

  async generateXThread(wallet: string): Promise<XThreadResponse> {
    const portfolio = await this.portfolioService.analyzeWallet(wallet);
    const contextJson = JSON.stringify(this.buildGroundedContext(portfolio));

    const systemPrompt = [
      'You are a crypto data storyteller.',
      'Write a punchy 4-tweet X/Twitter thread analyzing this Solana portfolio using ONLY exact numbers from the JSON.',
      'Return valid JSON: { "tweets": ["1/ ...", "2/ ...", "3/ ...", "4/ ..."] }.',
      'Tweet 4 must mention "Data powered by CoinGecko API" and include #Solana #CryptoAnalytics.',
    ].join(' ');

    const aiRes = await this.aiProvider.generateText(
      systemPrompt,
      `Portfolio JSON:\n${contextJson}`,
      true,
    );

    if (aiRes) {
      try {
        const parsed = JSON.parse(aiRes.text) as { tweets?: string[] };
        if (Array.isArray(parsed.tweets) && parsed.tweets.length >= 2) {
          return {
            wallet: portfolio.wallet,
            provider: aiRes.provider,
            generatedAt: new Date().toISOString(),
            tweets: parsed.tweets.slice(0, 5),
          };
        }
      } catch {
        // fall through to deterministic thread
      }
    }

    const top = portfolio.assets[0];
    const firstFlag = portfolio.risk.riskFlags[0];
    const tweets = [
      `1/ My Solana Portfolio Intelligence Check\nTotal Value: $${portfolio.totalValueUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}\nRisk Score: ${portfolio.risk.riskScore}/100 (${portfolio.risk.riskLevel})\nLong-Tail Tokens: ${portfolio.longTailTokensCount}`,
      top
        ? `2/ Top Allocation: ${top.symbol} (${top.allocationPct.toFixed(1)}%)\nTracking price alone isn't enough—concentration determines how hard a 20% drawdown hits your entire wallet.`
        : `2/ Diversification across Solana assets matters as much as entry price.`,
      firstFlag
        ? `3/ Risk Sentinel Alert (${firstFlag.severity}):\n${firstFlag.impactNote}`
        : `3/ Liquidity Check:\nAlways compare your position size against actual Solana DEX pool liquidity before selling.`,
      `4/ Built with Crypto Intelligence on Solana.\nData powered by CoinGecko API\n#Solana #CryptoAnalytics #DeFi`,
    ];

    return {
      wallet: portfolio.wallet,
      provider: 'deterministic-fallback',
      generatedAt: new Date().toISOString(),
      tweets,
    };
  }
}
