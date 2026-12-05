import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { AiInsightsService } from './ai-insights.service';

@Controller('ai-insights')
export class AiInsightsController {
  constructor(private readonly aiInsightsService: AiInsightsService) {}

  @Get('briefing/:wallet')
  async getBriefing(
    @Param('wallet') wallet: string,
    @Query('refresh') refresh?: string,
  ) {
    return this.aiInsightsService.getMarketBriefing(
      wallet,
      refresh === 'true',
    );
  }

  @Post('ask')
  async ask(@Body() body: { wallet?: string; question?: string }) {
    if (!body?.wallet || !body?.question?.trim()) {
      throw new BadRequestException('Both wallet and question are required');
    }
    return this.aiInsightsService.askAnalyst(
      body.wallet.trim(),
      body.question.trim(),
    );
  }

  @Get('thread/:wallet')
  async getThread(@Param('wallet') wallet: string) {
    return this.aiInsightsService.generateXThread(wallet);
  }
}
