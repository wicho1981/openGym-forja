import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EXIDX } from '../lib/exercises.ts';
import { useStore } from '../store/useStore.js';
import { useUI } from '../store/useUI.js';
import Icon from '../components/Icon.jsx';
import { Thumb } from '../components/Media.jsx';
import { Button } from '../components/ui.jsx';
import { getOpenGymWeights, useForjaStore } from './useForjaStore.ts';
import { computeReadiness, readLiveSensors } from './sensorEngine.ts';
import { getExerciseTip } from './routineBuilder.ts';
import { ForjaNumberStepper } from './ForjaWidgets.jsx';
import { CRISTIAN_WEEK_BRIEF } from './athlete/cristianProfile.ts';
import { CRISTIAN_WEEK1_PLAN, getCristianDayPlan } from './athlete/cristianPlan.ts';
import { buildCoachWeeklyReport, copyCoachReportText } from './athlete/coachReport.ts';
import CristianExerciseMedia from './athlete/CristianExerciseMedia.jsx';
import { openCristianMealSheet } from './athlete/CristianMealSheet.jsx';
import ExerciseFormChecklist from './athlete/ExerciseFormChecklist.jsx';
import { syncCristianPlanToOpenGymWidgets } from './athlete/cristianWidgetSync.ts';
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
              ? `${Math.round(exDraft.sec / 60)} min · bajo impacto`
              : `${exDraft.sets} series × ${exDraft.reps ?? 12} reps${exDraft.weight ? ` · ${exDraft.weight} kg` : ''}`}
          </div>
        </div>
        <button type="button" className="iconbtn" onClick={close} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>
      <CristianExerciseMedia exerciseId={exDraft.id} exerciseName={exDraft.name} />
      <ExerciseFormChecklist exerciseId={exDraft.id} defaultOpen />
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
      onClose={close}
    />
  ));
}

