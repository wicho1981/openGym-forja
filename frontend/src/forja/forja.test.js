// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { calculateMacroTargets, computeAdaptiveTdee, enforceNutritionGuardrails } from './nutritionEngine.ts';
import { COLOMBIAN_FOODS_CATALOG } from './foodsColombia.ts';
import { parseMealTextOffline } from './foodMatcher.ts';
import { createMemoryItem, reconcileMemories } from './memoryManager.ts';
import { buildSmartFitOpenGymRoutines } from './smartfitStarter.ts';
import { buildTailoredDayRoutineOffline } from './routineBuilder.ts';
import { buildSanitizedGeminiContents, normalizeGeminiModel } from './geminiClient.ts';
import { computeReadiness } from './sensorEngine.ts';
import { EXIDX } from '../lib/exercises.ts';

describe('Forja Nutrition, SmartFit Real-Animation IDs & Memory', () => {
  it('computes safe adjusted-body-weight protein for 150 kg beginner', () => {
    const res = calculateMacroTargets({
      weightKg: 150,
      heightCm: 178,
      age: 35,
      sex: 'male',
      goal: 'lose',
      weeklyRatePct: -0.65,
      avgDailySteps: 4500,
      trainingDaysPerWeek: 3,
    });
    expect(res.usedHighBmiAdjustment).toBe(true);
    expect(res.proteinG).toBeGreaterThanOrEqual(160);
    expect(res.proteinG).toBeLessThanOrEqual(190);
    expect(res.targetKcal).toBeGreaterThanOrEqual(2200);
  });

  it('caps weekly calorie adjustments to +/-300 kcal', () => {
    const profile = {
      name: 'Luis',
      age: 35,
      sex: 'male',
      heightCm: 178,
      startWeightKg: 150,
      currentWeightKg: 148,
      goalWeightKg: 95,
      goal: 'lose',
      weeklyRatePct: -0.65,
      avgDailySteps: 4500,
      trainingDaysPerWeek: 3,
      gymName: 'SmartFit',
      currentTdeeKcal: 3300,
      targetKcal: 2400,
      targetProteinG: 176,
      targetCarbsG: 256,
      targetFatG: 74,
      targetFiberG: 34,
      proteinPerMealG: 37,
      referenceWeightKg: 92.6,
      trainingDayExtraCarbsG: 25,
      configured: true,
      updatedAt: new Date().toISOString(),
    };
    const guard = enforceNutritionGuardrails(profile, 1400);
    expect(guard.clamped).toBe(true);
    expect(guard.safeKcal).toBeGreaterThanOrEqual(2100);

    const adaptive = computeAdaptiveTdee({
      profile,
      weights: [{ date: '2026-12-20', weightKg: 148 }],
      meals: [],
      referenceDate: '2026-12-22',
    });
    expect(adaptive.status).toBe('calibrating');
  });

  it('parses Colombian Spanish meals deterministically offline', () => {
    const entries = parseMealTextOffline(
      'Almorcé 200g pechuga, 150g arroz y 2 huevos',
      COLOMBIAN_FOODS_CATALOG,
      'almuerzo',
      '2026-12-22',
      '13:00'
    );
    expect(entries.length).toBeGreaterThanOrEqual(3);
    const totalProt = entries.reduce((a, e) => a + e.proteinG, 0);
    expect(totalProt).toBeGreaterThan(70);
  });

  it('auto-expires temporary episodic memories without touching permanent semantic memories', () => {
    const perm = createMemoryItem({
      layer: 'semantic',
      category: 'preferencia_comida',
      content: 'Le gusta la arepa y la pechuga',
    });
    const temp = {
      ...createMemoryItem({
        layer: 'episodic_temp',
        category: 'lesion_molestia',
        content: 'Molestia leve rodilla derecha',
        expiresInDays: 3,
      }),
      expiresAt: '2026-12-10',
    };
    const res = reconcileMemories([perm, temp], '2026-12-22');
    expect(res.newlyExpired.length).toBe(1);
    expect(res.updated.find((m) => m.id === perm.id)?.active).toBe(true);
    expect(res.updated.find((m) => m.id === temp.id)?.active).toBe(false);
  });

  it('every SmartFit starter routine exercise maps to a real openGym catalogue exercise with MP4 animation', () => {
    const routines = buildSmartFitOpenGymRoutines();
    expect(routines.length).toBe(3);
    const mediaRoot = resolve(process.cwd(), '../catalogue/media');
    for (const r of routines) {
      for (const item of r.ex) {
        expect(EXIDX[item.id], `Missing exercise ${item.id} in EXIDX`).toBeTruthy();
        expect(existsSync(resolve(mediaRoot, 'clip', `${item.id}.mp4`)), `Missing MP4 animation for ${item.id}`).toBe(true);
        expect(existsSync(resolve(mediaRoot, 'still', `${item.id}.webp`)), `Missing WebP still for ${item.id}`).toBe(true);
      }
    }
  });

  it('tailors today routine to 30 min and knee memory using real openGym MP4 exercises', () => {
    const kneeMem = createMemoryItem({
      layer: 'episodic_temp',
      category: 'lesion_molestia',
      content: 'Me molesta la rodilla derecha',
      expiresInDays: 7,
    });
    const res = buildTailoredDayRoutineOffline({
      profile: {
        name: 'Luis',
        age: 35,
        sex: 'male',
        heightCm: 178,
        startWeightKg: 150,
        currentWeightKg: 148,
        goalWeightKg: 95,
        goal: 'lose',
        weeklyRatePct: -0.65,
        avgDailySteps: 4500,
        trainingDaysPerWeek: 3,
        gymName: 'SmartFit',
        currentTdeeKcal: 3300,
        targetKcal: 2400,
        targetProteinG: 176,
        targetCarbsG: 256,
        targetFatG: 74,
        targetFiberG: 34,
        proteinPerMealG: 37,
        referenceWeightKg: 92.6,
        trainingDayExtraCarbsG: 25,
        configured: true,
        updatedAt: new Date().toISOString(),
      },
      memories: [kneeMem],
      recentWorkoutsSummary: '2026-12-21: SmartFit A',
      userText: 'Solo tengo 30 min hoy',
    });
    expect(res.estimatedMinutes).toBe(30);
    expect(res.guardrailNote).toContain('rodilla');
    expect(res.exercises.some((e) => e.id === '0739' || e.id === '0585')).toBe(false);
    expect(res.exercises.length).toBeGreaterThanOrEqual(4);
    const mediaRoot = resolve(process.cwd(), '../catalogue/media');
    for (const ex of res.exercises) {
      expect(EXIDX[ex.id]).toBeTruthy();
      expect(existsSync(resolve(mediaRoot, 'clip', `${ex.id}.mp4`))).toBe(true);
    }
  });

  it('sanitizes Gemini turn history (drops leading model welcome & duplicate user turns) and upgrades stale model names', () => {
    expect(normalizeGeminiModel('gemini-2.0-flash', 'coach')).toBe('gemini-3.8-flash');
    expect(normalizeGeminiModel('gemini-2.0-flash', 'fast')).toBe('gemini-3.5-flash-lite');

    const contents = buildSanitizedGeminiContents({
      systemInstruction: 'sys',
      history: [
        { role: 'assistant', text: 'Bienvenido!' },
        { role: 'user', text: 'Dame una cena' },
        { role: 'assistant', text: 'Pechuga con huevos.' },
        { role: 'user', text: 'Quien eres' },
      ],
      userText: 'Quien eres',
    });
    expect(contents[0]?.role).toBe('user');
    expect(contents.length).toBe(3);
    expect(contents.map((c) => c.role)).toEqual(['user', 'model', 'user']);
  });

  it('computes Readiness score from sleep, steps, workouts, and active injuries', () => {
    const low = computeReadiness({
      sensors: {
        date: '2026-12-22',
        weightKg: 148,
        weightDeltaWeekKg: -0.5,
        bodyFatPct: null,
        sleepHours: 5.0,
        restingHr: 72,
        hrvMs: null,
        steps: 3200,
        source: { weight: 'manual', vitals: 'manual' },
        healthConnect: { available: false, platform: null, readWeight: false, readBody: false, readVitals: false },
      },
      manualCheckin: { date: '2026-12-22', sleepHours: 5.0, energy: 'baja' },
      recentWorkoutDaysAgo: 1,
      workoutsLast7Days: 3,
      activeMemories: [],
    });
    expect(low.band).toBe('naranja');
    expect(low.suggestedIntensity).toBe('suave');
  });

  it('every exercise in Cristian Week 1 5-day plan is a guided machine/cable/cardio with real openGym MP4 and WebP files', async () => {
    const { CRISTIAN_WEEK1_PLAN, getAllCristianExerciseIds } = await import('./athlete/cristianPlan.ts');
    expect(CRISTIAN_WEEK1_PLAN.length).toBe(5);
    const ids = getAllCristianExerciseIds();
    expect(ids.length).toBeGreaterThanOrEqual(14);
    const mediaRoot = resolve(process.cwd(), '../catalogue/media');
    for (const id of ids) {
      const ex = EXIDX[id];
      expect(ex, `Missing Cristian exercise ${id} in EXIDX`).toBeTruthy();
      expect(ex.eq, `Exercise ${id} (${ex.n}) must not be dumbbell/barbell`).not.toMatch(/dumbbell|barbell/i);
      if (ex.tg !== 'cardiovascular system') {
        expect(ex.eq, `Strength exercise ${id} (${ex.n}) must be guided machine/cable`).not.toMatch(/body weight/i);
      }
      expect(existsSync(resolve(mediaRoot, 'clip', `${id}.mp4`)), `Missing MP4 for ${id}`).toBe(true);
      expect(existsSync(resolve(mediaRoot, 'still', `${id}.webp`)), `Missing WebP for ${id}`).toBe(true);
    }
    const { EXERCISE_FORM_GUIDES } = await import('./athlete/cristianScience.ts');
    for (const id of ids) {
      const guide = EXERCISE_FORM_GUIDES[id];
      expect(guide, `Missing 5-point form guide for ${id}`).toBeTruthy();
      expect(guide.setup.length).toBeGreaterThan(15);
      expect(guide.breathing.length).toBeGreaterThan(15);
      expect(guide.feelRight.length).toBeGreaterThan(15);
    }
  });

  it('includes Cristian real meal system and builds a clean Coach weekly report', async () => {
    const { CRISTIAN_MEAL_SYSTEM, CRISTIAN_PROFILE_DEFAULTS } = await import('./athlete/cristianProfile.ts');
    const { buildCoachWeeklyReport } = await import('./athlete/coachReport.ts');
    expect(CRISTIAN_MEAL_SYSTEM.some((m) => m.label.includes('arepa de tela'))).toBe(true);
    expect(CRISTIAN_MEAL_SYSTEM.some((m) => m.label.includes('papa criolla'))).toBe(true);
    expect(CRISTIAN_MEAL_SYSTEM.some((m) => m.label.includes('salchicha'))).toBe(true);

    const report = buildCoachWeeklyReport({
      profile: {
        ...CRISTIAN_PROFILE_DEFAULTS,
        configured: true,
        updatedAt: '2026-12-22T00:00:00Z',
      },
      sensors: {
        date: '2026-12-22',
        weightKg: 149.2,
        weightDeltaWeekKg: -0.8,
        bodyFatPct: null,
        sleepHours: 7.5,
        restingHr: 68,
        hrvMs: null,
        steps: 6100,
        source: { weight: 'manual', vitals: 'manual' },
        healthConnect: { available: false, platform: null, readWeight: false, readBody: false, readVitals: false },
      },
      workouts: [
        {
          d: new Date().toISOString().slice(0, 10),
          name: 'Lunes · Empuje',
          notes: 'Sensación: justo',
          entries: [{ id: '0577', sets: [{ w: 25, r: 12, done: true }] }],
        },
      ],
      meals: [],
      memories: [],
    });
    expect(report).toContain('Cristian');
    expect(report).toContain('149.2 kg');
    expect(report).toContain('0577:25kg×12');
  });

  it('computes SmartFit machine memory + double progression, 7-day weight trend, and BP classification', async () => {
    const {
      classifyBloodPressure,
      computeWeightTrend,
      getCompletedWeekdaysThisWeek,
      getMachineMemory,
    } = await import('./athlete/cristianProgressEngine.ts');

    const mem = getMachineMemory({
      exerciseId: '0577',
      defaultWeightKg: 25,
      targetSets: 3,
      targetReps: 12,
      workouts: [
        {
          d: '2026-12-22',
          entries: [
            {
              id: '0577',
              sets: [
                { w: 25, r: 12, done: true },
                { w: 25, r: 12, done: true },
                { w: 25, r: 12, done: true },
              ],
            },
          ],
        },
      ],
      machinePins: { '0577': 'Asiento #4' },
    });
    expect(mem.hasHistory).toBe(true);
    expect(mem.shouldIncrease).toBe(true);
    expect(mem.suggestedWeightKg).toBe(30);
    expect(mem.pinNote).toBe('Asiento #4');

    const doneDays = getCompletedWeekdaysThisWeek(
      [{ d: '2026-12-21' }, { d: '2026-12-23' }],
      '2026-12-23'
    );
    expect(doneDays.has(1)).toBe(true); // Mon
    expect(doneDays.has(3)).toBe(true); // Wed
    expect(doneDays.has(2)).toBe(false);

    const trend = computeWeightTrend(
      [
        { date: '2026-12-18', weightKg: 150.0 },
        { date: '2026-12-20', weightKg: 149.4 },
        { date: '2026-12-22', weightKg: 149.9 }, // water spike
      ],
      150
    );
    expect(trend.latestAvg7Kg).toBeLessThan(150.0);
    expect(classifyBloodPressure(126, 78)?.tone).toBe('green');
    expect(classifyBloodPressure(145, 92)?.tone).toBe('red');
  });
});

