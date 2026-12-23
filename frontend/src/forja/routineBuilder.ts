import { EXIDX } from '../lib/exercises.ts';
import type { ForjaProfile, MemoryItem, PlannedExerciseDraft } from './types.ts';

type FocusArea = 'push' | 'pull' | 'legs' | 'full_body' | 'recovery_cardio';
type JointTag = 'knee_load' | 'shoulder_overhead' | 'lower_back_load';

interface CuratedCandidate {
  id: string;
  esName: string;
  area: 'chest' | 'back' | 'shoulders' | 'arms' | 'legs_quad' | 'legs_ham' | 'core' | 'cardio';
  sets: number;
  reps?: number;
  sec?: number;
  weight: number;
  jointTags: JointTag[];
}

/**
 * 100% verified openGym catalogue IDs with real 180px MP4 animations, WebP stills,
 * and joint-friendly SmartFit machine/cable/cardio coverage.
 */
const SMARTFIT_POOL: CuratedCandidate[] = [
  // Chest / Push
  { id: '0577', esName: 'Press de pecho en máquina', area: 'chest', sets: 3, reps: 12, weight: 25, jointTags: [] },
  { id: '0314', esName: 'Press inclinado con mancuernas', area: 'chest', sets: 3, reps: 12, weight: 10, jointTags: ['shoulder_overhead'] },
  { id: '0596', esName: 'Aperturas pec deck en máquina', area: 'chest', sets: 3, reps: 12, weight: 20, jointTags: [] },

  // Back / Pull
  { id: '0198', esName: 'Jalón al pecho en polea', area: 'back', sets: 3, reps: 12, weight: 30, jointTags: [] },
  { id: '0861', esName: 'Remo sentado en polea', area: 'back', sets: 3, reps: 12, weight: 30, jointTags: [] },
  { id: '1350', esName: 'Remo sentado en máquina', area: 'back', sets: 3, reps: 12, weight: 30, jointTags: [] },
  { id: '0203', esName: 'Remo posterior polea cuerda (Face pull)', area: 'back', sets: 3, reps: 15, weight: 15, jointTags: [] },

  // Shoulders
  { id: '0603', esName: 'Press de hombros en máquina', area: 'shoulders', sets: 3, reps: 12, weight: 20, jointTags: ['shoulder_overhead'] },
  { id: '0334', esName: 'Elevaciones laterales con mancuernas', area: 'shoulders', sets: 3, reps: 12, weight: 6, jointTags: [] },

  // Arms
  { id: '0200', esName: 'Extensión de tríceps en polea con cuerda', area: 'arms', sets: 3, reps: 12, weight: 15, jointTags: [] },
  { id: '0868', esName: 'Curl de bíceps en polea', area: 'arms', sets: 3, reps: 12, weight: 15, jointTags: [] },

  // Legs
  { id: '0739', esName: 'Prensa de piernas 45°', area: 'legs_quad', sets: 3, reps: 12, weight: 40, jointTags: ['knee_load'] },
  { id: '0585', esName: 'Extensión de piernas en máquina', area: 'legs_quad', sets: 3, reps: 12, weight: 25, jointTags: ['knee_load'] },
  { id: '0599', esName: 'Curl femoral sentado en máquina', area: 'legs_ham', sets: 3, reps: 12, weight: 25, jointTags: [] },

  // Core (safe for ~150kg / back-friendly)
  { id: '0276', esName: 'Bicho muerto (Dead bug)', area: 'core', sets: 3, reps: 10, weight: 0, jointTags: [] },

  // Low-impact Cardio
  { id: '2259', esName: 'Caminar en cinta inclinada', area: 'cardio', sets: 1, sec: 900, weight: 0, jointTags: [] },
  { id: '0798', esName: 'Bicicleta fija bajo impacto', area: 'cardio', sets: 1, sec: 900, weight: 0, jointTags: [] },
  { id: '2141', esName: 'Caminata en elíptica', area: 'cardio', sets: 1, sec: 900, weight: 0, jointTags: [] },
];

