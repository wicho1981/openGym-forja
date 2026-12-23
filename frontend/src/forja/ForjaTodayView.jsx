import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EXIDX, imgSrc } from '../lib/exercises.ts';
import { useStore } from '../store/useStore.js';
import { useUI } from '../store/useUI.js';
import Icon from '../components/Icon.jsx';
import { Button } from '../components/ui.jsx';
import { getOpenGymWeights, useForjaStore } from './useForjaStore.ts';
import { computeReadiness, readLiveSensors } from './sensorEngine.ts';
import { ForjaNumberStepper } from './ForjaWidgets.jsx';
import { CRISTIAN_WEEK1_PLAN, getCristianDayPlan } from './athlete/cristianPlan.ts';
import { buildCoachWeeklyReport, copyCoachReportText } from './athlete/coachReport.ts';
import { getCompletedWeekdaysThisWeek } from './athlete/cristianProgressEngine.ts';
import CristianExerciseMedia from './athlete/CristianExerciseMedia.jsx';
import { openCristianMealSheet } from './athlete/CristianMealSheet.jsx';
import { openPostMealWalkSheet } from './athlete/PostMealWalkSheet.jsx';
import ExerciseFormChecklist from './athlete/ExerciseFormChecklist.jsx';
import { syncCristianPlanToOpenGymWidgets } from './athlete/cristianWidgetSync.ts';
import './forja.css';

const SHORT_DAY_TITLES = {
  1: { title: 'Empuje', sub: 'Pecho · Hombro · Tríceps', art: './forja-art/upper.jpg' },
  2: { title: 'Pierna Segura', sub: 'Escudo rodillas · Core', art: './forja-art/legs.jpg' },
  3: { title: 'Espalda', sub: 'Dorsal · Postura · Bíceps', art: './forja-art/upper.jpg' },
  4: { title: 'Metabólico', sub: 'Core · Bici Zona 2', art: './forja-art/legs.jpg' },
  5: { title: 'Full Body', sub: 'Máquinas · Caminata', art: './forja-art/upper.jpg' },
};

function MiniRing({ pct, size = 48, stroke = 4.5, color = 'var(--acc)', children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = c * Math.max(0.04, Math.min(1, pct));
  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
        {children}
      </div>
    </div>
  );
}

function openExercisePreviewSheet(exDraft) {
  const ex = EXIDX[exDraft.id];
  if (!ex) return;
  useUI.getState().openSheet((close) => (
    <div>
      <div className="row between" style={{ marginBottom: 10 }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: 0, letterSpacing: '-0.02em' }}>{exDraft.name}</h3>
          <div className="small dim">
            {exDraft.sec
              ? `${Math.round(exDraft.sec / 60)} min · bajo impacto`
              : `${exDraft.sets} × ${exDraft.reps ?? 12}${exDraft.weight ? ` · ${exDraft.weight} kg` : ''}`}
          </div>
        </div>
        <button type="button" className="iconbtn" onClick={close} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>
      <CristianExerciseMedia exerciseId={exDraft.id} exerciseName={exDraft.name} />
      <ExerciseFormChecklist exerciseId={exDraft.id} />
    </div>
  ));
}

