'use client';

import React, { useEffect, useRef } from 'react';
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  LineSeries,
  Time,
} from 'lightweight-charts';

export interface LineSeriesInput {
  label: string;
  color: string;
  data: Array<{ time: Time; value: number }>;
}

export interface OhlcPoint {
  time: Time;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface LightweightChartProps {
  mode: 'area' | 'multi-line' | 'candlestick';
  height?: number;
  areaData?: Array<{ time: Time; value: number }>;
  multiSeries?: LineSeriesInput[];
  ohlcData?: OhlcPoint[];
}

export function LightweightChart({
  mode,
  height = 240,
  areaData = [],
  multiSeries = [],
  ohlcData = [],
}: LightweightChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9CA3AF',
      },
      grid: {
        vertLines: { color: '#1F2633' },
        horzLines: { color: '#1F2633' },
      },
      width: el.clientWidth,
      height,
      rightPriceScale: {
        borderColor: '#1F2633',
      },
      timeScale: {
        borderColor: '#1F2633',
        timeVisible: true,
      },
    });

    if (mode === 'area' && areaData.length > 0) {
      const series = chart.addSeries(AreaSeries, {
        lineColor: '#10B981',
        topColor: 'rgba(16, 185, 129, 0.35)',
        bottomColor: 'rgba(16, 185, 129, 0.0)',
        lineWidth: 2,
      });
      series.setData(areaData);
    } else if (mode === 'multi-line' && multiSeries.length > 0) {
      for (const s of multiSeries) {
        if (s.data.length === 0) continue;
        const line = chart.addSeries(LineSeries, {
          color: s.color,
          lineWidth: 2,
          title: s.label.toUpperCase(),
        });
        line.setData(s.data);
      }
    } else if (mode === 'candlestick' && ohlcData.length > 0) {
      const candles = chart.addSeries(CandlestickSeries, {
        upColor: '#10B981',
        downColor: '#EF4444',
        borderVisible: false,
        wickUpColor: '#10B981',
        wickDownColor: '#EF4444',
      });
      candles.setData(ohlcData);
    }

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [mode, height, areaData, multiSeries, ohlcData]);

  return <div ref={containerRef} className="w-full" style={{ height }} />;
}
