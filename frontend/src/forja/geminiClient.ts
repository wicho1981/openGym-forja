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

const STALE_MODELS = new Set(['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro']);

export function normalizeGeminiModel(model: string | undefined, tier: 'coach' | 'fast' = 'coach'): string {
  const clean = (model ?? '').trim();
  if (!clean || STALE_MODELS.has(clean)) {
    return tier === 'fast' ? 'gemini-3.5-flash-lite' : 'gemini-3.8-flash';
  }
  return clean;
}

export function hasGeminiKey(settings: ForjaAiSettings): boolean {
  return Boolean(settings.geminiApiKey && settings.geminiApiKey.trim().length >= 10);
}

/**
 * Ensures Gemini `contents` always:
 * 1. Starts with a `user` turn (never a leading `model` welcome message)
 * 2. Strictly alternates `user` / `model` (merges adjacent same-role turns)
 * 3. Ends with the current `user` turn (never duplicates the last user message)
 */
export function buildSanitizedGeminiContents(input: MultimodalInput): Array<{
  role: 'user' | 'model';
  parts: Array<Record<string, unknown>>;
}> {
  const rawTurns: Array<{ role: 'user' | 'model'; text: string }> = [];
  for (const turn of (input.history ?? []).slice(-10)) {
    const txt = (turn.text ?? '').trim();
    if (!txt) continue;
    // Skip transient error banners so Gemini never echoes them back
    if (turn.role === 'assistant' && txt.startsWith('No pude conectar con Gemini')) continue;
    const role: 'user' | 'model' = turn.role === 'assistant' ? 'model' : 'user';
    rawTurns.push({ role, text: txt.slice(0, 1800) });
  }

  // Drop leading model turns (e.g. initial welcome message)
  while (rawTurns.length > 0 && rawTurns[0]!.role === 'model') {
    rawTurns.shift();
  }

  // Drop trailing user turn if it duplicates the current userText
  const trimmedCurrent = (input.userText ?? '').trim();
  if (
    rawTurns.length > 0 &&
    rawTurns[rawTurns.length - 1]!.role === 'user' &&
    rawTurns[rawTurns.length - 1]!.text === trimmedCurrent
  ) {
    rawTurns.pop();
  }

  // Merge adjacent turns with the same role
  const merged: Array<{ role: 'user' | 'model'; parts: Array<Record<string, unknown>> }> = [];
  for (const t of rawTurns) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === t.role) {
      prev.parts.push({ text: t.text });
    } else {
      merged.push({ role: t.role, parts: [{ text: t.text }] });
    }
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
  currentParts.push({ text: trimmedCurrent || 'Ayúdame con mi plan de hoy.' });

  const last = merged[merged.length - 1];
  if (last && last.role === 'user') {
    // Ensure strict alternation if history ended in user
    merged.push({ role: 'model', parts: [{ text: 'Entendido.' }] });
  }
  merged.push({ role: 'user', parts: currentParts });
  return merged;
}

async function postJsonReliable(
  url: string,
  body: Record<string, unknown>,
  timeoutMs = 28000
): Promise<{ ok: boolean; status: number; text: string; json: unknown }> {
  // Prefer Capacitor's native HTTP stack inside the Android APK to bypass WebView fetch drops
  try {
    const cap = (globalThis as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: {
          CapacitorHttp?: {
            post: (opts: {
              url: string;
              headers: Record<string, string>;
              data: unknown;
              connectTimeout?: number;
              readTimeout?: number;
            }) => Promise<{ status: number; data: unknown }>;
          };
        };
      };
    }).Capacitor;
    const nativeHttp = cap?.isNativePlatform?.() ? cap.Plugins?.CapacitorHttp : undefined;
    if (nativeHttp?.post) {
      const res = await nativeHttp.post({
        url,
        headers: { 'Content-Type': 'application/json' },
        data: body,
        connectTimeout: 15000,
        readTimeout: timeoutMs,
      });
      const status = Number(res.status) || 0;
      const text = typeof res.data === 'string' ? res.data : JSON.stringify(res.data ?? {});
      const json = typeof res.data === 'string' ? safeJson(res.data) : res.data;
      return { ok: status >= 200 && status < 300, status, text, json };
    }
  } catch {
    // Fall through to standard fetch
  }

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      ...(ctrl ? { signal: ctrl.signal } : {}),
    });
    const text = await res.text().catch(() => '');
    return { ok: res.ok, status: res.status, text, json: safeJson(text) };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function generateGeminiContent(
  settings: ForjaAiSettings,
  input: MultimodalInput
): Promise<AiResponse> {
  const apiKey = settings.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error('Pega tu Gemini API Key gratuita en Mi Cerebro → Clave IA para activar Gemini.');
  }

  const tier = input.tier ?? 'coach';
  const primary = normalizeGeminiModel(tier === 'fast' ? settings.fastModel : settings.coachModel, tier);
  const fallbacks =
    tier === 'fast'
      ? [primary, 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-flash']
      : [primary, 'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  const uniqueModels = Array.from(new Set(fallbacks.filter(Boolean)));
  const contents = buildSanitizedGeminiContents(input);

  let lastError = 'No se pudo conectar con Gemini. Revisa tu conexión e intenta de nuevo.';

  for (const model of uniqueModels) {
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

    // Up to 2 attempts per model for transient mobile network hiccups
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await postJsonReliable(url, body);

        if (!res.ok) {
          lastError = `Gemini (${model}) HTTP ${res.status}: ${res.text.slice(0, 160)}`;
          if (res.status === 400 || res.status === 401 || res.status === 403) {
            if (res.text.includes('API_KEY_INVALID') || res.status === 401) {
              throw new Error('Tu Gemini API Key parece inválida. Revísala en Mi Cerebro.');
            }
          }
          if (res.status === 404 || res.status === 429 || res.status === 503) {
            break; // try next fallback model
          }
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 650));
            continue;
          }
          break;
        }

        const data = (res.json ?? {}) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text =
          data.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? '')
            .join('')
            .trim() ?? '';

        if (!text) {
          lastError = `Respuesta vacía de ${model}.`;
          break;
        }
        return { text, modelUsed: model };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('API Key parece inválida')) throw err;
        lastError = msg.includes('AbortError')
          ? 'La conexión con Gemini tardó demasiado. Intenta de nuevo.'
          : msg;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 700));
          continue;
        }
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
