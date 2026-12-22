import {
  enableRead,
  healthStatus,
  loadHealth,
  openHealthConnect,
  readHealth,
} from '../lib/health-sync.js';
import { useStore } from '../store/useStore.js';
import type { MemoryItem, WeightSample } from './types.ts';

type EnableReadFn = (
  kind: string,
  getState: () => unknown,
  opts?: { apply?: ((fn: (s: unknown) => void) => void) | null }
) => Promise<{ ok?: boolean; reason?: string | null }>;

type ReadHealthFn = (
  getState: () => unknown,
  opts?: { force?: boolean; apply?: ((fn: (s: unknown) => void) => void) | null }
) => Promise<unknown>;

const enableReadTyped = enableRead as unknown as EnableReadFn;
const readHealthTyped = readHealth as unknown as ReadHealthFn;

export interface DailySensorSnapshot {
  date: string;
  weightKg: number | null;
  weightDeltaWeekKg: number | null;
  bodyFatPct: number | null;
  sleepHours: number | null;
  restingHr: number | null;
  hrvMs: number | null;
  steps: number | null;
  source: {
    weight: 'health_connect' | 'manual' | 'none';
    vitals: 'health_connect' | 'manual' | 'none';
  };
  healthConnect: {
    available: boolean;
    platform: string | null;
    readWeight: boolean;
    readBody: boolean;
    readVitals: boolean;
  };
}

export interface ManualDailyCheckin {
  date: string;
  sleepHours?: number;
  steps?: number;
  energy?: 'baja' | 'normal' | 'alta';
  soreness?: string;
}

export interface ReadinessResult {
  score: number; // 0-100
  band: 'verde' | 'amarillo' | 'naranja';
  headline: string;
  reason: string;
  suggestedIntensity: 'progresar' | 'mantener' | 'suave';
}

interface HealthFileShape {
  readWeight?: boolean;
  readBody?: boolean;
  readVitals?: boolean;
  body?: { fat?: Array<{ d?: string; v?: number }> };
  vitals?: {
    days?: Record<string, { sleepMin?: number; rhr?: number; hrv?: number; steps?: number }>;
  };
}

export async function readLiveSensors(params: {
  fallbackWeightKg: number;
  weights: WeightSample[];
  manualCheckin: ManualDailyCheckin | null;
  todayIso?: string;
}): Promise<DailySensorSnapshot> {
  const today = params.todayIso ?? new Date().toISOString().slice(0, 10);
  const [st, hRaw] = await Promise.all([
    healthStatus().catch(() => ({ status: 'unsupported', granted: false, platform: null })),
    loadHealth().catch(() => null),
  ]);
  const h = (hRaw ?? {}) as HealthFileShape;
  const daysMap = h.vitals?.days ?? {};

  // Look at today first, else yesterday for sleep/rhr/hrv if watch synced late
  const yDate = new Date(`${today}T12:00:00Z`);
  yDate.setUTCDate(yDate.getUTCDate() - 1);
  const yesterday = yDate.toISOString().slice(0, 10);
  const todayV = daysMap[today];
  const prevV = daysMap[yesterday];

  const hcSleepMin = todayV?.sleepMin ?? prevV?.sleepMin ?? null;
  const hcSteps = todayV?.steps ?? prevV?.steps ?? null;
  const hcRhr = todayV?.rhr ?? prevV?.rhr ?? null;
  const hcHrv = todayV?.hrv ?? prevV?.hrv ?? null;

  const manualToday = params.manualCheckin?.date === today ? params.manualCheckin : null;

  const sleepHours =
    typeof hcSleepMin === 'number' && hcSleepMin > 0
      ? Number((hcSleepMin / 60).toFixed(1))
      : typeof manualToday?.sleepHours === 'number'
        ? manualToday.sleepHours
        : null;

  const steps =
    typeof hcSteps === 'number' && hcSteps >= 0
      ? Math.round(hcSteps)
      : typeof manualToday?.steps === 'number'
        ? Math.round(manualToday.steps)
        : null;

  const sortedW = [...params.weights].sort((a, b) => a.date.localeCompare(b.date));
  const latestW = sortedW.length > 0 ? sortedW[sortedW.length - 1]!.weightKg : params.fallbackWeightKg;
  let weightDeltaWeekKg: number | null = null;
  if (sortedW.length >= 2) {
    let ema = sortedW[0]!.weightKg;
    const trend: number[] = [ema];
    for (let i = 1; i < sortedW.length; i++) {
      ema = 0.28 * sortedW[i]!.weightKg + 0.72 * ema;
      trend.push(ema);
    }
    const first = trend[Math.max(0, trend.length - 7)]!;
    const last = trend[trend.length - 1]!;
    weightDeltaWeekKg = Number((last - first).toFixed(1));
  }

  const fatArr = Array.isArray(h.body?.fat) ? h.body!.fat : [];
  const latestFat = fatArr.length > 0 ? Number(fatArr[fatArr.length - 1]?.v) : NaN;

  return {
    date: today,
    weightKg: latestW > 20 ? latestW : null,
    weightDeltaWeekKg,
    bodyFatPct: Number.isFinite(latestFat) && latestFat > 3 && latestFat < 70 ? Number(latestFat.toFixed(1)) : null,
    sleepHours,
    restingHr: typeof hcRhr === 'number' ? Math.round(hcRhr) : null,
    hrvMs: typeof hcHrv === 'number' ? Math.round(hcHrv) : null,
    steps,
    source: {
      weight: h.readWeight ? 'health_connect' : latestW > 20 ? 'manual' : 'none',
      vitals:
        hcSleepMin != null || hcSteps != null || hcRhr != null
          ? 'health_connect'
          : manualToday?.sleepHours != null || manualToday?.steps != null
            ? 'manual'
            : 'none',
    },
    healthConnect: {
      available: st.status === 'available',
      platform: st.platform ?? null,
      readWeight: Boolean(h.readWeight),
      readBody: Boolean(h.readBody),
      readVitals: Boolean(h.readVitals),
    },
  };
}

