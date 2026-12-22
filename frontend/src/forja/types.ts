export type Sex = 'male' | 'female' | 'other';
export type GoalType = 'lose' | 'recomp' | 'maintain' | 'gain';
export type MealSlot = 'desayuno' | 'almuerzo' | 'cena' | 'snack';
export type MemoryLayer = 'semantic' | 'episodic_temp';
export type MemoryCategory =
  | 'preferencia_comida'
  | 'restriccion_comida'
  | 'lesion_molestia'
  | 'equipo_gym'
  | 'horario_rutina'
  | 'viaje_evento';

export interface ForjaProfile {
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  goalWeightKg: number;
  goal: GoalType;
  weeklyRatePct: number;
  avgDailySteps: number;
  trainingDaysPerWeek: number;
  gymName: string;
  currentTdeeKcal: number;
  targetKcal: number;
  targetProteinG: number;
  targetCarbsG: number;
  targetFatG: number;
  targetFiberG: number;
  proteinPerMealG: number;
  referenceWeightKg: number;
  trainingDayExtraCarbsG: number;
  configured: boolean;
  updatedAt: string;
}

export interface FoodPortion {
  label: string;
  grams: number;
}

export interface FoodItem {
  id: string;
  name: string;
  aliases: string[];
  category:
    | 'proteina'
    | 'carbohidrato'
    | 'legumbre'
    | 'lacteo'
    | 'grasa'
    | 'verdura'
    | 'fruta'
    | 'plato_colombiano'
    | 'd1_ara'
    | 'suplemento'
    | 'bebida';
  source: 'tcac_icbf' | 'd1_ara' | 'custom';
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  portions: FoodPortion[];
  defaultPortionIndex: number;
  storeHint?: 'D1' | 'Ara' | 'Plaza' | 'Supermercado';
  isCooked?: boolean;
  isFavorite?: boolean;
}

export interface MealEntry {
  id: string;
  date: string;
  time: string;
  slot: MealSlot;
  foodId?: string;
  name: string;
  grams: number;
  portionLabel?: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  source: 'catalog' | 'ai_text' | 'ai_voice' | 'ai_photo' | 'menu_plan' | 'quick_combo';
  isEstimated: boolean;
  createdAt: string;
}

export interface WeightSample {
  date: string;
  weightKg: number;
}

export interface WeeklyMenuMeal {
  slot: MealSlot;
  title: string;
  ingredients: string[];
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  prepTip?: string;
}

export interface WeeklyMenuDay {
  dayLabel: string;
  meals: WeeklyMenuMeal[];
  totalKcal: number;
  totalProteinG: number;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  storeHint: 'D1' | 'Ara' | 'Plaza' | 'Supermercado';
  checked: boolean;
}

export interface WeeklyMenuPlan {
  id: string;
  weekStartDate: string;
  title: string;
  mealPrepNotes: string;
  days: WeeklyMenuDay[];
  shoppingList: ShoppingItem[];
  createdAt: string;
}

export interface MemoryItem {
  id: string;
  layer: MemoryLayer;
  category: MemoryCategory;
  content: string;
  expiresAt: string | null;
  needsFollowUp: boolean;
  followedUp: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DetectedPattern {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'positive';
  metricTag: string;
}

export type PreviewActionType =
  | 'update_nutrition_targets'
  | 'save_memory'
  | 'update_weekly_menu'
  | 'load_smartfit_routines'
  | 'build_day_routine';

export interface PlannedExerciseDraft {
  id: string;
  name: string;
  sets: number;
  reps?: number;
  sec?: number;
  weight: number;
  reason?: string;
}

export interface PreviewCard {
  id: string;
  type: PreviewActionType;
  title: string;
  summary: string;
  diffLines: string[];
  rationale: string;
  guardrailNote?: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'confirmed' | 'rejected' | 'undone';
  previousSnapshot?: Record<string, unknown>;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachmentPreview?: string;
  previewCards?: PreviewCard[];
  createdAt: string;
}

export interface ForjaAiSettings {
  geminiApiKey: string;
  coachModel: string;
  fastModel: string;
}
