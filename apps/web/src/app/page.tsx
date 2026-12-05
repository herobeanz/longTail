'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Time } from 'lightweight-charts';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  Compass,
  LayoutDashboard,
  RefreshCw,
  Search,
  Share2,
} from 'lucide-react';
import {
  CompareResponse,
  MarketBriefingResponse,
  PortfolioAnalysisResponse,
  PortfolioAssetItem,
  ShareSnapshot,
  TrendingPoolItem,
  XThreadResponse,
} from '@/lib/types';
import { TokenPoolDrawer } from '@/components/TokenPoolDrawer';
import { ShareModal } from '@/components/ShareModal';
import { OverviewTab } from '@/components/tabs/OverviewTab';
import { ExplorerTab } from '@/components/tabs/ExplorerTab';
import { CompareOption, CompareTab } from '@/components/tabs/CompareTab';
import { AiAnalystTab, ChatMessageItem } from '@/components/tabs/AiAnalystTab';

type NavTab = 'overview' | 'explorer' | 'compare' | 'ai';

const COMPARE_OPTIONS: CompareOption[] = [
  { id: 'solana', label: 'SOL', color: '#10B981' },
  { id: 'bitcoin', label: 'BTC', color: '#F59E0B' },
  { id: 'ethereum', label: 'ETH', color: '#3B82F6' },
  { id: 'jupiter-exchange-solana', label: 'JUP', color: '#EC4899' },
  { id: 'bonk', label: 'BONK', color: '#8B5CF6' },
];

