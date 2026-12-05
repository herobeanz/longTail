import { Controller, Get, Param, Query } from '@nestjs/common';
import { PortfolioService } from './portfolio.service';

@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get(':wallet')
  async getPortfolio(
    @Param('wallet') wallet: string,
    @Query('refresh') refresh?: string,
  ) {
    return this.portfolioService.analyzeWallet(wallet, refresh === 'true');
  }
}
