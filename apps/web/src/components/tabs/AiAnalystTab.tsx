'use client';

import React from 'react';
import { Send } from 'lucide-react';
import { MarkdownMessage } from '@/components/MarkdownMessage';

export interface ChatMessageItem {
  role: 'user' | 'assistant';
  text: string;
  provider?: string;
}

interface AiAnalystTabProps {
  messages: ChatMessageItem[];
  chatInput: string;
  loading: boolean;
  onChangeInput: (value: string) => void;
  onSend: (promptText?: string) => void;
}

const SUGGESTED_PROMPTS = [
  'Which token in my wallet has the highest liquidity risk?',
  'What happens to my portfolio if SOL drops 20%?',
  'Summarize my sector exposure and long-tail risks.',
];

export function AiAnalystTab({
  messages,
  chatInput,
  loading,
  onChangeInput,
  onSend,
}: AiAnalystTabProps) {
  return (
    <section className="rounded-xl bg-surface border border-borderSubtle p-5 space-y-4">
      <div>
        <h2 className="text-base font-bold text-white">
          Ask AI Analyst (Data-Grounded)
        </h2>
        <p className="text-xs text-gray-400">
          Answers strictly based on your scanned Solana wallet and CoinGecko pool liquidity.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSend(prompt)}
            className="text-xs px-3 py-1.5 rounded-lg bg-bg border border-borderSubtle text-gray-300 hover:border-accent hover:text-accent transition"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-bg border border-borderSubtle p-4 min-h-[240px] max-h-[460px] overflow-y-auto space-y-3">
        {messages.length === 0 ? (
          <div className="text-xs text-gray-500 text-center py-12">
            Click a suggested prompt above or ask anything about the active wallet.
          </div>
        ) : (
          messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-lg p-3 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-accent/15 border border-accent/30 text-white ml-8 whitespace-pre-line'
                  : 'bg-surface border border-borderSubtle text-gray-200 mr-8'
              }`}
            >
              {m.role === 'user' ? m.text : <MarkdownMessage content={m.text} />}
              {m.provider && (
                <div className="text-[10px] text-gray-500 mt-1.5">
                  Provider: {m.provider} · Grounded with CoinGecko data
                </div>
              )}
            </div>
          ))
        )}
        {loading && <div className="text-xs text-gray-400">Analyzing...</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={chatInput}
          onChange={(e) => onChangeInput(e.target.value)}
          placeholder="Ask AI about your wallet risks, liquidity, or tokens..."
          className="flex-1 bg-bg border border-borderSubtle rounded-lg px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2.5 rounded-lg bg-accent hover:bg-accentSoft text-teal-950 font-semibold text-xs flex items-center gap-1.5"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Ask</span>
        </button>
      </form>
    </section>
  );
}
