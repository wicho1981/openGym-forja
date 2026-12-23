import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EXIDX } from '../lib/exercises.ts';
import { useUI } from '../store/useUI.js';
import Icon from '../components/Icon.jsx';
import { Thumb } from '../components/Media.jsx';
import { Button } from '../components/ui.jsx';
import { useForjaStore } from './useForjaStore.ts';
import { getAlternativeExercisesFor, getExerciseTip } from './routineBuilder.ts';
import { ForjaNumberStepper } from './ForjaWidgets.jsx';
import { getCristianDayPlan } from './athlete/cristianPlan.ts';
import CristianExerciseMedia from './athlete/CristianExerciseMedia.jsx';
import ExerciseFormChecklist from './athlete/ExerciseFormChecklist.jsx';
import './forja.css';

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function ForjaTrainView() {
  const nav = useNavigate();
  const memories = useForjaStore((s) => s.memories);
  const todayPlan = useForjaStore((s) => s.todayPlan);
  const ensureTodayPlan = useForjaStore((s) => s.ensureTodayPlan);
  const swapExerciseInTodayPlan = useForjaStore((s) => s.swapExerciseInTodayPlan);
  const logCompletedForjaSession = useForjaStore((s) => s.logCompletedForjaSession);

  useEffect(() => {
    ensureTodayPlan();
  }, [ensureTodayPlan]);

  const plan = useMemo(() => {
    if (todayPlan?.routine?.exercises?.length) return todayPlan.routine;
    const day = getCristianDayPlan(new Date().getDay());
    return {
      routineName: `${day.dayName} · ${day.focusTitle}`,
      exercises: day.modes.A.exercises,
    };
  }, [todayPlan]);

  const exercises = plan.exercises;

  const [exIdx, setExIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [doneMap, setDoneMap] = useState(() => ({})); // { [idx]: Array<{weight, reps, sec}> }
  const [finishing, setFinishing] = useState(false);
  const [effort, setEffort] = useState('justo');
  const [sorenessNote, setSorenessNote] = useState('');

  const cur = exercises[Math.min(exIdx, Math.max(0, exercises.length - 1))];
  const completedSets = doneMap[exIdx] ?? [];

  const [weightStr, setWeightStr] = useState(String(cur?.weight ?? 0));
  const [repsStr, setRepsStr] = useState(String(cur?.reps ?? 12));

  useEffect(() => {
    if (!cur) return;
    setWeightStr(String(cur.weight ?? 0));
    setRepsStr(String(cur.reps ?? 12));
  }, [exIdx, cur?.id]);

  // Session stopwatch
  useEffect(() => {
    if (finishing) return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [finishing]);

  // Rest countdown
  useEffect(() => {
    if (restLeft <= 0) return;
    const t = setInterval(() => {
      setRestLeft((r) => {
        if (r <= 1) {
          try {
            navigator.vibrate?.([120, 80, 120]);
          } catch {
            // ignore
          }
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [restLeft > 0]);

  const totalSetsDone = useMemo(
    () => Object.values(doneMap).reduce((sum, arr) => sum + arr.length, 0),
    [doneMap]
  );

  const handleCompleteSet = () => {
    if (!cur) return;
    const w = Math.max(0, parseFloat(weightStr) || 0);
    const r = Math.max(1, parseInt(repsStr, 10) || cur.reps || 12);
    const entry = cur.sec ? { weight: 0, sec: cur.sec } : { weight: w, reps: r };

    const nextForCur = [...completedSets, entry];
    setDoneMap((m) => ({ ...m, [exIdx]: nextForCur }));

    try {
      navigator.vibrate?.(45);
    } catch {
      // ignore
    }

    // 90s recovery between sets supports safe blood-pressure normalization (hypertension protocol)
    if (nextForCur.length >= cur.sets) {
      if (exIdx < exercises.length - 1) {
        setRestLeft(cur.sec ? 0 : 90);
        setExIdx((i) => i + 1);
      } else {
        setRestLeft(0);
        setFinishing(true);
      }
    } else {
      setRestLeft(cur.sec ? 0 : 90);
    }
  };

  const openSwapSheet = () => {
    if (!cur) return;
    const alts = getAlternativeExercisesFor(
      cur.id,
      memories,
      exercises.map((e) => e.id)
    );
    useUI.getState().openSheet((close) => (
      <SwapExerciseSheet
        current={cur}
        alternatives={alts}
        onClose={close}
        onPick={(replacement, note) => {
          swapExerciseInTodayPlan(exIdx, replacement, note);
          setDoneMap((m) => ({ ...m, [exIdx]: [] }));
          close();
        }}
      />
    ));
  };

  const handleFinishSave = () => {
    const logged = exercises
      .map((ex, i) => ({
        id: ex.id,
        name: ex.name,
        setsDone: doneMap[i] ?? [],
      }))
      .filter((e) => e.setsDone.length > 0);

    logCompletedForjaSession({
      routineName: plan.routineName,
      durationSec: elapsedSec,
      entries: logged,
      effort,
      sorenessNote,
    });
    nav('/hoy', { replace: true });
  };

  if (finishing) {
    return (
      <div className="fj-v3-page">
        <div className="fj-hero-card" style={{ marginTop: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--acc-ink)', textTransform: 'uppercase' }}>
            Sesión terminada · {fmtTime(elapsedSec)}
          </div>
          <h2 style={{ fontSize: 22, margin: '6px 0 4px' }}>¡Bien hecho, Cristian!</h2>
          <div className="small muted" style={{ marginBottom: 14 }}>
            Completaste <strong>{totalSetsDone} series</strong>. Marca en 5 segundos cómo la sentiste para que tu Coach ajuste tus pesos la próxima semana:
          </div>

          <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>
            ¿Cómo estuvo la exigencia?
          </div>
          <div className="fj-grid3" style={{ marginBottom: 14 }}>
            {[
              { id: 'suave', label: '😌 Suave' },
              { id: 'justo', label: '💪 Justo' },
              { id: 'pesado', label: '🥵 Pesado' },
            ].map((o) => (
              <button
                key={o.id}
                type="button"
                className={'fj-pill' + (effort === o.id ? ' on' : '')}
                style={{ justifyContent: 'center', padding: '10px 6px' }}
                onClick={() => setEffort(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>

          <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>
            ¿Alguna molestia en rodillas u otra zona? (opcional)
          </div>
          <input
            className="input"
            value={sorenessNote}
            onChange={(e) => setSorenessNote(e.target.value)}
            placeholder="Ej: rodillas al 100% / molestia leve en prensa"
            style={{ marginBottom: 14 }}
          />

          <button type="button" className="fj-cta-big" onClick={handleFinishSave}>
            <Icon name="check" style={{ fontSize: 18 }} />
            <span>Guardar sesión y volver a Hoy</span>
          </button>
        </div>
      </div>
    );
  }

  if (!cur) return null;

  return (
    <div className="fj-v3-page">
      {/* Minimal focused top bar */}
      <div className="row between" style={{ marginBottom: 10, gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 700 }}>
            Ejercicio {exIdx + 1} de {exercises.length} · {fmtTime(elapsedSec)}
          </div>
          <div className="small dim" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {plan.routineName}
          </div>
        </div>
        <Button size="sm" variant="tinted" onClick={() => setFinishing(true)}>
          Terminar
        </Button>
      </div>

      {/* Progress bars */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
        {exercises.map((e, i) => {
          const done = (doneMap[i]?.length ?? 0) >= e.sets;
          return (
            <button
              key={`${e.id}_${i}`}
              type="button"
              onClick={() => setExIdx(i)}
              aria-label={`Ejercicio ${i + 1}`}
              style={{
                flex: 1,
                height: 6,
                borderRadius: 999,
                background: done
                  ? 'var(--green)'
                  : i === exIdx
                    ? 'var(--acc)'
                    : 'var(--surface-3)',
              }}
            />
          );
        })}
      </div>

      {/* Automatic Rest Countdown Banner */}
      {restLeft > 0 && (
        <div className="fj-rest-banner row between">
          <div>
            <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 700 }}>
              Descanso sugerido
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              {fmtTime(restLeft)}
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <Button size="sm" onClick={() => setRestLeft((r) => r + 30)}>
              +30s
            </Button>
            <Button size="sm" variant="primary" onClick={() => setRestLeft(0)}>
              Listo
            </Button>
          </div>
        </div>
      )}

      {/* Crisp Studio openGym MP4 animation + offline cache + HD Video link */}
      <CristianExerciseMedia exerciseId={cur.id} exerciseName={cur.name} />

      <div className="card" style={{ marginBottom: 10 }}>
        <div className="row between" style={{ gap: 8, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 style={{ fontSize: 19, margin: 0, lineHeight: 1.2 }}>{cur.name}</h2>
            <div
              className="small"
              style={{
                marginTop: 6,
                padding: '6px 9px',
                borderRadius: 10,
                background: 'color-mix(in srgb, var(--acc) 13%, transparent)',
                color: 'var(--label)',
                lineHeight: 1.35,
              }}
            >
              💨 <strong>Respira continuo:</strong> exhala al hacer fuerza, inhala al volver (nunca aguantes el aire).
            </div>
            <ExerciseFormChecklist key={cur.id} exerciseId={cur.id} />
          </div>
        </div>

        {/* Set indicator dots */}
        <div className="row between" style={{ marginTop: 12, marginBottom: 10 }}>
          <span className="small muted" style={{ fontWeight: 600 }}>
            Series completadas: {completedSets.length} / {cur.sets}
          </span>
          <span className="fj-dots">
            {Array.from({ length: cur.sets }).map((_, i) => (
              <span key={i} className={'fj-dot' + (i < completedSets.length ? ' lit' : '')} />
            ))}
          </span>
        </div>

        {!cur.sec && (
          <div className="fj-grid2" style={{ marginBottom: 12 }}>
            <ForjaNumberStepper
              label="Peso"
              unit="kg"
              value={weightStr}
              onChange={setWeightStr}
              step={2.5}
              min={0}
              max={400}
              allowDecimal
            />
            <ForjaNumberStepper
              label="Reps"
              value={repsStr}
              onChange={setRepsStr}
              step={1}
              min={1}
              max={50}
            />
          </div>
        )}

        <button type="button" className="fj-cta-big" onClick={handleCompleteSet}>
          <Icon name="check" style={{ fontSize: 18 }} />
          <span>
            {cur.sec
              ? `Completar ${Math.round(cur.sec / 60)} min`
              : `Serie ${Math.min(cur.sets, completedSets.length + 1)} de ${cur.sets} lista`}
          </span>
        </button>

        <div className="fj-grid2" style={{ marginTop: 10 }}>
          <Button size="sm" icon="swap" style={{ whiteSpace: 'nowrap' }} onClick={openSwapSheet}>
            Cambiar ej.
          </Button>
          <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
            <Button
              size="sm"
              disabled={exIdx === 0}
              onClick={() => setExIdx((i) => Math.max(0, i - 1))}
            >
              Ant.
            </Button>
            <Button
              size="sm"
              disabled={exIdx >= exercises.length - 1}
              onClick={() => setExIdx((i) => Math.min(exercises.length - 1, i + 1))}
            >
              Sig.
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SwapExerciseSheet({ current, alternatives, onPick, onClose }) {
  const [note, setNote] = useState('');
  return (
    <div>
      <div className="row between" style={{ marginBottom: 4 }}>
        <h3 style={{ margin: 0 }}>Cambiar {current.name}</h3>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>
      <div className="small dim" style={{ marginBottom: 10 }}>
        Elige un reemplazo seguro con animación real. Si te molestó algo, anótalo para tu reporte al Coach.
      </div>
      <input
        className="input"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Opcional: Ej. Máquina ocupada o molestia en rodilla"
        style={{ marginBottom: 10, fontSize: 13 }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {alternatives.map((alt) => (
          <button
            key={alt.id}
            type="button"
            className="fj-ex-row"
            onClick={() => onPick(alt, note)}
          >
            {EXIDX[alt.id] && <Thumb ex={EXIDX[alt.id]} />}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{alt.name}</div>
              <div className="small dim">
                {alt.sec ? `${Math.round(alt.sec / 60)} min` : `${alt.sets} × ${alt.reps ?? 12}`}
              </div>
            </div>
            <span className="tag acc">Usar</span>
          </button>
        ))}
      </div>
    </div>
  );
}
