import { Injectable } from '@nestjs/common';

export type AssetSector =
  | 'Layer 1'
  | 'Stablecoin'
  | 'DeFi'
  | 'Meme Coin'
  | 'AI Token'
  | 'DePIN / RWA'
  | 'Long-Tail';

const KNOWN_SECTORS: Record<string, AssetSector> = {
  // Stablecoins
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: 'Stablecoin', // USDC
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: 'Stablecoin', // USDT
  USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA: 'Stablecoin', // USDS
  // Layer 1 / Liquid Staking
  So11111111111111111111111111111111111111112: 'Layer 1', // SOL
  mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: 'Layer 1', // mSOL
  J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: 'Layer 1', // JitoSOL
  // DeFi
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: 'DeFi', // JUP
  '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R': 'DeFi', // RAY
  orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE: 'DeFi', // ORCA
  KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS: 'DeFi', // KMNO
  // Meme
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: 'Meme Coin', // BONK
  EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm: 'Meme Coin', // WIF
  '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr': 'Meme Coin', // POPCAT
  // AI / DePIN
  rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof: 'AI Token', // RENDER
  nosXBVoaCTtYdLvKY6Csb4AC8JCdQKKAaWYtx2ZMoo7: 'AI Token', // NOS (Nosana)
  hntyVP6YFm1Hg25TN9WGLqM12b8TQmcknKrdu1oxWux: 'DePIN / RWA', // HNT
};

@Injectable()
export class TokensService {
  classifySector(
    mint: string,
    symbol: string,
    name: string,
    hasCoinGeckoId: boolean,
  ): AssetSector {
    if (KNOWN_SECTORS[mint]) {
      return KNOWN_SECTORS[mint];
    }

    const combined = `${symbol} ${name}`.toUpperCase();
    if (/(USD|USDC|USDT|PYUSD|DAI|FDUSD)/.test(combined)) return 'Stablecoin';
    if (/(AI|GPT|AGENT|NEURAL|LLM|RENDER)/.test(combined)) return 'AI Token';
    if (/(DEPIN|RWA|STOCK|ETF|GOLD|TSLA|NVDA|AAPL)/.test(combined)) {
      return 'DePIN / RWA';
    }
    if (/(DOGE|PEPE|BONK|WIF|CAT|INU|MEME|SHIB|POPCAT)/.test(combined)) {
      return 'Meme Coin';
    }
    if (/(SWAP|DEX|LEND|YIELD|STAKE|FINANCE|DAO)/.test(combined)) return 'DeFi';

    return hasCoinGeckoId ? 'DeFi' : 'Long-Tail';
  }
}
