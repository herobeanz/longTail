import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import * as path from 'path';
import { CoingeckoModule } from './coingecko/coingecko.module';
import { SolanaModule } from './solana/solana.module';
import { TokensModule } from './tokens/tokens.module';
import { RiskEngineModule } from './risk-engine/risk-engine.module';
import { PortfolioModule } from './portfolio/portfolio.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { AiInsightsModule } from './ai-insights/ai-insights.module';
import { ShareModule } from './share/share.module';
import { EmbedModule } from './embed/embed.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        path.resolve(process.cwd(), '.env'),
        path.resolve(process.cwd(), '../../.env'),
      ],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 60,
      },
    ]),
    CoingeckoModule,
    SolanaModule,
    TokensModule,
    RiskEngineModule,
    PortfolioModule,
    AnalyticsModule,
    AiInsightsModule,
    ShareModule,
    EmbedModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
