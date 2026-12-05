import { Module } from '@nestjs/common';
import { PortfolioModule } from '../portfolio/portfolio.module';
import { AiProviderService } from './ai-provider.service';
import { AiInsightsService } from './ai-insights.service';
import { AiInsightsController } from './ai-insights.controller';

@Module({
  imports: [PortfolioModule],
  controllers: [AiInsightsController],
  providers: [AiProviderService, AiInsightsService],
  exports: [AiInsightsService],
})
export class AiInsightsModule {}
