import { Controller, Get } from '@nestjs/common';
import { CoingeckoService } from './coingecko/coingecko.service';
import { SolanaService } from './solana/solana.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly coingeckoService: CoingeckoService,
    private readonly solanaService: SolanaService,
  ) {}

  @Get()
  async check() {
    const [coingecko, solana] = await Promise.all([
      this.coingeckoService.ping(),
      this.solanaService.checkConnection(),
    ]);

    return {
      status: coingecko.ok && solana.ok ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services: {
        coingecko,
        solana,
      },
    };
  }
}