function openQuickCheckinSheet(kind, sensors, onSave) {
  useUI.getState().openSheet((close) => (
    <QuickCheckinForm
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

function QuickCheckinForm({ kind, sensors, onSave, onClose }) {
  const [weightStr, setWeightStr] = useState(String(sensors.weightKg ?? 150));
  const [sleepStr, setSleepStr] = useState(String(sensors.sleepHours ?? 7));
  const [stepsStr, setStepsStr] = useState(String(sensors.steps ?? 5000));
  const [energy, setEnergy] = useState('normal');

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>
          {kind === 'weight' ? 'Peso hoy' : 'Energía y descanso'}
        </h3>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>

      {kind === 'weight' ? (
        <ForjaNumberStepper
          label="Báscula"
          unit="kg"
          value={weightStr}
          onChange={setWeightStr}
          step={0.5}
          min={35}
          max={300}
          allowDecimal
          placeholder="150.0"
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="fj-grid2">
            <ForjaNumberStepper
              label="Sueño"
              unit="h"
              value={sleepStr}
              onChange={setSleepStr}
              step={0.5}
              min={1}
              max={14}
              allowDecimal
            />
            <ForjaNumberStepper
              label="Pasos"
              value={stepsStr}
              onChange={setStepsStr}
              step={500}
              min={0}
              max={50000}
            />
          </div>
          <div className="fj-grid3">
            {[
              { id: 'baja', label: 'Agotado' },
              { id: 'normal', label: 'Normal' },
              { id: 'alta', label: 'Fuerte' },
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
      )}

      <div style={{ marginTop: 14 }}>
        <Button
          variant="primary"
          onClick={() => {
            if (kind === 'weight') {
              const w = parseFloat(weightStr);
              if (Number.isFinite(w) && w >= 35) onSave({ weightKg: w });
            } else {
              const s = parseFloat(sleepStr);
              const st = parseInt(stepsStr, 10);
              onSave({
                sleepHours: Number.isFinite(s) ? s : undefined,
                steps: Number.isFinite(st) ? st : undefined,
                energy,
              });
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
  const postMealWalks = useForjaStore((s) => s.postMealWalks);
  const clinicalLogs = useForjaStore((s) => s.clinicalLogs);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);
  const ensureTodayPlan = useForjaStore((s) => s.ensureTodayPlan);
  const selectCristianDayPlan = useForjaStore((s) => s.selectCristianDayPlan);
  const setManualCheckin = useForjaStore((s) => s.setManualCheckin);
  const logWeightToOpenGym = useForjaStore((s) => s.logWeightToOpenGym);

  const ogWeights = useStore((s) => s.S.bodyweight || []);
  const ogWorkouts = useStore((s) => s.S.workouts || []);

  const today = new Date().toISOString().slice(0, 10);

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
  const todayWalksCount = useMemo(
    () => postMealWalks.filter((w) => w.date === today).length,
    [postMealWalks, today]
  );

  const completedWeekdays = useMemo(
    () => getCompletedWeekdaysThisWeek(ogWorkouts, today),
    [ogWorkouts, today]
  );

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
    };
  }, [todayPlan, today, fallbackDay]);

  const heroMeta = SHORT_DAY_TITLES[activeWeekday] ?? SHORT_DAY_TITLES[1];
  const curWeight = sensors.weightKg ?? profile.currentWeightKg;
  const weightProgress = Math.max(
    0.06,
    Math.min(1, (profile.startWeightKg - curWeight) / Math.max(1, profile.startWeightKg - profile.goalWeightKg))
  );
  const protPct = Math.min(1, todayProt / Math.max(1, profile.targetProteinG));
  const weekPct = Math.min(1, recentStats.last7 / Math.max(1, profile.trainingDaysPerWeek));

  const dateLabel = new Date().toLocaleDateString('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const handleCopyReport = async () => {
    const report = buildCoachWeeklyReport({
      profile,
      sensors,
      workouts: ogWorkouts,
      meals,
      memories,
      postMealWalks,
      clinicalLogs,
    });
    const ok = await copyCoachReportText(report);
    useUI.getState().toast(ok ? 'Reporte copiado para tu Coach' : 'Abre Mi Plan para copiarlo');
  };

  return (
    <div className="fj-ed-page">
      {/* Crisp Editorial Top Header */}
      <div className="fj-ed-top">
        <div>
          <div className="fj-ed-kicker">{dateLabel} · Semana 1</div>
          <h1 className="fj-ed-h1">{profile.name || 'Cristian'}</h1>
        </div>
        <button
          type="button"
          onClick={() =>
            openQuickCheckinSheet('sleep', sensors, (p) => {
              setManualCheckin({ sleepHours: p.sleepHours, steps: p.steps, energy: p.energy });
              if (p.energy === 'baja' || (p.sleepHours && p.sleepHours < 6)) {
                selectCristianDayPlan(activeWeekday, 'C');
                useUI.getState().toast('Modo Suave activado (20 min)');
              }
            })
          }
          style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'transparent' }}
          aria-label="Energía y recuperación"
        >
          <MiniRing
            pct={readiness.score / 100}
            size={44}
            stroke={4}
            color={
              readiness.band === 'verde'
                ? 'var(--green)'
                : readiness.band === 'amarillo'
                  ? 'var(--orange)'
                  : 'var(--red)'
            }
          >
            <span style={{ fontSize: 12.5, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              {readiness.score}
            </span>
          </MiniRing>
        </button>
      </div>

      {/* Minimal 5-Day Selector with Emerald Completed Dots */}
      <div className="fj-ed-days" role="tablist" aria-label="Días de entrenamiento">
        {CRISTIAN_WEEK1_PLAN.map((d) => {
          const isDone = completedWeekdays.has(d.weekday);
          return (
            <button
              key={d.weekday}
              type="button"
              role="tab"
              aria-selected={activeWeekday === d.weekday}
              className={
                'fj-ed-day' +
                (activeWeekday === d.weekday ? ' on' : '') +
                (isDone ? ' done' : '')
              }
              onClick={() => selectCristianDayPlan(d.weekday, activeMode)}
            >
              <span>{d.dayShort}</span>
              <span className="fj-ed-day-dot" />
            </button>
          );
        })}
      </div>

      {/* FULL-BLEED CINEMA WORKOUT HERO */}
      <div className="fj-cinema-hero">
        <img src={heroMeta.art} alt={heroMeta.title} className="fj-cinema-bg" />
        <div className="fj-cinema-scrim" />
        <div className="fj-cinema-body">
          <div className="fj-cinema-meta">
            <span className="fj-cinema-tag">
              SmartFit · {plan.estimatedMinutes} min · {plan.exercises.length} máquinas
            </span>
          </div>
          <h2 className="fj-cinema-title">{heroMeta.title}</h2>
          <div className="fj-cinema-sub">{heroMeta.sub}</div>

          <div className="fj-cinema-controls">
            <div className="fj-glass-seg" role="tablist" aria-label="Intensidad">
              {[
                { id: 'A', label: 'Full' },
                { id: 'B', label: '25m' },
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
            <button
              type="button"
              className="fj-cinema-cta"
              onClick={() => nav('/entrenar')}
            >
              <Icon name="play" style={{ fontSize: 14 }} />
              <span>Empezar</span>
            </button>
          </div>
        </div>
      </div>

      {/* LIVE TELEMETRY RINGS (Weight · Protein · Week) */}
      <div className="fj-telemetry-row">
        <button
          type="button"
          className="fj-ring-tile"
          onClick={() =>
            openQuickCheckinSheet('weight', sensors, (p) => {
              if (p.weightKg) logWeightToOpenGym(p.weightKg);
            })
          }
        >
          <MiniRing pct={weightProgress} color="var(--acc)">
            <Icon name="scale" style={{ fontSize: 15, color: 'var(--label)' }} />
          </MiniRing>
          <span className="fj-ring-tile-val">{curWeight.toFixed(1)} kg</span>
          <span className="fj-ring-tile-lbl">Meta {profile.goalWeightKg}</span>
        </button>

        <button
          type="button"
          className="fj-ring-tile"
          onClick={() =>
            openCristianMealSheet({
              dateIso: today,
              onOpenFullDiary: () => nav('/nutrition'),
            })
          }
        >
          <MiniRing pct={protPct} color="var(--green)">
            <span style={{ fontSize: 11, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              {Math.round(protPct * 100)}%
            </span>
          </MiniRing>
          <span className="fj-ring-tile-val">{todayProt}g</span>
          <span className="fj-ring-tile-lbl">Prot / {profile.targetProteinG}</span>
        </button>

        <button
          type="button"
          className="fj-ring-tile"
          onClick={() =>
            openQuickCheckinSheet('sleep', sensors, (p) => {
              setManualCheckin({ sleepHours: p.sleepHours, steps: p.steps, energy: p.energy });
              if (p.energy === 'baja') selectCristianDayPlan(activeWeekday, 'C');
            })
          }
        >
          <MiniRing pct={weekPct} color="var(--orange)">
            <span style={{ fontSize: 12, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              {recentStats.last7}/{profile.trainingDaysPerWeek}
            </span>
          </MiniRing>
          <span className="fj-ring-tile-val">
            {sensors.sleepHours != null ? `${sensors.sleepHours}h` : 'Descanso'}
          </span>
          <span className="fj-ring-tile-lbl">Semana</span>
        </button>
      </div>

      {/* HORIZONTAL VISUAL MACHINE GALLERY */}
      <div className="fj-sec-head">
        <span className="fj-sec-title">Máquinas de hoy</span>
        <span className="small dim">Toca para ver técnica</span>
      </div>

      <div className="fj-machine-rail">
        {plan.exercises.map((ex, idx) => {
          const exData = EXIDX[ex.id];
          const still = exData ? imgSrc(exData, 'male') : '';
          return (
            <button
              key={`${ex.id}_${idx}`}
              type="button"
              className="fj-machine-card"
              onClick={() => openExercisePreviewSheet(ex)}
            >
              <div className="fj-machine-thumb">
                {still ? (
                  <img src={still} alt={ex.name} loading="lazy" />
                ) : (
                  <Icon name="dumbbell" style={{ fontSize: 22, color: '#666' }} />
                )}
              </div>
              <div className="fj-machine-name">{ex.name}</div>
              <div className="fj-machine-stat">
                {ex.sec
                  ? `${Math.round(ex.sec / 60)} min`
                  : `${ex.sets}×${ex.reps ?? 12}${ex.weight ? ` · ${ex.weight}kg` : ''}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* EDITORIAL NUTRITION VISUAL BANNER */}
      <div className="fj-sec-head">
        <span className="fj-sec-title">Nutrición</span>
        <span className="small dim">
          {todayKcal} / {profile.targetKcal} kcal
        </span>
      </div>

      <button
        type="button"
        className="fj-food-banner"
        onClick={() =>
          openCristianMealSheet({
            dateIso: today,
            onOpenFullDiary: () => nav('/nutrition'),
          })
        }
      >
        <img src="./forja-art/nutrition.jpg" alt="Tu comida real" className="fj-cinema-bg" />
        <div className="fj-food-banner-scrim" />
        <div className="fj-food-banner-body">
          <div style={{ minWidth: 0 }}>
            <div className="fj-cinema-tag" style={{ marginBottom: 3 }}>
              Tu comida real
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>
              {todayKcal > 0 ? `${todayKcal} kcal · ${todayProt}g P` : 'Registrar plato'}
            </div>
          </div>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'rgba(255,255,255,0.14)',
              backdropFilter: 'blur(10px)',
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
              flexShrink: 0,
            }}
          >
            <Icon name="plus" style={{ fontSize: 16 }} />
          </span>
        </div>
      </button>

      {/* Clean 2-Row Daily Actions: 10m Post-Meal Walk + Weekly Coach Report */}
      <div className="fj-inset-list" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className="fj-inset-row"
          onClick={() => openPostMealWalkSheet(new Date().getHours() >= 17 ? 'cena' : 'almuerzo')}
        >
          <div className="row" style={{ gap: 10 }}>
            <Icon
              name="figureRun"
              style={{ fontSize: 17, color: todayWalksCount >= 2 ? 'var(--green)' : 'var(--acc-ink)' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Caminata 10m post-comida</div>
              <div className="small dim">Glucosa e hígado</div>
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <span
              className="small"
              style={{
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                color: todayWalksCount >= 2 ? 'var(--green)' : 'var(--label-2)',
              }}
            >
              {todayWalksCount}/2
            </span>
            <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
          </div>
        </button>

        <button type="button" className="fj-inset-row" onClick={() => void handleCopyReport()}>
          <div className="row" style={{ gap: 10 }}>
            <Icon name="share" style={{ fontSize: 17, color: 'var(--acc-ink)' }} />
            <span style={{ fontWeight: 700, fontSize: 14 }}>Enviar semana al Coach</span>
          </div>
          <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
        </button>
      </div>
    </div>
  );
}
