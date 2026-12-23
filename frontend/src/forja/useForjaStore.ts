import { create } from 'zustand';
import type {
  CoachMessage,
  DetectedPattern,
  ForjaAiSettings,
  ForjaProfile,
  GoalType,
  MealEntry,
  MemoryCategory,
  MemoryItem,
  MemoryLayer,
  Sex,
  WeeklyMenuPlan,
  WeightSample,
} from './types.ts';
import { calculateMacroTargets, computeAdaptiveTdee } from './nutritionEngine.ts';
import { COLOMBIAN_FOODS_CATALOG } from './foodsColombia.ts';
import { createMemoryItem, reconcileMemories } from './memoryManager.ts';
import { buildSmartFitOpenGymRoutines, buildStarterColombianMenu } from './smartfitStarter.ts';
import { runForjaCoachTurn } from './coachService.ts';
import {
  buildTailoredDayRoutineOffline,
  type TailoredDayRoutineResult,
} from './routineBuilder.ts';
import { CRISTIAN_PROFILE_DEFAULTS } from './athlete/cristianProfile.ts';
import {
  getCristianDayPlan,
  type PlanMode,
} from './athlete/cristianPlan.ts';
import type {
  ClinicalVitalsEntry,
  PostMealWalkEntry,
} from './athlete/cristianProgressEngine.ts';
import type { ManualDailyCheckin } from './sensorEngine.ts';
import { normalizeGeminiModel } from './geminiClient.ts';
import type { PlannedExerciseDraft } from './types.ts';
import { useStore } from '../store/useStore.js';
import { logWeighIn } from '../lib/bodyweight.js';
import { MOBILE, readJsonFile, writeJsonFile } from '../lib/mobile.js';
import { useUI } from '../store/useUI.js';

const STORAGE_KEY = 'forja_opengym_v1';
const NATIVE_FILE = 'forja-nutrition.json';
const CURRENT_COACH_VERSION = 'cristian_w1_clinical';

export interface StoredTodayPlan {
  date: string;
  weekday?: number;
  mode?: PlanMode;
  routine: TailoredDayRoutineResult;
  routineId?: string;
}

interface PersistedForjaData {
  coachPlanVersion?: string;
  profile: ForjaProfile;
  aiSettings: ForjaAiSettings;
  meals: MealEntry[];
  weeklyMenu: WeeklyMenuPlan;
  memories: MemoryItem[];
  chatMessages: CoachMessage[];
  manualCheckin: ManualDailyCheckin | null;
  todayPlan: StoredTodayPlan | null;
  machinePins: Record<string, string>;
  postMealWalks: PostMealWalkEntry[];
  clinicalLogs: ClinicalVitalsEntry[];
}

function defaultProfile(): ForjaProfile {
  return {
    name: CRISTIAN_PROFILE_DEFAULTS.name,
    age: CRISTIAN_PROFILE_DEFAULTS.age,
    sex: CRISTIAN_PROFILE_DEFAULTS.sex,
    heightCm: CRISTIAN_PROFILE_DEFAULTS.heightCm,
    startWeightKg: CRISTIAN_PROFILE_DEFAULTS.startWeightKg,
    currentWeightKg: CRISTIAN_PROFILE_DEFAULTS.currentWeightKg,
    goalWeightKg: CRISTIAN_PROFILE_DEFAULTS.goalWeightKg,
    goal: CRISTIAN_PROFILE_DEFAULTS.goal,
    weeklyRatePct: CRISTIAN_PROFILE_DEFAULTS.weeklyRatePct,
    avgDailySteps: CRISTIAN_PROFILE_DEFAULTS.avgDailySteps,
    trainingDaysPerWeek: CRISTIAN_PROFILE_DEFAULTS.trainingDaysPerWeek,
    gymName: CRISTIAN_PROFILE_DEFAULTS.gymName,
    currentTdeeKcal: CRISTIAN_PROFILE_DEFAULTS.currentTdeeKcal,
    targetKcal: CRISTIAN_PROFILE_DEFAULTS.targetKcal,
    targetProteinG: CRISTIAN_PROFILE_DEFAULTS.targetProteinG,
    targetCarbsG: CRISTIAN_PROFILE_DEFAULTS.targetCarbsG,
    targetFatG: CRISTIAN_PROFILE_DEFAULTS.targetFatG,
    targetFiberG: CRISTIAN_PROFILE_DEFAULTS.targetFiberG,
    proteinPerMealG: CRISTIAN_PROFILE_DEFAULTS.proteinPerMealG,
    referenceWeightKg: CRISTIAN_PROFILE_DEFAULTS.referenceWeightKg,
    trainingDayExtraCarbsG: CRISTIAN_PROFILE_DEFAULTS.trainingDayExtraCarbsG,
    configured: true,
    updatedAt: new Date().toISOString(),
  };
}

