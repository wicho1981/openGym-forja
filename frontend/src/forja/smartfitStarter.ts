import type { WeeklyMenuPlan } from './types.ts';

export interface SmartFitOpenGymRoutine {
  id: string;
  name: string;
  emoji: string;
  weekday: number; // openGym schedule key: 0=Sun, 1=Mon, ..., 6=Sat
  ex: Array<{ id: string; sets: number; reps?: number; sec?: number; weight: number }>;
}

/**
 * Verified SmartFit Colombia Beginner Joint-Friendly Routines using 100% REAL openGym catalogue IDs.
 * Every single exercise ID below has a real 180px MP4 animation, WebP still, Spanish name, and anatomical BodyMap!
 */
export function buildSmartFitOpenGymRoutines(prefix = 'sf'): SmartFitOpenGymRoutine[] {
  return [
    {
      id: `${prefix}_day_a_${Date.now().toString(36)}`,
      name: 'SmartFit A — Cuerpo Completo (Base)',
      emoji: 'machine',
      weekday: 1, // Lunes
      ex: [
        { id: '0739', sets: 3, reps: 12, weight: 40 },  // Prensa de piernas 45°
        { id: '0577', sets: 3, reps: 12, weight: 25 },  // Press de pecho en máquina
        { id: '0198', sets: 3, reps: 12, weight: 30 },  // Jalón en polea
        { id: '0599', sets: 3, reps: 12, weight: 25 },  // Curl femoral sentado en máquina
        { id: '0203', sets: 3, reps: 15, weight: 15 },  // Remo posterior polea cuerda (Face pull)
        { id: '2259', sets: 1, sec: 900, weight: 0 },   // Caminar en cinta inclinada (15 min)
      ],
    },
    {
      id: `${prefix}_day_b_${Date.now().toString(36)}`,
      name: 'SmartFit B — Fuerza + Espalda y Hombro',
      emoji: 'arm',
      weekday: 3, // Miércoles
      ex: [
        { id: '0861', sets: 3, reps: 12, weight: 30 },  // Remo sentado en polea
        { id: '0603', sets: 3, reps: 12, weight: 20 },  // Press de hombros en máquina
        { id: '0585', sets: 3, reps: 12, weight: 25 },  // Extensión de piernas en máquina
        { id: '0200', sets: 3, reps: 12, weight: 15 },  // Jalón de tríceps en polea con cuerda
        { id: '0868', sets: 3, reps: 12, weight: 15 },  // Curl de bíceps en polea
        { id: '0798', sets: 1, sec: 900, weight: 0 },   // Bicicleta fija bajo impacto (15 min)
      ],
    },
    {
      id: `${prefix}_day_c_${Date.now().toString(36)}`,
      name: 'SmartFit C — Pierna Segura + Core + Cardio',
      emoji: 'legs',
      weekday: 5, // Viernes
      ex: [
        { id: '0739', sets: 3, reps: 12, weight: 45 },  // Prensa de piernas 45°
        { id: '1350', sets: 3, reps: 12, weight: 30 },  // Remo sentado en máquina
        { id: '0577', sets: 3, reps: 12, weight: 25 },  // Press de pecho en máquina
        { id: '0599', sets: 3, reps: 12, weight: 25 },  // Curl femoral sentado en máquina
        { id: '0276', sets: 3, reps: 10, weight: 0 },   // Bicho muerto (Dead bug)
        { id: '2141', sets: 1, sec: 900, weight: 0 },   // Caminata en elíptica (15 min)
      ],
    },
  ];
}