export async function connectAllAndroidSensors(): Promise<{
  ok: boolean;
  message: string;
}> {
  const st = await healthStatus().catch(() => ({ status: 'unsupported', platform: null }));
  if (st.status !== 'available') {
    return {
      ok: false,
      message:
        st.status === 'missing' || st.status === 'update'
          ? 'Instala o actualiza Health Connect desde Google Play para leer tu báscula y reloj.'
          : 'La lectura automática de báscula y reloj funciona dentro del APK Android con Health Connect.',
    };
  }

  const getState = () => useStore.getState().S;
  const apply = (fn: (s: unknown) => void) => useStore.getState().update(fn);

  const rWeight = await enableReadTyped('weight', getState, { apply }).catch(() => ({ ok: false }));
  const rVitals = await enableReadTyped('vitals', getState, { apply }).catch(() => ({ ok: false }));
  const rBody = await enableReadTyped('body', getState, { apply }).catch(() => ({ ok: false }));

  if (rWeight.ok || rVitals.ok || rBody.ok) {
    await readHealthTyped(getState, { force: true, apply }).catch(() => {});
    return {
      ok: true,
      message: 'Sensores conectados (Báscula, Reloj y Pasos vía Health Connect).',
    };
  }

  return {
    ok: false,
    message: 'No se otorgaron permisos en Health Connect. Puedes abrir los ajustes y activarlos ahí.',
  };
}

export async function refreshAndroidSensors(): Promise<void> {
  const getState = () => useStore.getState().S;
  const apply = (fn: (s: unknown) => void) => useStore.getState().update(fn);
  await readHealthTyped(getState, { force: true, apply }).catch(() => {});
}

export async function openSensorSettings(): Promise<void> {
  await openHealthConnect().catch(() => {});
}

export function computeReadiness(params: {
  sensors: DailySensorSnapshot;
  manualCheckin: ManualDailyCheckin | null;
  recentWorkoutDaysAgo: number | null;
  workoutsLast7Days: number;
  activeMemories: MemoryItem[];
}): ReadinessResult {
  let score = 78;
  const notes: string[] = [];
  const { sensors, manualCheckin, recentWorkoutDaysAgo, workoutsLast7Days, activeMemories } = params;

  if (sensors.sleepHours !== null) {
    if (sensors.sleepHours >= 7.2) {
      score += 10;
      notes.push(`buen sueño (${sensors.sleepHours}h)`);
    } else if (sensors.sleepHours >= 6.0) {
      score += 2;
      notes.push(`sueño normal (${sensors.sleepHours}h)`);
    } else {
      score -= 18;
      notes.push(`dormiste poco (${sensors.sleepHours}h)`);
    }
  }

  if (manualCheckin?.date === sensors.date) {
    if (manualCheckin.energy === 'alta') {
      score += 8;
      notes.push('energía alta');
    } else if (manualCheckin.energy === 'baja') {
      score -= 16;
      notes.push('energía baja hoy');
    }
  }

  if (recentWorkoutDaysAgo === 0) {
    score -= 10;
    notes.push('ya entrenaste hoy');
  } else if (recentWorkoutDaysAgo === 1 && workoutsLast7Days >= 3) {
    score -= 8;
    notes.push('carga acumulada reciente');
  } else if (recentWorkoutDaysAgo !== null && recentWorkoutDaysAgo >= 2) {
    score += 6;
    notes.push('músculos recuperados');
  }

  const injuries = activeMemories.filter((m) => m.category === 'lesion_molestia');
  if (injuries.length > 0) {
    score -= 8;
    notes.push(`cuidando: ${injuries[0]!.content.slice(0, 38)}`);
  }

  if (sensors.steps !== null && sensors.steps >= 8000) {
    score += 4;
  }

  score = Math.max(25, Math.min(98, Math.round(score)));

  if (score >= 76) {
    return {
      score,
      band: 'verde',
      headline: 'Listo para progresar',
      reason: notes.length > 0 ? `Base hoy: ${notes.join(' · ')}.` : 'Buen balance para entrenar fuerte con técnica limpia.',
      suggestedIntensity: 'progresar',
    };
  }
  if (score >= 56) {
    return {
      score,
      band: 'amarillo',
      headline: 'Ritmo controlado hoy',
      reason: notes.length > 0 ? `Base hoy: ${notes.join(' · ')}.` : 'Mantén buena técnica y peso cómodo sin forzar.',
      suggestedIntensity: 'mantener',
    };
  }
  return {
    score,
    band: 'naranja',
    headline: 'Prioriza recuperación suave',
    reason: notes.length > 0 ? `Base hoy: ${notes.join(' · ')}.` : 'Sesión corta y amigable con tus articulaciones.',
    suggestedIntensity: 'suave',
  };
}
