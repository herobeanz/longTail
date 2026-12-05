'use client';

import React from 'react';
import { RefreshCw } from 'lucide-react';
import { TrendingPoolItem } from '@/lib/types';

interface ExplorerTabProps {
  pools: TrendingPoolItem[];
  loading: boolean;
  onRefresh: () => void;
}

export function ExplorerTab({ pools, loading, onRefresh }: ExplorerTabProps) {
  return (
    <section className="rounded-xl bg-surface border border-borderSubtle p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">
            Long-Tail Solana Trending Pools
          </h2>
          <p className="text-xs text-gray-400">
            Live DEX pools on Solana indexed by CoinGecko Onchain API
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="text-xs px-3 py-1.5 rounded-lg bg-bg border border-borderSubtle text-gray-200 hover:border-accent flex items-center gap-1.5"
          >
            <RefreshCw
              className={`h-3 w-3 ${loading ? 'animate-spin text-accent' : ''}`}
            />
            <span>Refresh</span>
          </button>
          <span className="text-xs text-accent">
            Data powered by CoinGecko API
          </span>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-gray-400">
          Loading trending Solana pools...
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-gray-400 border-b border-borderSubtle">
              <tr>
                <th className="py-2.5 pr-3">Pool</th>
                <th className="py-2.5 px-2">DEX</th>
                <th className="py-2.5 px-2">Price (USD)</th>
                <th className="py-2.5 px-2">Liquidity</th>
                <th className="py-2.5 px-2">24h Volume</th>
                <th className="py-2.5 pl-2 text-right">24h Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle/60">
              {pools.map((p) => (
                <tr key={p.id} className="hover:bg-bg/60">
                  <td className="py-3 pr-3 font-semibold text-white">
                    {p.name}
                  </td>
                  <td className="py-3 px-2 text-gray-400">{p.dex}</td>
                  <td className="py-3 px-2 font-mono text-gray-200">
                    ${p.baseTokenPriceUsd < 0.01 ? p.baseTokenPriceUsd.toFixed(6) : p.baseTokenPriceUsd.toFixed(4)}
                  </td>
                  <td className="py-3 px-2 text-gray-200">
                    ${p.reserveInUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </td>
                  <td className="py-3 px-2 text-gray-200">
                    ${p.volume24hUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </td>
                  <td
                    className={`py-3 pl-2 text-right font-semibold ${
                      p.priceChange24hPct >= 0 ? 'text-accent' : 'text-danger'
                    }`}
                  >
                    {p.priceChange24hPct >= 0 ? '+' : ''}
                    {p.priceChange24hPct.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