export default function HomePage() {
  const { publicKey } = useWallet();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [walletInput, setWalletInput] = useState('demo');
  const [activeWallet, setActiveWallet] = useState('demo');

  const [portfolio, setPortfolio] = useState<PortfolioAnalysisResponse | null>(
    null,
  );
  const [briefing, setBriefing] = useState<MarketBriefingResponse | null>(null);
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);
  const [loadingBriefing, setLoadingBriefing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<PortfolioAssetItem | null>(
    null,
  );

  // Compare tab state
  const [compareIds, setCompareIds] = useState<string[]>([
    'solana',
    'bitcoin',
    'bonk',
  ]);
  const [compareDays, setCompareDays] = useState(30);
  const [compareData, setCompareData] = useState<CompareResponse | null>(null);
  const [loadingCompare, setLoadingCompare] = useState(false);

  // Explorer tab state
  const [trendingPools, setTrendingPools] = useState<TrendingPoolItem[]>([]);
  const [loadingExplorer, setLoadingExplorer] = useState(false);

  // AI Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);

  // Share Modal state
  const [shareOpen, setShareOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [snapshot, setSnapshot] = useState<ShareSnapshot | null>(null);
  const [xThread, setXThread] = useState<XThreadResponse | null>(null);

  // Live refresh & Auto-refresh state
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const loadWalletIntelligence = useCallback(
    async (targetWallet: string, forceRefresh = false) => {
      setLoadingPortfolio(true);
      setLoadingBriefing(true);
      setErrorMsg(null);
      const q = forceRefresh ? '?refresh=true' : '';

      try {
        const res = await fetch(
          `${apiUrl}/api/portfolio/${encodeURIComponent(targetWallet)}${q}`,
        );
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || `HTTP ${res.status}`);
        }
        const data = (await res.json()) as PortfolioAnalysisResponse;
        setPortfolio(data);
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to analyze wallet',
        );
        setPortfolio(null);
      } finally {
        setLoadingPortfolio(false);
      }

      try {
        const bRes = await fetch(
          `${apiUrl}/api/ai-insights/briefing/${encodeURIComponent(targetWallet)}${q}`,
        );
        if (bRes.ok) {
          setBriefing((await bRes.json()) as MarketBriefingResponse);
        }
      } catch {
        // non-blocking
      } finally {
        setLoadingBriefing(false);
      }
    },
    [apiUrl],
  );

  const loadCompareData = useCallback(
    async (forceRefresh = false) => {
      if (compareIds.length < 2) return;
      setLoadingCompare(true);
      const q = forceRefresh ? '&refresh=true' : '';
      try {
        const r = await fetch(
          `${apiUrl}/api/analytics/compare?ids=${encodeURIComponent(compareIds.join(','))}&days=${compareDays}${q}`,
        );
        setCompareData((await r.json()) as CompareResponse);
      } catch {
        setCompareData(null);
      } finally {
        setLoadingCompare(false);
      }
    },
    [apiUrl, compareIds, compareDays],
  );

  const loadTrendingPools = useCallback(
    async (forceRefresh = false) => {
      setLoadingExplorer(true);
      const q = forceRefresh ? '?refresh=true' : '';
      try {
        const r = await fetch(`${apiUrl}/api/analytics/trending-solana${q}`);
        const d = (await r.json()) as { pools?: TrendingPoolItem[] };
        setTrendingPools(d.pools ?? []);
      } catch {
        setTrendingPools([]);
      } finally {
        setLoadingExplorer(false);
      }
    },
    [apiUrl],
  );

  const handleGlobalRefresh = useCallback(() => {
    loadWalletIntelligence(activeWallet, true);
    loadCompareData(true);
    if (activeTab === 'explorer' || trendingPools.length > 0) {
      loadTrendingPools(true);
    }
  }, [
    activeTab,
    activeWallet,
    loadCompareData,
    loadTrendingPools,
    loadWalletIntelligence,
    trendingPools.length,
  ]);

  useEffect(() => {
    if (publicKey) {
      const addr = publicKey.toBase58();
      setWalletInput(addr);
      setActiveWallet(addr);
      loadWalletIntelligence(addr);
    }
  }, [publicKey, loadWalletIntelligence]);

  useEffect(() => {
    loadWalletIntelligence('demo');
  }, [loadWalletIntelligence]);

  useEffect(() => {
    loadCompareData(false);
  }, [loadCompareData]);

  useEffect(() => {
    if (activeTab !== 'explorer' || trendingPools.length > 0) return;
    loadTrendingPools(false);
  }, [activeTab, loadTrendingPools, trendingPools.length]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      handleGlobalRefresh();
    }, 60_000);
    return () => clearInterval(timer);
  }, [autoRefresh, handleGlobalRefresh]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = walletInput.trim();
    if (!trimmed) return;
    setActiveWallet(trimmed);
    loadWalletIntelligence(trimmed);
  };

  const handleRefreshBriefing = async () => {
    setLoadingBriefing(true);
    try {
      const res = await fetch(
        `${apiUrl}/api/ai-insights/briefing/${encodeURIComponent(activeWallet)}?refresh=true`,
      );
      if (res.ok) {
        setBriefing((await res.json()) as MarketBriefingResponse);
      }
    } finally {
      setLoadingBriefing(false);
    }
  };

  const handleOpenShare = async () => {
    setShareOpen(true);
    setShareLoading(true);
    try {
      const [snapRes, threadRes] = await Promise.all([
        fetch(`${apiUrl}/api/share/snapshot`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ wallet: activeWallet }),
        }),
        fetch(
          `${apiUrl}/api/ai-insights/thread/${encodeURIComponent(activeWallet)}`,
        ),
      ]);
      if (snapRes.ok) setSnapshot((await snapRes.json()) as ShareSnapshot);
      if (threadRes.ok) setXThread((await threadRes.json()) as XThreadResponse);
    } finally {
      setShareLoading(false);
    }
  };

  const handleSendChat = async (promptText?: string) => {
    const q = (promptText ?? chatInput).trim();
    if (!q) return;
    if (!promptText) setChatInput('');
    setChatMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoadingChat(true);
    try {
      const res = await fetch(`${apiUrl}/api/ai-insights/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallet: activeWallet, question: q }),
      });
      const data = (await res.json()) as { answer?: string; provider?: string };
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer || 'No response available.',
          provider: data.provider,
        },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Error contacting AI Analyst API.' },
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  const solAreaSeries = useMemo(() => {
    const solAsset = compareData?.assets.find((a) => a.id === 'solana');
    if (!solAsset) return [];
    const seen = new Set<number>();
    return solAsset.series
      .map((pt) => ({
        time: Math.floor(pt.timestamp / 1000) as Time,
        value: pt.priceUsd,
      }))
      .filter((pt) => {
        const t = pt.time as number;
        if (seen.has(t)) return false;
        seen.add(t);
        return true;
      })
      .sort((a, b) => (a.time as number) - (b.time as number));
  }, [compareData]);

  const compareSeries = useMemo(() => {
    if (!compareData) return [];
    return compareData.assets.map((asset) => {
      const opt = COMPARE_OPTIONS.find((o) => o.id === asset.id);
      const seen = new Set<number>();
      const data = asset.series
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
        .sort((a, b) => (a.time as number) - (b.time as number));

      return {
        label: opt?.label || asset.id,
        color: opt?.color || '#10B981',
        data,
      };
    });
  }, [compareData]);

  const toggleCompareId = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.length > 2
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id],
    );
  };

  return (
    <div className="min-h-screen flex bg-bg text-gray-100">
      {/* Left Sidebar */}
      <aside className="hidden lg:flex w-60 flex-col border-r border-borderSubtle bg-surface/60 p-4 justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="h-9 w-9 rounded-lg bg-accent/15 border border-accent/40 flex items-center justify-center text-accent">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">
                Crypto Intelligence
              </div>
              <div className="text-[11px] text-gray-400">
                Solana Risk Sentinel
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {(
              [
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'explorer', label: 'Long-Tail Explorer', icon: Compass },
                { id: 'compare', label: 'Compare Assets', icon: BarChart3 },
                { id: 'ai', label: 'AI Analyst', icon: Bot },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition ${
                    active
                      ? 'bg-accent/15 text-accent border border-accent/30'
                      : 'text-gray-400 hover:text-white hover:bg-bg/60'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="rounded-xl bg-bg border border-borderSubtle p-3 text-[11px] text-gray-400 space-y-1">
          <div className="font-semibold text-gray-200">Long Tail Hackathon</div>
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline block"
          >
            Data powered by CoinGecko API
          </a>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="border-b border-borderSubtle bg-surface/70 backdrop-blur px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 min-w-[240px] max-w-xl flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={walletInput}
                onChange={(e) => setWalletInput(e.target.value)}
                placeholder="Paste Solana address or 'demo'..."
                className="w-full bg-bg border border-borderSubtle rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-accent"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-accent hover:bg-accentSoft text-teal-950 font-semibold text-xs transition shrink-0"
            >
              Analyze
            </button>
            <button
              type="button"
              onClick={() => {
                setWalletInput('demo');
                setActiveWallet('demo');
                loadWalletIntelligence('demo');
              }}
              className="px-3 py-2 rounded-lg bg-bg border border-borderSubtle text-xs text-gray-300 hover:border-accent shrink-0"
            >
              Demo
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {lastUpdated && (
              <span className="hidden xl:inline text-[11px] text-gray-400 px-2">
                Updated {lastUpdated}
              </span>
            )}
            <button
              type="button"
              onClick={handleGlobalRefresh}
              disabled={loadingPortfolio}
              title="Force refresh live market data from CoinGecko"
              className="px-3 py-2 rounded-lg bg-bg border border-borderSubtle text-xs text-gray-200 hover:border-accent hover:text-accent flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingPortfolio ? 'animate-spin text-accent' : ''}`}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              title="Toggle 60-second auto refresh"
              className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition ${
                autoRefresh
                  ? 'bg-accent/15 border-accent text-accent'
                  : 'bg-bg border-borderSubtle text-gray-400 hover:text-white'
              }`}
            >
              Auto 60s
            </button>
            <button
              type="button"
              onClick={handleOpenShare}
              className="px-3.5 py-2 rounded-lg bg-bg border border-accent/40 text-accent hover:bg-accent/10 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share / Export</span>
            </button>
            <WalletMultiButton />
          </div>
        </header>

        {/* Mobile Nav */}
        <div className="flex lg:hidden border-b border-borderSubtle bg-surface/40 px-4 py-2 gap-2 overflow-x-auto text-xs">
          {(
            [
              ['overview', 'Overview'],
              ['explorer', 'Long-Tail Explorer'],
              ['compare', 'Compare'],
              ['ai', 'AI Analyst'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 rounded-lg shrink-0 ${
                activeTab === id
                  ? 'bg-accent text-teal-950 font-semibold'
                  : 'bg-bg text-gray-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {errorMsg && (
            <div className="rounded-xl bg-danger/10 border border-danger/30 px-4 py-3 text-xs text-danger flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewTab
              portfolio={portfolio}
              briefing={briefing}
              loadingPortfolio={loadingPortfolio}
              loadingBriefing={loadingBriefing}
              solAreaSeries={solAreaSeries}
              onSelectAsset={setSelectedAsset}
              onRefreshBriefing={handleRefreshBriefing}
            />
          )}

          {activeTab === 'explorer' && (
            <ExplorerTab
              pools={trendingPools}
              loading={loadingExplorer}
              onRefresh={() => loadTrendingPools(true)}
            />
          )}

          {activeTab === 'compare' && (
            <CompareTab
              options={COMPARE_OPTIONS}
              compareIds={compareIds}
              compareDays={compareDays}
              compareData={compareData}
              compareSeries={compareSeries}
              loading={loadingCompare}
              onToggleId={toggleCompareId}
              onChangeDays={setCompareDays}
              onRefresh={() => loadCompareData(true)}
            />
          )}

          {activeTab === 'ai' && (
            <AiAnalystTab
              messages={chatMessages}
              chatInput={chatInput}
              loading={loadingChat}
              onChangeInput={setChatInput}
              onSend={handleSendChat}
            />
          )}
        </main>

        {/* Footer Attribution */}
        <footer className="border-t border-borderSubtle bg-surface/40 px-6 py-3 text-xs text-gray-400 flex flex-wrap items-center justify-between gap-2">
          <span>Crypto Intelligence · Solana Long-Tail Analytics</span>
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            Data powered by CoinGecko API
          </a>
        </footer>
      </div>

      <TokenPoolDrawer
        asset={selectedAsset}
        apiUrl={apiUrl}
        onClose={() => setSelectedAsset(null)}
      />

      <ShareModal
        open={shareOpen}
        snapshot={snapshot}
        thread={xThread}
        loading={shareLoading}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
