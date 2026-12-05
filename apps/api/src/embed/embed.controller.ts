import { Controller, Get, Param } from '@nestjs/common';
import { ShareService } from '../share/share.service';
import { AnalyticsService } from '../analytics/analytics.service';

@Controller('embed')
export class EmbedController {
  constructor(
    private readonly shareService: ShareService,
    private readonly analyticsService: AnalyticsService,
  ) {}

  @Get('solana/:id')
  async getEmbedData(@Param('id') id: string) {
    const [snapshot, comparison] = await Promise.all([
      this.shareService.getSnapshot(id),
      this.analyticsService
        .compareAssets(['solana', 'bitcoin'], 30)
        .catch(() => null),
    ]);

    return {
      id: snapshot.id,
      wallet: snapshot.wallet,
      createdAt: snapshot.createdAt,
      cardData: snapshot.cardData,
      topAssets: snapshot.portfolio.assets.slice(0, 6).map((a) => ({
        symbol: a.symbol,
        allocationPct: Number(a.allocationPct.toFixed(1)),
        valueUsd: Number(a.valueUsd.toFixed(2)),
        riskLevel: a.riskLevel,
      })),
      comparison,
      attribution: 'Data powered by CoinGecko API',
    };
  }
}
