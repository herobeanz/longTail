import { Module } from '@nestjs/common';
import { SolanaModule } from '../solana/solana.module';
import { CoingeckoModule } from '../coingecko/coingecko.module';
import { TokensModule } from '../tokens/tokens.module';
import { RiskEngineModule } from '../risk-engine/risk-engine.module';
import { PortfolioService } from './portfolio.service';
import { PortfolioController } from './portfolio.controller';

@Module({
  imports: [SolanaModule, CoingeckoModule, TokensModule, RiskEngineModule],
  controllers: [PortfolioController],
  providers: [PortfolioService],
  exports: [PortfolioService],
})
export class PortfolioModule {}
