import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

export interface OnchainTokenAttributes {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  image_url?: string;
  coingecko_coin_id?: string | null;
  price_usd?: string | null;
  fdv_usd?: string | null;
  market_cap_usd?: string | null;
  total_reserve_in_usd?: string | null;
  volume_usd?: {
    h24?: string | null;
  };
  price_change_percentage?: {
    h24?: string | null;
  };
}

export interface OnchainTokenResource {
  id: string;
  type: string;
  attributes: OnchainTokenAttributes;
  relationships?: {
    top_pools?: {
      data: Array<{ id: string; type: string }>;
    };
  };
}

export interface OnchainPoolAttributes {
  address: string;
  name: string;
  base_token_price_usd?: string | null;
  quote_token_price_usd?: string | null;
  reserve_in_usd?: string | null;
  volume_usd?: {
    h24?: string | null;
  };
  price_change_percentage?: {
    h24?: string | null;
  };
  pool_created_at?: string | null;
}

export interface OnchainPoolResource {
  id: string;
  type: string;
  attributes: OnchainPoolAttributes;
  relationships?: {
    dex?: { data?: { id: string; type: string } };
    base_token?: { data?: { id: string; type: string } };
    quote_token?: { data?: { id: string; type: string } };
  };
}

@Injectable()
export class CoingeckoService {
  private readonly logger = new Logger(CoingeckoService.name);
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly tier: 'pro' | 'demo';

  constructor(private readonly configService: ConfigService) {
    const rawTier = (
      this.configService.get<string>('COINGECKO_API_TIER') || 'pro'
    ).toLowerCase();
    this.tier = rawTier === 'demo' ? 'demo' : 'pro';
    this.apiKey = this.configService.get<string>('COINGECKO_API_KEY') || '';
    this.baseUrl =
      this.tier === 'pro'
        ? 'https://pro-api.coingecko.com/api/v3'
        : 'https://api.coingecko.com/api/v3';
  }

  async request<T>(
    path: string,
    ttlSeconds = 60,
    forceRefresh = false,
  ): Promise<T> {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const cacheKey = `${this.tier}:${normalizedPath}`;
    const now = Date.now();

    if (!forceRefresh) {
      const cached = this.cache.get(cacheKey);
      if (cached && cached.expiresAt > now) {
        return cached.data as T;
      }
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (this.apiKey && this.apiKey !== 'your_coingecko_analyst_api_key_here') {
      headers[this.tier === 'pro' ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key'] =
        this.apiKey;
    }

    const response = await fetch(`${this.baseUrl}${normalizedPath}`, {
      headers,
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      if (response.status === 404) {
        this.logger.debug(`CoinGecko 404 for ${normalizedPath}`);
      } else {
        this.logger.warn(
          `CoinGecko request failed (${response.status}) for ${normalizedPath}: ${errorText.slice(0, 200)}`,
        );
      }
      throw new Error(`CoinGecko API error: HTTP ${response.status}`);
    }

    const data = (await response.json()) as T;
    if (ttlSeconds > 0) {
      this.cache.set(cacheKey, {
        expiresAt: now + ttlSeconds * 1000,
        data,
      });
    }

    return data;
  }

  async ping(): Promise<{
    ok: boolean;
    tier: string;
    hasApiKey: boolean;
    message?: string;
  }> {
    const hasApiKey =
      Boolean(this.apiKey) &&
      this.apiKey !== 'your_coingecko_analyst_api_key_here';

    if (!hasApiKey) {
      return {
        ok: false,
        tier: this.tier,
        hasApiKey: false,
        message: 'COINGECKO_API_KEY is not configured in .env',
      };
    }

    try {
      const res = await this.request<{ gecko_says?: string }>('/ping', 15);
      return {
        ok: true,
        tier: this.tier,
        hasApiKey: true,
        message: res.gecko_says || 'pong',
      };
    } catch (error) {
      return {
        ok: false,
        tier: this.tier,
        hasApiKey: true,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getOnchainTokensMulti(
    addresses: string[],
    forceRefresh = false,
  ): Promise<{
    tokens: OnchainTokenResource[];
    includedPools: OnchainPoolResource[];
  }> {
    if (addresses.length === 0) {
      return { tokens: [], includedPools: [] };
    }

    const unique = Array.from(new Set(addresses));
    const chunkSize = 30;
    const allTokens: OnchainTokenResource[] = [];
    const allPools: OnchainPoolResource[] = [];

    for (let i = 0; i < unique.length; i += chunkSize) {
      const chunk = unique.slice(i, i + chunkSize);
      const joined = encodeURIComponent(chunk.join(','));
      try {
        const res = await this.request<{
          data?: OnchainTokenResource[];
          included?: OnchainPoolResource[];
        }>(
          `/onchain/networks/solana/tokens/multi/${joined}?include=top_pools`,
          60,
          forceRefresh,
        );
        if (Array.isArray(res.data)) allTokens.push(...res.data);
        if (Array.isArray(res.included)) allPools.push(...res.included);
      } catch (err) {
        this.logger.warn(
          `Batch onchain token lookup failed for ${chunk.length} addresses: ${err instanceof Error ? err.message : err}`,
        );
      }
    }

    return { tokens: allTokens, includedPools: allPools };
  }

  async getOnchainTokenPools(address: string): Promise<OnchainPoolResource[]> {
    try {
      const res = await this.request<{ data?: OnchainPoolResource[] }>(
        `/onchain/networks/solana/tokens/${encodeURIComponent(address)}/pools?page=1`,
        120,
      );
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  }

  async getTrendingSolanaPools(
    forceRefresh = false,
  ): Promise<OnchainPoolResource[]> {
    const res = await this.request<{ data?: OnchainPoolResource[] }>(
      '/onchain/networks/solana/trending_pools?page=1',
      60,
      forceRefresh,
    );
    return Array.isArray(res.data) ? res.data : [];
  }

  async getSolanaPoolOhlcv(
    poolAddress: string,
    timeframe: 'day' | 'hour' = 'day',
    limit = 30,
  ): Promise<Array<[number, number, number, number, number, number]>> {
    const res = await this.request<{
      data?: {
        attributes?: {
          ohlcv_list?: Array<[number, number, number, number, number, number]>;
        };
      };
    }>(
      `/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/ohlcv/${timeframe}?limit=${limit}`,
      300,
    );
    return res.data?.attributes?.ohlcv_list ?? [];
  }

  async getMarketChart(
    coinId: string,
    days = 30,
    forceRefresh = false,
  ): Promise<{ prices: Array<[number, number]> }> {
    return this.request<{ prices: Array<[number, number]> }>(
      `/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=${days}`,
      300,
      forceRefresh,
    );
  }
}
