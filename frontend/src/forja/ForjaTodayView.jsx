import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EXIDX } from '../lib/exercises.ts';
import { useStore } from '../store/useStore.js';
import { useUI } from '../store/useUI.js';
import Icon from '../components/Icon.jsx';
import Media, { Thumb } from '../components/Media.jsx';
import { Button } from '../components/ui.jsx';
import { getOpenGymWeights, useForjaStore } from './useForjaStore.ts';
import { computeReadiness, readLiveSensors } from './sensorEngine.ts';
import { getExerciseTip } from './routineBuilder.ts';
import { hasGeminiKey } from './geminiClient.ts';
import { openForjaMealSheet } from './ForjaMealModal.jsx';
import { ForjaNumberStepper } from './ForjaWidgets.jsx';
import './forja.css';

function openExercisePreviewSheet(exDraft) {
  const ex = EXIDX[exDraft.id];
  if (!ex) return;
  useUI.getState().openSheet((close) => (
    <div>
      <div className="row between" style={{ marginBottom: 10 }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: 0 }}>{exDraft.name}</h3>
          <div className="small dim">
            {exDraft.sec
              ? `${Math.round(exDraft.sec / 60)} min`
              : `${exDraft.sets} series × ${exDraft.reps ?? 12} reps${exDraft.weight ? ` · ${exDraft.weight} kg` : ''}`}
          </div>
        </div>
        <button type="button" className="iconbtn" onClick={close} aria-label="Cerrar">
          <Icon name="x" />
        </button>
      </div>
      <div className="fj-train-video-box">
        <Media ex={ex} />
      </div>
      <div
        className="small"
        style={{
          padding: '10px 12px',
          borderRadius: 12,
          background: 'var(--surface-2)',
          lineHeight: 1.45,
          color: 'var(--label)',
        }}
      >
        <strong>Tip de Aliado:</strong> {getExerciseTip(exDraft.id)}
      </div>
    </div>
  ));
}

function openQuickSensorSheet(kind, sensors, onSave) {
  useUI.getState().openSheet((close) => (
    <QuickSensorForm
      kind={kind}
      sensors={sensors}
      onSave={(patch) => {
        onSave(patch);
        close();
      }}
    />
  ));
}

