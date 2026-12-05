import { BadRequestException, Injectable } from '@nestjs/common';
import { CoingeckoService } from '../coingecko/coingecko.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly coingeckoService: CoingeckoService) {}

  async compareAssets(ids: string[], days = 30, forceRefresh = false) {
    const cleanIds = ids
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 5);

    if (cleanIds.length < 2) {
      throw new BadRequestException(
        'Provide at least 2 CoinGecko coin IDs (e.g. solana,bitcoin)',
      );
    }

    const charts = await Promise.all(
      cleanIds.map(async (id) => {
        const data = await this.coingeckoService.getMarketChart(
          id,
          days,
          forceRefresh,
        );
        const prices = data.prices || [];
        if (prices.length === 0) {
          return {
            id,
            totalReturnPct: 0,
            maxDrawdownPct: 0,
            latestPriceUsd: 0,
            series: [],
          };
        }

        const basePrice = prices[0][1] || 1;
        let peak = prices[0][1];
        let maxDrawdown = 0;

        const series = prices.map(([ts, price]) => {
          if (price > peak) peak = price;
          const dd = peak > 0 ? ((peak - price) / peak) * 100 : 0;
          if (dd > maxDrawdown) maxDrawdown = dd;
          const returnPct = ((price - basePrice) / basePrice) * 100;
          return {
            timestamp: ts,
            priceUsd: price,
            normalizedReturnPct: Number(returnPct.toFixed(2)),
          };
        });

        const latestPriceUsd = prices[prices.length - 1][1];
        const totalReturnPct = ((latestPriceUsd - basePrice) / basePrice) * 100;

        return {
          id,
          totalReturnPct: Number(totalReturnPct.toFixed(2)),
          maxDrawdownPct: Number(maxDrawdown.toFixed(2)),
          latestPriceUsd,
          series,
        };
      }),
    );

    return {
      days,
      assets: charts,
      attribution: 'Data powered by CoinGecko API',
    };
  }

  async getTrendingSolanaPools(forceRefresh = false) {
    const pools =
      await this.coingeckoService.getTrendingSolanaPools(forceRefresh);
    return {
      pools: pools.slice(0, 15).map((p) => ({
        id: p.id,
        address: p.attributes.address,
        name: p.attributes.name,
        dex: p.relationships?.dex?.data?.id || 'solana-dex',
        baseTokenPriceUsd: p.attributes.base_token_price_usd
          ? Number(p.attributes.base_token_price_usd)
          : 0,
        reserveInUsd: p.attributes.reserve_in_usd
          ? Number(p.attributes.reserve_in_usd)
          : 0,
        volume24hUsd: p.attributes.volume_usd?.h24
          ? Number(p.attributes.volume_usd.h24)
          : 0,
        priceChange24hPct: p.attributes.price_change_percentage?.h24
          ? Number(p.attributes.price_change_percentage.h24)
          : 0,
        createdAt: p.attributes.pool_created_at || null,
      })),
      attribution: 'Data powered by CoinGecko API',
    };
  }

  async getSolanaTokenPoolDetail(mint: string) {
    const pools = await this.coingeckoService.getOnchainTokenPools(mint);
    const topPool = pools[0];
    const ohlcv = topPool
      ? await this.coingeckoService.getSolanaPoolOhlcv(
          topPool.attributes.address,
          'day',
          30,
        )
      : [];

    return {
      mint,
      poolsCount: pools.length,
      pools: pools.slice(0, 5).map((p) => ({
        address: p.attributes.address,
        name: p.attributes.name,
        dex: p.relationships?.dex?.data?.id || 'solana-dex',
        reserveInUsd: p.attributes.reserve_in_usd
          ? Number(p.attributes.reserve_in_usd)
          : 0,
        volume24hUsd: p.attributes.volume_usd?.h24
          ? Number(p.attributes.volume_usd.h24)
          : 0,
        priceChange24hPct: p.attributes.price_change_percentage?.h24
          ? Number(p.attributes.price_change_percentage.h24)
          : 0,
      })),
      ohlcv: ohlcv
        .map(([time, open, high, low, close, volume]) => ({
          time,
          open,
          high,
          low,
          close,
          volume,
        }))
        .reverse(),
      attribution: 'Data powered by CoinGecko API',
    };
  }
}
