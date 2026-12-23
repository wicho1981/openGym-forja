import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore.js';
import { useUI } from '../store/useUI.js';
import Icon from '../components/Icon.jsx';
import { Button } from '../components/ui.jsx';
import { getOpenGymWeights, useForjaStore } from './useForjaStore.ts';
import {
  connectAllAndroidSensors,
  openSensorSettings,
  readLiveSensors,
  refreshAndroidSensors,
} from './sensorEngine.ts';
import { openForjaSetupSheet } from './ForjaSetupSheet.jsx';
import { CRISTIAN_WEEK_BRIEF } from './athlete/cristianProfile.ts';
import { buildCoachWeeklyReport, copyCoachReportText } from './athlete/coachReport.ts';
import {
  downloadCristianAnimationsOffline,
  getOfflineMediaStatus,
} from './athlete/offlineMediaCache.ts';
import { openCristianMealSheet } from './athlete/CristianMealSheet.jsx';
import {
  CRISTIAN_MEDICAL_PROTOCOL,
  CRISTIAN_SCIENCE_PILLARS,
} from './athlete/cristianScience.ts';
import {
  applyCristianNotifications,
  loadNotificationPrefs,
  sendTestCristianNotification,
} from './athlete/cristianNotifications.ts';
import { syncCristianPlanToOpenGymWidgets } from './athlete/cristianWidgetSync.ts';
import './forja.css';

