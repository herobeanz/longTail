import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type ActiveAiProvider = 'gemini' | 'omniroute' | 'deterministic-fallback';

export interface AiCompletionResult {
  text: string;
  provider: ActiveAiProvider;
}

@Injectable()
export class AiProviderService {
  private readonly logger = new Logger(AiProviderService.name);
  private readonly provider: 'gemini' | 'omniroute';
  private readonly geminiKey: string;
  private readonly geminiModel: string;
  private readonly omnirouteUrl: string;
  private readonly omnirouteKey: string;
  private readonly omnirouteModel: string;

  constructor(private readonly configService: ConfigService) {
    const raw = (
      this.configService.get<string>('AI_PROVIDER') || 'gemini'
    ).toLowerCase();
    this.provider = raw === 'omniroute' ? 'omniroute' : 'gemini';

    this.geminiKey = this.configService.get<string>('GEMINI_API_KEY') || '';
    this.geminiModel =
      this.configService.get<string>('GEMINI_MODEL') || 'gemini-2.0-flash';

    this.omnirouteUrl = (
      this.configService.get<string>('OMNIROUTE_URL') ||
      'http://localhost:20128'
    ).replace(/\/+$/, '');
    this.omnirouteKey =
      this.configService.get<string>('OMNIROUTE_API_KEY') || '';
    this.omnirouteModel =
      this.configService.get<string>('OMNIROUTE_MODEL') || 'my-combo';
  }

  getConfiguredProvider(): 'gemini' | 'omniroute' {
    return this.provider;
  }

  async generateText(
    systemPrompt: string,
    userPrompt: string,
    jsonMode = false,
  ): Promise<AiCompletionResult | null> {
    if (this.provider === 'omniroute') {
      const omniRes = await this.callOmniroute(systemPrompt, userPrompt, jsonMode);
      if (omniRes) return omniRes;
      // Optional fallback to Gemini if configured
      if (this.hasValidGeminiKey()) {
        return this.callGemini(systemPrompt, userPrompt, jsonMode);
      }
      return null;
    }

    const geminiRes = await this.callGemini(systemPrompt, userPrompt, jsonMode);
    if (geminiRes) return geminiRes;
    if (this.hasValidOmnirouteKey()) {
      return this.callOmniroute(systemPrompt, userPrompt, jsonMode);
    }
    return null;
  }

  private hasValidGeminiKey(): boolean {
    return (
      Boolean(this.geminiKey) &&
      this.geminiKey !== 'your_gemini_api_key_here'
    );
  }

  private hasValidOmnirouteKey(): boolean {
    return (
      Boolean(this.omnirouteKey) &&
      this.omnirouteKey !== 'your_omniroute_api_key_here'
    );
  }

  private async callGemini(
    systemPrompt: string,
    userPrompt: string,
    jsonMode: boolean,
  ): Promise<AiCompletionResult | null> {
    if (!this.hasValidGeminiKey()) return null;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.geminiModel)}:generateContent?key=${encodeURIComponent(this.geminiKey)}`;
      const body: Record<string, unknown> = {
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        this.logger.warn(`Gemini error (${res.status}): ${errText.slice(0, 200)}`);
        return null;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) return null;

      return { text, provider: 'gemini' };
    } catch (err) {
      this.logger.warn(
        `Gemini call failed: ${err instanceof Error ? err.message : err}`,
      );
      return null;
    }
  }

  private async callOmniroute(
    systemPrompt: string,
    userPrompt: string,
    jsonMode: boolean,
  ): Promise<AiCompletionResult | null> {
    if (!this.hasValidOmnirouteKey()) return null;

    try {
      const body: Record<string, unknown> = {
        model: this.omnirouteModel,
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      const res = await fetch(`${this.omnirouteUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.omnirouteKey}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        this.logger.warn(
          `OmniRoute error (${res.status}): ${errText.slice(0, 200)}`,
        );
        return null;
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) return null;

      return { text, provider: 'omniroute' };
    } catch (err) {
      this.logger.warn(
        `OmniRoute call failed: ${err instanceof Error ? err.message : err}`,
      );
      return null;
    }
  }
}