function QuickSensorForm({ kind, sensors, onSave }) {
  const [weightStr, setWeightStr] = useState(String(sensors.weightKg ?? 148));
  const [sleepStr, setSleepStr] = useState(String(sensors.sleepHours ?? 7));
  const [stepsStr, setStepsStr] = useState(String(sensors.steps ?? 5000));
  const [energy, setEnergy] = useState('normal');

  return (
    <div>
      <h3 style={{ marginBottom: 4 }}>
        {kind === 'weight'
          ? 'Actualizar peso (Báscula)'
          : kind === 'sleep'
            ? 'Sueño y energía (Reloj / Manual)'
            : 'Pasos de hoy (Celular)'}
      </h3>
      <div className="small dim" style={{ marginBottom: 12 }}>
        Si conectas Health Connect en Mi Cerebro, esto se llena solo cada mañana.
      </div>

      {kind === 'weight' && (
        <ForjaNumberStepper
          label="Peso de hoy"
          unit="kg"
          value={weightStr}
          onChange={setWeightStr}
          step={0.5}
          min={35}
          max={300}
          allowDecimal
          placeholder="148.0"
        />
      )}

      {kind === 'sleep' && (
        <>
          <ForjaNumberStepper
            label="Horas de sueño"
            unit="h"
            value={sleepStr}
            onChange={setSleepStr}
            step={0.5}
            min={1}
            max={14}
            allowDecimal
            placeholder="7.0"
          />
          <div style={{ marginTop: 12 }}>
            <div className="small muted" style={{ marginBottom: 6, fontWeight: 600 }}>
              ¿Cómo sientes tu energía hoy?
            </div>
            <div className="fj-grid3">
              {[
                { id: 'baja', label: '😴 Baja' },
                { id: 'normal', label: '🙂 Normal' },
                { id: 'alta', label: '⚡ Alta' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={'fj-pill' + (energy === opt.id ? ' on' : '')}
                  style={{ justifyContent: 'center', padding: '10px 6px' }}
                  onClick={() => setEnergy(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {kind === 'steps' && (
        <ForjaNumberStepper
          label="Pasos acumulados"
          unit="pasos"
          value={stepsStr}
          onChange={setStepsStr}
          step={500}
          min={0}
          max={50000}
          placeholder="5000"
        />
      )}

      <div style={{ marginTop: 14 }}>
        <Button
          variant="primary"
          onClick={() => {
            if (kind === 'weight') {
              const w = parseFloat(weightStr);
              if (Number.isFinite(w) && w >= 35) onSave({ weightKg: w });
            } else if (kind === 'sleep') {
              const s = parseFloat(sleepStr);
              onSave({
                sleepHours: Number.isFinite(s) ? s : undefined,
                energy,
              });
            } else {
              const st = parseInt(stepsStr, 10);
              if (Number.isFinite(st)) onSave({ steps: st });
            }
          }}
        >
          Guardar y actualizar plan
        </Button>
      </div>
    </div>
  );
}

export default function ForjaTodayView() {
  const nav = useNavigate();
  const profile = useForjaStore((s) => s.profile);
  const meals = useForjaStore((s) => s.meals);
  const memories = useForjaStore((s) => s.memories);
  const aiSettings = useForjaStore((s) => s.aiSettings);
  const manualCheckin = useForjaStore((s) => s.manualCheckin);
  const todayPlan = useForjaStore((s) => s.todayPlan);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);
  const ensureTodayPlan = useForjaStore((s) => s.ensureTodayPlan);
  const regenerateTodayPlan = useForjaStore((s) => s.regenerateTodayPlan);
  const setManualCheckin = useForjaStore((s) => s.setManualCheckin);
  const logWeightToOpenGym = useForjaStore((s) => s.logWeightToOpenGym);
  const sendCoachMessage = useForjaStore((s) => s.sendCoachMessage);

  const ogWeights = useStore((s) => s.S.bodyweight || []);
  const ogWorkouts = useStore((s) => s.S.workouts || []);

  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    void hydrateNative();
    ensureTodayPlan();
  }, [hydrateNative, ensureTodayPlan]);

  const [sensors, setSensors] = useState({
    date: today,
    weightKg: profile.currentWeightKg,
    weightDeltaWeekKg: null,
    bodyFatPct: null,
    sleepHours: manualCheckin?.date === today ? (manualCheckin.sleepHours ?? null) : null,
    restingHr: null,
    hrvMs: null,
    steps: manualCheckin?.date === today ? (manualCheckin.steps ?? null) : null,
    source: { weight: 'manual', vitals: 'none' },
    healthConnect: { available: false, platform: null, readWeight: false, readBody: false, readVitals: false },
  });

  useEffect(() => {
    let alive = true;
    readLiveSensors({
      fallbackWeightKg: profile.currentWeightKg,
      weights: getOpenGymWeights(profile.currentWeightKg),
      manualCheckin,
      todayIso: today,
    }).then((snap) => {
      if (alive) setSensors(snap);
    });
    return () => {
      alive = false;
    };
  }, [profile.currentWeightKg, ogWeights.length, manualCheckin, today]);

  const todayMeals = useMemo(() => meals.filter((m) => m.date === today), [meals, today]);
  const todayKcal = Math.round(todayMeals.reduce((a, m) => a + m.kcal, 0));
  const todayProt = Math.round(todayMeals.reduce((a, m) => a + m.proteinG, 0));

  const recentStats = useMemo(() => {
    const sorted = [...ogWorkouts]
      .filter((w) => typeof w?.d === 'string')
      .sort((a, b) => String(b.d).localeCompare(String(a.d)));
    const last = sorted[0];
    let daysAgo = null;
    if (last?.d) {
      const diff = (Date.parse(`${today}T12:00:00Z`) - Date.parse(`${last.d}T12:00:00Z`)) / 86400000;
      daysAgo = Math.max(0, Math.round(diff));
    }
    const cutoff = Date.parse(`${today}T12:00:00Z`) - 7 * 86400000;
    const last7 = sorted.filter((w) => Date.parse(`${w.d}T12:00:00Z`) >= cutoff).length;
    return { daysAgo, last7, lastName: last?.name ?? null };
  }, [ogWorkouts, today]);

  const activeMemories = useMemo(() => memories.filter((m) => m.active), [memories]);

  const readiness = useMemo(
    () =>
      computeReadiness({
        sensors,
        manualCheckin,
        recentWorkoutDaysAgo: recentStats.daysAgo,
        workoutsLast7Days: recentStats.last7,
        activeMemories,
      }),
    [sensors, manualCheckin, recentStats, activeMemories]
  );

  const plan = todayPlan?.date === today ? todayPlan.routine : ensureTodayPlan().routine;
  const connectedAi = hasGeminiKey(aiSettings);

  const dateLabel = new Date().toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  const handleQuickAdjust = (hint, sendToChat = false) => {
    if (sendToChat) {
      nav('/forja-coach');
      void sendCoachMessage({ text: hint });
      return;
    }
    regenerateTodayPlan(hint);
    useUI.getState().toast('Rutina de hoy ajustada');
  };

  return (
    <div className="fj-v3-page">
      <div className="row between" style={{ marginBottom: 14, alignItems: 'center', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div className="small dim" style={{ textTransform: 'capitalize' }}>
            {dateLabel}
          </div>
          <h1 style={{ fontSize: 24, margin: '1px 0 0', lineHeight: 1.15 }}>
            Hola{profile.name && profile.name !== 'Atleta' ? `, ${profile.name}` : ''}
          </h1>
        </div>
        <div className="row" style={{ gap: 6, flexShrink: 0 }}>
          <span className={`fj-readiness ${readiness.band}`}>
            ● {readiness.score}/100
          </span>
          <button
            type="button"
            className="iconbtn"
            onClick={() => nav('/forja-coach')}
            aria-label="Hablar con Aliado"
            style={{ color: connectedAi ? 'var(--acc-ink)' : 'var(--orange)' }}
          >
            <Icon name="sparkles" />
          </button>
        </div>
      </div>

      {/* 4 Live Sensor Capsules: Scale, Watch, Phone, Optional Food */}
      <div className="fj-sensor-grid">
        <button
          type="button"
          className="fj-sensor-pill"
          onClick={() =>
            openQuickSensorSheet('weight', sensors, (p) => {
              if (p.weightKg) logWeightToOpenGym(p.weightKg);
            })
          }
        >
          <span className="fj-sensor-k">
            <span>⚖️ Báscula</span>
            <span>{sensors.source.weight === 'health_connect' ? 'Auto' : 'Editar'}</span>
          </span>
          <span className="fj-sensor-v">
            {sensors.weightKg ? `${sensors.weightKg.toFixed(1)} kg` : '—'}
          </span>
          <span className="fj-sensor-s">
            {sensors.weightDeltaWeekKg != null
              ? `${sensors.weightDeltaWeekKg > 0 ? '+' : ''}${sensors.weightDeltaWeekKg} kg/sem`
              : `Meta ${profile.goalWeightKg} kg`}
          </span>
        </button>

        <button
          type="button"
          className="fj-sensor-pill"
          onClick={() =>
            openQuickSensorSheet('sleep', sensors, (p) => {
              setManualCheckin({ sleepHours: p.sleepHours, energy: p.energy });
              if (p.energy === 'baja' || (p.sleepHours && p.sleepHours < 6)) {
                regenerateTodayPlan('Hoy dormí poco o tengo poca energía, sesión suave segura.');
              }
            })
          }
        >
          <span className="fj-sensor-k">
            <span>⌚ Reloj / Sueño</span>
            <span>{sensors.source.vitals === 'health_connect' ? 'Auto' : 'Editar'}</span>
          </span>
          <span className="fj-sensor-v">
            {sensors.sleepHours != null ? `${sensors.sleepHours} h` : 'Toca aquí'}
          </span>
          <span className="fj-sensor-s">
            {sensors.restingHr != null
              ? `FC rep ${sensors.restingHr} bpm`
              : readiness.headline}
          </span>
        </button>

        <button
          type="button"
          className="fj-sensor-pill"
          onClick={() =>
            openQuickSensorSheet('steps', sensors, (p) => {
              setManualCheckin({ steps: p.steps });
            })
          }
        >
          <span className="fj-sensor-k">
            <span>📱 Celular</span>
            <span>Pasos</span>
          </span>
          <span className="fj-sensor-v">
            {sensors.steps != null ? sensors.steps.toLocaleString('es-CO') : '—'}
          </span>
          <span className="fj-sensor-s">
            {recentStats.last7 > 0 ? `${recentStats.last7} entrenos / 7d` : 'Sin entrenos esta sem.'}
          </span>
        </button>

        <button
          type="button"
          className="fj-sensor-pill"
          onClick={() => openForjaMealSheet('voice_text', 'almuerzo', today)}
        >
          <span className="fj-sensor-k">
            <span>🍽️ Comida</span>
            <span>Opcional</span>
          </span>
          <span className="fj-sensor-v">
            {todayKcal > 0 ? `${todayKcal} kcal` : '+ Agregar'}
          </span>
          <span className="fj-sensor-s">
            {todayKcal > 0
              ? `${todayProt}g / ${profile.targetProteinG}g prot`
              : `Meta ~${profile.targetKcal} kcal`}
          </span>
        </button>
      </div>

      {/* Hero Proactive Card: Today's Routine chosen by Aliado */}
      <div className="fj-hero-card">
        <div className="row between" style={{ gap: 8, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Tu Agente para Hoy · ~{plan.estimatedMinutes} min
            </div>
            <div style={{ fontSize: 19, fontWeight: 700, marginTop: 3, lineHeight: 1.2 }}>
              {plan.routineName.replace(/^Hoy\s*·\s*/i, '')}
            </div>
          </div>
          <button
            type="button"
            className="iconbtn"
            onClick={() => handleQuickAdjust('Dame otra alternativa de rutina segura para hoy.')}
            aria-label="Cambiar rutina"
            title="Proponer otra opción"
          >
            <Icon name="swap" />
          </button>
        </div>

        <div className="small muted" style={{ marginTop: 6, lineHeight: 1.45 }}>
          {readiness.reason} {plan.rationale}
        </div>

        {plan.guardrailNote && (
          <div
            className="small"
            style={{
              marginTop: 8,
              padding: '7px 10px',
              borderRadius: 10,
              background: 'color-mix(in srgb, var(--orange) 14%, transparent)',
              color: 'var(--orange)',
              lineHeight: 1.35,
            }}
          >
            {plan.guardrailNote}
          </div>
        )}

        {/* Real openGym thumbnails — tap any exercise to watch its real MP4 animation! */}
        <div className="fj-ex-strip">
          {plan.exercises.map((ex, idx) => (
            <button
              key={`${ex.id}_${idx}`}
              type="button"
              className="fj-ex-row"
              onClick={() => openExercisePreviewSheet(ex)}
            >
              {EXIDX[ex.id] && <Thumb ex={EXIDX[ex.id]} />}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5, lineHeight: 1.25 }}>
                  {ex.name}
                </div>
                <div className="small dim" style={{ marginTop: 2 }}>
                  {ex.sec
                    ? `${Math.round(ex.sec / 60)} min · bajo impacto`
                    : `${ex.sets} × ${ex.reps ?? 12}${ex.weight ? ` · ${ex.weight} kg` : ''}`}
                </div>
              </div>
              <Icon name="play" style={{ fontSize: 14, color: 'var(--acc-ink)', flexShrink: 0 }} />
            </button>
          ))}
        </div>

        <button
          type="button"
          className="fj-cta-big"
          onClick={() => nav('/entrenar')}
        >
          <Icon name="play" style={{ fontSize: 18 }} />
          <span>Empezar Rutina de Hoy</span>
        </button>

        <div className="fj-scroll-row" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="fj-pill"
            onClick={() => handleQuickAdjust('Solo tengo 25 minutos hoy, hazla rápida y segura.')}
          >
            ⏱️ Solo 25 min
          </button>
          <button
            type="button"
            className="fj-pill"
            onClick={() => handleQuickAdjust('Hoy quiero trabajar pecho, hombro y brazos.')}
          >
            💪 Tren superior
          </button>
          <button
            type="button"
            className="fj-pill"
            onClick={() => handleQuickAdjust('Hoy quiero trabajar espalda y postura.')}
          >
            🏋️ Espalda
          </button>
          <button
            type="button"
            className="fj-pill"
            onClick={() => handleQuickAdjust('Hoy me siento cansado, dame movilidad y cardio suave.')}
          >
            🩹 Sesión suave
          </button>
        </div>
      </div>

      {/* Direct bar to talk to Aliado (Voice / Photo / Text) */}
      <button
        type="button"
        className="card"
        onClick={() => nav('/forja-coach')}
        style={{
          width: '100%',
          textAlign: 'left',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '13px 14px',
          cursor: 'pointer',
        }}
      >
        <span className="fj-icon-sq primary">
          <Icon name="mic" style={{ fontSize: 18 }} />
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14.5 }}>
            Habla con tu Agente Aliado
          </div>
          <div className="small dim">
            &ldquo;Me duele la rodilla&rdquo;, &ldquo;dame cena con lo que tengo&rdquo;, foto de plato...
          </div>
        </div>
        <Icon name="chevronRight" style={{ color: 'var(--label-2)', flexShrink: 0 }} />
      </button>
    </div>
  );
}
