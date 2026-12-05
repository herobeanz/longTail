import { Module } from '@nestjs/common';
import { ShareModule } from '../share/share.module';
import { AnalyticsModule } from '../analytics/analytics.module';
import { EmbedController } from './embed.controller';

@Module({
  imports: [ShareModule, AnalyticsModule],
  controllers: [EmbedController],
})
export class EmbedModule {}