export function getExerciseTip(id: string): string {
  const tips: Record<string, string> = {
    '0739': 'Espalda bien apoyada en el respaldo; baja controlado sin despegar la zona lumbar y sin bloquear rodillas al subir.',
    '0577': 'Hombros atrás y abajo, codos a ~45° del torso. Empuja firme y controla 2–3 seg al volver.',
    '0198': 'Lleva la barra hacia la parte alta del pecho sacando pecho, sin columpiar la espalda.',
    '0861': 'Pecho erguido, jala llevando los codos hacia las costillas y aprieta escápulas 1 seg.',
    '1350': 'Apoya el pecho en el pad, hombros relajados abajo y controla el retorno sin tirones.',
    '0203': 'Jala la cuerda hacia tu frente separando las manos al final; ideal para salud de hombros.',
    '0599': 'Ajusta el rodillo sobre los tobillos; flexiona suave hasta abajo y sube sin golpear las placas.',
    '0585': 'Sube controlado hasta casi extender y baja despacio; evita pesos bruscos si la rodilla avisa.',
    '0603': 'Mantén el abdomen firme, empuja arriba sin arquear la espalda baja.',
    '0334': 'Sube hasta la altura de los hombros con codos ligeramente flexionados, sin balanceo.',
    '0200': 'Codos pegados al cuerpo; abre la cuerda abajo y vuelve despacio hasta 90°.',
    '0868': 'Codos quietos a los lados, sube apretando bíceps y baja controlado.',
    '0276': 'Espalda baja pegada al suelo todo el tiempo; extiende lento exhalando por la boca.',
    '2259': 'Ritmo constante donde puedas hablar frases cortas; inclinación moderada sin agarrarte fuerte.',
    '0798': 'Cadencia cómoda y fluida, resistencia media para cuidar rodillas y sumar gasto.',
    '2141': 'Paso largo y fluido sin rebotar; mantén el torso erguido.',
  };
  return tips[id] ?? 'Ejecuta con control (2 seg al subir, 3 seg al bajar) y respira fluido en cada repetición.';
}

export function getAlternativeExercisesFor(
  currentId: string,
  memories: MemoryItem[],
  excludeIds: string[] = []
): PlannedExerciseDraft[] {
  const careFlags = detectCareFlags(memories, '');
  const cur = SMARTFIT_POOL.find((c) => c.id === currentId);
  const blocked = new Set([currentId, ...excludeIds]);

  const safe = SMARTFIT_POOL.filter(
    (c) =>
      Boolean(EXIDX[c.id]) &&
      !blocked.has(c.id) &&
      !c.jointTags.some((tag) => careFlags.has(tag))
  );

  const sameArea = cur ? safe.filter((c) => c.area === cur.area) : [];
  const relatedMap: Record<CuratedCandidate['area'], CuratedCandidate['area'][]> = {
    legs_ham: ['legs_quad', 'core', 'cardio'],
    legs_quad: ['legs_ham', 'core', 'cardio'],
    chest: ['shoulders', 'arms', 'core'],
    shoulders: ['chest', 'arms', 'back'],
    back: ['arms', 'shoulders', 'core'],
    arms: ['chest', 'back', 'shoulders'],
    core: ['cardio', 'legs_ham', 'back'],
    cardio: ['core', 'legs_ham'],
  };
  const relatedAreas = cur ? relatedMap[cur.area] : ['core', 'cardio'];
  const secondary = safe.filter(
    (c) => (!cur || c.area !== cur.area) && relatedAreas.includes(c.area)
  );
  const rest = safe.filter(
    (c) => (!cur || c.area !== cur.area) && !relatedAreas.includes(c.area)
  );
  const picks = [...sameArea, ...secondary, ...rest].slice(0, 3);

  return picks.map((c) => ({
    id: c.id,
    name: c.esName,
    sets: c.sets,
    ...(c.sec ? { sec: c.sec } : { reps: c.reps ?? 12 }),
    weight: c.weight,
  }));
}

