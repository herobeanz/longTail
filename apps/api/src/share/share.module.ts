import { Module } from '@nestjs/common';
import { PortfolioModule } from '../portfolio/portfolio.module';
import { AiInsightsModule } from '../ai-insights/ai-insights.module';
import { ShareService } from './share.service';
import { ShareController } from './share.controller';

@Module({
  imports: [PortfolioModule, AiInsightsModule],
  controllers: [ShareController],
  providers: [ShareService],
  exports: [ShareService],
})
export class ShareModule {}