export default function ForjaBrainView() {
  const nav = useNavigate();
  const profile = useForjaStore((s) => s.profile);
  const meals = useForjaStore((s) => s.meals);
  const memories = useForjaStore((s) => s.memories);
  const manualCheckin = useForjaStore((s) => s.manualCheckin);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);
  const addMemory = useForjaStore((s) => s.addMemory);
  const toggleMemoryActive = useForjaStore((s) => s.toggleMemoryActive);
  const deleteMemory = useForjaStore((s) => s.deleteMemory);

  const ogWorkouts = useStore((s) => s.S.workouts || []);
  const ogWeights = useStore((s) => s.S.bodyweight || []);

  const today = new Date().toISOString().slice(0, 10);

  const [sensors, setSensors] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const [mediaStatus, setMediaStatus] = useState({ cachedCount: 0, totalCount: 15, ready: false });
  const [downloadingMedia, setDownloadingMedia] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ done: 0, total: 15 });

  const [showReportPreview, setShowReportPreview] = useState(false);
  const [showScience, setShowScience] = useState(false);
  const [showClinical, setShowClinical] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState(() => loadNotificationPrefs());
  const [savingNotifs, setSavingNotifs] = useState(false);

  const [memContent, setMemContent] = useState('');
  const [memLayer, setMemLayer] = useState('semantic');
  const [memCat, setMemCat] = useState('lesion_molestia');
  const [memDaysStr, setMemDaysStr] = useState('7');

  const refreshSensorsState = async () => {
    const snap = await readLiveSensors({
      fallbackWeightKg: profile.currentWeightKg,
      weights: getOpenGymWeights(profile.currentWeightKg),
      manualCheckin,
    });
    setSensors(snap);
  };

  useEffect(() => {
    void hydrateNative();
    void refreshSensorsState();
    void getOfflineMediaStatus().then(setMediaStatus);
  }, [hydrateNative, ogWeights.length, manualCheckin]);

  const weeklyReport = useMemo(() => {
    const safeSensors = sensors ?? {
      date: today,
      weightKg: profile.currentWeightKg,
      weightDeltaWeekKg: null,
      bodyFatPct: null,
      sleepHours: manualCheckin?.sleepHours ?? null,
      restingHr: null,
      hrvMs: null,
      steps: manualCheckin?.steps ?? null,
      source: { weight: 'manual', vitals: 'none' },
      healthConnect: { available: false, platform: null, readWeight: false, readBody: false, readVitals: false },
    };
    return buildCoachWeeklyReport({
      profile,
      sensors: safeSensors,
      workouts: ogWorkouts,
      meals,
      memories,
    });
  }, [profile, sensors, ogWorkouts, meals, memories, manualCheckin, today]);

  const todayMeals = useMemo(() => meals.filter((m) => m.date === today), [meals, today]);
  const todayKcal = Math.round(todayMeals.reduce((a, m) => a + m.kcal, 0));
  const todayProt = Math.round(todayMeals.reduce((a, m) => a + m.proteinG, 0));

  const workoutsLast7 = useMemo(() => {
    const cutoff = Date.parse(`${today}T12:00:00Z`) - 7 * 86400000;
    return ogWorkouts.filter((w) => typeof w?.d === 'string' && Date.parse(`${w.d}T12:00:00Z`) >= cutoff).length;
  }, [ogWorkouts, today]);

  const handleCopyReport = async () => {
    const ok = await copyCoachReportText(weeklyReport);
    useUI
      .getState()
      .toast(
        ok
          ? '¡Reporte copiado! Pégalo en nuestro chat con tu Coach.'
          : 'Abre "Ver reporte" para seleccionarlo y copiarlo.'
      );
  };

  const handleShareReport = async () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `Reporte Semana ${CRISTIAN_WEEK_BRIEF.weekNumber} — ${profile.name}`,
          text: weeklyReport,
        });
        return;
      }
    } catch {
      // fallback to clipboard
    }
    await handleCopyReport();
  };

  const handleDownloadOffline = async () => {
    setDownloadingMedia(true);
    setDownloadProgress({ done: 0, total: mediaStatus.totalCount || 15 });
    try {
      const res = await downloadCristianAnimationsOffline((done, total) => {
        setDownloadProgress({ done, total });
      });
      setMediaStatus(res);
      useUI
        .getState()
        .toast(
          res.ready
            ? `¡Listo! ${res.cachedCount}/${res.totalCount} animaciones guardadas en tu cel.`
            : `${res.cachedCount}/${res.totalCount} animaciones guardadas offline.`
        );
    } finally {
      setDownloadingMedia(false);
    }
  };

  const handleConnectHealth = async () => {
    setSyncing(true);
    try {
      const res = await connectAllAndroidSensors();
      useUI.getState().toast(res.message);
      await refreshSensorsState();
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await refreshAndroidSensors();
      await refreshSensorsState();
      useUI.getState().toast('Sensores actualizados');
    } finally {
      setSyncing(false);
    }
  };

  const hc = sensors?.healthConnect;
  const dlPct =
    downloadingMedia && downloadProgress.total > 0
      ? Math.round((downloadProgress.done / downloadProgress.total) * 100)
      : mediaStatus.totalCount > 0
        ? Math.round((mediaStatus.cachedCount / mediaStatus.totalCount) * 100)
        : 0;

  return (
    <div className="fj-v3-page">
      <div className="hdr" style={{ marginBottom: 12 }}>
        <div>
          <h1 style={{ fontSize: 23 }}>Mi Plan</h1>
          <div className="sub">
            {profile.name || 'Cristian'} · Semana {CRISTIAN_WEEK_BRIEF.weekNumber} · SmartFit
          </div>
        </div>
        <Button size="sm" variant="tinted" onClick={openForjaSetupSheet}>
          Perfil
        </Button>
      </div>

      {/* 1. HERO: Send weekly progress to your real Coach */}
      <div className="fj-hero-card">
        <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Sincronización semanal con tu Coach
        </div>
        <div style={{ fontSize: 17.5, fontWeight: 700, marginTop: 4, lineHeight: 1.25 }}>
          Envíame tu semana en 1 toque
        </div>
        <div className="small muted" style={{ marginTop: 4, lineHeight: 1.45, marginBottom: 12 }}>
          Copia tu peso, entrenos realizados, sensaciones de rodilla y comidas para pegarlo en nuestro chat y evolucionar tu rutina a la siguiente semana.
        </div>

        <button type="button" className="fj-cta-big" onClick={() => void handleCopyReport()}>
          <Icon name="share" style={{ fontSize: 18 }} />
          <span>Copiar reporte para el Coach</span>
        </button>

        <div className="fj-grid2" style={{ marginTop: 8 }}>
          <Button size="sm" onClick={() => setShowReportPreview((v) => !v)}>
            {showReportPreview ? 'Ocultar reporte' : 'Ver reporte'}
          </Button>
          <Button size="sm" variant="tinted" onClick={() => void handleShareReport()}>
            Compartir
          </Button>
        </div>

        {showReportPreview && (
          <pre
            style={{
              marginTop: 10,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'var(--surface-2)',
              fontSize: 11.5,
              lineHeight: 1.45,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontFamily: 'inherit',
              color: 'var(--label)',
              marginBottom: 0,
            }}
          >
            {weeklyReport}
          </pre>
        )}
      </div>

      {/* 2. Offline Animations stored directly on Cristian's phone */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            Animaciones Offline en tu Celular
          </div>
          <span
            className="tag"
            style={{
              fontSize: 11,
              color: mediaStatus.ready ? 'var(--green)' : 'var(--acc-ink)',
            }}
          >
            {mediaStatus.cachedCount} / {mediaStatus.totalCount} listas
          </span>
        </div>
        <div className="small muted" style={{ lineHeight: 1.4, marginBottom: 10 }}>
          Guarda todos tus videos de SmartFit directo en la memoria de tu teléfono para que carguen al instante sin gastar datos ni trabarse en el gym.
        </div>

        <div className="fj-bar-track" style={{ marginBottom: 10, height: 8 }}>
          <div
            className="fj-bar-fill"
            style={{
              width: `${dlPct}%`,
              background: mediaStatus.ready ? 'var(--green)' : 'var(--acc)',
            }}
          />
        </div>

        <Button
          size="sm"
          variant={mediaStatus.ready ? 'tinted' : 'primary'}
          disabled={downloadingMedia}
          style={{ width: '100%' }}
          onClick={() => void handleDownloadOffline()}
        >
          {downloadingMedia
            ? `Descargando ${downloadProgress.done} / ${downloadProgress.total}...`
            : mediaStatus.ready
              ? '✓ Todas las animaciones listas offline (Verificar)'
              : `⬇️ Descargar mis ${mediaStatus.totalCount} animaciones al celular`}
        </Button>
      </div>

      {/* 3. Cristian's Real Colombian Food System */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Tu Sistema de Comida Real</div>
          <span className="small dim">
            {todayKcal} / {profile.targetKcal} kcal
          </span>
        </div>
        <div className="small muted" style={{ lineHeight: 1.4, marginBottom: 10 }}>
          Desayuno 3 huevos + arepa de tela · Almuerzo proteína + papa criolla + pepino/verduras Ara · Escudo tarde + Cena de casa sin culpa. Hoy llevas <strong>{todayProt}g</strong> de {profile.targetProteinG}g de proteína.
        </div>
        <div className="fj-grid2">
          <Button
            size="sm"
            variant="primary"
            onClick={() =>
              openCristianMealSheet({
                dateIso: today,
                onOpenFullDiary: () => nav('/nutrition'),
              })
            }
          >
            + Registrar comida
          </Button>
          <Button size="sm" icon="flame" onClick={() => nav('/nutrition')}>
            Diario y lista D1/Ara
          </Button>
        </div>
      </div>

      {/* 3b. Native Android Notifications & Home Screen Widgets */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            🔔 Notificaciones y Widgets Android
          </div>
          <span
            className="tag"
            style={{
              fontSize: 11,
              color: notifPrefs.enabled ? 'var(--green)' : 'var(--label-2)',
            }}
          >
            {notifPrefs.enabled ? 'Activas' : 'Apagadas'}
          </span>
        </div>
        <div className="small muted" style={{ lineHeight: 1.4, marginBottom: 10 }}>
          Recordatorios para tu gym, caminatas de 10 min post-comida (glucosa/hígado), escudo proteico, higiene de apnea y reporte dominical.
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 10 }}>
          {[
            { key: 'gymTime', label: '🏋️ SmartFit (Lun–Vie)' },
            { key: 'lunchWalkTime', label: '🚶 Caminata 10m post-almuerzo' },
            { key: 'proteinShieldTime', label: '🥛 Escudo de Proteína tarde' },
            { key: 'dinnerWalkTime', label: '🚶 Caminata 10m post-cena' },
            { key: 'sleepWindDownTime', label: '😴 Preparar descanso (Apnea)' },
          ].map((row) => (
            <label
              key={row.key}
              className="row between"
              style={{
                padding: '7px 10px',
                borderRadius: 11,
                background: 'var(--surface-2)',
                fontSize: 12.5,
              }}
            >
              <span>{row.label}</span>
              <input
                type="time"
                value={notifPrefs[row.key]}
                onChange={(e) =>
                  setNotifPrefs((p) => ({ ...p, [row.key]: e.target.value }))
                }
                style={{
                  background: 'var(--surface)',
                  color: 'var(--label)',
                  border: 'var(--hair) solid var(--sep-op)',
                  borderRadius: 8,
                  padding: '3px 7px',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              />
            </label>
          ))}
        </div>

        <div className="fj-grid2" style={{ marginBottom: 8 }}>
          <Button
            size="sm"
            variant="primary"
            disabled={savingNotifs}
            onClick={async () => {
              setSavingNotifs(true);
              try {
                const next = { ...notifPrefs, enabled: true };
                setNotifPrefs(next);
                const res = await applyCristianNotifications(next);
                useUI.getState().toast(res.message);
              } finally {
                setSavingNotifs(false);
              }
            }}
          >
            {savingNotifs
              ? 'Guardando...'
              : notifPrefs.enabled
                ? 'Actualizar alertas'
                : 'Activar alertas'}
          </Button>
          <Button
            size="sm"
            variant="tinted"
            onClick={async () => {
              const res = await sendTestCristianNotification();
              useUI.getState().toast(res.message);
            }}
          >
            Probar (3 seg)
          </Button>
        </div>

        {notifPrefs.enabled && (
          <Button
            size="sm"
            variant="ghost"
            style={{ width: '100%', marginBottom: 8 }}
            onClick={async () => {
              const next = { ...notifPrefs, enabled: false };
              setNotifPrefs(next);
              const res = await applyCristianNotifications(next);
              useUI.getState().toast(res.message);
            }}
          >
            Pausar notificaciones
          </Button>
        )}

        <div
          style={{
            padding: '10px 11px',
            borderRadius: 12,
            background: 'var(--surface-2)',
            border: 'var(--hair) solid var(--sep-op)',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
            📱 Widgets de Pantalla de Inicio (Ya incluidos en tu APK)
          </div>
          <div className="small muted" style={{ lineHeight: 1.4, marginBottom: 8 }}>
            Mantén presionado un espacio vacío en la pantalla de tu Android → <strong>Widgets</strong> → busca <strong>Forja Aliado</strong> (o <strong>openGym</strong>) y agrega <strong>Rutina de Hoy</strong> o <strong>Meta de Peso (150 → 95 kg)</strong>.
          </div>
          <Button
            size="sm"
            style={{ width: '100%' }}
            onClick={() => {
              syncCristianPlanToOpenGymWidgets(sensors?.weightKg ?? profile.currentWeightKg);
              useUI.getState().toast('¡Widget sincronizado con tu Semana 1 y meta de peso!');
            }}
          >
            Sincronizar datos del Widget ahora
          </Button>
        </div>
      </div>

      {/* 3c. Clinical Safety Protocol (Sleep Apnea, Hypertension, Prediabetes, Fatty Liver) */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ gap: 8, alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>🩺 Tu Protocolo Clínico Activo</div>
            <div className="small dim">Apnea · Hipertensión · Prediabetes · Hígado graso</div>
          </div>
          <button
            type="button"
            className="fj-pill"
            style={{ fontSize: 11.5, padding: '5px 10px', flexShrink: 0 }}
            onClick={() => setShowClinical((v) => !v)}
          >
            {showClinical ? 'Ocultar' : 'Ver plan'}
          </button>
        </div>
        {showClinical && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
            {CRISTIAN_MEDICAL_PROTOCOL.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 13,
                  background: 'var(--surface-2)',
                  border: 'var(--hair) solid var(--sep-op)',
                }}
              >
                <div className="row between" style={{ gap: 6, marginBottom: 4 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                    {c.emoji} {c.title}
                  </div>
                  <span className="tag acc" style={{ fontSize: 10 }}>
                    {c.priority}
                  </span>
                </div>
                <div className="small muted" style={{ lineHeight: 1.42 }}>
                  {c.action}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3d. Sports Physics & Body Recomposition Science */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ gap: 8, alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Física y Ciencia de tu Plan</div>
            <div className="small dim">100% máquinas · rodillas · RIR 1–2 · recomposición</div>
          </div>
          <button
            type="button"
            className="fj-pill"
            style={{ fontSize: 11.5, padding: '5px 10px', flexShrink: 0 }}
            onClick={() => setShowScience((v) => !v)}
          >
            {showScience ? 'Ocultar' : 'Ver guía'}
          </button>
        </div>
        {showScience && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
            {CRISTIAN_SCIENCE_PILLARS.map((p) => (
              <div
                key={p.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 13,
                  background: 'var(--surface-2)',
                  border: 'var(--hair) solid var(--sep-op)',
                }}
              >
                <div className="row between" style={{ gap: 6, marginBottom: 4 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{p.title}</div>
                  <span className="tag acc" style={{ fontSize: 10 }}>
                    {p.badge}
                  </span>
                </div>
                <div className="small muted" style={{ lineHeight: 1.42 }}>
                  {p.summary}
                </div>
                <div className="small" style={{ marginTop: 5, color: 'var(--acc-ink)', fontWeight: 600 }}>
                  {p.rule}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Android Health Connect Sensors */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            Báscula · Reloj · Pasos (Health Connect)
          </div>
          <span className="tag" style={{ fontSize: 11 }}>
            {hc?.readWeight || hc?.readVitals ? 'Conectado' : hc?.available ? 'Disponible' : 'Manual'}
          </span>
        </div>
        <div className="small muted" style={{ lineHeight: 1.4, marginBottom: 10 }}>
          Sincroniza automáticamente tu peso y grasa (báscula), sueño/FC (reloj) y pasos (celular).
        </div>

        <div className="fj-grid2">
          <Button
            size="sm"
            variant="primary"
            disabled={syncing}
            onClick={hc?.readWeight || hc?.readVitals ? handleSyncNow : handleConnectHealth}
          >
            {syncing
              ? 'Sincronizando...'
              : hc?.readWeight || hc?.readVitals
                ? 'Sincronizar ahora'
                : 'Conectar sensores'}
          </Button>
          <Button size="sm" onClick={() => void openSensorSettings()}>
            Ajustes Health Connect
          </Button>
        </div>
      </div>

      {/* 5. Key Stats Summary */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 8 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Tu progreso</div>
          <span className="small dim">{workoutsLast7} / {profile.trainingDaysPerWeek} esta semana</span>
        </div>
        <div className="fj-grid3">
          <div style={{ padding: '10px 8px', borderRadius: 12, background: 'var(--surface-2)', textAlign: 'center' }}>
            <div className="small dim">Peso actual</div>
            <div style={{ fontWeight: 700, fontSize: 17, marginTop: 2 }}>
              {(sensors?.weightKg ?? profile.currentWeightKg).toFixed(1)} kg
            </div>
          </div>
          <div style={{ padding: '10px 8px', borderRadius: 12, background: 'var(--surface-2)', textAlign: 'center' }}>
            <div className="small dim">Meta</div>
            <div style={{ fontWeight: 700, fontSize: 17, marginTop: 2 }}>
              {profile.goalWeightKg} kg
            </div>
          </div>
          <div style={{ padding: '10px 8px', borderRadius: 12, background: 'var(--surface-2)', textAlign: 'center' }}>
            <div className="small dim">Meta diaria</div>
            <div style={{ fontWeight: 700, fontSize: 17, marginTop: 2 }}>
              {profile.targetKcal}
            </div>
          </div>
        </div>
      </div>

      {/* 6. Active Notes / Knee & Food Reminders */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Notas activas para tu Coach</div>
        <div className="small dim" style={{ marginBottom: 8 }}>
          Anota molestias, horarios o gustos; se incluyen automáticamente en tu reporte semanal.
        </div>
        <input
          className="input"
          value={memContent}
          onChange={(e) => setMemContent(e.target.value)}
          placeholder='Ej: "La prensa con pies altos me sentó súper bien"'
          style={{ fontSize: 13 }}
        />
        <div className="fj-grid2" style={{ marginTop: 6 }}>
          <select className="input" value={memLayer} onChange={(e) => setMemLayer(e.target.value)} style={{ fontSize: 12.5 }}>
            <option value="semantic">Permanente</option>
            <option value="episodic_temp">Temporal</option>
          </select>
          <select className="input" value={memCat} onChange={(e) => setMemCat(e.target.value)} style={{ fontSize: 12.5 }}>
            <option value="lesion_molestia">Rodillas / Molestia</option>
            <option value="preferencia_comida">Comida</option>
            <option value="equipo_gym">SmartFit / Máquinas</option>
            <option value="horario_rutina">Horario</option>
          </select>
        </div>
        {memLayer === 'episodic_temp' && (
          <div className="row between" style={{ marginTop: 6, fontSize: 12.5 }}>
            <span className="muted">Caduca en (días):</span>
            <input
              type="text"
              inputMode="numeric"
              className="input"
              value={memDaysStr}
              onChange={(e) => setMemDaysStr(e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={() => {
                const n = parseInt(memDaysStr, 10);
                if (Number.isNaN(n) || n < 1) setMemDaysStr('7');
                else if (n > 60) setMemDaysStr('60');
              }}
              style={{ width: 64, textAlign: 'center', padding: '5px 8px' }}
            />
          </div>
        )}
        <div style={{ marginTop: 8 }}>
          <Button
            size="sm"
            variant="primary"
            disabled={!memContent.trim()}
            onClick={() => {
              const days = Math.min(60, Math.max(1, parseInt(memDaysStr, 10) || 7));
              addMemory({
                layer: memLayer,
                category: memCat,
                content: memContent.trim(),
                expiresInDays: memLayer === 'episodic_temp' ? days : null,
              });
              setMemContent('');
            }}
          >
            Guardar nota
          </Button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
          {memories.map((m) => (
            <div key={m.id} className="fj-item-row" style={{ opacity: m.active ? 1 : 0.5, alignItems: 'flex-start' }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 700 }}>
                  {m.layer === 'semantic' ? 'Permanente' : `Temporal hasta ${m.expiresAt ?? ''}`}
                </div>
                <div className="small" style={{ marginTop: 2 }}>{m.content}</div>
              </div>
              <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                <button type="button" className="fj-pill" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => toggleMemoryActive(m.id)}>
                  {m.active ? 'Pausar' : 'Activar'}
                </button>
                <button type="button" onClick={() => deleteMemory(m.id)} style={{ padding: 4, color: 'var(--label-2)' }} aria-label="Borrar nota">
                  <Icon name="trash" style={{ fontSize: 14 }} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Discrete link to classic openGym catalogue if ever desired */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 6 }}>
        <Button size="sm" variant="ghost" className="dim" onClick={() => nav('/library')}>
          Explorar catálogo openGym (5.632 ejercicios)
        </Button>
      </div>
    </div>
  );
}