export function getSmartFitExercisePoolSummary(): string {
  return SMARTFIT_POOL.filter((c) => Boolean(EXIDX[c.id]))
    .map((c) => {
      const dur = c.sec ? `${Math.round(c.sec / 60)} min` : `${c.sets}x${c.reps}`;
      const tags = c.jointTags.length > 0 ? ` [evitar si: ${c.jointTags.join(',')}]` : '';
      return `- ${c.id}: ${c.esName} (${c.area}, ${dur})${tags}`;
    })
    .join('\n');
}

export function groundCoachExerciseList(
  rawList: Array<{ id?: string; sets?: number; reps?: number; sec?: number; weight?: number; reason?: string }>
): PlannedExerciseDraft[] {
  const out: PlannedExerciseDraft[] = [];
  const seen = new Set<string>();
  for (const item of rawList) {
    const id = String(item.id ?? '').trim();
    if (!id || seen.has(id) || !EXIDX[id]) continue;
    seen.add(id);
    const curated = SMARTFIT_POOL.find((c) => c.id === id);
    const ex = EXIDX[id]!;
    out.push({
      id,
      name: curated?.esName ?? ex.n ?? id,
      sets: Math.max(1, Math.min(6, Math.round(Number(item.sets) || curated?.sets || 3))),
      ...(item.sec || curated?.sec
        ? { sec: Math.max(60, Math.round(Number(item.sec) || curated?.sec || 600)) }
        : { reps: Math.max(5, Math.min(30, Math.round(Number(item.reps) || curated?.reps || 12))) }),
      weight: Math.max(0, Math.round(Number(item.weight ?? curated?.weight ?? 0))),
      ...(item.reason ? { reason: String(item.reason) } : {}),
    });
  }
  return out;
}

export interface TailoredDayRoutineResult {
  routineName: string;
  emoji: string;
  focusLabel: string;
  estimatedMinutes: number;
  exercises: PlannedExerciseDraft[];
  rationale: string;
  guardrailNote?: string;
}

function detectCareFlags(memories: MemoryItem[], userText: string): Set<JointTag> {
  const flags = new Set<JointTag>();
  const combined = [
    userText,
    ...memories.filter((m) => m.active).map((m) => m.content),
  ]
    .join(' ')
    .toLowerCase();

  if (/rodilla|menisco|ligamento|patela|sentadilla/.test(combined)) {
    flags.add('knee_load');
  }
  if (/hombro|manguito|deltoide/.test(combined)) {
    flags.add('shoulder_overhead');
  }
  if (/espalda baja|lumbar|ciatica|ciática/.test(combined)) {
    flags.add('lower_back_load');
  }
  return flags;
}

function pickFocusArea(userText: string, recentWorkoutsSummary: string): FocusArea {
  const t = userText.toLowerCase();
  if (/cardio|caminata|suave|recupera|cansad|sin fuerza/.test(t)) return 'recovery_cardio';
  if (/pecho|empuje|brazo|tricep|trícep/.test(t)) return 'push';
  if (/espalda|jale|bicep|bícep|remo/.test(t)) return 'pull';
  if (/pierna|cuadricep|cuádricep|gluteo|glúteo/.test(t)) return 'legs';

  const rec = recentWorkoutsSummary.toLowerCase();
  if (/pierna|prensa|leg/.test(rec)) return 'push';
  if (/pecho|push|chest/.test(rec)) return 'pull';
  return 'full_body';
}

