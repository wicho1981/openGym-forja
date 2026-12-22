import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { calculateMacroTargets, computeAdaptiveTdee, enforceNutritionGuardrails } from './nutritionEngine.ts';
import { COLOMBIAN_FOODS_CATALOG } from './foodsColombia.ts';
import { parseMealTextOffline } from './foodMatcher.ts';
import { createMemoryItem, reconcileMemories } from './memoryManager.ts';
import { buildSmartFitOpenGymRoutines } from './smartfitStarter.ts';
import { buildTailoredDayRoutineOffline } from './routineBuilder.ts';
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
});
