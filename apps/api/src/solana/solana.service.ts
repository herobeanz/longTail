import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Connection, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';

const TOKEN_PROGRAM_ID = new PublicKey(
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
);
const TOKEN_2022_PROGRAM_ID = new PublicKey(
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
);

export const WRAPPED_SOL_MINT = 'So11111111111111111111111111111111111111112';

export interface SplTokenHolding {
  mint: string;
  amount: number;
  decimals: number;
  program: 'spl-token' | 'token-2022';
}

export interface WalletOnchainHoldings {
  address: string;
  nativeSol: number;
  tokens: SplTokenHolding[];
}

interface ParsedAccountInfo {
  parsed?: {
    info?: {
      mint?: string;
      tokenAmount?: {
        uiAmount?: number | null;
        decimals?: number;
      };
    };
  };
}

@Injectable()
export class SolanaService {
  private readonly logger = new Logger(SolanaService.name);
  private readonly connection: Connection;
  private readonly rpcUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.rpcUrl =
      this.configService.get<string>('SOLANA_RPC_URL') ||
      'https://api.mainnet-beta.solana.com';
    this.connection = new Connection(this.rpcUrl, 'confirmed');
  }

  getConnection(): Connection {
    return this.connection;
  }

  isValidAddress(address: string): boolean {
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  }

  async checkConnection(): Promise<{
    ok: boolean;
    slot?: number;
    message?: string;
  }> {
    try {
      const slot = await this.connection.getSlot();
      return { ok: true, slot };
    } catch (error) {
      return {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'Solana RPC connection failed',
      };
    }
  }

  async getWalletHoldings(address: string): Promise<WalletOnchainHoldings> {
    const pubkey = new PublicKey(address);

    const [lamports, splAccounts, token2022Accounts] = await Promise.all([
      this.connection.getBalance(pubkey),
      this.connection
        .getParsedTokenAccountsByOwner(pubkey, { programId: TOKEN_PROGRAM_ID })
        .catch((err) => {
          this.logger.warn(`SPL token scan failed: ${err}`);
          return { value: [] };
        }),
      this.connection
        .getParsedTokenAccountsByOwner(pubkey, {
          programId: TOKEN_2022_PROGRAM_ID,
        })
        .catch((err) => {
          this.logger.warn(`Token-2022 scan failed: ${err}`);
          return { value: [] };
        }),
    ]);

    const tokenMap = new Map<string, SplTokenHolding>();

    const ingest = (
      accounts: typeof splAccounts.value,
      program: 'spl-token' | 'token-2022',
    ) => {
      for (const item of accounts) {
        const data = item.account.data as ParsedAccountInfo;
        const info = data?.parsed?.info;
        const mint = info?.mint;
        const uiAmount = info?.tokenAmount?.uiAmount ?? 0;
        const decimals = info?.tokenAmount?.decimals ?? 0;

        if (!mint || uiAmount <= 0) continue;
        // Skip likely 1-of-1 NFTs (0 decimals, amount === 1)
        if (decimals === 0 && uiAmount === 1) continue;

        const existing = tokenMap.get(mint);
        if (existing) {
          existing.amount += uiAmount;
        } else {
          tokenMap.set(mint, {
            mint,
            amount: uiAmount,
            decimals,
            program,
          });
        }
      }
    };

    ingest(splAccounts.value, 'spl-token');
    ingest(token2022Accounts.value, 'token-2022');

    return {
      address,
      nativeSol: lamports / LAMPORTS_PER_SOL,
      tokens: Array.from(tokenMap.values()),
    };
  }
}
