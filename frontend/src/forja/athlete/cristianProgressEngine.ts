import type { WeightSample } from '../types.ts';

export interface PostMealWalkEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  minutes: number;
  slot: 'almuerzo' | 'cena' | 'otro';
}

export interface ClinicalVitalsEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  systolic?: number; // mmHg
  diastolic?: number; // mmHg
  morningEnergy?: 'agotado' | 'regular' | 'bien';
  usedCpap?: boolean;
  note?: string;
}

export interface WorkoutLike {
  d?: string;
  name?: string;
  entries?: Array<{
    id?: string;
    sets?: Array<{ w?: number; r?: number; sec?: number; done?: boolean }>;
  }>;
}

export interface MachineMemorySummary {
  hasHistory: boolean;
  lastWeightKg: number | null;
  lastReps: number | null;
  lastSetsCount: number;
  suggestedWeightKg: number;
  shouldIncrease: boolean;
  incrementKg: number;
  lastLabel: string | null;
  pinNote: string;
}

const COMPOUND_MACHINE_IDS = new Set(['0739', '0577', '0198', '1350', '0861', '0599', '0585']);

/**
 * Inspects openGym workout history for a specific machine ID and computes:
 * - Last performed weight & reps
 * - Double-progression recommendation (+2.5 kg or +5 kg when all sets hit target reps)
 * - Saved SmartFit seat/pin adjustment note
 */
export function getMachineMemory(params: {
  exerciseId: string;
  defaultWeightKg: number;
  targetSets: number;
  targetReps: number;
  workouts: WorkoutLike[];
  machinePins: Record<string, string>;
}): MachineMemorySummary {
  const { exerciseId, defaultWeightKg, targetSets, targetReps, workouts, machinePins } = params;
  const pinNote = (machinePins[exerciseId] ?? '').trim();
  const incrementKg = COMPOUND_MACHINE_IDS.has(exerciseId) ? 5 : 2.5;

  const sorted = [...workouts]
    .filter((w) => typeof w?.d === 'string' && Array.isArray(w.entries))
    .sort((a, b) => String(b.d).localeCompare(String(a.d)));

  for (const w of sorted) {
    const entry = (w.entries ?? []).find((e) => e?.id === exerciseId && Array.isArray(e.sets) && e.sets.length > 0);
    if (!entry) continue;
    const validSets = (entry.sets ?? []).filter((s) => (s.r ?? 0) > 0);
    if (validSets.length === 0) continue;

    const topSet = validSets.reduce(
      (best, s) => ((s.w ?? 0) >= (best.w ?? 0) ? s : best),
      validSets[0]!
    );
    const lastW = Number(topSet.w ?? defaultWeightKg) || 0;
    const lastR = Number(topSet.r ?? targetReps) || targetReps;
    const allHitTarget =
      validSets.length >= Math.max(2, targetSets) &&
      validSets.every((s) => (s.r ?? 0) >= targetReps);
    const shouldIncrease = allHitTarget && lastW > 0;
    const suggestedWeightKg = shouldIncrease ? lastW + incrementKg : lastW || defaultWeightKg;

    return {
      hasHistory: true,
      lastWeightKg: lastW,
      lastReps: lastR,
      lastSetsCount: validSets.length,
      suggestedWeightKg,
      shouldIncrease,
      incrementKg,
      lastLabel: `${lastW}kg × ${lastR}`,
      pinNote,
    };
  }

  return {
    hasHistory: false,
    lastWeightKg: null,
    lastReps: null,
    lastSetsCount: 0,
    suggestedWeightKg: defaultWeightKg,
    shouldIncrease: false,
    incrementKg,
    lastLabel: null,
    pinNote,
  };
}

/**
 * Returns weekdays (1=Mon .. 5=Fri) that already have a logged workout during the current ISO week.
 */
export function getCompletedWeekdaysThisWeek(
  workouts: WorkoutLike[],
  todayIso = new Date().toISOString().slice(0, 10)
): Set<number> {
  const done = new Set<number>();
  const ref = new Date(`${todayIso}T12:00:00Z`);
  const dow = ref.getUTCDay(); // 0=Sun, 1=Mon..6=Sat
  const offsetToMon = dow === 0 ? 6 : dow - 1;
  const mondayMs = ref.getTime() - offsetToMon * 86_400_000;
  const sundayEndMs = mondayMs + 6 * 86_400_000;

  for (const w of workouts) {
    if (typeof w?.d !== 'string') continue;
    const ms = Date.parse(`${w.d}T12:00:00Z`);
    if (!Number.isFinite(ms) || ms < mondayMs || ms > sundayEndMs) continue;
    const d = new Date(ms).getUTCDay();
    if (d >= 1 && d <= 5) done.add(d);
  }
  return done;
}

export interface WeightTrendPoint {
  date: string;
  rawKg: number;
  avg7Kg: number;
}

export interface WeightTrendSummary {
  points: WeightTrendPoint[];
  latestRawKg: number;
  latestAvg7Kg: number;
  deltaAvgKg: number | null;
}

/**
 * Computes smoothed 7-day moving average weight trend so daily water/sodium fluctuations
 * never hide real fat loss.
 */
export function computeWeightTrend(
  samples: WeightSample[],
  fallbackWeightKg: number
): WeightTrendSummary {
  const byDate = new Map<string, number>();
  for (const s of samples) {
    if (typeof s?.date === 'string' && Number.isFinite(s.weightKg) && s.weightKg > 25) {
      byDate.set(s.date, s.weightKg);
    }
  }
  const sorted = Array.from(byDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-21);

  if (sorted.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    return {
      points: [{ date: today, rawKg: fallbackWeightKg, avg7Kg: fallbackWeightKg }],
      latestRawKg: fallbackWeightKg,
      latestAvg7Kg: fallbackWeightKg,
      deltaAvgKg: null,
    };
  }

  const points: WeightTrendPoint[] = sorted.map(([date, rawKg], idx) => {
    const curMs = Date.parse(`${date}T12:00:00Z`);
    const windowVals: number[] = [];
    for (let j = idx; j >= 0; j--) {
      const [d2, w2] = sorted[j]!;
      const ms2 = Date.parse(`${d2}T12:00:00Z`);
      if (curMs - ms2 <= 6 * 86_400_000) windowVals.push(w2);
      else break;
    }
    const avg =
      windowVals.reduce((sum, v) => sum + v, 0) / Math.max(1, windowVals.length);
    return {
      date,
      rawKg: Math.round(rawKg * 10) / 10,
      avg7Kg: Math.round(avg * 10) / 10,
    };
  });

  const latest = points[points.length - 1]!;
  const first = points[0]!;
  const deltaAvgKg =
    points.length >= 2 ? Math.round((latest.avg7Kg - first.avg7Kg) * 10) / 10 : null;

  return {
    points,
    latestRawKg: latest.rawKg,
    latestAvg7Kg: latest.avg7Kg,
    deltaAvgKg,
  };
}

export function classifyBloodPressure(
  systolic?: number,
  diastolic?: number
): { label: string; tone: 'green' | 'orange' | 'red' } | null {
  if (!systolic || !diastolic) return null;
  if (systolic >= 180 || diastolic >= 120) {
    return { label: 'Muy alta · Consultar médico', tone: 'red' };
  }
  if (systolic >= 140 || diastolic >= 90) {
    return { label: 'Hipertensión · Controlar', tone: 'red' };
  }
  if (systolic >= 130 || diastolic >= 80) {
    return { label: 'Elevada / Grado 1', tone: 'orange' };
  }
  return { label: 'En rango controlado', tone: 'green' };
}
