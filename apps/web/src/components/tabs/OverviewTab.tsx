'use client';

import React from 'react';
import { Time } from 'lightweight-charts';
import { RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import {
  MarketBriefingResponse,
  PortfolioAnalysisResponse,
  PortfolioAssetItem,
} from '@/lib/types';
import { LightweightChart } from '@/components/LightweightChart';
import { AllocationDonut } from '@/components/AllocationDonut';
import { MarkdownMessage } from '@/components/MarkdownMessage';

interface OverviewTabProps {
  portfolio: PortfolioAnalysisResponse | null;
  briefing: MarketBriefingResponse | null;
  loadingPortfolio: boolean;
  loadingBriefing: boolean;
  solAreaSeries: Array<{ time: Time; value: number }>;
  onSelectAsset: (asset: PortfolioAssetItem) => void;
  onRefreshBriefing: () => void;
}

export function OverviewTab({
  portfolio,
  briefing,
  loadingPortfolio,
  loadingBriefing,
  solAreaSeries,
  onSelectAsset,
  onRefreshBriefing,
}: OverviewTabProps) {
  return (
    <>
      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-surface border border-borderSubtle p-4">
          <div className="text-xs text-gray-400">Portfolio Value</div>
          <div className="text-2xl font-bold text-white mt-1">
            {loadingPortfolio
              ? '...'
              : `$${(portfolio?.totalValueUsd ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`}
          </div>
        </div>
        <div className="rounded-xl bg-surface border border-borderSubtle p-4">
          <div className="text-xs text-gray-400">Risk Sentinel Score</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              className={`text-2xl font-bold ${
                portfolio?.risk.riskLevel === 'HIGH'
                  ? 'text-danger'
                  : portfolio?.risk.riskLevel === 'MEDIUM'
                    ? 'text-amber-400'
                    : 'text-accent'
              }`}
            >
              {portfolio ? `${portfolio.risk.riskScore}/100` : '...'}
            </span>
            <span className="text-xs text-gray-400">
              {portfolio?.risk.riskLevel}
            </span>
          </div>
        </div>
        <div className="rounded-xl bg-surface border border-borderSubtle p-4">
          <div className="text-xs text-gray-400">Liquidity Warnings</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">
            {portfolio?.risk.liquidityWarningsCount ?? 0}
          </div>
        </div>
        <div className="rounded-xl bg-surface border border-borderSubtle p-4">
          <div className="text-xs text-gray-400">Assets / Long-Tail</div>
          <div className="text-2xl font-bold text-white mt-1">
            {portfolio?.assets.length ?? 0}{' '}
            <span className="text-xs font-normal text-accent">
              ({portfolio?.longTailTokensCount ?? 0} onchain)
            </span>
          </div>
        </div>
      </section>

      {/* Row 1: Chart + Allocation Donut + Risk Sentinel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl bg-surface border border-borderSubtle p-5 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              SOL Market Benchmark (30D)
            </h3>
            <p className="text-xs text-gray-400">
              Reference price trend vs your Solana exposure
            </p>
          </div>
          {solAreaSeries.length > 0 ? (
            <LightweightChart
              mode="area"
              height={220}
              areaData={solAreaSeries}
            />
          ) : (
            <div className="h-[220px] flex items-center justify-center text-xs text-gray-500">
              Loading market benchmark...
            </div>
          )}
        </div>

        <div className="lg:col-span-3">
          <AllocationDonut
            assets={portfolio?.assets ?? []}
            sectors={portfolio?.risk.sectorBreakdown ?? []}
          />
        </div>

        <div className="lg:col-span-4 rounded-xl bg-surface border border-borderSubtle p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">
                Risk Sentinel Status
              </h3>
            </div>
            <span
              className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                portfolio?.risk.riskLevel === 'HIGH'
                  ? 'bg-danger/15 text-danger border border-danger/30'
                  : portfolio?.risk.riskLevel === 'MEDIUM'
                    ? 'bg-amber-400/15 text-amber-400 border border-amber-400/30'
                    : 'bg-accent/15 text-accent border border-accent/30'
              }`}
            >
              {portfolio?.risk.riskLevel || 'SCANNING'}
            </span>
          </div>

          <div className="space-y-2.5 flex-1 overflow-y-auto max-h-56 pr-1">
            {(portfolio?.risk.riskFlags ?? []).length === 0 ? (
              <div className="text-xs text-gray-400 bg-bg rounded-lg p-3 border border-borderSubtle">
                No major liquidity or concentration flags detected.
              </div>
            ) : (
              portfolio?.risk.riskFlags.map((flag) => (
                <div
                  key={flag.code}
                  className="rounded-lg bg-bg border border-borderSubtle p-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span
                      className={
                        flag.severity === 'HIGH'
                          ? 'text-danger'
                          : 'text-amber-400'
                      }
                    >
                      {flag.title}
                    </span>
                    <span className="text-[10px] text-gray-500">
                      {flag.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">
                    {flag.impactNote}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Row 2: Holdings Table (Cielo style) + AI Market Briefing */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-surface border border-borderSubtle p-5 space-y-3 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Solana Holdings &amp; Pool Liquidity
            </h3>
            <span className="text-[11px] text-gray-400">
              Click any token to inspect DEX pools &amp; OHLCV
            </span>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="text-gray-400 border-b border-borderSubtle">
              <tr>
                <th className="py-2.5 pr-3">Token</th>
                <th className="py-2.5 px-2">Price</th>
                <th className="py-2.5 px-2">Value</th>
                <th className="py-2.5 px-2">Alloc</th>
                <th className="py-2.5 px-2">Pool Liq</th>
                <th className="py-2.5 pl-2 text-right">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle/60">
              {(portfolio?.assets ?? []).map((asset) => (
                <tr
                  key={asset.mint}
                  onClick={() => onSelectAsset(asset)}
                  className="hover:bg-bg/70 cursor-pointer transition"
                >
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-white">
                      {asset.symbol}
                    </div>
                    <div className="text-[10px] text-gray-400">
                      {asset.sector} · {asset.poolsCount} pools
                    </div>
                  </td>
                  <td className="py-3 px-2 font-mono text-gray-200">
                    {asset.priceUsd > 0
                      ? `$${asset.priceUsd < 0.01 ? asset.priceUsd.toFixed(6) : asset.priceUsd.toFixed(3)}`
                      : 'Unpriced'}
                  </td>
                  <td className="py-3 px-2 font-semibold text-white">
                    ${asset.valueUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-2 text-gray-300">
                    {asset.allocationPct.toFixed(1)}%
                  </td>
                  <td className="py-3 px-2 text-gray-300">
                    {asset.poolLiquidityUsd > 0
                      ? `$${asset.poolLiquidityUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
                      : '—'}
                  </td>
                  <td className="py-3 pl-2 text-right">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                        asset.riskLevel === 'HIGH'
                          ? 'bg-danger/15 text-danger'
                          : asset.riskLevel === 'MEDIUM'
                            ? 'bg-amber-400/15 text-amber-400'
                            : 'bg-accent/15 text-accent'
                      }`}
                    >
                      {asset.riskLevel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-surface border border-borderSubtle p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <h3 className="text-sm font-semibold text-white">
                Generative Market Briefing
              </h3>
            </div>
            <button
              type="button"
              onClick={onRefreshBriefing}
              disabled={loadingBriefing}
              className="text-xs px-2.5 py-1 rounded-lg bg-bg border border-borderSubtle text-gray-300 hover:text-white flex items-center gap-1"
            >
              <RefreshCw
                className={`h-3 w-3 ${loadingBriefing ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
          </div>

          {loadingBriefing ? (
            <div className="text-xs text-gray-400 py-8 text-center">
              Generating data-grounded AI briefing...
            </div>
          ) : briefing ? (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg bg-bg border border-borderSubtle p-3 text-gray-200 leading-relaxed">
                <MarkdownMessage content={briefing.overview} />
              </div>
              <div>
                <div className="font-semibold text-gray-300 mb-1.5">
                  Risk Findings
                </div>
                <ul className="space-y-1 text-gray-300 list-disc pl-4">
                  {briefing.riskFindings.map((r, i) => (
                    <li key={i}>
                      <MarkdownMessage content={r} />
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-gray-300 mb-1.5">
                  Watchlist
                </div>
                <ul className="space-y-1 text-gray-400 list-disc pl-4">
                  {briefing.watchList.map((w, i) => (
                    <li key={i}>
                      <MarkdownMessage content={w} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center justify-between text-[10px] text-gray-500 pt-1">
                <span>Grounded via {briefing.provider}</span>
                <span>Data powered by CoinGecko API</span>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