function defaultCristianMemories(): MemoryItem[] {
  return [
    createMemoryItem({
      layer: 'semantic',
      category: 'lesion_molestia',
      content: 'Condiciones clínicas activas: Prediabetes, Hígado graso (MASLD), Hipertensión arterial y Apnea del sueño severa (fatiga constante).',
    }),
    createMemoryItem({
      layer: 'semantic',
      category: 'lesion_molestia',
      content: 'Reglas médicas en gym: CERO Valsalva (exhalar al hacer fuerza), descansos de 90 seg, 10 min caminata post-comida, cero bebidas azucaradas, modo Suave si hay fatiga extrema por apnea.',
    }),
    createMemoryItem({
      layer: 'semantic',
      category: 'equipo_gym',
      content: 'Prefiere 100% máquinas guiadas y poleas en SmartFit (cero peso libre inestable y cero suelo). Cuidar rodillas (Curl Femoral + Abducción antes de Prensa pies altos).',
    }),
    createMemoryItem({
      layer: 'semantic',
      category: 'preferencia_comida',
      content: 'Sistema real: desayuno 3 huevos + arepa de tela; almuerzo proteína + papa criolla + pepino/verduras Ara; cena lo que haya en casa (moderar sal/salsas) + escudo proteico.',
    }),
  ];
}

function defaultWelcomeMessages(): CoachMessage[] {
  return [];
}

function loadSyncInitial(): PersistedForjaData {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedForjaData>;
      const needsCristianMigration =
        parsed.coachPlanVersion !== CURRENT_COACH_VERSION ||
        !parsed.profile ||
        !parsed.profile.name ||
        parsed.profile.name === 'Atleta' ||
        !parsed.profile.configured;
      const profile = needsCristianMigration
        ? defaultProfile()
        : { ...defaultProfile(), ...(parsed.profile ?? {}) };
      const weekStart = new Date().toISOString().slice(0, 10);
      return {
        coachPlanVersion: CURRENT_COACH_VERSION,
        profile,
        aiSettings: {
          geminiApiKey: parsed.aiSettings?.geminiApiKey ?? '',
          coachModel: normalizeGeminiModel(parsed.aiSettings?.coachModel, 'coach'),
          fastModel: normalizeGeminiModel(parsed.aiSettings?.fastModel, 'fast'),
        },
        meals: Array.isArray(parsed.meals) ? parsed.meals : [],
        weeklyMenu:
          parsed.weeklyMenu ??
          buildStarterColombianMenu({
            targetKcal: profile.targetKcal,
            targetProteinG: profile.targetProteinG,
            weekStartDate: weekStart,
          }),
        memories:
          !needsCristianMigration && Array.isArray(parsed.memories) && parsed.memories.length >= 2
            ? parsed.memories
            : defaultCristianMemories(),
        chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : defaultWelcomeMessages(),
        manualCheckin: parsed.manualCheckin ?? null,
        todayPlan: needsCristianMigration ? null : (parsed.todayPlan ?? null),
        machinePins:
          parsed.machinePins && typeof parsed.machinePins === 'object' ? parsed.machinePins : {},
        postMealWalks: Array.isArray(parsed.postMealWalks) ? parsed.postMealWalks : [],
        clinicalLogs: Array.isArray(parsed.clinicalLogs) ? parsed.clinicalLogs : [],
      };
    }
  } catch {
    // fallback to defaults
  }

  const profile = defaultProfile();
  return {
    coachPlanVersion: CURRENT_COACH_VERSION,
    profile,
    aiSettings: {
      geminiApiKey: '',
      coachModel: 'gemini-3.8-flash',
      fastModel: 'gemini-3.5-flash-lite',
    },
    meals: [],
    weeklyMenu: buildStarterColombianMenu({
      targetKcal: profile.targetKcal,
      targetProteinG: profile.targetProteinG,
      weekStartDate: new Date().toISOString().slice(0, 10),
    }),
    memories: defaultCristianMemories(),
    chatMessages: defaultWelcomeMessages(),
    manualCheckin: null,
    todayPlan: null,
    machinePins: {},
    postMealWalks: [],
    clinicalLogs: [],
  };
}

function persistForja(data: PersistedForjaData) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // ignore storage quota errors
  }
  if (MOBILE) {
    void writeJsonFile(NATIVE_FILE, data);
  }
}

/** Pulls real weight history directly from openGym's live store (single source of truth). */
export function getOpenGymWeights(fallbackWeightKg: number): WeightSample[] {
  const S = useStore.getState().S as {
    bodyweight?: Array<{ d?: string; w?: number }>;
  };
  const list = Array.isArray(S?.bodyweight)
    ? S.bodyweight
        .filter((b) => typeof b?.d === 'string' && typeof b?.w === 'number' && b.w > 20)
        .map((b) => ({ date: b.d!, weightKg: b.w! }))
    : [];
  if (list.length === 0) {
    return [{ date: new Date().toISOString().slice(0, 10), weightKg: fallbackWeightKg }];
  }
  return list;
}

export function computeForjaPatterns(meals: MealEntry[], profile: ForjaProfile): DetectedPattern[] {
  const patterns: DetectedPattern[] = [];
  const S = useStore.getState().S as { workouts?: Array<{ d?: string; name?: string }> };
  const workouts = Array.isArray(S?.workouts) ? S.workouts : [];

  const byDay = new Map<string, { kcal: number; prot: number }>();
  for (const m of meals) {
    const cur = byDay.get(m.date) ?? { kcal: 0, prot: 0 };
    cur.kcal += m.kcal;
    cur.prot += m.proteinG;
    byDay.set(m.date, cur);
  }
  const days = Array.from(byDay.values()).filter((d) => d.kcal >= 600);
  if (days.length >= 4) {
    const avgProt = Math.round(days.reduce((a, d) => a + d.prot, 0) / days.length);
    const pct = Math.round((avgProt / Math.max(1, profile.targetProteinG)) * 100);
    patterns.push({
      id: 'pat_prot',
      title: pct >= 85 ? 'Excelente adherencia proteica' : 'Proteína por debajo de meta',
      description: `Promedio de ${avgProt} g/día (${pct}% de tu meta de ${profile.targetProteinG} g) en los últimos ${days.length} días registrados.`,
      severity: pct >= 85 ? 'positive' : 'warning',
      metricTag: `${avgProt} g/día`,
    });
  }
  if (workouts.length >= 2) {
    patterns.push({
      id: 'pat_train',
      title: 'Constancia en openGym',
      description: `Llevas ${workouts.length} entrenamientos registrados en openGym conectados con tu cálculo nutricional.`,
      severity: 'positive',
      metricTag: `${workouts.length} sesiones`,
    });
  }
  return patterns;
}

