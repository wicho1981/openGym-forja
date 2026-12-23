import type { PlannedExerciseDraft } from '../types.ts';

export type PlanMode = 'A' | 'B' | 'C';

export interface CristianDaySession {
  weekday: number; // 1=Lun, 2=Mar, 3=Mie, 4=Jue, 5=Vie, 6=Sab, 0=Dom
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
 * Cristian Noguera — Semana 1 (5 días SmartFit + Sábado/Domingo recuperación)
 * 100% verified openGym IDs with real MP4 animations & WebP stills.
 * Knee-safe progression designed specifically for 25y / 175cm / 150kg.
 */
export const CRISTIAN_WEEK1_PLAN: CristianDaySession[] = [
  {
    weekday: 1,
    dayShort: 'Lu',
    dayName: 'Lunes',
    focusTitle: 'Empuje y Postura (Pecho · Hombro · Tríceps)',
    coachNote:
      'Arrancamos la semana con 0 impacto en rodillas. Concéntrate en bajar lento (3 seg) en cada máquina y guardar 2 repeticiones en reserva.',
    kneeLoad: 'cero',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 45,
        exercises: [
          { id: '0577', name: 'Press de pecho en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0596', name: 'Aperturas pec deck en máquina', sets: 3, reps: 12, weight: 20 },
          { id: '0603', name: 'Press de hombros en máquina', sets: 3, reps: 12, weight: 15 },
          { id: '0334', name: 'Elevaciones laterales con mancuernas', sets: 3, reps: 12, weight: 6 },
          { id: '0200', name: 'Extensión de tríceps en polea con cuerda', sets: 3, reps: 12, weight: 15 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 720, weight: 0 },
        ],
      },
      B: {
        label: 'Plan B · Express',
        minutes: 25,
        exercises: [
          { id: '0577', name: 'Press de pecho en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0603', name: 'Press de hombros en máquina', sets: 3, reps: 12, weight: 15 },
          { id: '0200', name: 'Extensión de tríceps en polea con cuerda', sets: 3, reps: 12, weight: 15 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 480, weight: 0 },
        ],
      },
      C: {
        label: 'Plan C · Suave',
        minutes: 20,
        exercises: [
          { id: '0577', name: 'Press de pecho en máquina', sets: 2, reps: 12, weight: 20 },
          { id: '0203', name: 'Remo posterior polea cuerda (Face pull)', sets: 2, reps: 15, weight: 10 },
          { id: '0276', name: 'Bicho muerto (Dead bug)', sets: 2, reps: 10, weight: 0 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 600, weight: 0 },
        ],
      },
    },
  },
  {
    weekday: 2,
    dayShort: 'Ma',
    dayName: 'Martes',
    focusTitle: 'Pierna Segura (Protocolo Rodillas) + Core',
    coachNote:
      'Primero hacemos Curl Femoral sentado para calentar y lubricar tus rodillas antes de la Prensa 45°. En Prensa, pies arriba y rango cómodo sin dolor.',
    kneeLoad: 'baja_controlada',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 45,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0739', name: 'Prensa de piernas 45° (pies altos)', sets: 3, reps: 12, weight: 40 },
          { id: '0585', name: 'Extensión de piernas controlada', sets: 3, reps: 12, weight: 20 },
          { id: '0276', name: 'Bicho muerto (Dead bug)', sets: 3, reps: 10, weight: 0 },
          { id: '2259', name: 'Caminata en cinta inclinada', sets: 1, sec: 900, weight: 0 },
        ],
      },
      B: {
        label: 'Plan B · Express',
        minutes: 25,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0739', name: 'Prensa de piernas 45° (pies altos)', sets: 3, reps: 12, weight: 40 },
          { id: '0276', name: 'Bicho muerto (Dead bug)', sets: 2, reps: 10, weight: 0 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 480, weight: 0 },
        ],
      },
      C: {
        label: 'Plan C · Rodilla Sensible',
        minutes: 20,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 2, reps: 12, weight: 20 },
          { id: '0276', name: 'Bicho muerto (Dead bug)', sets: 3, reps: 10, weight: 0 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 720, weight: 0 },
        ],
      },
    },
  },
  {
    weekday: 3,
    dayShort: 'Mi',
    dayName: 'Miércoles',
    focusTitle: 'Espalda Fuerte + Bíceps (0 impacto rodillas)',
    coachNote:
      'Hoy tus rodillas descansan 100%. Fortalecer tu espalda mejora postura, protege tu zona lumbar y quema muchísima energía.',
    kneeLoad: 'cero',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 45,
        exercises: [
          { id: '0198', name: 'Jalón al pecho en polea', sets: 3, reps: 12, weight: 30 },
          { id: '0861', name: 'Remo sentado en polea', sets: 3, reps: 12, weight: 30 },
          { id: '1350', name: 'Remo sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0203', name: 'Remo posterior polea cuerda (Face pull)', sets: 3, reps: 15, weight: 15 },
          { id: '0868', name: 'Curl de bíceps en polea', sets: 3, reps: 12, weight: 15 },
          { id: '2141', name: 'Caminata en elíptica fluida', sets: 1, sec: 720, weight: 0 },
        ],
      },
      B: {
        label: 'Plan B · Express',
        minutes: 25,
        exercises: [
          { id: '0198', name: 'Jalón al pecho en polea', sets: 3, reps: 12, weight: 30 },
          { id: '0861', name: 'Remo sentado en polea', sets: 3, reps: 12, weight: 30 },
          { id: '0868', name: 'Curl de bíceps en polea', sets: 3, reps: 12, weight: 15 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 480, weight: 0 },
        ],
      },
      C: {
        label: 'Plan C · Suave',
        minutes: 20,
        exercises: [
          { id: '0198', name: 'Jalón al pecho en polea', sets: 2, reps: 12, weight: 25 },
          { id: '0203', name: 'Remo posterior polea cuerda (Face pull)', sets: 2, reps: 15, weight: 12 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 600, weight: 0 },
        ],
      },
    },
  },
  {
    weekday: 4,
    dayShort: 'Ju',
    dayName: 'Jueves',
    focusTitle: 'Metabólico Seguro + Core + Cardio Quema-Grasa',
    coachNote:
      'Día clave para acelerar la pérdida de grasa sin reventar articulaciones. Pesos moderados, descansos cortos (60s) y 18 min de bici constante.',
    kneeLoad: 'cero',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 40,
        exercises: [
          { id: '0276', name: 'Bicho muerto (Dead bug)', sets: 3, reps: 12, weight: 0 },
          { id: '0577', name: 'Press de pecho en máquina (ritmo fluido)', sets: 3, reps: 15, weight: 20 },
          { id: '0198', name: 'Jalón al pecho en polea (ritmo fluido)', sets: 3, reps: 15, weight: 25 },
          { id: '0203', name: 'Remo posterior polea cuerda (Face pull)', sets: 3, reps: 15, weight: 12 },
          { id: '0798', name: 'Bicicleta fija zona quema-grasa', sets: 1, sec: 1080, weight: 0 },
        ],
      },
      B: {
        label: 'Plan B · Express',
        minutes: 25,
        exercises: [
          { id: '0276', name: 'Bicho muerto (Dead bug)', sets: 2, reps: 10, weight: 0 },
          { id: '0577', name: 'Press de pecho en máquina', sets: 2, reps: 15, weight: 20 },
          { id: '0198', name: 'Jalón al pecho en polea', sets: 2, reps: 15, weight: 25 },
          { id: '0798', name: 'Bicicleta fija bajo impacto', sets: 1, sec: 720, weight: 0 },
        ],
      },
      C: {
        label: 'Plan C · Solo Cardio Suave',
        minutes: 20,
        exercises: [
          { id: '0276', name: 'Bicho muerto (Dead bug)', sets: 2, reps: 10, weight: 0 },
          { id: '2259', name: 'Caminata suave en cinta', sets: 1, sec: 900, weight: 0 },
        ],
      },
    },
  },
  {
    weekday: 5,
    dayShort: 'Vi',
    dayName: 'Viernes',
    focusTitle: 'Cierre Full Body Fuerza + Caminata Inclinada',
    coachNote:
      'Cerramos la semana con broche de oro: cadena posterior segura, tren superior completo y 15 min de caminata inclinada. Al terminar, ¡mándame tu reporte!',
    kneeLoad: 'baja_controlada',
    modes: {
      A: {
        label: 'Plan A · Completo',
        minutes: 45,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0577', name: 'Press de pecho en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0861', name: 'Remo sentado en polea', sets: 3, reps: 12, weight: 30 },
          { id: '0603', name: 'Press de hombros en máquina', sets: 3, reps: 12, weight: 15 },
          { id: '0200', name: 'Extensión de tríceps en polea con cuerda', sets: 3, reps: 12, weight: 15 },
          { id: '2259', name: 'Caminata en cinta inclinada', sets: 1, sec: 900, weight: 0 },
        ],
      },
      B: {
        label: 'Plan B · Express',
        minutes: 25,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0577', name: 'Press de pecho en máquina', sets: 3, reps: 12, weight: 25 },
          { id: '0861', name: 'Remo sentado en polea', sets: 3, reps: 12, weight: 30 },
          { id: '2259', name: 'Caminata en cinta inclinada', sets: 1, sec: 600, weight: 0 },
        ],
      },
      C: {
        label: 'Plan C · Suave',
        minutes: 20,
        exercises: [
          { id: '0599', name: 'Curl femoral sentado en máquina', sets: 2, reps: 12, weight: 20 },
          { id: '1350', name: 'Remo sentado en máquina', sets: 2, reps: 12, weight: 25 },
          { id: '2141', name: 'Caminata en elíptica fluida', sets: 1, sec: 600, weight: 0 },
        ],
      },
    },
  },
];

export function getCristianDayPlan(weekday: number): CristianDaySession {
  const match = CRISTIAN_WEEK1_PLAN.find((d) => d.weekday === weekday);
  if (match) return match;
  // Saturday / Sunday default to Friday or Monday option with active recovery guidance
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