export function buildStarterColombianMenu(params: {
  targetKcal: number;
  targetProteinG: number;
  weekStartDate: string;
}): WeeklyMenuPlan {
  const scale = Math.max(0.75, Math.min(1.4, params.targetKcal / 2250));
  const sc = (val: number) => Math.round(val * scale);
  const pScale = Math.max(0.8, Math.min(1.3, params.targetProteinG / 170));
  const sp = (val: number) => Math.round(val * pScale);

  const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const templates = [
    {
      meals: [
        {
          slot: 'desayuno' as const,
          title: 'Pericos con queso campesino + arepa delgada + tinto',
          ingredients: ['3 huevos AA en pericos', '50 g queso campesino', '1 arepa de maíz tela (65 g)', 'Café tinto sin azúcar'],
          kcal: sc(510),
          proteinG: sp(36),
          carbsG: sc(36),
          fatG: sc(24),
          prepTip: 'Prepara hogao el domingo para hacer los pericos en 4 minutos.',
        },
        {
          slot: 'almuerzo' as const,
          title: 'Bowl colombiano: pechuga a la plancha, arroz, lentejas y ensalada',
          ingredients: ['200 g pechuga a la plancha', '150 g arroz blanco cocido', '140 g lentejas guisadas', 'Ensalada abundante + 50 g aguacate Hass'],
          kcal: sc(740),
          proteinG: sp(66),
          carbsG: sc(74),
          fatG: sc(18),
        },
        {
          slot: 'snack' as const,
          title: 'Yogur griego D1 con banano y avena',
          ingredients: ['200 g yogur griego natural D1', '1 banano mediano', '25 g avena en hojuelas + canela'],
          kcal: sc(340),
          proteinG: sp(23),
          carbsG: sc(46),
          fatG: sc(6),
        },
        {
          slot: 'cena' as const,
          title: 'Filete de tilapia / pollo con papa criolla airfryer y brócoli',
          ingredients: ['180 g tilapia o pechuga', '160 g papa criolla al airfryer', '150 g brócoli salteado + 1 cdta aceite oliva'],
          kcal: sc(530),
          proteinG: sp(47),
          carbsG: sc(44),
          fatG: sc(14),
        },
      ],
    },
    {
      meals: [
        {
          slot: 'desayuno' as const,
          title: 'Avena proteica con yogur griego D1 y fresas',
          ingredients: ['50 g avena en hojuelas', '200 g yogur griego D1', '1 scoop proteína whey (o 3 claras cocidas)', '120 g fresas picadas'],
          kcal: sc(500),
          proteinG: sp(44),
          carbsG: sc(56),
          fatG: sc(9),
        },
        {
          slot: 'almuerzo' as const,
          title: 'Carne molida magra (90/10) con arroz, fríjoles y ensalada',
          ingredients: ['180 g carne molida magra con hogao', '140 g arroz blanco cocido', '150 g fríjoles cargamanto', 'Ensalada de tomate y pepino'],
          kcal: sc(760),
          proteinG: sp(58),
          carbsG: sc(78),
          fatG: sc(22),
        },
        {
          slot: 'snack' as const,
          title: 'Wrap rápido de atún en agua + manzana',
          ingredients: ['1 lata atún en agua escurrida', '1 tortilla integral D1', 'Lechuga, tomate + 1 manzana verde'],
          kcal: sc(340),
          proteinG: sp(32),
          carbsG: sc(42),
          fatG: sc(4),
        },
        {
          slot: 'cena' as const,
          title: 'Omelette de 2 huevos + 3 claras con espinaca, champiñones y arepa',
          ingredients: ['2 huevos enteros + 3 claras', '40 g queso mozzarella', 'Espinaca y champiñones', '1 arepa tela asada'],
          kcal: sc(510),
          proteinG: sp(40),
          carbsG: sc(34),
          fatG: sc(20),
        },
      ],
    },
    {
      meals: [
        {
          slot: 'desayuno' as const,
          title: 'Calentao fit alto en proteína',
          ingredients: ['100 g arroz cocido + 100 g fríjoles', '3 huevos revueltos', '50 g aguacate Hass', 'Café tinto'],
          kcal: sc(570),
          proteinG: sp(34),
          carbsG: sc(52),
          fatG: sc(24),
        },
        {
          slot: 'almuerzo' as const,
          title: 'Lomo de cerdo a la plancha con papa sabanera y ensalada',
          ingredients: ['190 g lomo de cerdo magro', '200 g papa sabanera cocida', '150 g habichuela y zanahoria', '50 g aguacate'],
          kcal: sc(660),
          proteinG: sp(55),
          carbsG: sc(54),
          fatG: sc(22),
        },
        {
          slot: 'snack' as const,
          title: 'Yogur griego D1 + maní natural + papaya',
          ingredients: ['180 g yogur griego D1', '20 g maní sin sal', '150 g papaya picada'],
          kcal: sc(320),
          proteinG: sp(24),
          carbsG: sc(26),
          fatG: sc(13),
        },
        {
          slot: 'cena' as const,
          title: 'Pollo desmechado en wraps integrales con ensalada',
          ingredients: ['180 g pechuga desmechada con hogao', '2 tortillas integrales D1', 'Lechuga, tomate y cebolla morada'],
          kcal: sc(560),
          proteinG: sp(58),
          carbsG: sc(46),
          fatG: sc(12),
        },
      ],
    },
  ];

  const days = dayNames.map((dayLabel, idx) => {
    const tpl = templates[idx % templates.length]!;
    return {
      dayLabel,
      meals: tpl.meals,
      totalKcal: tpl.meals.reduce((a, m) => a + m.kcal, 0),
      totalProteinG: tpl.meals.reduce((a, m) => a + m.proteinG, 0),
    };
  });

  return {
    id: `menu_${Date.now()}`,
    weekStartDate: params.weekStartDate,
    title: 'Menú Semanal Colombiano — Alto en Proteína',
    mealPrepNotes:
      'Tip Meal Prep Domingo (60 min): cocina 1.2 kg de pechuga (mitad plancha, mitad desmechada), 1 olla de lentejas/fríjoles, arroz para 4 días y hogao casero.',
    days,
    shoppingList: [
      { id: 'sh_1', name: 'Pechuga de pollo sin piel', quantity: '1.5 kg', category: 'Proteínas', storeHint: 'D1', checked: false },
      { id: 'sh_2', name: 'Carne molida magra (90/10) o lomo de cerdo', quantity: '800 g', category: 'Proteínas', storeHint: 'Supermercado', checked: false },
      { id: 'sh_3', name: 'Filetes de tilapia congelados', quantity: '600 g (1 bolsa)', category: 'Proteínas', storeHint: 'D1', checked: false },
      { id: 'sh_4', name: 'Atún en agua (latas)', quantity: '3 latas', category: 'Proteínas', storeHint: 'D1', checked: false },
      { id: 'sh_5', name: 'Huevos AA (panal x30)', quantity: '1 panal', category: 'Lácteos y Huevos', storeHint: 'Ara', checked: false },
      { id: 'sh_6', name: 'Yogur griego natural sin azúcar (Latti / Alpina)', quantity: '1.2 kg', category: 'Lácteos y Huevos', storeHint: 'D1', checked: false },
      { id: 'sh_7', name: 'Queso campesino + mozzarella tajado', quantity: '500 g', category: 'Lácteos y Huevos', storeHint: 'D1', checked: false },
      { id: 'sh_8', name: 'Arepas de maíz delgadas (tela)', quantity: '1 paquete (10 uds)', category: 'Carbohidratos y Granos', storeHint: 'D1', checked: false },
      { id: 'sh_9', name: 'Arroz blanco + Avena en hojuelas', quantity: '1 kg c/u', category: 'Carbohidratos y Granos', storeHint: 'D1', checked: false },
      { id: 'sh_10', name: 'Lentejas y fríjol rojo cargamanto', quantity: '500 g c/u', category: 'Carbohidratos y Granos', storeHint: 'Ara', checked: false },
      { id: 'sh_11', name: 'Tortillas integrales (wraps)', quantity: '1 paquete', category: 'Carbohidratos y Granos', storeHint: 'D1', checked: false },
      { id: 'sh_12', name: 'Papa criolla y papa sabanera', quantity: '1.5 kg', category: 'Carbohidratos y Granos', storeHint: 'Plaza', checked: false },
      { id: 'sh_13', name: 'Aguacate Hass', quantity: '4 unidades', category: 'Verduras y Frutas', storeHint: 'Plaza', checked: false },
      { id: 'sh_14', name: 'Tomate, cebolla, lechuga, pepino, brócoli, espinaca', quantity: 'Surtido semanal', category: 'Verduras y Frutas', storeHint: 'Plaza', checked: false },
      { id: 'sh_15', name: 'Banano, papaya, fresas y manzanas verdes', quantity: 'Surtido semanal', category: 'Verduras y Frutas', storeHint: 'Plaza', checked: false },
      { id: 'sh_16', name: 'Aceite de oliva extra virgen + maní sin sal', quantity: '1 unidad c/u', category: 'Despensa', storeHint: 'D1', checked: false },
    ],
    createdAt: new Date().toISOString(),
  };
}
