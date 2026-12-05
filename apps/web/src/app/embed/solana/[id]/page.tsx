'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { Time } from 'lightweight-charts';
import { LightweightChart } from '@/components/LightweightChart';

interface EmbedPayload {
  id: string;
  wallet: string;
  cardData: {
    portfolioValueUsd: number;
    topHoldingSymbol: string;
    topHoldingAllocationPct: number;
    riskScore: number;
    riskLevel: string;
    liquidityWarningsCount: number;
    headline: string;
  };
  comparison?: {
    assets: Array<{
      id: string;
      series: Array<{ timestamp: number; normalizedReturnPct: number }>;
    }>;
  } | null;
  attribution: string;
}

export default function EmbedSolanaPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || 'demo';
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const [data, setData] = useState<EmbedPayload | null>(null);

  useEffect(() => {
    fetch(`${apiUrl}/api/embed/solana/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d: EmbedPayload) => setData(d))
      .catch(() => setData(null));
  }, [apiUrl, id]);

  const multiSeries = useMemo(() => {
    if (!data?.comparison?.assets) return [];
    const colors = ['#10B981', '#F59E0B'];
    return data.comparison.assets.map((asset, idx) => {
      const seen = new Set<number>();
      return {
        label: asset.id.toUpperCase(),
        color: colors[idx % colors.length],
        data: asset.series
          .map((pt) => ({
            time: Math.floor(pt.timestamp / 1000) as Time,
            value: pt.normalizedReturnPct,
          }))
          .filter((pt) => {
            const t = pt.time as number;
            if (seen.has(t)) return false;
            seen.add(t);
            return true;
          })
          .sort((a, b) => (a.time as number) - (b.time as number)),
      };
    });
  }, [data]);

  if (!data) {
    return (
      <div className="min-h-screen bg-bg text-gray-400 flex items-center justify-center text-xs">
        Loading Crypto Intelligence Embed...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-white p-4 flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
        <div>
          <div className="text-xs font-bold text-accent uppercase">
            Crypto Intelligence · Solana Embed
          </div>
          <div className="text-sm font-semibold">
            Value: ${data.cardData.portfolioValueUsd.toLocaleString('en-US')} ·
            Top: {data.cardData.topHoldingSymbol} (
            {data.cardData.topHoldingAllocationPct}%)
          </div>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-surface border border-borderSubtle font-semibold">
          Risk: {data.cardData.riskScore}/100 ({data.cardData.riskLevel})
        </span>
      </div>

      {multiSeries.length > 0 && (
        <LightweightChart
          mode="multi-line"
          height={230}
          multiSeries={multiSeries}
        />
      )}

      <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
        <span className="truncate max-w-md">{data.cardData.headline}</span>
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline shrink-0 ml-2"
        >
          Data powered by CoinGecko API
        </a>
      </div>
    </div>
  );
}
