import type { ForjaAiSettings } from './types.ts';

export interface MultimodalInput {
  systemInstruction: string;
  userText: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  image?: { base64: string; mimeType: string };
  audio?: { base64: string; mimeType: string };
  expectJson?: boolean;
  tier?: 'coach' | 'fast';
}

export interface AiResponse {
  text: string;
  modelUsed: string;
}

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export function hasGeminiKey(settings: ForjaAiSettings): boolean {
  return Boolean(settings.geminiApiKey && settings.geminiApiKey.trim().length >= 10);
}

export async function generateGeminiContent(
  settings: ForjaAiSettings,
  input: MultimodalInput
): Promise<AiResponse> {
  const apiKey = settings.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error('Pega tu Gemini API Key gratuita en Coach → Ajustes IA para activar la IA.');
  }

  const primary = input.tier === 'fast' ? settings.fastModel : settings.coachModel;
  const fallbacks =
    input.tier === 'fast'
      ? [primary, 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash']
      : [primary, 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  const uniqueModels = Array.from(new Set(fallbacks.filter(Boolean)));

  const contents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];
  for (const turn of (input.history ?? []).slice(-10)) {
    contents.push({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text }],
    });
  }

  const currentParts: Array<Record<string, unknown>> = [];
  if (input.image) {
    currentParts.push({
      inline_data: { mime_type: input.image.mimeType, data: input.image.base64 },
    });
  }
  if (input.audio) {
    currentParts.push({
      inline_data: { mime_type: input.audio.mimeType, data: input.audio.base64 },
    });
  }
  currentParts.push({ text: input.userText });
  contents.push({ role: 'user', parts: currentParts });

  let lastError = 'No se pudo conectar con Gemini.';

  for (const model of uniqueModels) {
    try {
      const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body: Record<string, unknown> = {
        system_instruction: { parts: [{ text: input.systemInstruction }] },
        contents,
        generationConfig: {
          temperature: input.expectJson ? 0.25 : 0.65,
          maxOutputTokens: input.expectJson ? 4096 : 2048,
          ...(input.expectJson ? { responseMimeType: 'application/json' } : {}),
        },
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        lastError = `Gemini (${model}) HTTP ${res.status}: ${errText.slice(0, 160)}`;
        if (res.status === 404 || res.status === 429 || res.status === 503) continue;
        throw new Error(lastError);
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim() ?? '';

      if (!text) {
        lastError = `Respuesta vacía de ${model}.`;
        continue;
      }
      return { text, modelUsed: model };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (
        lastError.includes('HTTP 400') ||
        lastError.includes('HTTP 401') ||
        lastError.includes('API_KEY_INVALID')
      ) {
        throw new Error('Tu Gemini API Key parece inválida o sin permisos. Revísala en Ajustes IA.');
      }
    }
  }

  throw new Error(lastError);
}

export function parseLooseJson<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}
