import type { ForjaProfile, GoalType, MealEntry, Sex, WeightSample } from './types.ts';

export interface MacroTargetsResult {
  bmrKcal: number;
  estimatedTdeeKcal: number;
  targetKcal: number;
  trainingDayKcal: number;
  restDayKcal: number;
  trainingDayExtraCarbsG: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  proteinPerMealG: number;
  referenceWeightKg: number;
  bmi: number;
  usedHighBmiAdjustment: boolean;
  floorApplied: boolean;
  explanation: string;
}

export interface EwmaPoint {
  date: string;
  rawWeightKg?: number;
  trendWeightKg: number;
}

export interface AdaptiveTdeeResult {
  status: 'calibrating' | 'moderate' | 'high';
  daysWithIntake: number;
  daysWithWeight: number;
  spanDays: number;
  currentTdeeKcal: number;
  observedTdeeKcal: number | null;
  suggestedTdeeKcal: number;
  suggestedTargetKcal: number;
  weeklyDeltaKcal: number;
  trendStartKg: number | null;
  trendEndKg: number | null;
  weeklyWeightChangeKg: number | null;
  weeklyWeightChangePct: number | null;
  explanation: string;
}

const KCAL_PER_KG = 7700;
const MAX_WEEKLY_KCAL_SHIFT = 300;
const MAX_DAILY_DEFICIT_KCAL = 900;
const MAX_DEFICIT_FRACTION = 0.28;

export function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  if (heightM <= 0) return 0;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function calculateReferenceWeightKg(
  weightKg: number,
  heightCm: number,
  sex: Sex
): { referenceWeightKg: number; bmi: number; usedHighBmiAdjustment: boolean } {
  const bmi = calculateBmi(weightKg, heightCm);
  if (bmi < 28.5) {
    return { referenceWeightKg: Number(weightKg.toFixed(1)), bmi, usedHighBmiAdjustment: false };
  }

  const base = sex === 'male' ? 50 : sex === 'female' ? 45.5 : 47.75;
  const ibw = Math.max(45, base + 0.91 * (heightCm - 152.4));
  const ajbw = ibw + 0.25 * Math.max(0, weightKg - ibw);
  const clamped = Math.min(weightKg, Math.max(ibw, ajbw));
  return {
    referenceWeightKg: Number(clamped.toFixed(1)),
    bmi,
    usedHighBmiAdjustment: true,
  };
}

export function calculateBmr(weightKg: number, heightCm: number, age: number, sex: Sex): number {
  const sexOffset = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset);
}

export function estimateBaselineTdee(
  bmr: number,
  avgDailySteps: number,
  trainingDaysPerWeek: number
): number {
  let stepMultiplier = 1.2;
  if (avgDailySteps >= 10000) stepMultiplier = 1.52;
  else if (avgDailySteps >= 7500) stepMultiplier = 1.42;
  else if (avgDailySteps >= 5000) stepMultiplier = 1.32;
  else if (avgDailySteps >= 3000) stepMultiplier = 1.25;

  const trainingBonus = Math.min(6, Math.max(0, trainingDaysPerWeek)) * 0.035;
  return Math.round(bmr * (stepMultiplier + trainingBonus));
}

export function calculateSafeCalorieFloor(bmr: number, sex: Sex): number {
  const absoluteMin = sex === 'female' ? 1300 : 1500;
  return Math.max(absoluteMin, Math.round(bmr * 0.92));
}

