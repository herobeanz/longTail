'use client';

import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { ShareSnapshot, XThreadResponse } from '@/lib/types';

interface ShareModalProps {
  open: boolean;
  snapshot: ShareSnapshot | null;
  thread: XThreadResponse | null;
  loading: boolean;
  onClose: () => void;
}

export function ShareModal({
  open,
  snapshot,
  thread,
  loading,
  onClose,
}: ShareModalProps) {
  const [tab, setTab] = useState<'card' | 'thread' | 'embed'>('card');
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  if (!open) return null;

  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    const dataUrl = await toPng(cardRef.current, { pixelRatio: 2 });
    const link = document.createElement('a');
    link.download = `crypto-intelligence-${snapshot?.id || 'card'}.png`;
    link.href = dataUrl;
    link.click();
  };

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const embedUrl = `${origin}/embed/solana/${snapshot?.id || 'demo'}`;
  const iframeCode = `<iframe src="${embedUrl}" width="100%" height="420" frameborder="0" style="border-radius:12px;"></iframe>`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-surface border border-borderSubtle p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-accent" />
            <h2 className="text-base font-bold text-white">
              Share &amp; Export Intelligence
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-bg border border-borderSubtle text-gray-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-borderSubtle pb-3 text-xs">
          {(['card', 'thread', 'embed'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                tab === t
                  ? 'bg-accent text-teal-950 font-semibold'
                  : 'bg-bg text-gray-300 hover:text-white'
              }`}
            >
              {t === 'card'
                ? 'Insight Card (PNG)'
                : t === 'thread'
                  ? 'X Thread Generator'
                  : 'Embeddable Chart'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-gray-400">
            Generating shareable intelligence snapshot...
          </div>
        ) : tab === 'card' && snapshot ? (
          <div className="space-y-4">
            <div
              ref={cardRef}
              className="rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#0B0E14] to-[#064E3B]/40 border border-accent/30 p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wider text-accent font-semibold">
                    Crypto Intelligence · Solana
                  </div>
                  <div className="text-xs text-gray-400 font-mono mt-0.5">
                    {snapshot.wallet.length > 28
                      ? `${snapshot.wallet.slice(0, 8)}...${snapshot.wallet.slice(-6)}`
                      : snapshot.wallet}
                  </div>
                </div>
                <div className="px-3 py-1 rounded-full text-xs font-bold bg-bg border border-borderSubtle text-white">
                  Risk Score: {snapshot.cardData.riskScore}/100 ({snapshot.cardData.riskLevel})
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-surface/90 border border-borderSubtle p-3.5">
                  <div className="text-xs text-gray-400">Portfolio Value</div>
                  <div className="text-xl font-bold text-white mt-1">
                    ${snapshot.cardData.portfolioValueUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div className="rounded-xl bg-surface/90 border border-borderSubtle p-3.5">
                  <div className="text-xs text-gray-400">Top Holding</div>
                  <div className="text-xl font-bold text-accent mt-1">
                    {snapshot.cardData.topHoldingSymbol} ({snapshot.cardData.topHoldingAllocationPct}%)
                  </div>
                </div>
                <div className="rounded-xl bg-surface/90 border border-borderSubtle p-3.5">
                  <div className="text-xs text-gray-400">Liquidity Alerts</div>
                  <div className="text-xl font-bold text-amber-400 mt-1">
                    {snapshot.cardData.liquidityWarningsCount} Warning(s)
                  </div>
                </div>
              </div>

              <p className="text-xs text-gray-200 leading-relaxed bg-surface/60 rounded-lg p-3 border border-borderSubtle">
                {snapshot.cardData.headline}
              </p>

              <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
                <span>Long-Tail Tokens Detected: {snapshot.cardData.longTailTokensCount}</span>
                <span className="text-accent font-medium">
                  Data powered by CoinGecko API
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="w-full py-2.5 rounded-lg bg-accent hover:bg-accentSoft text-teal-950 font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              <Download className="h-4 w-4" />
              <span>Download Insight Card (.PNG)</span>
            </button>
          </div>
        ) : tab === 'thread' && thread ? (
          <div className="space-y-3">
            {thread.tweets.map((tweet, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-bg border border-borderSubtle p-3.5 text-xs text-gray-200 whitespace-pre-line leading-relaxed"
              >
                {tweet}
              </div>
            ))}
            <button
              type="button"
              onClick={() => copyText(thread.tweets.join('\n\n'))}
              className="w-full py-2.5 rounded-lg bg-accent hover:bg-accentSoft text-teal-950 font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copied Thread!' : 'Copy Full X Thread'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-xs text-gray-300">
              Embed this live Solana portfolio &amp; benchmark chart into Substack, Notion, or any blog:
            </div>
            <div className="rounded-lg bg-bg border border-borderSubtle p-3 font-mono text-xs text-accent break-all">
              {iframeCode}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => copyText(iframeCode)}
                className="flex-1 py-2.5 rounded-lg bg-accent hover:bg-accentSoft text-teal-950 font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied Iframe!' : 'Copy Embed Code'}</span>
              </button>
              <a
                href={embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-lg bg-bg border border-borderSubtle text-xs text-white hover:border-accent flex items-center"
              >
                Preview Embed
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
