import type { ForjaProfile, MealEntry, MemoryItem } from '../types.ts';
import type { DailySensorSnapshot } from '../sensorEngine.ts';
import { CRISTIAN_WEEK_BRIEF } from './cristianProfile.ts';
import type { ClinicalVitalsEntry, PostMealWalkEntry } from './cristianProgressEngine.ts';

interface WorkoutLogLike {
  d?: string;
  name?: string;
  vol?: number;
  notes?: string;
  entries?: Array<{
    id?: string;
    sets?: Array<{ w?: number; r?: number; sec?: number; done?: boolean }>;
  }>;
}

/**
 * Generates a compact, high-signal weekly report Cristian can copy or share
 * directly into our chat so his Coach can analyze his real lifts, scale weight,
 * blood pressure, apnea fatigue, post-meal walks, and meals.
 */
export function buildCoachWeeklyReport(params: {
  profile: ForjaProfile;
  sensors: DailySensorSnapshot;
  workouts: WorkoutLogLike[];
  meals: MealEntry[];
  memories: MemoryItem[];
  postMealWalks?: PostMealWalkEntry[];
  clinicalLogs?: ClinicalVitalsEntry[];
}): string {
  const {
    profile,
    sensors,
    workouts,
    meals,
    memories,
    postMealWalks = [],
    clinicalLogs = [],
  } = params;
  const today = new Date().toISOString().slice(0, 10);
  const cutoff = Date.parse(`${today}T12:00:00Z`) - 7 * 86400000;

  const weekWorkouts = workouts.filter(
    (w) => typeof w.d === 'string' && Date.parse(`${w.d}T12:00:00Z`) >= cutoff
  );
  const weekWalks = postMealWalks.filter(
    (w) => Date.parse(`${w.date}T12:00:00Z`) >= cutoff
  );
  const weekClinical = clinicalLogs.filter(
    (c) => Date.parse(`${c.date}T12:00:00Z`) >= cutoff
  );

  const byDayMeals = new Map<string, { kcal: number; prot: number }>();
  for (const m of meals) {
    if (Date.parse(`${m.date}T12:00:00Z`) < cutoff) continue;
    const cur = byDayMeals.get(m.date) ?? { kcal: 0, prot: 0 };
    cur.kcal += m.kcal;
    cur.prot += m.proteinG;
    byDayMeals.set(m.date, cur);
  }
  const loggedDays = Array.from(byDayMeals.values());
  const avgKcal =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((a, d) => a + d.kcal, 0) / loggedDays.length)
      : null;
  const avgProt =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((a, d) => a + d.prot, 0) / loggedDays.length)
      : null;

  const bpEntries = weekClinical.filter((c) => c.systolic && c.diastolic);
  const avgSys =
    bpEntries.length > 0
      ? Math.round(bpEntries.reduce((a, c) => a + (c.systolic ?? 0), 0) / bpEntries.length)
      : null;
  const avgDia =
    bpEntries.length > 0
      ? Math.round(bpEntries.reduce((a, c) => a + (c.diastolic ?? 0), 0) / bpEntries.length)
      : null;
  const exhaustedDays = weekClinical.filter((c) => c.morningEnergy === 'agotado').length;
  const cpapDays = weekClinical.filter((c) => c.usedCpap).length;

  const lines: string[] = [
    `REPORTE SEMANAL PARA MI COACH — ${profile.name} (${today})`,
    `Plan actual: Semana ${CRISTIAN_WEEK_BRIEF.weekNumber}`,
    `Peso: ${sensors.weightKg ? `${sensors.weightKg.toFixed(1)} kg` : `${profile.currentWeightKg} kg`}${
      sensors.weightDeltaWeekKg != null
        ? ` (${sensors.weightDeltaWeekKg > 0 ? '+' : ''}${sensors.weightDeltaWeekKg} kg/sem)`
        : ''
    }${sensors.bodyFatPct != null ? ` · Grasa: ${sensors.bodyFatPct}%` : ''}`,
    `Sueño/Pasos: ${sensors.sleepHours != null ? `${sensors.sleepHours}h` : 'sin dato'} · Pasos hoy: ${
      sensors.steps != null ? sensors.steps : 'sin dato'
    }${sensors.restingHr != null ? ` · FC rep: ${sensors.restingHr} bpm` : ''}`,
    `Salud (7d): Presión ${avgSys && avgDia ? `prom ${avgSys}/${avgDia} mmHg (${bpEntries.length} tomas)` : 'sin tomas'} · Apnea agotado: ${exhaustedDays}d${cpapDays > 0 ? ` · CPAP: ${cpapDays}d` : ''} · Caminatas 10m post-comida: ${weekWalks.length}`,
    `Comida registrada (${loggedDays.length} días): ${
      avgKcal != null ? `prom ${avgKcal} kcal · ${avgProt}g proteína` : 'no registrada esta semana'
    }`,
    `Entrenos últimos 7 días (${weekWorkouts.length}/${profile.trainingDaysPerWeek}):`,
  ];

  if (weekWorkouts.length === 0) {
    lines.push('  - Aún sin sesiones completadas esta semana.');
  } else {
    for (const w of weekWorkouts.slice(0, 7)) {
      const setsSummary = (w.entries ?? [])
        .slice(0, 6)
        .map((e) => {
          const top = (e.sets ?? []).reduce(
            (best, s) => ((s.w ?? 0) > (best.w ?? 0) ? s : best),
            { w: 0, r: 0, sec: 0 }
          );
          return top.sec
            ? `${e.id}:${Math.round(top.sec / 60)}m`
            : `${e.id}:${top.w ?? 0}kg×${top.r ?? 0}`;
        })
        .join(', ');
      lines.push(
        `  - ${w.d}: ${w.name ?? 'Sesión'} | ${w.notes || 'OK'}${setsSummary ? ` | [${setsSummary}]` : ''}`
      );
    }
  }

  const activeNotes = memories.filter((m) => m.active);
  if (activeNotes.length > 0) {
    lines.push('Notas / molestias activas:');
    for (const m of activeNotes.slice(0, 6)) {
      lines.push(`  - ${m.content}${m.expiresAt ? ` (hasta ${m.expiresAt})` : ''}`);
    }
  }

  lines.push('\nCoach, revisa mi semana y dime cómo ajustamos la próxima.');
  return lines.join('\n');
}

export async function copyCoachReportText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall back to textarea copy
  }
  try {
    if (typeof document === 'undefined') return false;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

