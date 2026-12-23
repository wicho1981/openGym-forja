import { MOBILE } from '../../lib/mobile.js';

const STORAGE_KEY = 'forja_cristian_notifs_v1';

export interface CristianNotificationPrefs {
  enabled: boolean;
  gymTime: string; // HH:MM (Mon-Fri)
  lunchWalkTime: string; // HH:MM (Daily 10m walk after lunch — prediabetes/fatty liver)
  proteinShieldTime: string; // HH:MM (Daily afternoon protein shield)
  dinnerWalkTime: string; // HH:MM (Daily 10m walk after dinner)
  sleepWindDownTime: string; // HH:MM (Daily apnea/sleep prep)
  sundayReportEnabled: boolean; // Sunday 18:00 Coach report reminder
}

export const DEFAULT_NOTIFICATION_PREFS: CristianNotificationPrefs = {
  enabled: false,
  gymTime: '18:00',
  lunchWalkTime: '13:30',
  proteinShieldTime: '16:30',
  dinnerWalkTime: '20:15',
  sleepWindDownTime: '21:45',
  sundayReportEnabled: true,
};

// Dedicated ID range (7100..7120) so we never collide with openGym's rest/nudge notification IDs
const MANAGED_IDS = [
  7101, 7102, 7103, 7104, 7105, // Mon-Fri gym reminders
  7110, // Lunch 10m walk
  7111, // Afternoon protein shield
  7112, // Dinner 10m walk
  7113, // Sleep apnea wind-down
  7114, // Sunday Coach report
  7119, // Instant 3-sec test notification
];

export function loadNotificationPrefs(): CristianNotificationPrefs {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      return { ...DEFAULT_NOTIFICATION_PREFS, ...(JSON.parse(raw) as Partial<CristianNotificationPrefs>) };
    }
  } catch {
    // fallback
  }
  return { ...DEFAULT_NOTIFICATION_PREFS };
}

export function saveNotificationPrefs(prefs: CristianNotificationPrefs): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    }
  } catch {
    // ignore
  }
}

function parseHHMM(hhmm: string, fallbackH: number, fallbackM: number): { hour: number; minute: number } {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { hour: fallbackH, minute: fallbackM };
  const hour = Math.max(0, Math.min(23, Number(m[1])));
  const minute = Math.max(0, Math.min(59, Number(m[2])));
  return { hour, minute };
}

/**
 * Schedules (or clears) Cristian's real native Android notifications using the
 * @capacitor/local-notifications plugin already compiled into his 17 MB APK.
 */