interface ForjaState extends PersistedForjaData {
  hydratedNative: boolean;
  coachThinking: boolean;
  injuryFollowUps: MemoryItem[];
  hydrateNative: () => Promise<void>;
  saveProfileSetup: (input: {
    name: string;
    age: number;
    sex: Sex;
    heightCm: number;
    weightKg: number;
    goalWeightKg: number;
    goal: GoalType;
    trainingDaysPerWeek: number;
    gymName: string;
    careZonesNote: string;
    foodLikesNote: string;
    geminiApiKey: string;
    installSmartFitRoutines: boolean;
  }) => void;
  installSmartFitRoutinesInOpenGym: () => void;
  addMeals: (entries: Omit<MealEntry, 'id' | 'createdAt'>[]) => void;
  deleteMeal: (id: string) => void;
  repeatYesterdayMeals: (targetDate: string) => void;
  toggleShoppingItem: (itemId: string) => void;
  regenerateMenu: () => void;
  logWeightToOpenGym: (weightKg: number) => void;
  updateAiSettings: (patch: Partial<ForjaAiSettings>) => void;
  addMemory: (params: {
    layer: MemoryLayer;
    category: MemoryCategory;
    content: string;
    expiresInDays?: number | null;
  }) => void;
  toggleMemoryActive: (id: string) => void;
  deleteMemory: (id: string) => void;
  markInjuryFollowedUp: (id: string, resolved: boolean) => void;
  sendCoachMessage: (params: {
    text: string;
    image?: { base64: string; mimeType: string; previewUrl: string };
    audio?: { base64: string; mimeType: string; durationSec: number };
    isWeeklyReview?: boolean;
  }) => Promise<void>;
  confirmPreviewCard: (messageId: string, cardId: string) => void;
  rejectPreviewCard: (messageId: string, cardId: string) => void;
  undoPreviewCard: (messageId: string, cardId: string) => void;
  setManualCheckin: (patch: Partial<ManualDailyCheckin>) => void;
  ensureTodayPlan: (hint?: string) => StoredTodayPlan;
  selectCristianDayPlan: (weekday: number, mode?: PlanMode) => StoredTodayPlan;
  regenerateTodayPlan: (hint: string) => StoredTodayPlan;
  swapExerciseInTodayPlan: (index: number, replacement: PlannedExerciseDraft, sorenessNote?: string) => void;
  logCompletedForjaSession: (params: {
    routineName: string;
    durationSec: number;
    entries: Array<{ id: string; name: string; setsDone: Array<{ weight: number; reps?: number; sec?: number }> }>;
    effort: 'suave' | 'justo' | 'pesado';
    sorenessNote?: string;
  }) => void;
  setMachinePin: (exerciseId: string, note: string) => void;
  logPostMealWalk: (minutes?: number, slot?: 'almuerzo' | 'cena' | 'otro') => void;
  logClinicalVitals: (entry: {
    systolic?: number;
    diastolic?: number;
    morningEnergy?: 'agotado' | 'regular' | 'bien';
    usedCpap?: boolean;
    note?: string;
  }) => void;
}

const initial = loadSyncInitial();

function snapshot(s: ForjaState): PersistedForjaData {
  return {
    coachPlanVersion: CURRENT_COACH_VERSION,
    profile: s.profile,
    aiSettings: s.aiSettings,
    meals: s.meals,
    weeklyMenu: s.weeklyMenu,
    memories: s.memories,
    chatMessages: s.chatMessages,
    manualCheckin: s.manualCheckin,
    todayPlan: s.todayPlan,
    machinePins: s.machinePins,
    postMealWalks: s.postMealWalks,
    clinicalLogs: s.clinicalLogs,
  };
}

