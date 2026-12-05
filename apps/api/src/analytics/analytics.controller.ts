import { Controller, Get, Param, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('compare')
  async compare(
    @Query('ids') ids = 'solana,bitcoin,ethereum',
    @Query('days') days = '30',
    @Query('refresh') refresh?: string,
  ) {
    return this.analyticsService.compareAssets(
      ids.split(','),
      Math.min(365, Math.max(1, Number(days) || 30)),
      refresh === 'true',
    );
  }

  @Get('trending-solana')
  async trendingSolana(@Query('refresh') refresh?: string) {
    return this.analyticsService.getTrendingSolanaPools(refresh === 'true');
  }

  @Get('token/:mint')
  async tokenDetail(@Param('mint') mint: string) {
    return this.analyticsService.getSolanaTokenPoolDetail(mint);
  }
}
