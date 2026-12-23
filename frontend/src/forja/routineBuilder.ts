import { EXIDX } from '../lib/exercises.ts';
import type { ForjaProfile, MemoryItem, PlannedExerciseDraft } from './types.ts';
import { MACHINE_PHYSICS_TIPS } from './athlete/cristianScience.ts';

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
 * and 100% guided SmartFit machines, cables, and low-impact cardio (zero free weights or floor).
 */
const SMARTFIT_POOL: CuratedCandidate[] = [
  // Chest / Push (100% guided machines)
  { id: '0577', esName: 'Press de pecho en máquina', area: 'chest', sets: 3, reps: 12, weight: 25, jointTags: [] },
  { id: '0596', esName: 'Aperturas pec deck en máquina', area: 'chest', sets: 3, reps: 12, weight: 20, jointTags: [] },

  // Back / Pull (100% guided machines & cables)
  { id: '0198', esName: 'Jalón al pecho en polea', area: 'back', sets: 3, reps: 12, weight: 30, jointTags: [] },
  { id: '1350', esName: 'Remo sentado en máquina (pecho apoyado)', area: 'back', sets: 3, reps: 12, weight: 25, jointTags: [] },
  { id: '0861', esName: 'Remo sentado en polea', area: 'back', sets: 3, reps: 12, weight: 30, jointTags: [] },
  { id: '0203', esName: 'Face pull en polea con cuerda', area: 'back', sets: 3, reps: 15, weight: 15, jointTags: [] },

  // Shoulders (100% guided machines)
  { id: '0603', esName: 'Press de hombros en máquina', area: 'shoulders', sets: 3, reps: 12, weight: 15, jointTags: ['shoulder_overhead'] },
  { id: '0584', esName: 'Elevaciones laterales en máquina', area: 'shoulders', sets: 3, reps: 12, weight: 10, jointTags: [] },

  // Arms (100% guided machines & cables)
  { id: '0200', esName: 'Extensión de tríceps en polea con cuerda', area: 'arms', sets: 3, reps: 12, weight: 15, jointTags: [] },
  { id: '0607', esName: 'Extensión de tríceps en máquina sentado', area: 'arms', sets: 3, reps: 12, weight: 15, jointTags: [] },
  { id: '0592', esName: 'Curl de bíceps en máquina (Predicador)', area: 'arms', sets: 3, reps: 12, weight: 15, jointTags: [] },
  { id: '0868', esName: 'Curl de bíceps en polea', area: 'arms', sets: 3, reps: 12, weight: 15, jointTags: [] },

  // Legs & Hip Knee-Shield (100% guided machines)
  { id: '0599', esName: 'Curl femoral sentado en máquina', area: 'legs_ham', sets: 3, reps: 12, weight: 25, jointTags: [] },
  { id: '0597', esName: 'Abducción de cadera en máquina sentado', area: 'legs_ham', sets: 3, reps: 15, weight: 25, jointTags: [] },
  { id: '0598', esName: 'Aducción de cadera en máquina sentado', area: 'legs_ham', sets: 3, reps: 15, weight: 25, jointTags: [] },
  { id: '0739', esName: 'Prensa de piernas 45° (pies altos)', area: 'legs_quad', sets: 3, reps: 12, weight: 40, jointTags: ['knee_load'] },
  { id: '0585', esName: 'Extensión de piernas en máquina', area: 'legs_quad', sets: 3, reps: 12, weight: 20, jointTags: ['knee_load'] },

  // Core (100% seated machine — zero floor mats)
  { id: '0595', esName: 'Abdominales en máquina sentado', area: 'core', sets: 3, reps: 12, weight: 20, jointTags: [] },

  // Low-impact Cardio
  { id: '2259', esName: 'Caminata en cinta inclinada', area: 'cardio', sets: 1, sec: 900, weight: 0, jointTags: [] },
  { id: '0798', esName: 'Bicicleta fija bajo impacto', area: 'cardio', sets: 1, sec: 900, weight: 0, jointTags: [] },
  { id: '2141', esName: 'Caminata en elíptica fluida', area: 'cardio', sets: 1, sec: 900, weight: 0, jointTags: [] },
];

export function getExerciseTip(id: string): string {
  return (
    MACHINE_PHYSICS_TIPS[id] ??
    'Física: ejecuta con control (sube firme, pausa 1 seg y baja lento en 3 seg) dejando 1–2 reps en reserva.'
  );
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
    chosen = pickByIds(['0595', '0203', '0798', '2259']);
  } else if (focus === 'push') {
    focusLabel = 'Pecho, Hombro y Tríceps';
    emoji = 'arm';
    chosen = pickByIds(
      shortSession
        ? ['0577', '0584', '0200', '0798']
        : ['0577', '0596', '0603', '0584', '0200', '0798']
    );
  } else if (focus === 'pull') {
    focusLabel = 'Espalda, Bíceps y Postura';
    emoji = 'back';
    chosen = pickByIds(
      shortSession
        ? ['0198', '1350', '0592', '0595']
        : ['0198', '1350', '0203', '0592', '0599', '2259']
    );
  } else if (focus === 'legs') {
    focusLabel = 'Pierna Segura + Core';
    emoji = 'legs';
    chosen = pickByIds(
      shortSession
        ? ['0599', '0597', '0739', '0595']
        : ['0599', '0597', '0739', '0585', '0595', '2141']
    );
  } else {
    focusLabel = 'Full Body Máquinas SmartFit';
    emoji = 'machine';
    const baseIds = careFlags.has('knee_load')
      ? ['0577', '0198', '1350', '0599', '0597', '0595', '0798']
      : ['0599', '0739', '0577', '0198', '0595', '2259'];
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
