'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Droplets, X } from 'lucide-react';
import { Time } from 'lightweight-charts';
import { PortfolioAssetItem, TokenPoolDetailResponse } from '@/lib/types';
import { LightweightChart } from './LightweightChart';

interface TokenPoolDrawerProps {
  asset: PortfolioAssetItem | null;
  apiUrl: string;
  onClose: () => void;
}

export function TokenPoolDrawer({
  asset,
  apiUrl,
  onClose,
}: TokenPoolDrawerProps) {
  const [detail, setDetail] = useState<TokenPoolDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!asset) return;
    setLoading(true);
    setDetail(null);
    fetch(`${apiUrl}/api/analytics/token/${encodeURIComponent(asset.mint)}`)
      .then((r) => r.json())
      .then((d: TokenPoolDetailResponse) => setDetail(d))
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [asset, apiUrl]);

  if (!asset) return null;

  const ohlcData =
    detail?.ohlcv.map((c) => ({
      time: c.time as Time,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    })) ?? [];

  const ratioPct =
    asset.poolLiquidityUsd > 0
      ? ((asset.valueUsd / asset.poolLiquidityUsd) * 100).toFixed(2)
      : 'N/A';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-surface border-l border-borderSubtle h-full overflow-y-auto p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">
                {asset.symbol} — {asset.name}
              </h2>
              <span className="text-xs px-2 py-0.5 rounded bg-bg border border-borderSubtle text-gray-300">
                {asset.sector}
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-1 break-all">
              {asset.mint}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-bg border border-borderSubtle text-gray-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="rounded-lg bg-bg border border-borderSubtle p-3">
            <div className="text-xs text-gray-400">Your Position</div>
            <div className="text-sm font-bold text-white mt-1">
              ${asset.valueUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            </div>
          </div>
          <div className="rounded-lg bg-bg border border-borderSubtle p-3">
            <div className="text-xs text-gray-400">Top Pool Liquidity</div>
            <div className="text-sm font-bold text-accent mt-1">
              ${asset.poolLiquidityUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </div>
          </div>
          <div className="rounded-lg bg-bg border border-borderSubtle p-3">
            <div className="text-xs text-gray-400">Position / Pool</div>
            <div className="text-sm font-bold text-amber-400 mt-1">
              {ratioPct}%
            </div>
          </div>
        </div>

        {asset.riskNotes.length > 0 && (
          <div className="rounded-lg bg-danger/10 border border-danger/30 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-danger">
              <AlertTriangle className="h-4 w-4" />
              <span>Risk Sentinel Findings</span>
            </div>
            {asset.riskNotes.map((n, i) => (
              <p key={i} className="text-xs text-gray-200 leading-relaxed">
                {n}
              </p>
            ))}
          </div>
        )}

        {/* OHLCV Chart */}
        <div className="rounded-xl bg-bg border border-borderSubtle p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-200">
              Pool Price Action (30D OHLCV)
            </span>
            <span className="text-gray-500">Data powered by CoinGecko API</span>
          </div>
          {loading ? (
            <div className="h-56 flex items-center justify-center text-xs text-gray-400">
              Loading pool OHLCV from CoinGecko Onchain...
            </div>
          ) : ohlcData.length > 0 ? (
            <LightweightChart
              mode="candlestick"
              height={224}
              ohlcData={ohlcData}
            />
          ) : (
            <div className="h-40 flex items-center justify-center text-xs text-gray-500">
              No OHLCV pool history available for this token.
            </div>
          )}
        </div>

        {/* Pools Table */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-300">
            <Droplets className="h-4 w-4 text-accent" />
            <span>Solana DEX Pools ({detail?.poolsCount ?? asset.poolsCount})</span>
          </div>
          <div className="space-y-2">
            {(detail?.pools ?? []).map((p) => (
              <div
                key={p.address}
                className="rounded-lg bg-bg border border-borderSubtle p-3 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-medium text-white">{p.name}</div>
                  <div className="text-gray-500">{p.dex}</div>
                </div>
                <div className="text-right">
                  <div className="text-gray-200">
                    Liq: ${p.reserveInUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </div>
                  <div className="text-gray-400">
                    Vol 24h: ${p.volume24hUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