export async function applyCristianNotifications(
  prefs: CristianNotificationPrefs
): Promise<{ ok: boolean; count: number; message: string }> {
  saveNotificationPrefs(prefs);

  if (!MOBILE) {
    return {
      ok: true,
      count: prefs.enabled ? 10 : 0,
      message: prefs.enabled
        ? 'Preferencias guardadas (las alertas nativas se activan en tu app Android).'
        : 'Notificaciones desactivadas.',
    };
  }

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');

    // Clear our previous managed schedule cleanly first
    await LocalNotifications.cancel({
      notifications: MANAGED_IDS.map((id) => ({ id })),
    }).catch(() => {});

    if (!prefs.enabled) {
      return { ok: true, count: 0, message: 'Notificaciones pausadas.' };
    }

    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      perm = await LocalNotifications.requestPermissions();
    }
    if (perm.display !== 'granted') {
      return {
        ok: false,
        count: 0,
        message: 'Permite las notificaciones de Forja Aliado en Ajustes de tu Android para activarlas.',
      };
    }

    const gym = parseHHMM(prefs.gymTime, 18, 0);
    const lunch = parseHHMM(prefs.lunchWalkTime, 13, 30);
    const shield = parseHHMM(prefs.proteinShieldTime, 16, 30);
    const dinner = parseHHMM(prefs.dinnerWalkTime, 20, 15);
    const sleep = parseHHMM(prefs.sleepWindDownTime, 21, 45);

    const notifications: Array<{
      id: number;
      title: string;
      body: string;
      schedule: { on: { weekday?: number; hour: number; minute: number }; allowWhileIdle: boolean };
    }> = [];

    // Capacitor weekday: 1=Sunday, 2=Monday, ..., 6=Friday
    const gymDays = [
      { id: 7101, wd: 2, label: 'Lunes: Empuje en máquinas (0 impacto rodillas)' },
      { id: 7102, wd: 3, label: 'Martes: Pierna segura + Escudo rodillas' },
      { id: 7103, wd: 4, label: 'Miércoles: Espalda + Bíceps Predicador' },
      { id: 7104, wd: 5, label: 'Jueves: Metabólico + Core + Bici Zona 2' },
      { id: 7105, wd: 6, label: 'Viernes: Cierre Full Body en máquinas' },
    ];
    for (const d of gymDays) {
      notifications.push({
        id: d.id,
        title: '🏋️ Tu Coach · Hora de SmartFit',
        body: `${d.label}. Si la apnea te dejó agotado, usa modo Suave (20m) y respira continuo.`,
        schedule: { on: { weekday: d.wd, hour: gym.hour, minute: gym.minute }, allowWhileIdle: true },
      });
    }

    notifications.push({
      id: 7110,
      title: '🚶 Caminata de 10 min (Prediabetes e Hígado)',
      body: 'Camina suave 10 min después del almuerzo: recorta el pico de glucosa hasta un 50% sin estresar rodillas.',
      schedule: { on: { hour: lunch.hour, minute: lunch.minute }, allowWhileIdle: true },
    });

    notifications.push({
      id: 7111,
      title: '🥛 Escudo de Proteína de la tarde',
      body: 'Yogur griego D1/Ara, lata de atún o huevos: blindas tus 180g de proteína y llegas sin ansiedad a la cena.',
      schedule: { on: { hour: shield.hour, minute: shield.minute }, allowWhileIdle: true },
    });

    notifications.push({
      id: 7112,
      title: '🚶 Caminata suave post-cena (10 min)',
      body: '10 minuticos tranquilos después de cenar en casa ayudan a tu hígado, glucosa y sueño nocturno.',
      schedule: { on: { hour: dinner.hour, minute: dinner.minute }, allowWhileIdle: true },
    });

    notifications.push({
      id: 7113,
      title: '😴 Prepara tu descanso (Apnea y recuperación)',
      body: 'Baja pantallas, acuéstate de lado (o usa tu CPAP) y apunta a 7–8h. Dormir bien protege tu músculo y presión.',
      schedule: { on: { hour: sleep.hour, minute: sleep.minute }, allowWhileIdle: true },
    });

    if (prefs.sundayReportEnabled) {
      notifications.push({
        id: 7114,
        title: '📊 Reporte dominical para tu Coach',
        body: 'Abre Mi Plan → "Copiar reporte para el Coach" y pégalo en nuestro chat para diseñar tu próxima semana.',
        schedule: { on: { weekday: 1, hour: 18, minute: 0 }, allowWhileIdle: true },
      });
    }

    await LocalNotifications.schedule({ notifications });
    return {
      ok: true,
      count: notifications.length,
      message: `¡Listo! ${notifications.length} recordatorios activados en tu Android.`,
    };
  } catch (err) {
    return {
      ok: false,
      count: 0,
      message: `No se pudieron programar notificaciones: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function sendTestCristianNotification(): Promise<{ ok: boolean; message: string }> {
  if (!MOBILE) {
    return { ok: true, message: 'En tu celular Android verás la notificación real en 3 segundos.' };
  }
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      perm = await LocalNotifications.requestPermissions();
    }
    if (perm.display !== 'granted') {
      return { ok: false, message: 'Primero permite notificaciones para Forja Aliado en Android.' };
    }
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 7119,
          title: '💪 ¡Forja Aliado listo, Cristian!',
          body: 'Tus notificaciones están activas. Recuerda respirar continuo en cada serie y caminar 10 min post-comida.',
          schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        },
      ],
    });
    return { ok: true, message: 'Notificación de prueba programada (llega en 3 segundos).' };
  } catch (err) {
    return {
      ok: false,
      message: `Error enviando prueba: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
