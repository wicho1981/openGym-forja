export interface CristianCoachBrief {
  weekNumber: number;
  weekTitle: string;
  updatedAt: string;
  greetingNote: string;
  weeklyFocus: string[];
  kneeProtocolNote: string;
  nutritionRuleNote: string;
}

export const CRISTIAN_PROFILE_DEFAULTS = {
  name: 'Cristian',
  fullName: 'Cristian Noguera',
  age: 25,
  sex: 'male' as const,
  heightCm: 175,
  startWeightKg: 150,
  currentWeightKg: 150,
  goalWeightKg: 95,
  goal: 'lose' as const,
  weeklyRatePct: -0.6,
  avgDailySteps: 4800,
  trainingDaysPerWeek: 5,
  gymName: 'SmartFit',
  // Mifflin-St Jeor (25y, 175cm, 150kg) BMR ~2474, TDEE ~3450 (5d gym) -> sustainable 2550 kcal
  currentTdeeKcal: 3450,
  targetKcal: 2550,
  // Adjusted Body Weight (ABW = 95 kg) x 1.9 g/kg = 180 g protein
  targetProteinG: 180,
  targetCarbsG: 265,
  targetFatG: 85,
  targetFiberG: 34,
  proteinPerMealG: 40,
  referenceWeightKg: 95,
  trainingDayExtraCarbsG: 20,
};

export const CRISTIAN_WEEK_BRIEF: CristianCoachBrief = {
  weekNumber: 1,
  weekTitle: 'Semana 1 · Base Inteligente y Rodillas Blindadas',
  updatedAt: '2026-12-22',
  greetingNote:
    'Cristian, arrancamos en serio pero con cabeza: tienes 25 años y vas 5 días, eso es una ventaja enorme. Esta primera semana nos enfocamos en dominar las máquinas guiadas, cuidar tus rodillas y perfeccionar tu sistema real de comida sin pelearte con lo que cocinan en casa.',
  weeklyFocus: [
    '5 sesiones estructuradas: solo 2 días tocan pierna (con curl femoral primero para lubricar rodillas) y 3 días blindan tren superior + cardio sin impacto.',
    'Meta diaria sostenible: ~2.550 kcal y 180 g de proteína (sin pasar hambre).',
    'Al terminar cada entreno marca Suave / Justo / Pesado y el domingo me mandas tu reporte para subirte cargas en Semana 2.',
  ],
  kneeProtocolNote:
    'Protocolo rodillas: cero saltos, cero trote de impacto. En Prensa 45° coloca los pies arriba en la plataforma y baja solo hasta donde tu rodilla se sienta 100% firme y sin molestia.',
  nutritionRuleNote:
    'Tu desayuno (3 huevos + arepa de tela) y tu almuerzo (proteína + papa criolla + pepino/verduras Ara) ya son una base brutal. El truco ganador: agrega un snack proteico en la tarde y un apoyo de proteína en la cena de casa.',
};

export interface CristianQuickMeal {
  id: string;
  slot: 'desayuno' | 'almuerzo' | 'snack' | 'cena';
  label: string;
  subtitle: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  grams: number;
  recommended?: boolean;
}

