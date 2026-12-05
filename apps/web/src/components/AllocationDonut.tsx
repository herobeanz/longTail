'use client';

import React, { useState } from 'react';
import { PortfolioAssetItem } from '@/lib/types';

const COLORS = [
  '#10B981',
  '#3B82F6',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#64748B',
];

interface AllocationDonutProps {
  assets: PortfolioAssetItem[];
  sectors: Array<{ sector: string; valueUsd: number; allocationPct: number }>;
}

export function AllocationDonut({ assets, sectors }: AllocationDonutProps) {
  const [tab, setTab] = useState<'token' | 'sector'>('token');

  const items =
    tab === 'token'
      ? assets
          .filter((a) => a.valueUsd > 0)
          .slice(0, 5)
          .map((a) => ({
            label: a.symbol,
            pct: a.allocationPct,
            valueUsd: a.valueUsd,
          }))
      : sectors.slice(0, 5).map((s) => ({
          label: s.sector,
          pct: s.allocationPct,
          valueUsd: s.valueUsd,
        }));

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let accumulatedPct = 0;

  return (
    <div className="rounded-xl bg-surface border border-borderSubtle p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-white">Asset Allocation</h3>
        <div className="flex rounded-lg bg-bg p-0.5 border border-borderSubtle text-xs">
          <button
            type="button"
            onClick={() => setTab('token')}
            className={`px-2.5 py-1 rounded-md transition ${
              tab === 'token'
                ? 'bg-accent text-teal-950 font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Token
          </button>
          <button
            type="button"
            onClick={() => setTab('sector')}
            className={`px-2.5 py-1 rounded-md transition ${
              tab === 'sector'
                ? 'bg-accent text-teal-950 font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Sector
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="relative w-36 h-36 flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#1F2633"
              strokeWidth="18"
            />
            {items.map((item, idx) => {
              const dashLength = (item.pct / 100) * circumference;
              const dashOffset = -(accumulatedPct / 100) * circumference;
              accumulatedPct += item.pct;
              return (
                <circle
                  key={item.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={COLORS[idx % COLORS.length]}
                  strokeWidth="18"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xs text-gray-400">
              {tab === 'token' ? 'Asset%' : 'Sector%'}
            </span>
            <span className="text-sm font-bold text-white">100%</span>
          </div>
        </div>

        <div className="w-full space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.label}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                />
                <span className="text-gray-200 font-medium">{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400">
                  ${item.valueUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </span>
                <span className="text-white font-semibold w-12 text-right">
                  {item.pct.toFixed(1)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
