import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore.js';
import { useUI } from '../store/useUI.js';
import Icon from '../components/Icon.jsx';
import { Button } from '../components/ui.jsx';
import { getOpenGymWeights, useForjaStore } from './useForjaStore.ts';
import { ForjaNumberStepper } from './ForjaWidgets.jsx';
import {
  connectAllAndroidSensors,
  openSensorSettings,
  readLiveSensors,
  refreshAndroidSensors,
} from './sensorEngine.ts';
import { openForjaSetupSheet } from './ForjaSetupSheet.jsx';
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
  classifyBloodPressure,
  computeWeightTrend,
} from './athlete/cristianProgressEngine.ts';
import {
  applyCristianNotifications,
  loadNotificationPrefs,
  sendTestCristianNotification,
} from './athlete/cristianNotifications.ts';
import { syncCristianPlanToOpenGymWidgets } from './athlete/cristianWidgetSync.ts';
import './forja.css';

function WeightTrendSparkline({ points }) {
  const w = 280;
  const h = 54;
  const padX = 6;
  const padY = 8;

  if (!points || points.length === 0) return null;

  // Duplicate single point cleanly into a flat baseline so sparkline always looks deliberate
  const list = points.length === 1 ? [points[0], points[0]] : points;
  const vals = list.flatMap((p) => [p.rawKg, p.avg7Kg]);
  const minV = Math.min(...vals) - 0.5;
  const maxV = Math.max(...vals) + 0.5;
  const span = Math.max(1, maxV - minV);

  const toX = (i) => padX + (i / Math.max(1, list.length - 1)) * (w - padX * 2);
  const toY = (v) => padY + (1 - (v - minV) / span) * (h - padY * 2);

  const avgPath = list
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.avg7Kg).toFixed(1)}`)
    .join(' ');
  const areaPath = `${avgPath} L ${toX(list.length - 1).toFixed(1)} ${h} L ${toX(0).toFixed(1)} ${h} Z`;
  const lastX = toX(list.length - 1);
  const lastY = toY(list[list.length - 1].avg7Kg);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      style={{ width: '100%', height: 54, display: 'block', marginBottom: 14 }}
      aria-label="Tendencia de peso de 7 días"
    >
      <defs>
        <linearGradient id="fjTrendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--acc)" stopOpacity="0.26" />
          <stop offset="100%" stopColor="var(--acc)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#fjTrendFill)" />
      {list.map((p, i) => (
        <circle
          key={`${p.date}_${i}`}
          cx={toX(i)}
          cy={toY(p.rawKg)}
          r={2}
          fill="rgba(255,255,255,0.28)"
        />
      ))}
      <path
        d={avgPath}
        fill="none"
        stroke="var(--acc)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lastX} cy={lastY} r={4} fill="var(--acc)" />
    </svg>
  );
}

function ClinicalVitalsSheet({ onClose }) {
  const clinicalLogs = useForjaStore((s) => s.clinicalLogs);
  const logClinicalVitals = useForjaStore((s) => s.logClinicalVitals);

  const latestBp = clinicalLogs.find((c) => c.systolic && c.diastolic);
  const [sysStr, setSysStr] = useState(String(latestBp?.systolic ?? 130));
  const [diaStr, setDiaStr] = useState(String(latestBp?.diastolic ?? 84));
  const [includeBp, setIncludeBp] = useState(true);
  const [energy, setEnergy] = useState('regular');
  const [usedCpap, setUsedCpap] = useState(false);

  const sysNum = parseInt(sysStr, 10);
  const diaNum = parseInt(diaStr, 10);
  const bpClass = includeBp ? classifyBloodPressure(sysNum, diaNum) : null;

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <div>
          <div className="fj-ed-kicker">Historial médico</div>
          <h3 style={{ margin: '2px 0 0', letterSpacing: '-0.02em' }}>Presión y apnea</h3>
        </div>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>

      <label
        className="row between"
        style={{
          padding: '8px 12px',
          borderRadius: 12,
          background: 'var(--surface-2)',
          marginBottom: 10,
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <span>Registrar tensión arterial</span>
        <input
          type="checkbox"
          checked={includeBp}
          onChange={(e) => setIncludeBp(e.target.checked)}
        />
      </label>

      {includeBp && (
        <>
          <div className="fj-grid2" style={{ marginBottom: 8 }}>
            <ForjaNumberStepper
              label="Sistólica"
              unit="mmHg"
              value={sysStr}
              onChange={setSysStr}
              step={2}
              min={80}
              max={230}
            />
            <ForjaNumberStepper
              label="Diastólica"
              unit="mmHg"
              value={diaStr}
              onChange={setDiaStr}
              step={2}
              min={50}
              max={150}
            />
          </div>
          {bpClass && (
            <div
              className="small"
              style={{
                marginBottom: 12,
                fontWeight: 700,
                color:
                  bpClass.tone === 'green'
                    ? 'var(--green)'
                    : bpClass.tone === 'orange'
                      ? 'var(--orange)'
                      : 'var(--red)',
              }}
            >
              {bpClass.label}
            </div>
          )}
        </>
      )}

      <div className="small dim" style={{ fontWeight: 700, marginBottom: 6 }}>
        ¿Cómo amaneciste hoy? (Apnea)
      </div>
      <div className="fj-grid3" style={{ marginBottom: 10 }}>
        {[
          { id: 'agotado', label: 'Agotado' },
          { id: 'regular', label: 'Regular' },
          { id: 'bien', label: 'Descansado' },
        ].map((o) => (
          <button
            key={o.id}
            type="button"
            className={'fj-pill' + (energy === o.id ? ' on' : '')}
            style={{ justifyContent: 'center', padding: '9px 6px' }}
            onClick={() => setEnergy(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <label
        className="row between"
        style={{
          padding: '8px 12px',
          borderRadius: 12,
          background: 'var(--surface-2)',
          marginBottom: 14,
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <span>Usé CPAP anoche</span>
        <input
          type="checkbox"
          checked={usedCpap}
          onChange={(e) => setUsedCpap(e.target.checked)}
        />
      </label>

      <Button
        variant="primary"
        style={{ width: '100%', marginBottom: clinicalLogs.length > 0 ? 14 : 0 }}
        onClick={() => {
          logClinicalVitals({
            ...(includeBp && Number.isFinite(sysNum) && Number.isFinite(diaNum)
              ? { systolic: sysNum, diastolic: diaNum }
              : {}),
            morningEnergy: energy,
            usedCpap,
          });
          onClose();
        }}
      >
        Guardar registro
      </Button>

      {clinicalLogs.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="small dim" style={{ fontWeight: 700 }}>
            Últimos registros
          </div>
          {clinicalLogs.slice(0, 5).map((c) => (
            <div key={c.id} className="fj-item-row" style={{ fontSize: 12.5 }}>
              <span className="dim" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {c.date.slice(5)} · {c.time}
              </span>
              <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {c.systolic && c.diastolic ? `${c.systolic}/${c.diastolic}` : '—'}
                {c.morningEnergy ? ` · ${c.morningEnergy}` : ''}
                {c.usedCpap ? ' · CPAP' : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationsAndWidgetsSheet({ initialPrefs, weightKg, onSaved, onClose }) {
  const [prefs, setPrefs] = useState(initialPrefs);
  const [saving, setSaving] = useState(false);

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <div>
          <div className="fj-ed-kicker">Android</div>
          <h3 style={{ margin: '2px 0 0', letterSpacing: '-0.02em' }}>Alertas y Widgets</h3>
        </div>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 12 }}>
        {[
          { key: 'gymTime', label: 'SmartFit (Lun–Vie)' },
          { key: 'lunchWalkTime', label: 'Caminata 10m almuerzo' },
          { key: 'proteinShieldTime', label: 'Escudo de proteína' },
          { key: 'dinnerWalkTime', label: 'Caminata 10m cena' },
          { key: 'sleepWindDownTime', label: 'Descanso (Apnea)' },
        ].map((row) => (
          <label
            key={row.key}
            className="row between"
            style={{
              padding: '8px 12px',
              borderRadius: 12,
              background: 'var(--surface-2)',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <span>{row.label}</span>
            <input
              type="time"
              value={prefs[row.key]}
              onChange={(e) => setPrefs((p) => ({ ...p, [row.key]: e.target.value }))}
              style={{
                background: 'var(--surface)',
                color: 'var(--label)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
                padding: '4px 8px',
                fontSize: 12.5,
                fontWeight: 700,
              }}
            />
          </label>
        ))}
      </div>

      <div className="fj-grid2" style={{ marginBottom: 10 }}>
        <Button
          size="sm"
          variant="primary"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              const next = { ...prefs, enabled: true };
              setPrefs(next);
              const res = await applyCristianNotifications(next);
              onSaved(next);
              useUI.getState().toast(res.message);
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? 'Guardando...' : 'Activar alertas'}
        </Button>
        <Button
          size="sm"
          variant="tinted"
          onClick={async () => {
            const res = await sendTestCristianNotification();
            useUI.getState().toast(res.message);
          }}
        >
          Probar (3s)
        </Button>
      </div>

      {prefs.enabled && (
        <Button
          size="sm"
          variant="ghost"
          style={{ width: '100%', marginBottom: 10 }}
          onClick={async () => {
            const next = { ...prefs, enabled: false };
            setPrefs(next);
            const res = await applyCristianNotifications(next);
            onSaved(next);
            useUI.getState().toast(res.message);
          }}
        >
          Pausar alertas
        </Button>
      )}

      <div
        style={{
          padding: '12px',
          borderRadius: 14,
          background: 'var(--surface-2)',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>
          Widget de pantalla Android
        </div>
        <div className="small dim" style={{ lineHeight: 1.4, marginBottom: 10 }}>
          Mantén presionado el inicio de tu Android → Widgets → <strong>Forja Aliado</strong>.
        </div>
        <Button
          size="sm"
          style={{ width: '100%' }}
          onClick={() => {
            syncCristianPlanToOpenGymWidgets(weightKg);
            useUI.getState().toast('Widget sincronizado');
          }}
        >
          Sincronizar Widget
        </Button>
      </div>
    </div>
  );
}

function NotesSheet({ onClose }) {
  const memories = useForjaStore((s) => s.memories);
  const addMemory = useForjaStore((s) => s.addMemory);
  const toggleMemoryActive = useForjaStore((s) => s.toggleMemoryActive);
  const deleteMemory = useForjaStore((s) => s.deleteMemory);
  const [text, setText] = useState('');

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <div>
          <div className="fj-ed-kicker">Historial</div>
          <h3 style={{ margin: '2px 0 0', letterSpacing: '-0.02em' }}>Notas para el Coach</h3>
        </div>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>

      <div className="row" style={{ gap: 8, marginBottom: 12 }}>
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Agregar nota o molestia..."
          style={{ flex: 1, minWidth: 0, fontSize: 13 }}
        />
        <Button
          size="sm"
          variant="primary"
          disabled={!text.trim()}
          onClick={() => {
            addMemory({ layer: 'semantic', category: 'lesion_molestia', content: text.trim() });
            setText('');
          }}
        >
          Agregar
        </Button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {memories.map((m) => (
          <div key={m.id} className="fj-item-row" style={{ opacity: m.active ? 1 : 0.45, alignItems: 'flex-start' }}>
            <div className="small" style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}>
              {m.content}
            </div>
            <div className="row" style={{ gap: 4, flexShrink: 0 }}>
              <button type="button" className="fj-pill" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => toggleMemoryActive(m.id)}>
                {m.active ? 'Pausar' : 'Activar'}
              </button>
              <button type="button" onClick={() => deleteMemory(m.id)} style={{ padding: 4, color: 'var(--label-2)' }} aria-label="Borrar">
                <Icon name="trash" style={{ fontSize: 14 }} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ForjaBrainView() {
  const nav = useNavigate();
  const profile = useForjaStore((s) => s.profile);
  const meals = useForjaStore((s) => s.meals);
  const memories = useForjaStore((s) => s.memories);
  const manualCheckin = useForjaStore((s) => s.manualCheckin);
  const postMealWalks = useForjaStore((s) => s.postMealWalks);
  const clinicalLogs = useForjaStore((s) => s.clinicalLogs);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);

  const ogWorkouts = useStore((s) => s.S.workouts || []);
  const ogWeights = useStore((s) => s.S.bodyweight || []);

  const today = new Date().toISOString().slice(0, 10);

  const [sensors, setSensors] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [mediaStatus, setMediaStatus] = useState({ cachedCount: 0, totalCount: 19, ready: false });
  const [downloadingMedia, setDownloadingMedia] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ done: 0, total: 19 });
  const [notifPrefs, setNotifPrefs] = useState(() => loadNotificationPrefs());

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
      postMealWalks,
      clinicalLogs,
    });
  }, [profile, sensors, ogWorkouts, meals, memories, postMealWalks, clinicalLogs, manualCheckin, today]);

  const todayProt = useMemo(
    () => Math.round(meals.filter((m) => m.date === today).reduce((a, m) => a + m.proteinG, 0)),
    [meals, today]
  );

  const curWeight = sensors?.weightKg ?? profile.currentWeightKg;
  const weightTrend = useMemo(
    () => computeWeightTrend(getOpenGymWeights(curWeight), curWeight),
    [ogWeights.length, curWeight]
  );

  const latestClinical = clinicalLogs[0] ?? null;
  const clinicalSub = latestClinical
    ? `${latestClinical.systolic && latestClinical.diastolic ? `${latestClinical.systolic}/${latestClinical.diastolic} mmHg` : 'Apnea'}${
        latestClinical.morningEnergy ? ` · ${latestClinical.morningEnergy}` : ''
      }`
    : 'Registrar toma y fatiga';

  const hc = sensors?.healthConnect;
  const hcConnected = Boolean(hc?.readWeight || hc?.readVitals);

  const handleCopyReport = async () => {
    const ok = await copyCoachReportText(weeklyReport);
    useUI.getState().toast(ok ? 'Reporte copiado para tu Coach' : 'Toca Ver para copiar');
  };

  const openReportSheet = () => {
    useUI.getState().openSheet((close) => (
      <div>
        <div className="row between" style={{ marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>Reporte semanal</h3>
          <button type="button" className="iconbtn" onClick={close} aria-label="Cerrar">
            <Icon name="xmark" />
          </button>
        </div>
        <pre
          style={{
            padding: '12px',
            borderRadius: 14,
            background: 'var(--surface-2)',
            fontSize: 12,
            lineHeight: 1.45,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontFamily: 'inherit',
            marginBottom: 12,
          }}
        >
          {weeklyReport}
        </pre>
        <Button
          variant="primary"
          style={{ width: '100%' }}
          onClick={async () => {
            await handleCopyReport();
            close();
          }}
        >
          Copiar texto
        </Button>
      </div>
    ));
  };

  const handleDownloadOffline = async () => {
    setDownloadingMedia(true);
    setDownloadProgress({ done: 0, total: mediaStatus.totalCount || 19 });
    try {
      const res = await downloadCristianAnimationsOffline((done, total) => {
        setDownloadProgress({ done, total });
      });
      setMediaStatus(res);
      useUI.getState().toast(`${res.cachedCount}/${res.totalCount} videos guardados offline`);
    } finally {
      setDownloadingMedia(false);
    }
  };

  const handleSensorsTap = async () => {
    setSyncing(true);
    try {
      if (hcConnected) {
        await refreshAndroidSensors();
        await refreshSensorsState();
        useUI.getState().toast('Sensores actualizados');
      } else {
        const res = await connectAllAndroidSensors();
        useUI.getState().toast(res.message);
        await refreshSensorsState();
      }
    } finally {
      setSyncing(false);
    }
  };

  const openClinicalProtocolSheet = () => {
    useUI.getState().openSheet((close) => (
      <div>
        <div className="row between" style={{ marginBottom: 12 }}>
          <div>
            <div className="fj-ed-kicker">Salud</div>
            <h3 style={{ margin: '2px 0 0', letterSpacing: '-0.02em' }}>Protocolo clínico</h3>
          </div>
          <button type="button" className="iconbtn" onClick={close} aria-label="Cerrar">
            <Icon name="xmark" />
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {CRISTIAN_MEDICAL_PROTOCOL.map((c) => (
            <div
              key={c.id}
              style={{
                padding: '12px',
                borderRadius: 14,
                background: 'var(--surface-2)',
              }}
            >
              <div className="row between" style={{ marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>{c.title}</span>
                <span className="tag acc" style={{ fontSize: 10 }}>{c.priority}</span>
              </div>
              <div className="small dim" style={{ lineHeight: 1.45 }}>{c.action}</div>
            </div>
          ))}
        </div>
      </div>
    ));
  };

  const openScienceSheet = () => {
    useUI.getState().openSheet((close) => (
      <div>
        <div className="row between" style={{ marginBottom: 12 }}>
          <div>
            <div className="fj-ed-kicker">Biomecánica</div>
            <h3 style={{ margin: '2px 0 0', letterSpacing: '-0.02em' }}>Física del plan</h3>
          </div>
          <button type="button" className="iconbtn" onClick={close} aria-label="Cerrar">
            <Icon name="xmark" />
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {CRISTIAN_SCIENCE_PILLARS.map((p) => (
            <div
              key={p.id}
              style={{
                padding: '12px',
                borderRadius: 14,
                background: 'var(--surface-2)',
              }}
            >
              <div className="row between" style={{ marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>{p.title}</span>
                <span className="tag acc" style={{ fontSize: 10 }}>{p.badge}</span>
              </div>
              <div className="small dim" style={{ lineHeight: 1.45 }}>{p.summary}</div>
              <div className="small" style={{ marginTop: 5, color: 'var(--acc-ink)', fontWeight: 700 }}>
                {p.rule}
              </div>
            </div>
          ))}
        </div>
      </div>
    ));
  };

  const activeNotesCount = memories.filter((m) => m.active).length;

  return (
    <div className="fj-ed-page">
      {/* Clean Header */}
      <div className="fj-ed-top">
        <div>
          <div className="fj-ed-kicker">Semana 1 · SmartFit</div>
          <h1 className="fj-ed-h1">Mi Plan</h1>
        </div>
        <button type="button" className="iconbtn" onClick={openForjaSetupSheet} aria-label="Perfil">
          <Icon name="gear" />
        </button>
      </div>

      {/* Minimal 7-Day Weight Trend + 1-Tap Coach Report */}
      <div
        className="card"
        style={{
          borderRadius: 22,
          padding: 18,
          border: '1px solid rgba(255,255,255,0.06)',
          marginBottom: 14,
        }}
      >
        <div className="row between" style={{ alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div className="fj-ed-kicker">
              Tendencia 7d · {weightTrend.latestAvg7Kg.toFixed(1)} kg
              {weightTrend.deltaAvgKg != null
                ? ` (${weightTrend.deltaAvgKg > 0 ? '+' : ''}${weightTrend.deltaAvgKg})`
                : ''}
            </div>
            <div
              style={{
                fontSize: 25,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {curWeight.toFixed(1)}{' '}
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--label-2)' }}>
                → {profile.goalWeightKg} kg
              </span>
            </div>
          </div>
          <span
            className="small dim"
            style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            {profile.targetKcal} · {profile.targetProteinG}g P
          </span>
        </div>

        <WeightTrendSparkline points={weightTrend.points} />

        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="fj-cta-big" style={{ flex: 1, minHeight: 46, fontSize: 14.5 }} onClick={() => void handleCopyReport()}>
            <Icon name="share" style={{ fontSize: 16 }} />
            <span>Enviar al Coach</span>
          </button>
          <Button size="sm" variant="tinted" style={{ height: 46, padding: '0 14px' }} onClick={openReportSheet}>
            Ver
          </Button>
        </div>
      </div>

      {/* 2x2 Clean Action Tiles */}
      <div className="fj-tile-grid">
        <button
          type="button"
          className="fj-action-tile"
          disabled={downloadingMedia}
          onClick={() => void handleDownloadOffline()}
        >
          <div className="row between">
            <Icon name="arrowDown" style={{ fontSize: 18, color: mediaStatus.ready ? 'var(--green)' : 'var(--acc-ink)' }} />
            <span className="small dim" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {downloadingMedia
                ? `${downloadProgress.done}/${downloadProgress.total}`
                : `${mediaStatus.cachedCount}/${mediaStatus.totalCount}`}
            </span>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.01em' }}>Offline</div>
            <div className="small dim">
              {downloadingMedia ? 'Descargando...' : mediaStatus.ready ? 'Videos listos' : 'Guardar videos'}
            </div>
          </div>
        </button>

        <button
          type="button"
          className="fj-action-tile"
          onClick={() =>
            openCristianMealSheet({
              dateIso: today,
              onOpenFullDiary: () => nav('/nutrition'),
            })
          }
        >
          <div className="row between">
            <Icon name="flame" style={{ fontSize: 18, color: 'var(--green)' }} />
            <span className="small dim" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {todayProt}g
            </span>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.01em' }}>Comida</div>
            <div className="small dim">Meta {profile.targetProteinG}g P</div>
          </div>
        </button>

        <button
          type="button"
          className="fj-action-tile"
          onClick={() =>
            useUI.getState().openSheet((close) => (
              <NotificationsAndWidgetsSheet
                initialPrefs={notifPrefs}
                weightKg={curWeight}
                onSaved={setNotifPrefs}
                onClose={close}
              />
            ))
          }
        >
          <div className="row between">
            <Icon name="bell" style={{ fontSize: 18, color: notifPrefs.enabled ? 'var(--green)' : 'var(--label-2)' }} />
            <span className="small dim">{notifPrefs.enabled ? 'On' : 'Off'}</span>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.01em' }}>Alertas</div>
            <div className="small dim">Notifs y Widgets</div>
          </div>
        </button>

        <button
          type="button"
          className="fj-action-tile"
          disabled={syncing}
          onClick={() => void handleSensorsTap()}
        >
          <div className="row between">
            <Icon name="heart" style={{ fontSize: 18, color: hcConnected ? 'var(--green)' : 'var(--orange)' }} />
            <span className="small dim">{hcConnected ? 'Auto' : 'Sync'}</span>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.01em' }}>Sensores</div>
            <div className="small dim">{syncing ? 'Leyendo...' : 'Health Connect'}</div>
          </div>
        </button>
      </div>

      {/* Clean iOS Inset Grouped List */}
      <div className="fj-inset-list">
        <button
          type="button"
          className="fj-inset-row"
          onClick={() =>
            useUI.getState().openSheet((close) => <ClinicalVitalsSheet onClose={close} />)
          }
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>Presión y apnea</div>
            <div className="small dim">{clinicalSub}</div>
          </div>
          <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
        </button>

        <button type="button" className="fj-inset-row" onClick={openClinicalProtocolSheet}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>Protocolo médico</div>
            <div className="small dim">Apnea · Presión · Glucosa · Hígado</div>
          </div>
          <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
        </button>

        <button type="button" className="fj-inset-row" onClick={openScienceSheet}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>Física del plan</div>
            <div className="small dim">Máquinas · Rodillas · RIR 1–2</div>
          </div>
          <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
        </button>

        <button
          type="button"
          className="fj-inset-row"
          onClick={() =>
            useUI.getState().openSheet((close) => <NotesSheet onClose={close} />)
          }
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>Notas del Coach</div>
            <div className="small dim">{activeNotesCount} activas</div>
          </div>
          <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
        </button>

        <button type="button" className="fj-inset-row" onClick={() => void openSensorSettings()}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>Ajustes Health Connect</div>
            <div className="small dim">Báscula · Reloj · Pasos</div>
          </div>
          <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
        </button>

        <button type="button" className="fj-inset-row" onClick={() => nav('/library')}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>Catálogo openGym</div>
            <div className="small dim">5.632 ejercicios</div>
          </div>
          <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
        </button>
      </div>
    </div>
  );
}