export const useForjaStore = create<ForjaState>((set, get) => ({
  ...initial,
  hydratedNative: false,
  coachThinking: false,
  injuryFollowUps: reconcileMemories(initial.memories).injuryFollowUps,

  hydrateNative: async () => {
    if (get().hydratedNative || !MOBILE) return;
    const disk = (await readJsonFile(NATIVE_FILE)) as Partial<PersistedForjaData> | null;
    if (disk && disk.profile) {
      const needsCristianMigration =
        disk.coachPlanVersion !== CURRENT_COACH_VERSION ||
        !disk.profile.name ||
        disk.profile.name === 'Atleta';
      const reconciled = reconcileMemories(
        !needsCristianMigration && Array.isArray(disk.memories) ? disk.memories : get().memories
      );
      set((s) => ({
        coachPlanVersion: CURRENT_COACH_VERSION,
        profile: needsCristianMigration ? s.profile : { ...s.profile, ...disk.profile },
        aiSettings: {
          ...s.aiSettings,
          ...(disk.aiSettings ?? {}),
          coachModel: normalizeGeminiModel(disk.aiSettings?.coachModel ?? s.aiSettings.coachModel, 'coach'),
          fastModel: normalizeGeminiModel(disk.aiSettings?.fastModel ?? s.aiSettings.fastModel, 'fast'),
        },
        meals: Array.isArray(disk.meals) ? disk.meals : s.meals,
        weeklyMenu: disk.weeklyMenu ?? s.weeklyMenu,
        memories: reconciled.updated,
        injuryFollowUps: reconciled.injuryFollowUps,
        chatMessages:
          Array.isArray(disk.chatMessages) && disk.chatMessages.length > 0
            ? disk.chatMessages
            : s.chatMessages,
        manualCheckin: disk.manualCheckin ?? s.manualCheckin,
        todayPlan: needsCristianMigration ? s.todayPlan : (disk.todayPlan ?? s.todayPlan),
        machinePins:
          disk.machinePins && typeof disk.machinePins === 'object'
            ? { ...s.machinePins, ...disk.machinePins }
            : s.machinePins,
        postMealWalks: Array.isArray(disk.postMealWalks) ? disk.postMealWalks : s.postMealWalks,
        clinicalLogs: Array.isArray(disk.clinicalLogs) ? disk.clinicalLogs : s.clinicalLogs,
        hydratedNative: true,
      }));
      if (needsCristianMigration) {
        persistForja(snapshot(get()));
      }
      return;
    }
    set({ hydratedNative: true });
  },

  setMachinePin: (exerciseId, note) => {
    const clean = note.trim();
    set((s) => {
      const next = { ...s.machinePins };
      if (clean) next[exerciseId] = clean;
      else delete next[exerciseId];
      return { machinePins: next };
    });
    persistForja(snapshot(get()));
    useUI.getState().toast(clean ? 'Ajuste de máquina guardado' : 'Ajuste borrado');
  },

  logPostMealWalk: (minutes = 10, slot = 'almuerzo') => {
    const now = new Date();
    const item: PostMealWalkEntry = {
      id: `walk_${Date.now()}`,
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5),
      minutes: Math.max(1, Math.round(minutes)),
      slot,
    };
    set((s) => ({ postMealWalks: [item, ...s.postMealWalks].slice(0, 120) }));
    persistForja(snapshot(get()));
    useUI.getState().toast(`Caminata de ${item.minutes} min registrada`);
  },

  logClinicalVitals: (entry) => {
    const now = new Date();
    const item: ClinicalVitalsEntry = {
      id: `clin_${Date.now()}`,
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5),
      ...entry,
    };
    set((s) => ({ clinicalLogs: [item, ...s.clinicalLogs].slice(0, 120) }));
    persistForja(snapshot(get()));
    useUI.getState().toast('Registro de salud guardado');
  },

  setManualCheckin: (patch) => {
    const today = new Date().toISOString().slice(0, 10);
    set((s) => ({
      manualCheckin: {
        ...(s.manualCheckin?.date === today ? s.manualCheckin : { date: today }),
        ...patch,
        date: today,
      },
    }));
    persistForja(snapshot(get()));
  },

  ensureTodayPlan: (hint = '') => {
    const today = new Date().toISOString().slice(0, 10);
    const existing = get().todayPlan;
    if (existing && existing.date === today && existing.routine.exercises.length > 0 && !hint) {
      return existing;
    }
    if (!hint) {
      const wd = new Date().getDay();
      return get().selectCristianDayPlan(wd, 'A');
    }
    return get().regenerateTodayPlan(hint);
  },

  selectCristianDayPlan: (weekday, mode = 'A') => {
    const today = new Date().toISOString().slice(0, 10);
    const day = getCristianDayPlan(weekday);
    const picked = day.modes[mode] ?? day.modes.A;
    const routine: TailoredDayRoutineResult = {
      routineName: `${day.dayName} · ${day.focusTitle}`,
      emoji: day.kneeLoad === 'baja_controlada' ? 'legs' : 'machine',
      focusLabel: day.focusTitle,
      estimatedMinutes: picked.minutes,
      exercises: picked.exercises.map((e) => ({ ...e })),
      rationale: day.coachNote,
      guardrailNote:
        day.kneeLoad === 'baja_controlada'
          ? 'Protocolo rodillas activo: Curl Femoral primero para lubricar; Prensa con pies altos y rango cómodo sin dolor.'
          : undefined,
    };
    const nextPlan: StoredTodayPlan = {
      date: today,
      weekday: day.weekday,
      mode,
      routine,
    };
    set({ todayPlan: nextPlan });
    persistForja(snapshot(get()));
    return nextPlan;
  },

  regenerateTodayPlan: (hint) => {
    const today = new Date().toISOString().slice(0, 10);
    const S = useStore.getState().S as { workouts?: Array<{ d?: string; name?: string }> };
    const recentWorkoutsSummary = (Array.isArray(S?.workouts) ? S.workouts : [])
      .slice(-5)
      .map((w) => `${w.d ?? ''}: ${w.name ?? ''}`)
      .join('; ');
    const routine = buildTailoredDayRoutineOffline({
      profile: get().profile,
      memories: get().memories,
      recentWorkoutsSummary,
      userText: hint,
    });
    const nextPlan: StoredTodayPlan = { date: today, routine };
    set({ todayPlan: nextPlan });
    persistForja(snapshot(get()));
    return nextPlan;
  },

  swapExerciseInTodayPlan: (index, replacement, sorenessNote) => {
    const cur = get().todayPlan;
    if (!cur) return;
    const exercises = cur.routine.exercises.map((ex, i) => (i === index ? replacement : ex));
    set({
      todayPlan: {
        ...cur,
        routine: { ...cur.routine, exercises },
      },
    });
    if (sorenessNote && sorenessNote.trim()) {
      get().addMemory({
        layer: 'episodic_temp',
        category: 'lesion_molestia',
        content: sorenessNote.trim(),
        expiresInDays: 7,
      });
    } else {
      persistForja(snapshot(get()));
    }
    useUI.getState().toast(`Cambiado a ${replacement.name}`);
  },

  logCompletedForjaSession: ({ routineName, durationSec, entries, effort, sorenessNote }) => {
    const now = Date.now();
    const today = new Date().toISOString().slice(0, 10);
    const vol = entries.reduce(
      (sum, e) =>
        sum + e.setsDone.reduce((s, st) => s + (st.weight || 0) * (st.reps || 0), 0),
      0
    );

    useStore.getState().update((s: Record<string, unknown>) => {
      const workouts = Array.isArray(s.workouts) ? [...(s.workouts as unknown[])] : [];
      workouts.unshift({
        id: `fj_w_${now.toString(36)}`,
        d: today,
        start: now - Math.max(60, durationSec) * 1000,
        end: now,
        name: routineName,
        vol: Math.round(vol),
        notes: `Sensación: ${effort}${sorenessNote?.trim() ? ` · Molestia: ${sorenessNote.trim()}` : ''}`,
        entries: entries.map((e) => ({
          id: e.id,
          sets: e.setsDone.map((st) => ({
            w: st.weight,
            ...(st.sec ? { sec: st.sec } : { r: st.reps ?? 12 }),
            done: true,
          })),
        })),
      });
      s.workouts = workouts;
    });

    if (sorenessNote && sorenessNote.trim()) {
      get().addMemory({
        layer: 'episodic_temp',
        category: 'lesion_molestia',
        content: sorenessNote.trim(),
        expiresInDays: 7,
      });
    }

    useUI.getState().toast('¡Sesión guardada! Tu Agente ya ajustó tu historial.');
  },

  saveProfileSetup: (input) => {
    const targets = calculateMacroTargets({
      weightKg: input.weightKg,
      heightCm: input.heightCm,
      age: input.age,
      sex: input.sex,
      goal: input.goal,
      weeklyRatePct: input.goal === 'lose' ? -0.65 : input.goal === 'gain' ? 0.25 : 0,
      avgDailySteps: 4500,
      trainingDaysPerWeek: input.trainingDaysPerWeek,
    });

    const profile: ForjaProfile = {
      name: input.name.trim() || 'Atleta',
      age: input.age,
      sex: input.sex,
      heightCm: input.heightCm,
      startWeightKg: input.weightKg,
      currentWeightKg: input.weightKg,
      goalWeightKg: input.goalWeightKg,
      goal: input.goal,
      weeklyRatePct: input.goal === 'lose' ? -0.65 : input.goal === 'gain' ? 0.25 : 0,
      avgDailySteps: 4500,
      trainingDaysPerWeek: input.trainingDaysPerWeek,
      gymName: input.gymName.trim() || 'SmartFit',
      currentTdeeKcal: targets.estimatedTdeeKcal,
      targetKcal: targets.targetKcal,
      targetProteinG: targets.proteinG,
      targetCarbsG: targets.carbsG,
      targetFatG: targets.fatG,
      targetFiberG: targets.fiberG,
      proteinPerMealG: targets.proteinPerMealG,
      referenceWeightKg: targets.referenceWeightKg,
      trainingDayExtraCarbsG: targets.trainingDayExtraCarbsG,
      configured: true,
      updatedAt: new Date().toISOString(),
    };

    const nextMemories = [...get().memories];
    if (input.careZonesNote.trim()) {
      nextMemories.unshift(
        createMemoryItem({
          layer: 'semantic',
          category: 'lesion_molestia',
          content: input.careZonesNote.trim(),
        })
      );
    }
    if (input.foodLikesNote.trim()) {
      nextMemories.unshift(
        createMemoryItem({
          layer: 'semantic',
          category: 'preferencia_comida',
          content: `Alimentos favoritos: ${input.foodLikesNote.trim()}`,
        })
      );
    }

    const weeklyMenu = buildStarterColombianMenu({
      targetKcal: profile.targetKcal,
      targetProteinG: profile.targetProteinG,
      weekStartDate: new Date().toISOString().slice(0, 10),
    });

    const aiSettings = {
      ...get().aiSettings,
      ...(input.geminiApiKey.trim() ? { geminiApiKey: input.geminiApiKey.trim() } : {}),
    };

    // Sync weight & goal weight directly into openGym's store (single source of truth!)
    useStore.getState().update((s: Record<string, unknown>) => {
      logWeighIn(s, input.weightKg);
      s.targetW = input.goalWeightKg;
      s.lang = 'es';
      s.langAuto = false;
    });

    if (input.installSmartFitRoutines) {
      get().installSmartFitRoutinesInOpenGym();
    }

    set({ profile, aiSettings, weeklyMenu, memories: nextMemories });
    persistForja(snapshot(get()));
    useUI.getState().toast('Plan Forja calibrado y sincronizado con openGym');
  },

  installSmartFitRoutinesInOpenGym: () => {
    const smartfit = buildSmartFitOpenGymRoutines();
    useStore.getState().update((s: Record<string, unknown>) => {
      const existing = Array.isArray(s.routines) ? (s.routines as Array<{ name?: string; id: string }>) : [];
      const removedIds = new Set(
        existing.filter((r) => String(r.name ?? '').startsWith('SmartFit ')).map((r) => r.id)
      );
      const kept = existing.filter((r) => !removedIds.has(r.id));
      const newRoutines = smartfit.map((r) => ({
        id: r.id,
        name: r.name,
        emoji: r.emoji,
        ex: r.ex,
      }));
      s.routines = [...newRoutines, ...kept];
      const rawWeek =
        typeof s.week === 'object' && s.week !== null ? { ...(s.week as Record<string, unknown>) } : {};
      const nextWeek: Record<number, string[]> = {};
      for (const [k, v] of Object.entries(rawWeek)) {
        const list = (Array.isArray(v) ? v : v ? [v] : [])
          .map((id) => String(id))
          .filter((id) => !removedIds.has(id));
        if (list.length > 0) nextWeek[Number(k)] = list;
      }
      for (const r of smartfit) {
        nextWeek[r.weekday] = [r.id];
      }
      s.week = nextWeek;
      s.scheduleMode = 'week';
    });
    useUI.getState().toast('Rutina SmartFit (Lu · Mi · Vi con animaciones MP4) cargada en Plan');
  },

  addMeals: (entries) => {
    const now = new Date().toISOString();
    const created: MealEntry[] = entries.map((e, i) => ({
      ...e,
      id: `meal_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      createdAt: now,
    }));
    set((s) => ({ meals: [...created, ...s.meals] }));
    persistForja(snapshot(get()));
    const kcal = Math.round(created.reduce((a, m) => a + m.kcal, 0));
    useUI.getState().toast(`Registrado (+${kcal} kcal)`);
  },

  deleteMeal: (id) => {
    set((s) => ({ meals: s.meals.filter((m) => m.id !== id) }));
    persistForja(snapshot(get()));
  },

  repeatYesterdayMeals: (targetDate) => {
    const d = new Date(`${targetDate}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    const yesterday = d.toISOString().slice(0, 10);
    const prev = get().meals.filter((m) => m.date === yesterday);
    if (prev.length === 0) {
      useUI.getState().toast('No hay comidas registradas ayer para repetir');
      return;
    }
    get().addMeals(
      prev.map(({ id: _id, createdAt: _c, ...rest }) => ({
        ...rest,
        date: targetDate,
      }))
    );
  },

  toggleShoppingItem: (itemId) => {
    set((s) => ({
      weeklyMenu: {
        ...s.weeklyMenu,
        shoppingList: s.weeklyMenu.shoppingList.map((i) =>
          i.id === itemId ? { ...i, checked: !i.checked } : i
        ),
      },
    }));
    persistForja(snapshot(get()));
  },

  regenerateMenu: () => {
    const p = get().profile;
    const weeklyMenu = buildStarterColombianMenu({
      targetKcal: p.targetKcal,
      targetProteinG: p.targetProteinG,
      weekStartDate: new Date().toISOString().slice(0, 10),
    });
    set({ weeklyMenu });
    persistForja(snapshot(get()));
    useUI.getState().toast('Menú semanal colombiano actualizado a tus macros');
  },

  logWeightToOpenGym: (weightKg) => {
    if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 350) return;
    useStore.getState().update((s: Record<string, unknown>) => {
      logWeighIn(s, weightKg);
    });
    set((s) => ({
      profile: {
        ...s.profile,
        currentWeightKg: weightKg,
        updatedAt: new Date().toISOString(),
      },
    }));
    persistForja(snapshot(get()));
    useUI.getState().toast(`Peso ${weightKg} kg guardado en openGym`);
  },

  updateAiSettings: (patch) => {
    set((s) => ({ aiSettings: { ...s.aiSettings, ...patch } }));
    persistForja(snapshot(get()));
    useUI.getState().toast('Ajustes de IA guardados localmente');
  },

  addMemory: (params) => {
    const item = createMemoryItem(params);
    set((s) => ({ memories: [item, ...s.memories] }));
    persistForja(snapshot(get()));
  },

  toggleMemoryActive: (id) => {
    set((s) => ({
      memories: s.memories.map((m) =>
        m.id === id ? { ...m, active: !m.active, updatedAt: new Date().toISOString() } : m
      ),
    }));
    persistForja(snapshot(get()));
  },

  deleteMemory: (id) => {
    set((s) => ({ memories: s.memories.filter((m) => m.id !== id) }));
    persistForja(snapshot(get()));
  },

  markInjuryFollowedUp: (id, resolved) => {
    const nextExpiry = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
    set((s) => ({
      memories: s.memories.map((m) =>
        m.id === id
          ? {
              ...m,
              active: !resolved,
              followedUp: true,
              expiresAt: resolved ? m.expiresAt : nextExpiry,
              updatedAt: new Date().toISOString(),
            }
          : m
      ),
      injuryFollowUps: s.injuryFollowUps.filter((m) => m.id !== id),
    }));
    persistForja(snapshot(get()));
  },

  sendCoachMessage: async ({ text, image, audio, isWeeklyReview }) => {
    const state = get();
    const userMsg: CoachMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content:
        text.trim() ||
        (isWeeklyReview
          ? 'Haz mi Revisión Semanal completa.'
          : audio
            ? `🎙️ Nota de voz (${audio.durationSec}s)`
            : '📷 Foto enviada al Coach'),
      attachmentPreview: image?.previewUrl,
      createdAt: new Date().toISOString(),
    };

    set((s) => ({
      chatMessages: [...s.chatMessages, userMsg],
      coachThinking: true,
    }));

    try {
      const S = useStore.getState().S as {
        workouts?: Array<{ d?: string; name?: string; vol?: number }>;
        routines?: Array<{ name?: string; ex?: unknown[] }>;
      };
      const recentWorkouts = (Array.isArray(S?.workouts) ? S.workouts : [])
        .slice(-6)
        .map((w) => `${w.d ?? ''}: ${w.name ?? 'Sesión'} (vol ${Math.round(w.vol ?? 0)} kg)`)
        .join('; ') || 'Aún sin entrenamientos completados';
      const routinesSummary = (Array.isArray(S?.routines) ? S.routines : [])
        .map((r) => `${r.name ?? 'Rutina'} (${Array.isArray(r.ex) ? r.ex.length : 0} ej.)`)
        .join(', ') || 'Sin rutinas aún';

      const weights = getOpenGymWeights(state.profile.currentWeightKg);
      const patterns = computeForjaPatterns(state.meals, state.profile);

      const res = await runForjaCoachTurn({
        settings: state.aiSettings,
        profile: state.profile,
        meals: state.meals,
        weights,
        memories: state.memories,
        patterns,
        recentWorkoutsSummary: recentWorkouts,
        routinesSummary,
        history: state.chatMessages,
        userText: text,
        image: image ? { base64: image.base64, mimeType: image.mimeType } : undefined,
        audio: audio ? { base64: audio.base64, mimeType: audio.mimeType } : undefined,
        isWeeklyReview,
      });

      const assistantMsg: CoachMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        previewCards: res.previewCards,
        createdAt: new Date().toISOString(),
      };
      set((s) => ({
        chatMessages: [...s.chatMessages, assistantMsg],
        coachThinking: false,
      }));
      persistForja(snapshot(get()));
    } catch (err) {
      const errMsg: CoachMessage = {
        id: `msg_e_${Date.now()}`,
        role: 'assistant',
        content: `No pude conectar con Gemini: ${err instanceof Error ? err.message : String(err)}`,
        createdAt: new Date().toISOString(),
      };
      set((s) => ({
        chatMessages: [...s.chatMessages, errMsg],
        coachThinking: false,
      }));
      persistForja(snapshot(get()));
    }
  },

  confirmPreviewCard: (messageId, cardId) => {
    const msg = get().chatMessages.find((m) => m.id === messageId);
    const card = msg?.previewCards?.find((c) => c.id === cardId);
    if (!card || card.status !== 'pending') return;

    let previousSnapshot: Record<string, unknown> = {};

    if (card.type === 'update_nutrition_targets') {
      const p = get().profile;
      previousSnapshot = {
        targetKcal: p.targetKcal,
        currentTdeeKcal: p.currentTdeeKcal,
        targetProteinG: p.targetProteinG,
        targetCarbsG: p.targetCarbsG,
        targetFatG: p.targetFatG,
      };
      const newKcal = Number(card.payload.targetKcal) || p.targetKcal;
      const newTdee = Number(card.payload.tdeeKcal) || p.currentTdeeKcal;
      const recomputed = calculateMacroTargets({
        weightKg: p.currentWeightKg,
        heightCm: p.heightCm,
        age: p.age,
        sex: p.sex,
        goal: p.goal,
        weeklyRatePct: p.weeklyRatePct,
        avgDailySteps: p.avgDailySteps,
        trainingDaysPerWeek: p.trainingDaysPerWeek,
        overrideTdeeKcal: newTdee,
      });
      set((s) => ({
        profile: {
          ...s.profile,
          currentTdeeKcal: newTdee,
          targetKcal: newKcal,
          targetProteinG: recomputed.proteinG,
          targetCarbsG: Math.max(80, Math.round((newKcal - recomputed.proteinG * 4 - recomputed.fatG * 9) / 4)),
          targetFatG: recomputed.fatG,
          updatedAt: new Date().toISOString(),
        },
      }));
      useUI.getState().toast(`Meta actualizada a ${newKcal} kcal/día`);
    } else if (card.type === 'save_memory') {
      const mem = createMemoryItem({
        layer: (card.payload.layer as MemoryLayer) || 'episodic_temp',
        category: (card.payload.category as MemoryCategory) || 'horario_rutina',
        content: String(card.payload.content || card.summary),
        expiresInDays: typeof card.payload.expiresInDays === 'number' ? card.payload.expiresInDays : 7,
      });
      previousSnapshot = { createdMemoryId: mem.id };
      set((s) => ({ memories: [mem, ...s.memories] }));
      useUI.getState().toast('Guardado en tu memoria transparente');
    } else if (card.type === 'load_smartfit_routines') {
      get().installSmartFitRoutinesInOpenGym();
    } else if (card.type === 'build_day_routine') {
      const todayIso = new Date().toISOString().slice(0, 10);
      const rawEx = Array.isArray(card.payload.exercises)
        ? (card.payload.exercises as Array<{
            id: string;
            sets: number;
            reps?: number;
            sec?: number;
            weight: number;
          }>)
        : [];
      const routineId = `aliado_day_${Date.now().toString(36)}`;
      const routineName = String(card.payload.routineName || card.title || 'Hoy · Rutina Aliado');
      const emoji = String(card.payload.emoji || 'machine');

      useStore.getState().update((s: Record<string, unknown>) => {
        const dayPlan =
          typeof s.dayPlan === 'object' && s.dayPlan !== null
            ? { ...(s.dayPlan as Record<string, unknown>) }
            : {};
        previousSnapshot = {
          createdRoutineId: routineId,
          prevDayPlanValue: dayPlan[todayIso] ?? null,
          todayIso,
        };
        const existing = Array.isArray(s.routines)
          ? (s.routines as Array<{ id: string; name?: string }>)
          : [];
        const kept = existing.filter((r) => !String(r.name ?? '').startsWith('Hoy · '));
        s.routines = [
          {
            id: routineId,
            name: routineName,
            emoji,
            ex: rawEx.map((e) => ({
              id: e.id,
              sets: e.sets,
              ...(e.sec ? { sec: e.sec } : { reps: e.reps ?? 12 }),
              weight: e.weight ?? 0,
            })),
          },
          ...kept,
        ];
        dayPlan[todayIso] = routineId;
        s.dayPlan = dayPlan;
      });
      set({
        todayPlan: {
          date: todayIso,
          routineId,
          routine: {
            routineName,
            emoji,
            focusLabel: routineName.replace(/^Hoy\s*·\s*/i, ''),
            estimatedMinutes: rawEx.length <= 4 ? 30 : 42,
            exercises: rawEx.map((e) => ({
              id: e.id,
              name: String((e as { name?: string }).name || e.id),
              sets: e.sets,
              ...(e.sec ? { sec: e.sec } : { reps: e.reps ?? 12 }),
              weight: e.weight ?? 0,
            })),
            rationale: card.rationale || 'Sesión personalizada por tu Agente Aliado.',
            guardrailNote: card.guardrailNote,
          },
        },
      });
      useUI.getState().toast(`"${routineName}" lista para hoy`);
    }

    set((s) => ({
      chatMessages: s.chatMessages.map((m) =>
        m.id !== messageId
          ? m
          : {
              ...m,
              previewCards: m.previewCards?.map((c) =>
                c.id === cardId ? { ...c, status: 'confirmed', previousSnapshot } : c
              ),
            }
      ),
    }));
    persistForja(snapshot(get()));
  },

  rejectPreviewCard: (messageId, cardId) => {
    set((s) => ({
      chatMessages: s.chatMessages.map((m) =>
        m.id !== messageId
          ? m
          : {
              ...m,
              previewCards: m.previewCards?.map((c) =>
                c.id === cardId ? { ...c, status: 'rejected' } : c
              ),
            }
      ),
    }));
    persistForja(snapshot(get()));
  },

  undoPreviewCard: (messageId, cardId) => {
    const msg = get().chatMessages.find((m) => m.id === messageId);
    const card = msg?.previewCards?.find((c) => c.id === cardId);
    if (!card || card.status !== 'confirmed' || !card.previousSnapshot) return;

    if (card.type === 'update_nutrition_targets') {
      const snap = card.previousSnapshot;
      set((s) => ({
        profile: {
          ...s.profile,
          targetKcal: Number(snap.targetKcal) || s.profile.targetKcal,
          currentTdeeKcal: Number(snap.currentTdeeKcal) || s.profile.currentTdeeKcal,
          targetProteinG: Number(snap.targetProteinG) || s.profile.targetProteinG,
          targetCarbsG: Number(snap.targetCarbsG) || s.profile.targetCarbsG,
          targetFatG: Number(snap.targetFatG) || s.profile.targetFatG,
        },
      }));
    } else if (card.type === 'save_memory' && typeof card.previousSnapshot.createdMemoryId === 'string') {
      const memId = card.previousSnapshot.createdMemoryId;
      set((s) => ({ memories: s.memories.filter((m) => m.id !== memId) }));
    } else if (
      card.type === 'build_day_routine' &&
      typeof card.previousSnapshot.createdRoutineId === 'string'
    ) {
      const rid = card.previousSnapshot.createdRoutineId;
      const iso = String(card.previousSnapshot.todayIso || new Date().toISOString().slice(0, 10));
      const prevVal = card.previousSnapshot.prevDayPlanValue;
      useStore.getState().update((s: Record<string, unknown>) => {
        if (Array.isArray(s.routines)) {
          s.routines = (s.routines as Array<{ id: string }>).filter((r) => r.id !== rid);
        }
        const dayPlan =
          typeof s.dayPlan === 'object' && s.dayPlan !== null
            ? { ...(s.dayPlan as Record<string, unknown>) }
            : {};
        if (prevVal === null || prevVal === undefined) delete dayPlan[iso];
        else dayPlan[iso] = prevVal;
        s.dayPlan = dayPlan;
      });
      useUI.getState().toast('Rutina de hoy revertida');
    }

    set((s) => ({
      chatMessages: s.chatMessages.map((m) =>
        m.id !== messageId
          ? m
          : {
              ...m,
              previewCards: m.previewCards?.map((c) =>
                c.id === cardId ? { ...c, status: 'undone' } : c
              ),
            }
      ),
    }));
    persistForja(snapshot(get()));
    useUI.getState().toast('Cambio revertido');
  },
}));

export { COLOMBIAN_FOODS_CATALOG, computeAdaptiveTdee };