export function buildTailoredDayRoutineOffline(params: {
  profile: ForjaProfile;
  memories: MemoryItem[];
  recentWorkoutsSummary: string;
  userText: string;
}): TailoredDayRoutineResult {
  const { profile, memories, recentWorkoutsSummary, userText } = params;
  const lower = userText.toLowerCase();
  const shortSession = /20 min|25 min|30 min|35 min|corto|rapido|rápido|poco tiempo/.test(lower);
  const careFlags = detectCareFlags(memories, userText);
  let focus = pickFocusArea(userText, recentWorkoutsSummary);

  // If knee hurts and user didn't explicitly insist on legs, shift automatically to knee-safe upper + core + bike
  let guardrailNote: string | undefined;
  if (careFlags.has('knee_load')) {
    if (focus === 'legs') focus = 'pull';
    guardrailNote =
      'Cuidado de rodilla activo: excluimos Prensa 45° y Extensión de piernas; priorizamos tren superior, core y bici suave sin impacto.';
  }
  if (careFlags.has('shoulder_overhead')) {
    guardrailNote = [
      guardrailNote,
      'Cuidado de hombro activo: evitamos press por encima de la cabeza y priorizamos poleas controladas.',
    ]
      .filter(Boolean)
      .join(' ');
  }

  const safePool = SMARTFIT_POOL.filter(
    (c) => Boolean(EXIDX[c.id]) && !c.jointTags.some((tag) => careFlags.has(tag))
  );

  const pickByIds = (ids: string[]): CuratedCandidate[] => {
    const out: CuratedCandidate[] = [];
    for (const id of ids) {
      const found = safePool.find((c) => c.id === id);
      if (found) out.push(found);
    }
    return out;
  };

  let chosen: CuratedCandidate[] = [];
  let focusLabel = 'Cuerpo Completo';
  let emoji = 'machine';

  if (focus === 'recovery_cardio') {
    focusLabel = 'Movilidad + Cardio Suave';
    emoji = 'cardio';
    chosen = pickByIds(['0276', '0203', '0798', '2259']);
  } else if (focus === 'push') {
    focusLabel = 'Pecho, Hombro y Tríceps';
    emoji = 'arm';
    chosen = pickByIds(
      shortSession
        ? ['0577', '0334', '0200', '0798']
        : ['0577', '0596', '0603', '0334', '0200', '0798']
    );
  } else if (focus === 'pull') {
    focusLabel = 'Espalda, Bíceps y Postura';
    emoji = 'back';
    chosen = pickByIds(
      shortSession
        ? ['0198', '0861', '0868', '0276']
        : ['0198', '0861', '0203', '0868', '0599', '2259']
    );
  } else if (focus === 'legs') {
    focusLabel = 'Pierna Segura + Core';
    emoji = 'legs';
    chosen = pickByIds(
      shortSession
        ? ['0739', '0599', '0276', '0798']
        : ['0739', '0599', '0585', '0276', '2141']
    );
  } else {
    focusLabel = 'Full Body SmartFit';
    emoji = 'machine';
    const baseIds = careFlags.has('knee_load')
      ? ['0577', '0198', '0861', '0599', '0276', '0798']
      : ['0739', '0577', '0198', '0599', '0276', '2259'];
    chosen = pickByIds(shortSession ? baseIds.slice(0, 4) : baseIds);
  }

  // Ensure we always have at least 4 safe exercises
  if (chosen.length < 4) {
    for (const c of safePool) {
      if (!chosen.some((x) => x.id === c.id)) chosen.push(c);
      if (chosen.length >= 4) break;
    }
  }

  const exercises: PlannedExerciseDraft[] = chosen.map((c) => ({
    id: c.id,
    name: c.esName,
    sets: shortSession && c.sets > 2 && !c.sec ? 2 : c.sets,
    ...(c.sec
      ? { sec: shortSession ? Math.min(600, c.sec) : c.sec }
      : { reps: c.reps ?? 12 }),
    weight: c.weight,
  }));

  const estimatedMinutes = shortSession ? 30 : 45;
  const routineName = `Hoy · ${focusLabel} (${estimatedMinutes}m)`;

  const rationaleParts = [
    `Diseñada para ${profile.gymName || 'SmartFit'} (${estimatedMinutes} min) con máquinas seguras y animaciones reales de openGym.`,
  ];
  if (recentWorkoutsSummary && !recentWorkoutsSummary.includes('Sin entrenos')) {
    rationaleParts.push('Considera tu historial reciente en openGym para no repetir fatiga.');
  }

  return {
    routineName,
    emoji,
    focusLabel,
    estimatedMinutes,
    exercises,
    rationale: rationaleParts.join(' '),
    guardrailNote,
  };
}
