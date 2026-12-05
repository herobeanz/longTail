'use client';

import React from 'react';
import { RefreshCw } from 'lucide-react';
import { CompareResponse } from '@/lib/types';
import {
  LightweightChart,
  LineSeriesInput,
} from '@/components/LightweightChart';

export interface CompareOption {
  id: string;
  label: string;
  color: string;
}

interface CompareTabProps {
  options: CompareOption[];
  compareIds: string[];
  compareDays: number;
  compareData: CompareResponse | null;
  compareSeries: LineSeriesInput[];
  loading: boolean;
  onToggleId: (id: string) => void;
  onChangeDays: (days: number) => void;
  onRefresh: () => void;
}

export function CompareTab({
  options,
  compareIds,
  compareDays,
  compareData,
  compareSeries,
  loading,
  onToggleId,
  onChangeDays,
  onRefresh,
}: CompareTabProps) {
  return (
    <section className="space-y-4">
      <div className="rounded-xl bg-surface border border-borderSubtle p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              Compare Asset Performance (% Return)
            </h2>
            <p className="text-xs text-gray-400">
              Normalized return comparison from day 0
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onChangeDays(d)}
                className={`px-3 py-1 rounded-lg ${
                  compareDays === d
                    ? 'bg-accent text-teal-950 font-semibold'
                    : 'bg-bg text-gray-300 border border-borderSubtle'
                }`}
              >
                {d}D
              </button>
            ))}
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="px-2.5 py-1 rounded-lg bg-bg border border-borderSubtle text-gray-300 hover:border-accent flex items-center gap-1"
            >
              <RefreshCw
                className={`h-3 w-3 ${loading ? 'animate-spin text-accent' : ''}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {options.map((opt) => {
            const selected = compareIds.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onToggleId(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  selected
                    ? 'bg-bg text-white border-accent'
                    : 'bg-bg/40 text-gray-400 border-borderSubtle'
                }`}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full mr-2"
                  style={{ backgroundColor: opt.color }}
                />
                {opt.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center text-xs text-gray-400">
            Loading comparison chart...
          </div>
        ) : (
          <LightweightChart
            mode="multi-line"
            height={280}
            multiSeries={compareSeries}
          />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {(compareData?.assets ?? []).map((a) => (
          <div
            key={a.id}
            className="rounded-xl bg-surface border border-borderSubtle p-4 space-y-1"
          >
            <div className="text-xs font-bold uppercase text-white">{a.id}</div>
            <div
              className={`text-lg font-bold ${
                a.totalReturnPct >= 0 ? 'text-accent' : 'text-danger'
              }`}
            >
              {a.totalReturnPct >= 0 ? '+' : ''}
              {a.totalReturnPct}%
            </div>
            <div className="text-xs text-gray-400">
              Max Drawdown: -{a.maxDrawdownPct}%
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
