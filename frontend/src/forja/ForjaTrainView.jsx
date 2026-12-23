import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EXIDX } from '../lib/exercises.ts';
import { useUI } from '../store/useUI.js';
import Icon from '../components/Icon.jsx';
import { Thumb } from '../components/Media.jsx';
import { Button } from '../components/ui.jsx';
import { useForjaStore } from './useForjaStore.ts';
import { getAlternativeExercisesFor } from './routineBuilder.ts';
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
  const [restTotal, setRestTotal] = useState(90);
  const [doneMap, setDoneMap] = useState(() => ({}));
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

  useEffect(() => {
    if (finishing) return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [finishing]);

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

    if (nextForCur.length >= cur.sets) {
      if (exIdx < exercises.length - 1) {
        if (!cur.sec) {
          setRestTotal(90);
          setRestLeft(90);
        }
        setExIdx((i) => i + 1);
      } else {
        setRestLeft(0);
        setFinishing(true);
      }
    } else if (!cur.sec) {
      setRestTotal(90);
      setRestLeft(90);
    }
  };

  const openTechniqueSheet = () => {
    if (!cur) return;
    useUI.getState().openSheet((close) => (
      <div>
        <div className="row between" style={{ marginBottom: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className="fj-ed-kicker">Guía de técnica</div>
            <h3 style={{ margin: '2px 0 0', letterSpacing: '-0.02em' }}>{cur.name}</h3>
          </div>
          <button type="button" className="iconbtn" onClick={close} aria-label="Cerrar">
            <Icon name="xmark" />
          </button>
        </div>
        <ExerciseFormChecklist exerciseId={cur.id} />
      </div>
    ));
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
      <div className="fj-ed-page">
        <div
          className="card"
          style={{
            marginTop: 18,
            padding: 20,
            borderRadius: 24,
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <div className="fj-ed-kicker">Sesión lista · {fmtTime(elapsedSec)}</div>
          <h2 style={{ fontSize: 25, fontWeight: 800, letterSpacing: '-0.03em', margin: '4px 0 6px' }}>
            Bien hecho, Cristian
          </h2>
          <div className="small dim" style={{ marginBottom: 16 }}>
            {totalSetsDone} series completadas
          </div>

          <div className="fj-grid3" style={{ marginBottom: 14 }}>
            {[
              { id: 'suave', label: 'Suave' },
              { id: 'justo', label: 'Justo' },
              { id: 'pesado', label: 'Pesado' },
            ].map((o) => (
              <button
                key={o.id}
                type="button"
                className={'fj-pill' + (effort === o.id ? ' on' : '')}
                style={{ justifyContent: 'center', padding: '11px 6px' }}
                onClick={() => setEffort(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>

          <input
            className="input"
            value={sorenessNote}
            onChange={(e) => setSorenessNote(e.target.value)}
            placeholder="Nota opcional (rodillas, energía...)"
            style={{ marginBottom: 14 }}
          />

          <button type="button" className="fj-cta-big" onClick={handleFinishSave}>
            <Icon name="check" style={{ fontSize: 18 }} />
            <span>Guardar sesión</span>
          </button>
        </div>
      </div>
    );
  }

  if (!cur) return null;

  const restPct = restTotal > 0 ? Math.max(0, restLeft / restTotal) : 0;
  const r = 18;
  const c = 2 * Math.PI * r;

  return (
    <div className="fj-ed-page">
      {/* Minimal Top Bar */}
      <div className="row between" style={{ marginBottom: 10, gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div className="fj-ed-kicker">
            {exIdx + 1} de {exercises.length} · {fmtTime(elapsedSec)}
          </div>
          <div
            style={{
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {cur.name}
          </div>
        </div>
        <Button size="sm" variant="tinted" onClick={() => setFinishing(true)}>
          Terminar
        </Button>
      </div>

      {/* Hairline Progress Segments */}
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
                height: 4,
                borderRadius: 999,
                background: done
                  ? 'var(--green)'
                  : i === exIdx
                    ? 'var(--acc)'
                    : 'rgba(255,255,255,0.12)',
              }}
            />
          );
        })}
      </div>

      {/* Circular 90s Rest Timer */}
      {restLeft > 0 && (
        <div
          className="row between"
          style={{
            padding: '10px 14px',
            borderRadius: 18,
            background: 'var(--surface)',
            border: '1px solid rgba(255,255,255,0.08)',
            marginBottom: 10,
          }}
        >
          <div className="row" style={{ gap: 11 }}>
            <div style={{ position: 'relative', width: 42, height: 42, display: 'grid', placeItems: 'center' }}>
              <svg width={42} height={42} style={{ transform: 'rotate(-90deg)' }}>
                <circle cx={21} cy={21} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={3.5} />
                <circle
                  cx={21}
                  cy={21}
                  r={r}
                  fill="none"
                  stroke="var(--acc)"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  strokeDasharray={`${c * restPct} ${c}`}
                />
              </svg>
              <span style={{ position: 'absolute', fontSize: 11, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                {fmtTime(restLeft)}
              </span>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>Descanso</div>
              <div className="small dim">Respira profundo</div>
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <Button
              size="sm"
              onClick={() => {
                setRestTotal((t) => t + 30);
                setRestLeft((l) => l + 30);
              }}
            >
              +30s
            </Button>
            <Button size="sm" variant="primary" onClick={() => setRestLeft(0)}>
              Listo
            </Button>
          </div>
        </div>
      )}

      {/* Crisp Studio openGym MP4 Player */}
      <CristianExerciseMedia exerciseId={cur.id} exerciseName={cur.name} />

      {/* Animated Anti-Hypertension Breathing Pacer */}
      <div className="fj-breath-bar">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--label)' }}>
            Exhala al empujar · Inhala al volver
          </div>
          <div className="small dim" style={{ fontSize: 11 }}>
            Tempo 2-1-3 · Sin aguantar el aire
          </div>
        </div>
        <div className="fj-breath-track" aria-hidden="true">
          <div className="fj-breath-pulse" />
        </div>
      </div>

      {/* Focused Set Logger */}
      <div
        className="card"
        style={{
          marginBottom: 10,
          borderRadius: 22,
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div className="row between" style={{ marginBottom: 10 }}>
          <span className="small dim" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Serie {Math.min(cur.sets, completedSets.length + 1)} de {cur.sets}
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
              ? `Listo (${Math.round(cur.sec / 60)} min)`
              : `Serie ${Math.min(cur.sets, completedSets.length + 1)} lista`}
          </span>
        </button>

        <div className="row between" style={{ marginTop: 10, gap: 6 }}>
          <div className="row" style={{ gap: 6 }}>
            <Button size="sm" icon="help" onClick={openTechniqueSheet}>
              Técnica
            </Button>
            <Button size="sm" icon="swap" onClick={openSwapSheet}>
              Cambiar
            </Button>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <Button
              size="sm"
              disabled={exIdx === 0}
              onClick={() => setExIdx((i) => Math.max(0, i - 1))}
            >
              <Icon name="chevronLeft" style={{ fontSize: 14 }} />
            </Button>
            <Button
              size="sm"
              disabled={exIdx >= exercises.length - 1}
              onClick={() => setExIdx((i) => Math.min(exercises.length - 1, i + 1))}
            >
              <Icon name="chevronRight" style={{ fontSize: 14 }} />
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
      <div className="row between" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0 }}>Cambiar máquina</h3>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>
      <div className="small dim" style={{ marginBottom: 10 }}>
        Reemplazo para {current.name}
      </div>
      <input
        className="input"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Motivo opcional (máquina ocupada, rodilla...)"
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
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{alt.name}</div>
              <div className="small dim">
                {alt.sec ? `${Math.round(alt.sec / 60)} min` : `${alt.sets} × ${alt.reps ?? 12}`}
              </div>
            </div>
            <Icon name="chevronRight" style={{ fontSize: 15, color: 'var(--label-2)' }} />
          </button>
        ))}
      </div>
    </div>
  );
}