function QuickSensorForm({ kind, sensors, onSave, onClose }) {
  const [weightStr, setWeightStr] = useState(String(sensors.weightKg ?? 150));
  const [sleepStr, setSleepStr] = useState(String(sensors.sleepHours ?? 7));
  const [stepsStr, setStepsStr] = useState(String(sensors.steps ?? 5000));
  const [energy, setEnergy] = useState('normal');

  return (
    <div>
      <div className="row between" style={{ marginBottom: 4 }}>
        <h3 style={{ margin: 0 }}>
          {kind === 'weight'
            ? 'Actualizar peso (Báscula)'
            : kind === 'sleep'
              ? 'Sueño y energía (Reloj / Manual)'
              : 'Pasos de hoy (Celular)'}
        </h3>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>
      <div className="small dim" style={{ marginBottom: 12 }}>
        Si conectas Health Connect en Mi Plan, esto se sincroniza solo cada mañana.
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
          placeholder="150.0"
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
          Guardar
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
  const manualCheckin = useForjaStore((s) => s.manualCheckin);
  const todayPlan = useForjaStore((s) => s.todayPlan);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);
  const ensureTodayPlan = useForjaStore((s) => s.ensureTodayPlan);
  const selectCristianDayPlan = useForjaStore((s) => s.selectCristianDayPlan);
  const setManualCheckin = useForjaStore((s) => s.setManualCheckin);
  const logWeightToOpenGym = useForjaStore((s) => s.logWeightToOpenGym);

  const ogWeights = useStore((s) => s.S.bodyweight || []);
  const ogWorkouts = useStore((s) => s.S.workouts || []);

  const today = new Date().toISOString().slice(0, 10);
  const [showBriefDetails, setShowBriefDetails] = useState(false);

  useEffect(() => {
    void hydrateNative();
    ensureTodayPlan();
    syncCristianPlanToOpenGymWidgets(profile.currentWeightKg);
  }, [hydrateNative, ensureTodayPlan, profile.currentWeightKg]);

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
    return { daysAgo, last7 };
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

  const fallbackDay = useMemo(() => getCristianDayPlan(new Date().getDay()), []);
  const activeWeekday = todayPlan?.weekday ?? fallbackDay.weekday;
  const activeMode = todayPlan?.mode ?? 'A';
  const plan = useMemo(() => {
    if (todayPlan?.date === today && todayPlan.routine.exercises.length > 0) {
      return todayPlan.routine;
    }
    const picked = fallbackDay.modes.A;
    return {
      routineName: `${fallbackDay.dayName} · ${fallbackDay.focusTitle}`,
      focusLabel: fallbackDay.focusTitle,
      estimatedMinutes: picked.minutes,
      exercises: picked.exercises,
      rationale: fallbackDay.coachNote,
      guardrailNote:
        fallbackDay.kneeLoad === 'baja_controlada'
          ? 'Protocolo rodillas activo: Curl Femoral primero para lubricar; Prensa con pies altos y rango cómodo sin dolor.'
          : undefined,
    };
  }, [todayPlan, today, fallbackDay]);

  const dateLabel = new Date().toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  const handleSendReportToCoach = async () => {
    const report = buildCoachWeeklyReport({
      profile,
      sensors,
      workouts: ogWorkouts,
      meals,
      memories,
    });
    const copied = await copyCoachReportText(report);
    useUI
      .getState()
      .toast(
        copied
          ? '¡Reporte copiado! Pégalo en nuestro chat con tu Coach.'
          : 'Abre Mi Plan para ver y copiar tu reporte.'
      );
  };

  return (
    <div className="fj-v3-page">
      {/* Clean Header — zero chat icons */}
      <div className="row between" style={{ marginBottom: 12, alignItems: 'center', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div className="small dim" style={{ textTransform: 'capitalize' }}>
            {dateLabel} · Semana {CRISTIAN_WEEK_BRIEF.weekNumber}
          </div>
          <h1 style={{ fontSize: 24, margin: '1px 0 0', lineHeight: 1.15 }}>
            Hola, {profile.name || 'Cristian'}
          </h1>
        </div>
        <span className={`fj-readiness ${readiness.band}`} style={{ flexShrink: 0 }}>
          ● {readiness.score}/100
        </span>
      </div>

      {/* Personal Note from Coach (Week 1) */}
      <div className="fj-coach-note">
        <div className="row between" style={{ gap: 8, alignItems: 'center' }}>
          <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Nota de tu Coach · Semana {CRISTIAN_WEEK_BRIEF.weekNumber}
          </div>
          <button
            type="button"
            className="fj-pill"
            style={{ fontSize: 11, padding: '3px 9px' }}
            onClick={() => setShowBriefDetails((v) => !v)}
          >
            {showBriefDetails ? 'Ocultar' : 'Reglas clave'}
          </button>
        </div>
        <div className="small" style={{ marginTop: 6, lineHeight: 1.45, color: 'var(--label)' }}>
          {CRISTIAN_WEEK_BRIEF.greetingNote}
        </div>
        {showBriefDetails && (
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="small muted" style={{ lineHeight: 1.4 }}>
              ❤️ <strong>Hipertensión:</strong> respira continuo (exhala al hacer fuerza, CERO aguantar aire) y descansa 90s.
            </div>
            <div className="small muted" style={{ lineHeight: 1.4 }}>
              🩸 <strong>Prediabetes / Hígado:</strong> 10 min de caminata suave post-comida; cero bebidas azucaradas.
            </div>
            <div className="small muted" style={{ lineHeight: 1.4 }}>
              😴 <strong>Apnea y fatiga:</strong> en días agotados usa modo Suave sin culpa (y gestiona tu CPAP con médico).
            </div>
            <div className="small muted" style={{ lineHeight: 1.4 }}>
              🦵 <strong>Rodillas:</strong> {CRISTIAN_WEEK_BRIEF.kneeProtocolNote}
            </div>
            <div className="small muted" style={{ lineHeight: 1.4 }}>
              🍽️ <strong>Tu comida real:</strong> {CRISTIAN_WEEK_BRIEF.nutritionRuleNote}
            </div>
          </div>
        )}
      </div>

      {/* 4 Live Sensor Capsules: Scale, Watch, Steps, Cristian's Real Meal System */}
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
            {sensors.weightKg ? `${sensors.weightKg.toFixed(1)} kg` : '150.0 kg'}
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
                selectCristianDayPlan(activeWeekday, 'C');
                useUI.getState().toast('Cambiado a Plan C · Suave para cuidarte hoy');
              }
            })
          }
        >
          <span className="fj-sensor-k">
            <span>⌚ Sueño</span>
            <span>{sensors.source.vitals === 'health_connect' ? 'Auto' : 'Editar'}</span>
          </span>
          <span className="fj-sensor-v">
            {sensors.sleepHours != null ? `${sensors.sleepHours} h` : 'Registrar'}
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
            <span>📱 Pasos</span>
            <span>Semana</span>
          </span>
          <span className="fj-sensor-v">
            {sensors.steps != null ? sensors.steps.toLocaleString('es-CO') : '—'}
          </span>
          <span className="fj-sensor-s">
            {recentStats.last7}/{profile.trainingDaysPerWeek} entrenos sem.
          </span>
        </button>

        <button
          type="button"
          className="fj-sensor-pill"
          onClick={() =>
            openCristianMealSheet({
              dateIso: today,
              onOpenFullDiary: () => nav('/nutrition'),
            })
          }
        >
          <span className="fj-sensor-k">
            <span>🍽️ Comida</span>
            <span>1 toque</span>
          </span>
          <span className="fj-sensor-v">
            {todayKcal > 0 ? `${todayKcal} kcal` : '+ Registrar'}
          </span>
          <span className="fj-sensor-s">
            {todayKcal > 0
              ? `${todayProt}g / ${profile.targetProteinG}g prot`
              : `${profile.targetKcal} kcal · ${profile.targetProteinG}g P`}
          </span>
        </button>
      </div>

      {/* Curated 5-Day SmartFit Plan Card */}
      <div className="fj-hero-card">
        {/* Lu · Ma · Mi · Ju · Vi Switcher */}
        <div className="fj-day-pills" role="tablist" aria-label="Días de la semana">
          {CRISTIAN_WEEK1_PLAN.map((d) => (
            <button
              key={d.weekday}
              type="button"
              role="tab"
              aria-selected={activeWeekday === d.weekday}
              className={'fj-day-pill' + (activeWeekday === d.weekday ? ' on' : '')}
              onClick={() => selectCristianDayPlan(d.weekday, activeMode)}
            >
              {d.dayShort}
            </button>
          ))}
        </div>

        <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Rutina del Coach · ~{plan.estimatedMinutes} min
        </div>
        <div style={{ fontSize: 18.5, fontWeight: 700, marginTop: 3, lineHeight: 1.2 }}>
          {plan.routineName}
        </div>

        <div className="small muted" style={{ marginTop: 6, lineHeight: 1.45 }}>
          {plan.rationale}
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
            🦵 {plan.guardrailNote}
          </div>
        )}

        {/* Plan A / Plan B Express / Plan C Suave */}
        <div className="fj-mode-tabs" role="tablist" aria-label="Intensidad de la sesión">
          {[
            { id: 'A', label: 'Plan A' },
            { id: 'B', label: 'Express' },
            { id: 'C', label: 'Suave' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={activeMode === m.id}
              className={activeMode === m.id ? 'on' : ''}
              onClick={() => selectCristianDayPlan(activeWeekday, m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {activeMode !== 'C' && (
          <button
            type="button"
            className="fj-pill"
            style={{
              width: '100%',
              justifyContent: 'center',
              marginTop: 8,
              padding: '7px 10px',
              borderRadius: 11,
              fontSize: 12,
            }}
            onClick={() => {
              selectCristianDayPlan(activeWeekday, 'C');
              setManualCheckin({ energy: 'baja' });
              useUI.getState().toast('Modo Suave (20m) activado — cuida tu energía hoy, 20 min cuentan muchísimo.');
            }}
          >
            😴 Hoy estoy agotado por la apnea → Pasar a Suave (20m)
          </button>
        )}

        {/* Real openGym thumbnails — tap any exercise for crisp studio MP4 player */}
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
      </div>

      {/* Direct 1-tap Weekly Progress Report for your Coach (no in-app chat) */}
      <button
        type="button"
        className="card"
        onClick={() => void handleSendReportToCoach()}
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
          <Icon name="share" style={{ fontSize: 18 }} />
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14.5 }}>
            Enviar mi progreso a mi Coach
          </div>
          <div className="small dim">
            Copia en 1 toque tu peso, entrenos y rodillas para que ajustemos la próxima semana.
          </div>
        </div>
        <Icon name="chevronRight" style={{ color: 'var(--label-2)', flexShrink: 0 }} />
      </button>
    </div>
  );
}