export const CRISTIAN_MEAL_SYSTEM: CristianQuickMeal[] = [
  // DESAYUNO
  {
    id: 'cr_des_pro',
    slot: 'desayuno',
    label: '3 huevos + arepa de tela + queso campesino',
    subtitle: 'Tu desayuno base mejorado (+11g prot para aguantar sin hambre)',
    kcal: 495,
    proteinG: 34,
    carbsG: 31,
    fatG: 25,
    fiberG: 3,
    grams: 280,
    recommended: true,
  },
  {
    id: 'cr_des_base',
    slot: 'desayuno',
    label: '3 huevos + 1 arepa de tela',
    subtitle: 'Tu desayuno base tradicional',
    kcal: 380,
    proteinG: 24,
    carbsG: 29,
    fatG: 18,
    fiberG: 2.5,
    grams: 225,
  },
  // ALMUERZO
  {
    id: 'cr_alm_pollo',
    slot: 'almuerzo',
    label: 'Pechuga + papa criolla + pepino / verduras Ara',
    subtitle: '220g pechuga + 200g papa criolla + 180g ensalada/mix Ara',
    kcal: 615,
    proteinG: 72,
    carbsG: 50,
    fatG: 11,
    fiberG: 8,
    grams: 600,
    recommended: true,
  },
  {
    id: 'cr_alm_cerdo',
    slot: 'almuerzo',
    label: 'Lomo de cerdo + papa criolla + verduras Ara',
    subtitle: '200g lomo cerdo plancha + 200g papa criolla + mix verduras Ara',
    kcal: 605,
    proteinG: 59,
    carbsG: 50,
    fatG: 16,
    fiberG: 8,
    grams: 580,
  },
  {
    id: 'cr_alm_res',
    slot: 'almuerzo',
    label: 'Carne de res + papa criolla + pepino / verduras Ara',
    subtitle: '200g res plancha + 200g papa criolla + ensalada/mix Ara',
    kcal: 630,
    proteinG: 61,
    carbsG: 50,
    fatG: 18,
    fiberG: 8,
    grams: 580,
  },
  // SNACK ESCUDO PROTEICO (el puente clave antes de la cena de casa)
  {
    id: 'cr_snk_griego',
    slot: 'snack',
    label: 'Escudo tarde: Yogur griego D1/Ara + banano',
    subtitle: '200g yogur griego sin azúcar + 1 banano mediano',
    kcal: 245,
    proteinG: 21,
    carbsG: 34,
    fatG: 4,
    fiberG: 3,
    grams: 310,
    recommended: true,
  },
  {
    id: 'cr_snk_atun',
    slot: 'snack',
    label: 'Escudo tarde: 1 lata de atún en agua',
    subtitle: 'Proteína pura rápida y barata del Ara/D1',
    kcal: 135,
    proteinG: 29,
    carbsG: 0,
    fatG: 1.5,
    fiberG: 0,
    grams: 115,
  },
  {
    id: 'cr_snk_whey',
    slot: 'snack',
    label: 'Escudo tarde: 1 scoop proteína o 3 huevos tibios',
    subtitle: 'Ideal post-entreno antes de llegar a cenar en casa',
    kcal: 160,
    proteinG: 25,
    carbsG: 4,
    fatG: 5,
    fiberG: 0,
    grams: 165,
  },
  // CENAS REALES DE CASA (sin culpa + escudo opcional)
  {
    id: 'cr_cen_arepa_queso_jamon',
    slot: 'cena',
    label: 'Cena casa: Arepa con queso y jamón',
    subtitle: '1 arepa + 50g queso campesino/mozzarella + 2 tajadas jamón',
    kcal: 440,
    proteinG: 22,
    carbsG: 42,
    fatG: 20,
    fiberG: 3,
    grams: 195,
  },
  {
    id: 'cr_cen_pure_salchicha',
    slot: 'cena',
    label: 'Cena casa: Puré de papa con salchicha',
    subtitle: 'Porción casera moderada (200g puré + 2 salchichas)',
    kcal: 540,
    proteinG: 16,
    carbsG: 46,
    fatG: 32,
    fiberG: 3.5,
    grams: 300,
  },
  {
    id: 'cr_cen_arepa_salchicha',
    slot: 'cena',
    label: 'Cena casa: Arepa con salchicha',
    subtitle: '1 arepa + 2 salchichas (sin exceso de salsa)',
    kcal: 485,
    proteinG: 15,
    carbsG: 40,
    fatG: 28,
    fiberG: 3,
    grams: 200,
  },
  {
    id: 'cr_cen_bollo_queso',
    slot: 'cena',
    label: 'Cena casa: Bollo limpio / mazorca con queso',
    subtitle: '1 bollo mediano + 60g queso costeño/campesino',
    kcal: 470,
    proteinG: 17,
    carbsG: 58,
    fatG: 18,
    fiberG: 4,
    grams: 240,
  },
  {
    id: 'cr_cen_patacon',
    slot: 'cena',
    label: 'Cena casa: Patacón con queso o carne',
    subtitle: '2 patacones medianos + queso o porción de proteína',
    kcal: 520,
    proteinG: 20,
    carbsG: 56,
    fatG: 23,
    fiberG: 4.5,
    grams: 230,
  },
  {
    id: 'cr_cen_escudo_extra',
    slot: 'cena',
    label: '+ Apoyo de proteína para la cena (+30g P)',
    subtitle: '100g pechuga guardada, 1 lata de atún o 2 huevos extra',
    kcal: 165,
    proteinG: 30,
    carbsG: 1,
    fatG: 4,
    fiberG: 0,
    grams: 105,
    recommended: true,
  },
];