export function calculateMacroTargets(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  goal: GoalType;
  weeklyRatePct: number;
  avgDailySteps: number;
  trainingDaysPerWeek: number;
  overrideTdeeKcal?: number;
}): MacroTargetsResult {
  const bmrKcal = calculateBmr(params.weightKg, params.heightCm, params.age, params.sex);
  const estimatedTdeeKcal =
    params.overrideTdeeKcal && params.overrideTdeeKcal >= bmrKcal
      ? Math.round(params.overrideTdeeKcal)
      : estimateBaselineTdee(bmrKcal, params.avgDailySteps, params.trainingDaysPerWeek);

  const { referenceWeightKg, bmi, usedHighBmiAdjustment } = calculateReferenceWeightKg(
    params.weightKg,
    params.heightCm,
    params.sex
  );

  const safeFloor = calculateSafeCalorieFloor(bmrKcal, params.sex);

  let rawTargetKcal = estimatedTdeeKcal;
  if (params.goal === 'lose') {
    const absRatePct = Math.min(1.0, Math.max(0.25, Math.abs(params.weeklyRatePct || 0.65)));
    const weeklyKgLoss = (params.weightKg * absRatePct) / 100;
    const requestedDeficit = Math.round((weeklyKgLoss * KCAL_PER_KG) / 7);
    const cappedDeficit = Math.min(
      requestedDeficit,
      MAX_DAILY_DEFICIT_KCAL,
      Math.round(estimatedTdeeKcal * MAX_DEFICIT_FRACTION)
    );
    rawTargetKcal = estimatedTdeeKcal - cappedDeficit;
  } else if (params.goal === 'recomp') {
    rawTargetKcal = estimatedTdeeKcal - Math.min(350, Math.round(estimatedTdeeKcal * 0.12));
  } else if (params.goal === 'gain') {
    const absRatePct = Math.min(0.5, Math.max(0.15, Math.abs(params.weeklyRatePct || 0.25)));
    const surplus = Math.min(
      400,
      Math.round((((params.weightKg * absRatePct) / 100) * KCAL_PER_KG) / 7)
    );
    rawTargetKcal = estimatedTdeeKcal + surplus;
  }

  const floorApplied = rawTargetKcal < safeFloor;
  const targetKcal = Math.max(safeFloor, Math.round(rawTargetKcal / 10) * 10);

  const proteinFactor = params.goal === 'lose' || params.goal === 'recomp' ? 1.9 : 1.75;
  const proteinG = Math.round(Math.min(220, Math.max(100, referenceWeightKg * proteinFactor)));
  const proteinPerMealG = Math.round(Math.max(25, Math.min(45, referenceWeightKg * 0.4)));

  const rawFatG = Math.round(referenceWeightKg * 0.8);
  const fatG = Math.max(50, Math.min(Math.round((targetKcal * 0.32) / 9), rawFatG));

  const remainingKcal = Math.max(200, targetKcal - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingKcal / 4);
  const fiberG = Math.max(25, Math.min(42, Math.round((targetKcal / 1000) * 14)));

  const trainingDays = Math.min(6, Math.max(1, params.trainingDaysPerWeek));
  const restDays = 7 - trainingDays;
  const trainingDayExtraCarbsG = restDays > 0 ? 25 : 0;
  const trainingDayKcal = targetKcal + trainingDayExtraCarbsG * 4;
  const restDayKcal =
    restDays > 0
      ? Math.max(
          safeFloor,
          Math.round((targetKcal * 7 - trainingDayKcal * trainingDays) / restDays)
        )
      : targetKcal;

  const explanation = usedHighBmiAdjustment
    ? `Proteína (${proteinG} g/día y ${proteinPerMealG} g/comida) calculada sobre tu peso de referencia magro (${referenceWeightKg} kg) y no sobre peso total para que sea sostenible y proteja tu músculo.`
    : `Proteína de ${proteinG} g/día (${proteinFactor} g/kg) y ${targetKcal} kcal calculadas desde tu TDEE estimado (${estimatedTdeeKcal} kcal).`;

  return {
    bmrKcal,
    estimatedTdeeKcal,
    targetKcal,
    trainingDayKcal,
    restDayKcal,
    trainingDayExtraCarbsG,
    proteinG,
    carbsG,
    fatG,
    fiberG,
    proteinPerMealG,
    referenceWeightKg,
    bmi,
    usedHighBmiAdjustment,
    floorApplied,
    explanation,
  };
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00Z`).getTime();
  const b = new Date(`${dateB}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function computeEwmaWeightTrend(entries: WeightSample[], alpha = 0.14): EwmaPoint[] {
  if (entries.length === 0) return [];
  const byDate = new Map<string, WeightSample>();
  for (const e of entries) {
    if (e && e.date && Number.isFinite(e.weightKg) && e.weightKg > 20) {
      byDate.set(e.date, e);
    }
  }
  const unique = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  const first = unique[0];
  if (!first) return [];

  const points: EwmaPoint[] = [];
  let trend = first.weightKg;
  let prevDate = first.date;

  for (let i = 0; i < unique.length; i++) {
    const item = unique[i];
    if (!item) continue;
    if (i === 0) {
      trend = item.weightKg;
    } else {
      const gap = Math.max(1, daysBetween(prevDate, item.date));
      const effectiveAlpha = 1 - Math.pow(1 - alpha, Math.min(gap, 7));
      trend = trend + effectiveAlpha * (item.weightKg - trend);
    }
    prevDate = item.date;
    points.push({
      date: item.date,
      rawWeightKg: Number(item.weightKg.toFixed(2)),
      trendWeightKg: Number(trend.toFixed(2)),
    });
  }
  return points;
}

export function computeAdaptiveTdee(params: {
  profile: ForjaProfile;
  weights: WeightSample[];
  meals: MealEntry[];
  referenceDate?: string;
}): AdaptiveTdeeResult {
  const { profile, weights, meals } = params;
  const today = params.referenceDate ?? new Date().toISOString().slice(0, 10);
  const bmr = calculateBmr(profile.currentWeightKg, profile.heightCm, profile.age, profile.sex);
  const safeFloor = calculateSafeCalorieFloor(bmr, profile.sex);

  const recentWeights = weights
    .filter((w) => daysBetween(w.date, today) >= 0 && daysBetween(w.date, today) <= 28)
    .sort((a, b) => a.date.localeCompare(b.date));

  const ewma = computeEwmaWeightTrend(recentWeights);

  const intakeByDay = new Map<string, number>();
  for (const m of meals) {
    const ageDays = daysBetween(m.date, today);
    if (ageDays >= 0 && ageDays <= 28) {
      intakeByDay.set(m.date, (intakeByDay.get(m.date) ?? 0) + m.kcal);
    }
  }
  const validIntakeDays = Array.from(intakeByDay.entries()).filter(([, kcal]) => kcal >= 600);

  const firstEwma = ewma[0];
  const lastEwma = ewma[ewma.length - 1];
  const spanDays = firstEwma && lastEwma && ewma.length >= 2 ? daysBetween(firstEwma.date, lastEwma.date) : 0;
  const trendStartKg = firstEwma ? firstEwma.trendWeightKg : null;
  const trendEndKg = lastEwma ? lastEwma.trendWeightKg : null;

  if (
    ewma.length < 4 ||
    spanDays < 13 ||
    validIntakeDays.length < 10 ||
    trendStartKg === null ||
    trendEndKg === null
  ) {
    return {
      status: 'calibrating',
      daysWithIntake: validIntakeDays.length,
      daysWithWeight: ewma.length,
      spanDays,
      currentTdeeKcal: profile.currentTdeeKcal,
      observedTdeeKcal: null,
      suggestedTdeeKcal: profile.currentTdeeKcal,
      suggestedTargetKcal: profile.targetKcal,
      weeklyDeltaKcal: 0,
      trendStartKg,
      trendEndKg,
      weeklyWeightChangeKg:
        trendStartKg !== null && trendEndKg !== null && spanDays >= 5
          ? Number((((trendEndKg - trendStartKg) / spanDays) * 7).toFixed(2))
          : null,
      weeklyWeightChangePct:
        trendStartKg !== null && trendEndKg !== null && spanDays >= 5 && trendStartKg > 0
          ? Number(((((trendEndKg - trendStartKg) / spanDays) * 7 / trendStartKg) * 100).toFixed(2))
          : null,
      explanation: `Calibrando TDEE adaptativo (${validIntakeDays.length}/10 días de comida y ${ewma.length}/4 pesajes en ${spanDays}/14 días). Mientras tanto mantenemos tu meta segura de ${profile.targetKcal} kcal.`,
    };
  }

  const avgDailyIntake =
    validIntakeDays.reduce((acc, [, k]) => acc + k, 0) / validIntakeDays.length;
  const trendDeltaKg = trendEndKg - trendStartKg;
  const dailyEnergyBalanceKcal = (trendDeltaKg * KCAL_PER_KG) / spanDays;
  const rawObservedTdee = Math.round(avgDailyIntake - dailyEnergyBalanceKcal);
  const observedTdeeKcal = Math.max(
    Math.round(bmr * 1.05),
    Math.min(Math.round(bmr * 2.4), rawObservedTdee)
  );

  const rawShift = Math.round((observedTdeeKcal - profile.currentTdeeKcal) * 0.5);
  const clampedShift = Math.max(-MAX_WEEKLY_KCAL_SHIFT, Math.min(MAX_WEEKLY_KCAL_SHIFT, rawShift));
  const suggestedTdeeKcal = Math.round((profile.currentTdeeKcal + clampedShift) / 10) * 10;

  const recomputed = calculateMacroTargets({
    weightKg: trendEndKg,
    heightCm: profile.heightCm,
    age: profile.age,
    sex: profile.sex,
    goal: profile.goal,
    weeklyRatePct: profile.weeklyRatePct,
    avgDailySteps: profile.avgDailySteps,
    trainingDaysPerWeek: profile.trainingDaysPerWeek,
    overrideTdeeKcal: suggestedTdeeKcal,
  });

  const rawTargetDelta = recomputed.targetKcal - profile.targetKcal;
  const boundedTargetDelta = Math.max(
    -MAX_WEEKLY_KCAL_SHIFT,
    Math.min(MAX_WEEKLY_KCAL_SHIFT, rawTargetDelta)
  );
  const suggestedTargetKcal = Math.max(
    safeFloor,
    Math.round((profile.targetKcal + boundedTargetDelta) / 10) * 10
  );

  const weeklyWeightChangeKg = Number(((trendDeltaKg / spanDays) * 7).toFixed(2));
  const weeklyWeightChangePct = Number(((weeklyWeightChangeKg / trendStartKg) * 100).toFixed(2));
  const status = validIntakeDays.length >= 18 && ewma.length >= 8 ? 'high' : 'moderate';

  const explanation = `Promedio ${Math.round(avgDailyIntake)} kcal/día en ${spanDays} días; peso tendencial ${trendStartKg} → ${trendEndKg} kg (${weeklyWeightChangeKg >= 0 ? '+' : ''}${weeklyWeightChangeKg} kg/sem). TDEE real medido: ~${observedTdeeKcal} kcal/día; ajuste sugerido a ${suggestedTargetKcal} kcal/día.`;

  return {
    status,
    daysWithIntake: validIntakeDays.length,
    daysWithWeight: ewma.length,
    spanDays,
    currentTdeeKcal: profile.currentTdeeKcal,
    observedTdeeKcal,
    suggestedTdeeKcal,
    suggestedTargetKcal,
    weeklyDeltaKcal: suggestedTargetKcal - profile.targetKcal,
    trendStartKg,
    trendEndKg,
    weeklyWeightChangeKg,
    weeklyWeightChangePct,
    explanation,
  };
}

export function countProteinMeals(mealsForDay: MealEntry[], thresholdG: number): number {
  const bySlot = new Map<string, number>();
  for (const m of mealsForDay) {
    bySlot.set(m.slot, (bySlot.get(m.slot) ?? 0) + m.proteinG);
  }
  let count = 0;
  for (const p of bySlot.values()) {
    if (p >= thresholdG) count++;
  }
  return count;
}

export function enforceNutritionGuardrails(
  profile: ForjaProfile,
  proposedKcal: number
): { safeKcal: number; clamped: boolean; warning?: string } {
  const bmr = calculateBmr(profile.currentWeightKg, profile.heightCm, profile.age, profile.sex);
  const floor = calculateSafeCalorieFloor(bmr, profile.sex);
  const minAllowed = Math.max(floor, profile.targetKcal - MAX_WEEKLY_KCAL_SHIFT);
  const maxAllowed = profile.targetKcal + MAX_WEEKLY_KCAL_SHIFT;

  if (proposedKcal < minAllowed) {
    return {
      safeKcal: minAllowed,
      clamped: true,
      warning: `Guardrail de seguridad: ajustado de ${proposedKcal} a ${minAllowed} kcal (nunca por debajo del piso seguro ni cambios >300 kcal/sem).`,
    };
  }
  if (proposedKcal > maxAllowed) {
    return {
      safeKcal: maxAllowed,
      clamped: true,
      warning: `Guardrail de seguridad: límite semanal de +${MAX_WEEKLY_KCAL_SHIFT} kcal (${maxAllowed} kcal).`,
    };
  }
  return { safeKcal: Math.round(proposedKcal / 10) * 10, clamped: false };
}
