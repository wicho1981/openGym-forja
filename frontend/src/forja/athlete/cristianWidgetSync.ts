import { useStore } from '../../store/useStore.js';
import { logWeighIn } from '../../lib/bodyweight.js';
import { CRISTIAN_WEEK1_PLAN } from './cristianPlan.ts';
import { CRISTIAN_PROFILE_DEFAULTS } from './cristianProfile.ts';

/**
 * Syncs Cristian's 5-day 100% guided-machine SmartFit plan, current weight,
 * and goal weight (150 -> 95 kg) into openGym's live store (S.routines, S.week,
 * S.bodyweight, S.targetW).
 *
 * openGym's built-in `startWidgetSync` (App.jsx -> lib/widgets.js -> WidgetBridgePlugin.java)
 * automatically mirrors S to Android's native Home Screen Widgets (OpenGymWidgetProvider)
 * with ZERO new APK installation required!
 */
export function syncCristianPlanToOpenGymWidgets(currentWeightKg?: number): void {
  const weightToUse =
    typeof currentWeightKg === 'number' && Number.isFinite(currentWeightKg) && currentWeightKg > 30
      ? currentWeightKg
      : CRISTIAN_PROFILE_DEFAULTS.currentWeightKg;

  useStore.getState().update((s: Record<string, unknown>) => {
    const existing = Array.isArray(s.routines)
      ? (s.routines as Array<{ id?: string; name?: string }>)
      : [];

    // Replace previous Cristian/SmartFit auto-synced routines cleanly without deleting custom user ones
    const kept = existing.filter(
      (r) =>
        !String(r?.id ?? '').startsWith('cr_w1_') &&
        !String(r?.name ?? '').startsWith('SmartFit ')
    );

    const newRoutines = CRISTIAN_WEEK1_PLAN.map((day) => ({
      id: `cr_w1_d${day.weekday}`,
      name: `${day.dayName} · ${day.focusTitle}`,
      emoji: day.kneeLoad === 'baja_controlada' ? 'legs' : 'machine',
      ex: day.modes.A.exercises.map((e) => ({
        id: e.id,
        sets: e.sets,
        ...(e.sec ? { sec: e.sec } : { reps: e.reps ?? 12 }),
        weight: e.weight ?? 0,
      })),
    }));

    s.routines = [...newRoutines, ...kept];

    // Map Monday..Friday (1..5) directly to week schedule for the Android Home Screen Widget
    const nextWeek: Record<number, string[]> = {};
    for (const day of CRISTIAN_WEEK1_PLAN) {
      nextWeek[day.weekday] = [`cr_w1_d${day.weekday}`];
    }
    s.week = nextWeek;
    s.scheduleMode = 'week';

    // Ensure weight goal widget shows 150 kg -> 95 kg right away
    const bw = Array.isArray(s.bodyweight) ? (s.bodyweight as Array<{ w?: number }>) : [];
    if (bw.length === 0) {
      logWeighIn(s, weightToUse);
    }
    s.targetW = CRISTIAN_PROFILE_DEFAULTS.goalWeightKg;
    s.lang = 'es';
    s.langAuto = false;
  });
}
