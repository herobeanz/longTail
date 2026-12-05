import { Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import {
  PortfolioAnalysisResponse,
  PortfolioService,
} from '../portfolio/portfolio.service';
import {
  AiInsightsService,
  MarketBriefingResponse,
} from '../ai-insights/ai-insights.service';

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
  portfolio: PortfolioAnalysisResponse;
  briefing: MarketBriefingResponse;
}

@Injectable()
export class ShareService {
  private readonly snapshots = new Map<string, ShareSnapshot>();

  constructor(
    private readonly portfolioService: PortfolioService,
    private readonly aiInsightsService: AiInsightsService,
  ) {}

  async createSnapshot(wallet: string): Promise<ShareSnapshot> {
    const [portfolio, briefing] = await Promise.all([
      this.portfolioService.analyzeWallet(wallet),
      this.aiInsightsService.getMarketBriefing(wallet),
    ]);

    const id = crypto.randomBytes(4).toString('hex');
    const top = portfolio.assets[0];

    const snapshot: ShareSnapshot = {
      id,
      createdAt: new Date().toISOString(),
      wallet: portfolio.wallet,
      cardData: {
        portfolioValueUsd: Number(portfolio.totalValueUsd.toFixed(2)),
        topHoldingSymbol: top?.symbol || 'N/A',
        topHoldingAllocationPct: Number((top?.allocationPct ?? 0).toFixed(1)),
        riskScore: portfolio.risk.riskScore,
        riskLevel: portfolio.risk.riskLevel,
        liquidityWarningsCount: portfolio.risk.liquidityWarningsCount,
        longTailTokensCount: portfolio.longTailTokensCount,
        headline: briefing.overview,
        attribution: 'Data powered by CoinGecko API',
      },
      portfolio,
      briefing,
    };

    this.snapshots.set(id, snapshot);
    return snapshot;
  }

  async getSnapshot(id: string): Promise<ShareSnapshot> {
    if (id === 'demo') {
      return this.createSnapshot('demo');
    }
    const found = this.snapshots.get(id);
    if (!found) {
      throw new NotFoundException(`Snapshot ${id} not found`);
    }
    return found;
  }
}
