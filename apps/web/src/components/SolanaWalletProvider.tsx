'use client';

import React, { useMemo } from 'react';
import {
  ConnectionProvider,
  WalletProvider,
} from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { clusterApiUrl } from '@solana/web3.js';
import type { Adapter } from '@solana/wallet-adapter-base';

const SafeConnectionProvider = ConnectionProvider as unknown as React.FC<{
  endpoint: string;
  children: React.ReactNode;
}>;
const SafeWalletProvider = WalletProvider as unknown as React.FC<{
  wallets: Adapter[];
  autoConnect?: boolean;
  children: React.ReactNode;
}>;
const SafeWalletModalProvider = WalletModalProvider as unknown as React.FC<{
  children: React.ReactNode;
}>;

export function SolanaWalletProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const endpoint = useMemo(() => clusterApiUrl('mainnet-beta'), []);
  const wallets = useMemo<Adapter[]>(() => [], []);

  return (
    <SafeConnectionProvider endpoint={endpoint}>
      <SafeWalletProvider wallets={wallets} autoConnect>
        <SafeWalletModalProvider>{children}</SafeWalletModalProvider>
      </SafeWalletProvider>
    </SafeConnectionProvider>
  );
}
