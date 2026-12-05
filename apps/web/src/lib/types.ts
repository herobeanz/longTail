export type RiskSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface PortfolioAssetItem {
  mint: string;
  symbol: string;
  name: string;
  imageUrl?: string;
  sector: string;
  amount: number;
  priceUsd: number;
  valueUsd: number;
  allocationPct: number;
  priceChange24hPct: number;
  poolLiquidityUsd: number;
  volume24hUsd: number;
  poolsCount: number;
  topPoolAddress?: string;
  primaryDex?: string;
  pricingStatus: 'MAJOR' | 'ONCHAIN_POOL' | 'UNPRICED';
  coingeckoCoinId?: string | null;
  riskLevel: RiskSeverity;
  riskNotes: string[];
}

export interface RiskFlag {
  code: string;
  category: 'LIQUIDITY' | 'CONCENTRATION' | 'SECTOR' | 'DATA';
  severity: RiskSeverity;
  title: string;
  impactNote: string;
  affectedSymbol?: string;
}

export interface PortfolioAnalysisResponse {
  wallet: string;
  isDemo: boolean;
  analyzedAt: string;
  totalValueUsd: number;
  longTailTokensCount: number;
  unpricedTokensCount: number;
  assets: PortfolioAssetItem[];
  risk: {
    riskScore: number;
    riskLevel: RiskSeverity;
    liquidityWarningsCount: number;
    riskFlags: RiskFlag[];
    sectorBreakdown: Array<{
      sector: string;
      valueUsd: number;
      allocationPct: number;
    }>;
  };
  attribution: string;
}

export interface MarketBriefingResponse {
  wallet: string;
  provider: 'gemini' | 'omniroute' | 'deterministic-fallback';
  dataGrounded: boolean;
  generatedAt: string;
  overview: string;
  riskFindings: string[];
  watchList: string[];
}

export interface XThreadResponse {
  wallet: string;
  provider: string;
  generatedAt: string;
  tweets: string[];
}

export interface CompareAssetResult {
  id: string;
  totalReturnPct: number;
  maxDrawdownPct: number;
  latestPriceUsd: number;
  series: Array<{
    timestamp: number;
    priceUsd: number;
    normalizedReturnPct: number;
  }>;
}

export interface CompareResponse {
  days: number;
  assets: CompareAssetResult[];
  attribution: string;
}

export interface TrendingPoolItem {
  id: string;
  address: string;
  name: string;
  dex: string;
  baseTokenPriceUsd: number;
  reserveInUsd: number;
  volume24hUsd: number;
  priceChange24hPct: number;
  createdAt: string | null;
}

export interface TokenPoolDetailResponse {
  mint: string;
  poolsCount: number;
  pools: Array<{
    address: string;
    name: string;
    dex: string;
    reserveInUsd: number;
    volume24hUsd: number;
    priceChange24hPct: number;
  }>;
  ohlcv: Array<{
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }>;
  attribution: string;
}

export interface ShareSnapshot {
  id: string;
  createdAt: string;
  wallet: string;
  cardData: {
    portfolioValueUsd: number;
    topHoldingSymbol: string;
    topHoldingAllocationPct: number;
    riskScore: number;
    riskLevel: string;
    liquidityWarningsCount: number;
    longTailTokensCount: number;
    headline: string;
    attribution: string;
  };
}
