import type { PlannedExerciseDraft } from '../types.ts';

export type PlanMode = 'A' | 'B' | 'C';

export interface CristianDaySession {
  weekday: number; // 1=Lun, 2=Mar, 3=Mie, 4=Jue, 5=Vie
  dayShort: string;
  dayName: string;
  focusTitle: string;
  coachNote: string;
  kneeLoad: 'cero' | 'baja_controlada';
  modes: Record<
    PlanMode,
    {
      label: string;
      minutes: number;
      exercises: PlannedExerciseDraft[];
    }
  >;
}

/**
 * Cristian Noguera — Semana 1 (100% Máquinas Guiadas SmartFit + Poleas + Cardio Bajo Impacto)
 * ZERO free weights, ZERO floor exercises. Every ID verified in openGym EXIDX with real MP4 + WebP.
 * Biomechanically engineered for 25y / 175cm / 150kg body recomposition & knee protection.
 */
export const CRISTIAN_WEEK1_PLAN: CristianDaySession[] = [
  {
    weekday: 1,
    dayShort: 'Lu',
    dayName: 'Lunes',
    focusTitle: 'Empuje en Máquinas (Pecho · Hombro · Tríceps)',
    coachNote:
      '100% máquinas guiadas y polea (0 impacto en rodillas). Aplica tempo 2-1-3 (baja en 3 seg) y frena dejando 1–2 reps en reserva (RIR 2).',
    kneeLoad: 'cero',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 45,
        exercises: [
          { id: '0577', name: 'Press de pecho en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0596', name: 'Aperturas pec deck en máquina', sets: 3, reps: 12, weight: 20 },
          { id: '0603', name: 'Press de hombros en máquina', sets: 3, reps: 12, weight: 15 },
          { id: '0584', name: 'Elevaciones laterales en máquina', sets: 3, reps: 12, weight: 10 },
          { id: '0200', name: 'Extensión de tríceps en polea con cuerda', sets: 3, reps: 12, weight: 15 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 720, weight: 0 },
        ],
      },
      B: {
        label: 'Express',
        minutes: 25,
        exercises: [
          { id: '0577', name: 'Press de pecho en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0603', name: 'Press de hombros en máquina', sets: 3, reps: 12, weight: 15 },
          { id: '0200', name: 'Extensión de tríceps en polea con cuerda', sets: 3, reps: 12, weight: 15 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 480, weight: 0 },
        ],
      },
      C: {
        label: 'Suave',
        minutes: 20,
        exercises: [
          { id: '0577', name: 'Press de pecho en máquina', sets: 2, reps: 12, weight: 20 },
          { id: '0203', name: 'Face pull en polea con cuerda', sets: 2, reps: 15, weight: 10 },
          { id: '0595', name: 'Abdominales en máquina sentado', sets: 2, reps: 12, weight: 15 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 600, weight: 0 },
        ],
      },
    },
  },
  {
    weekday: 2,
    dayShort: 'Ma',
    dayName: 'Martes',
    focusTitle: 'Pierna Segura en Máquinas (Protocolo Rodillas) + Core',
    coachNote:
      'Orden biomecánico exacto: 1) Curl Femoral lubrica la rodilla, 2) Abducción blinda el glúteo medio (evita valgo), 3) Prensa 45° pies altos con peso dosificado y 4) Core sentado en máquina.',
    kneeLoad: 'baja_controlada',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 45,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0597', name: 'Abducción de cadera en máquina sentado', sets: 3, reps: 15, weight: 25 },
          { id: '0739', name: 'Prensa de piernas 45° (pies altos)', sets: 3, reps: 12, weight: 40 },
          { id: '0585', name: 'Extensión de piernas en máquina', sets: 3, reps: 12, weight: 20 },
          { id: '0595', name: 'Abdominales en máquina sentado', sets: 3, reps: 12, weight: 20 },
          { id: '2259', name: 'Caminata en cinta inclinada', sets: 1, sec: 720, weight: 0 },
        ],
      },
      B: {
        label: 'Express',
        minutes: 25,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0597', name: 'Abducción de cadera en máquina sentado', sets: 2, reps: 15, weight: 25 },
          { id: '0739', name: 'Prensa de piernas 45° (pies altos)', sets: 3, reps: 12, weight: 40 },
          { id: '0595', name: 'Abdominales en máquina sentado', sets: 2, reps: 12, weight: 20 },
        ],
      },
      C: {
        label: 'Suave',
        minutes: 20,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 2, reps: 12, weight: 20 },
          { id: '0597', name: 'Abducción de cadera en máquina sentado', sets: 2, reps: 15, weight: 20 },
          { id: '0595', name: 'Abdominales en máquina sentado', sets: 2, reps: 12, weight: 15 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 600, weight: 0 },
        ],
      },
    },
  },
  {
    weekday: 3,
    dayShort: 'Mi',
    dayName: 'Miércoles',
    focusTitle: 'Espalda en Máquinas + Bíceps Predicador',
    coachNote:
      'Rodillas 100% en descanso hoy. El remo con pecho apoyado elimina fatiga lumbar y el Curl Predicador en máquina aísla el bíceps sin balanceo.',
    kneeLoad: 'cero',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 45,
        exercises: [
          { id: '0198', name: 'Jalón al pecho en polea', sets: 3, reps: 12, weight: 30 },
          { id: '1350', name: 'Remo sentado en máquina (pecho apoyado)', sets: 3, reps: 12, weight: 25 },
          { id: '0861', name: 'Remo sentado en polea', sets: 3, reps: 12, weight: 30 },
          { id: '0203', name: 'Face pull en polea con cuerda', sets: 3, reps: 15, weight: 15 },
          { id: '0592', name: 'Curl de bíceps en máquina (Predicador)', sets: 3, reps: 12, weight: 15 },
          { id: '2141', name: 'Caminata en elíptica fluida', sets: 1, sec: 720, weight: 0 },
        ],
      },
      B: {
        label: 'Express',
        minutes: 25,
        exercises: [
          { id: '0198', name: 'Jalón al pecho en polea', sets: 3, reps: 12, weight: 30 },
          { id: '1350', name: 'Remo sentado en máquina (pecho apoyado)', sets: 3, reps: 12, weight: 25 },
          { id: '0592', name: 'Curl de bíceps en máquina (Predicador)', sets: 3, reps: 12, weight: 15 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 480, weight: 0 },
        ],
      },
      C: {
        label: 'Suave',
        minutes: 20,
        exercises: [
          { id: '0198', name: 'Jalón al pecho en polea', sets: 2, reps: 12, weight: 25 },
          { id: '0203', name: 'Face pull en polea con cuerda', sets: 2, reps: 15, weight: 12 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 600, weight: 0 },
        ],
      },
    },
  },
  {
    weekday: 4,
    dayShort: 'Ju',
    dayName: 'Jueves',
    focusTitle: 'Metabólico en Máquinas + Core + Bici Zona 2',
    coachNote:
      'Sesión diseñada por física del gasto energético: máquinas guiadas fluidas (descansos de 60s) + 18 min de bici Zona 2 (<1× peso corporal en rodillas) para acelerar quema de grasa.',
    kneeLoad: 'cero',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 40,
        exercises: [
          { id: '0595', name: 'Abdominales en máquina sentado', sets: 3, reps: 15, weight: 20 },
          { id: '0577', name: 'Press de pecho en máquina (ritmo fluido)', sets: 3, reps: 15, weight: 20 },
          { id: '0198', name: 'Jalón al pecho en polea (ritmo fluido)', sets: 3, reps: 15, weight: 25 },
          { id: '0597', name: 'Abducción de cadera en máquina sentado', sets: 3, reps: 15, weight: 25 },
          { id: '0798', name: 'Bicicleta fija zona quema-grasa', sets: 1, sec: 1080, weight: 0 },
        ],
      },
      B: {
        label: 'Express',
        minutes: 25,
        exercises: [
          { id: '0595', name: 'Abdominales en máquina sentado', sets: 2, reps: 15, weight: 20 },
          { id: '0577', name: 'Press de pecho en máquina', sets: 2, reps: 15, weight: 20 },
          { id: '0198', name: 'Jalón al pecho en polea', sets: 2, reps: 15, weight: 25 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 720, weight: 0 },
        ],
      },
      C: {
        label: 'Suave',
        minutes: 20,
        exercises: [
          { id: '0595', name: 'Abdominales en máquina sentado', sets: 2, reps: 12, weight: 15 },
          { id: '2259', name: 'Caminata suave en cinta', sets: 1, sec: 900, weight: 0 },
        ],
      },
    },
  },
  {
    weekday: 5,
    dayShort: 'Vi',
    dayName: 'Viernes',
    focusTitle: 'Cierre Full Body en Máquinas + Caminata Inclinada',
    coachNote:
      'Frecuencia 2 de toda la musculatura grande para disparar recomposición corporal. Cierra con 15 min de caminata inclinada y mándame tu reporte para diseñar Semana 2.',
    kneeLoad: 'baja_controlada',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 45,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0577', name: 'Press de pecho en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '1350', name: 'Remo sentado en máquina (pecho apoyado)', sets: 3, reps: 12, weight: 25 },
          { id: '0584', name: 'Elevaciones laterales en máquina', sets: 3, reps: 12, weight: 10 },
          { id: '0607', name: 'Extensión de tríceps en máquina sentado', sets: 3, reps: 12, weight: 15 },
          { id: '2259', name: 'Caminata en cinta inclinada', sets: 1, sec: 900, weight: 0 },
        ],
      },
      B: {
        label: 'Express',
        minutes: 25,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0577', name: 'Press de pecho en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '1350', name: 'Remo sentado en máquina (pecho apoyado)', sets: 3, reps: 12, weight: 25 },
          { id: '2259', name: 'Caminata en cinta inclinada', sets: 1, sec: 600, weight: 0 },
        ],
      },
      C: {
        label: 'Suave',
        minutes: 20,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 2, reps: 12, weight: 20 },
          { id: '1350', name: 'Remo sentado en máquina (pecho apoyado)', sets: 2, reps: 12, weight: 25 },
          { id: '2141', name: 'Caminata en elíptica fluida', sets: 1, sec: 600, weight: 0 },
        ],
      },
    },
  },
];

export function getCristianDayPlan(weekday: number): CristianDaySession {
  const match = CRISTIAN_WEEK1_PLAN.find((d) => d.weekday === weekday);
  if (match) return match;
  return CRISTIAN_WEEK1_PLAN[3]!;
}

/** Unique exercise IDs used across Cristian's entire 5-day program (for 1-tap offline caching) */
export function getAllCristianExerciseIds(): string[] {
  const ids = new Set<string>();
  for (const day of CRISTIAN_WEEK1_PLAN) {
    for (const mode of Object.values(day.modes)) {
      for (const ex of mode.exercises) {
        ids.add(ex.id);
      }
    }
  }
  return Array.from(ids);
}
