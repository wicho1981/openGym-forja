import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForjaStore, computeAdaptiveTdee, getOpenGymWeights } from './useForjaStore.ts';
import { countProteinMeals } from './nutritionEngine.ts';
import { openForjaSetupSheet } from './ForjaSetupSheet.jsx';
import { openForjaMealSheet } from './ForjaMealModal.jsx';
import { useStore } from '../store/useStore.js';
import Icon from '../components/Icon.jsx';
import { Button } from '../components/ui.jsx';
import './forja.css';

export function ForjaCalorieRing({
  consumed,
  target,
  label = 'Restantes',
  centerValue,
  bottomText,
  size = 136,
}) {
  const safeTarget = Math.max(1, target);
  const progress = Math.min(1, Math.max(0, consumed / safeTarget));
  const over = centerValue === undefined && consumed > target;
  const remaining = Math.round(target - consumed);
  const hero = centerValue !== undefined ? Math.round(centerValue) : Math.abs(remaining);

  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - progress);

  return (
    <div className="fj-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? 'var(--orange)' : 'var(--acc)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 360ms ease-out' }}
        />
      </svg>
      <div className="fj-ring-center">
        <span className="fj-ring-label">{over ? 'Excedente' : label}</span>
        <span className="fj-ring-num" style={over ? { color: 'var(--orange)' } : undefined}>
          {hero}
        </span>
        <span className="fj-ring-sub">{bottomText ?? `${Math.round(consumed)} / ${target}`}</span>
      </div>
    </div>
  );
}

export function ForjaNumberStepper({
  label,
  unit,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 500,
  allowDecimal = false,
  placeholder = '0',
}) {
  const handleInput = (raw) => {
    let cleaned = allowDecimal
      ? raw.replace(',', '.').replace(/[^0-9.]/g, '')
      : raw.replace(/[^0-9]/g, '');
    if (allowDecimal) {
      const parts = cleaned.split('.');
      if (parts.length > 2) cleaned = `${parts[0]}.${parts.slice(1).join('')}`;
    }
    onChange(cleaned);
  };

  const nudge = (delta) => {
    const cur = parseFloat(value);
    const base = Number.isFinite(cur) ? cur : min;
    const next = Math.min(max, Math.max(min, Number((base + delta).toFixed(1))));
    onChange(String(next));
  };

  return (
    <div className="fj-stepper">
      <div className="row between">
        <span className="small muted" style={{ fontWeight: 600 }}>
          {label}
        </span>
        {unit && <span className="small dim">{unit}</span>}
      </div>
      <div className="fj-stepper-row">
        <button type="button" className="fj-stepper-btn" onClick={() => nudge(-step)} aria-label={`Restar ${label}`}>
          −
        </button>
        <input
          type="text"
          size={4}
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          className="fj-stepper-input"
          value={value}
          onChange={(e) => handleInput(e.target.value)}
          placeholder={placeholder}
        />
        <button type="button" className="fj-stepper-btn" onClick={() => nudge(step)} aria-label={`Sumar ${label}`}>
          +
        </button>
      </div>
    </div>
  );
}

export function DraftGramsField({ grams, onCommit }) {
  const [draft, setDraft] = useState(String(grams));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(String(grams));
  }, [grams, focused]);

  return (
    <input
      type="text"
      inputMode="numeric"
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^0-9]/g, '');
        setDraft(cleaned);
        if (cleaned !== '') {
          const parsed = parseInt(cleaned, 10);
          if (!Number.isNaN(parsed) && parsed >= 5) onCommit(parsed);
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseInt(draft, 10);
        if (Number.isNaN(parsed) || parsed < 5) setDraft(String(grams));
        else {
          onCommit(parsed);
          setDraft(String(parsed));
        }
      }}
      style={{
        width: 58,
        textAlign: 'right',
        padding: '5px 6px',
        borderRadius: 8,
        background: 'var(--surface)',
        color: 'var(--label)',
        border: 'var(--hair) solid var(--sep-op)',
        fontWeight: 700,
        fontSize: 12.5,
        fontVariantNumeric: 'tabular-nums',
      }}
    />
  );
}

export function ForjaAssistantTopCard() {
  const nav = useNavigate();
  const profile = useForjaStore((s) => s.profile);
  const memories = useForjaStore((s) => s.memories);
  const sendCoachMessage = useForjaStore((s) => s.sendCoachMessage);
  const workouts = useStore((s) => s.S.workouts || []);

  const activeMemories = memories.filter((m) => m.active);
  const careMem = activeMemories.find((m) => m.category === 'lesion_molestia');
  const lastWorkout = workouts[0];

  const askAssistant = (prompt) => {
    nav('/forja-coach');
    void sendCoachMessage({ text: prompt });
  };

  return (
    <div
      className="card"
      style={{
        border: '1px solid var(--acc-line)',
        background: 'color-mix(in srgb, var(--acc) 7%, var(--surface))',
      }}
    >
      <div className="row between" style={{ gap: 8, alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <div className="row" style={{ gap: 6 }}>
            <Icon name="sparkles" style={{ color: 'var(--acc-ink)', flexShrink: 0 }} />
            <span style={{ fontWeight: 700, fontSize: 15 }}>
              Asistente Aliado · ¿Qué entrenamos hoy?
            </span>
          </div>
          <div className="small muted" style={{ marginTop: 3, lineHeight: 1.35 }}>
            {careMem
              ? `Cuidando: ${careMem.content}`
              : lastWorkout?.name
                ? `Último entreno: ${lastWorkout.name} · ${activeMemories.length} recuerdos activos`
                : `Te armo la rutina de hoy en ${profile.gymName || 'SmartFit'} según tu tiempo y cómo te sientes.`}
          </div>
        </div>
        <Button size="sm" variant="tinted" style={{ whiteSpace: 'nowrap', flexShrink: 0 }} onClick={() => nav('/forja-coach')}>
          Chat
        </Button>
      </div>

      <div className="fj-scroll-row" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="fj-pill on"
          style={{ flexShrink: 0 }}
          onClick={() => askAssistant('Ármame la rutina de hoy según lo que sabes de mí y mi último entreno.')}
        >
          ⚡ Ármame la rutina de hoy
        </button>
        <button
          type="button"
          className="fj-pill"
          style={{ flexShrink: 0 }}
          onClick={() => askAssistant('Solo tengo 30 minutos hoy, ármame una rutina rápida y segura.')}
        >
          ⏱️ Tengo 30 min
        </button>
        <button
          type="button"
          className="fj-pill"
          style={{ flexShrink: 0 }}
          onClick={() => askAssistant('Hoy me siento cansado o con molestia articular, ármame una sesión suave segura.')}
        >
          🩹 Sesión suave / molestia
        </button>
        <button
          type="button"
          className="fj-pill"
          style={{ flexShrink: 0 }}
          onClick={() => askAssistant('¿Qué me recomiendas comer hoy para cuadrar mis macros y proteína?')}
        >
          🍽️ ¿Qué como hoy?
        </button>
      </div>
    </div>
  );
}

export function ForjaHomeSection() {
  const nav = useNavigate();
  const profile = useForjaStore((s) => s.profile);
  const meals = useForjaStore((s) => s.meals);
  const aiSettings = useForjaStore((s) => s.aiSettings);
  const injuryFollowUps = useForjaStore((s) => s.injuryFollowUps);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);
  const installSmartFitRoutinesInOpenGym = useForjaStore((s) => s.installSmartFitRoutinesInOpenGym);
  const markInjuryFollowedUp = useForjaStore((s) => s.markInjuryFollowedUp);
  const sendCoachMessage = useForjaStore((s) => s.sendCoachMessage);

  const ogRoutines = useStore((s) => s.S.routines || []);
  const ogWeightsLen = useStore((s) => (s.S.bodyweight || []).length);

  useEffect(() => {
    void hydrateNative();
  }, [hydrateNative]);

  const today = new Date().toISOString().slice(0, 10);
  const todayMeals = useMemo(() => meals.filter((m) => m.date === today), [meals, today]);
  const totals = useMemo(
    () =>
      todayMeals.reduce(
        (acc, m) => ({
          kcal: acc.kcal + m.kcal,
          protein: acc.protein + m.proteinG,
          carbs: acc.carbs + m.carbsG,
          fat: acc.fat + m.fatG,
          fiber: acc.fiber + m.fiberG,
        }),
        { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
      ),
    [todayMeals]
  );

  const adaptive = useMemo(
    () =>
      computeAdaptiveTdee({
        profile,
        weights: getOpenGymWeights(profile.currentWeightKg),
        meals,
        referenceDate: today,
      }),
    [profile, meals, today, ogWeightsLen]
  );

  const proteinDots = countProteinMeals(todayMeals, profile.proteinPerMealG);
  const defaultSlot =
    new Date().getHours() < 11 ? 'desayuno' : new Date().getHours() < 16 ? 'almuerzo' : 'cena';

  return (
    <>
      {injuryFollowUps.length > 0 && injuryFollowUps[0] && (
        <div
          className="card"
          style={{
            border: '1px solid color-mix(in srgb, var(--orange) 45%, transparent)',
            background: 'color-mix(in srgb, var(--orange) 10%, var(--surface))',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--orange)' }}>
            Seguimiento del Coach: ¿cómo sigue tu molestia?
          </div>
          <div className="small" style={{ marginTop: 4, color: 'var(--label)' }}>
            {injuryFollowUps[0].content}
          </div>
          <div className="fj-grid2" style={{ marginTop: 10 }}>
            <Button size="sm" variant="primary" onClick={() => markInjuryFollowedUp(injuryFollowUps[0].id, true)}>
              Ya pasó
            </Button>
            <Button size="sm" onClick={() => markInjuryFollowedUp(injuryFollowUps[0].id, false)}>
              Aún molesta (+5d)
            </Button>
          </div>
        </div>
      )}

      {!profile.configured && (
        <div
          className="card"
          style={{
            border: '1px solid var(--acc-line)',
            background: 'color-mix(in srgb, var(--acc) 10%, var(--surface))',
          }}
        >
          <div className="row between" style={{ gap: 10, alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Calibra tu Plan Forja (1 min)</div>
              <div className="small muted" style={{ marginTop: 3, lineHeight: 1.4 }}>
                Calcula calorías seguras, proteína ajustada, menú semanal D1/Ara y carga la rutina SmartFit con animaciones reales de openGym.
              </div>
            </div>
            <Icon name="sparkles" style={{ color: 'var(--acc-ink)', flexShrink: 0 }} />
          </div>
          <div style={{ marginTop: 10 }}>
            <Button variant="primary" icon="sparkles" onClick={openForjaSetupSheet}>
              Configurar mi plan y SmartFit
            </Button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="row between" style={{ marginBottom: 10 }}>
          <div className="row" style={{ gap: 8 }}>
            <Icon name="flame" style={{ color: 'var(--acc-ink)' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Nutrición Hoy</div>
              <div className="small dim">
                TCAC Colombia ·{' '}
                {adaptive.status === 'calibrating'
                  ? `TDEE calibrando (${adaptive.daysWithIntake}/10d)`
                  : `TDEE ~${adaptive.suggestedTdeeKcal} kcal`}
              </div>
            </div>
          </div>
          <Button size="sm" variant="ghost" trailingIcon="chevronRight" onClick={() => nav('/nutrition')}>
            Comida
          </Button>
        </div>

        <div className="row" style={{ gap: 14, alignItems: 'center' }}>
          <ForjaCalorieRing consumed={totals.kcal} target={profile.targetKcal} size={126} />

          <div className="fj-macro-list">
            {[
              { label: 'Proteína', val: Math.round(totals.protein), goal: profile.targetProteinG, color: 'var(--green)' },
              { label: 'Carbos', val: Math.round(totals.carbs), goal: profile.targetCarbsG, color: 'var(--teal)' },
              { label: 'Grasas', val: Math.round(totals.fat), goal: profile.targetFatG, color: 'var(--orange)' },
              { label: 'Fibra', val: Math.round(totals.fiber), goal: profile.targetFiberG, color: 'var(--blue)' },
            ].map((m) => (
              <div key={m.label}>
                <div className="fj-macro-head">
                  <span className="muted">{m.label}</span>
                  <span style={{ fontWeight: 600 }}>
                    {m.val}
                    <span className="dim">/{m.goal}g</span>
                  </span>
                </div>
                <div className="fj-bar-track">
                  <div
                    className="fj-bar-fill"
                    style={{
                      width: `${Math.min(100, (m.val / Math.max(1, m.goal)) * 100)}%`,
                      background: m.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="row between"
          style={{
            marginTop: 12,
            paddingTop: 10,
            borderTop: 'var(--hair) solid var(--sep-op)',
          }}
        >
          <span className="small muted">Comidas ≥{profile.proteinPerMealG}g prot:</span>
          <span className="fj-dots">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={'fj-dot' + (n <= proteinDots ? ' lit' : '')} />
            ))}
          </span>
        </div>

        <div className="fj-grid2" style={{ marginTop: 10 }}>
          <Button size="sm" variant="primary" icon="mic" style={{ whiteSpace: 'nowrap' }} onClick={() => openForjaMealSheet('voice_text', defaultSlot, today)}>
            Voz / texto
          </Button>
          <Button size="sm" icon="plus" style={{ whiteSpace: 'nowrap' }} onClick={() => openForjaMealSheet('photo', defaultSlot, today)}>
            Foto plato
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="row between" style={{ marginBottom: 8, gap: 8 }}>
          <div className="row" style={{ gap: 8, minWidth: 0 }}>
            <Icon name="sparkles" style={{ color: 'var(--acc-ink)', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Coach Aliado IA</div>
              <div className="small dim">
                {aiSettings.geminiApiKey.trim().length >= 10
                  ? `Gemini activo (${aiSettings.coachModel})`
                  : 'Conecta tu Gemini Key gratis en el chat'}
              </div>
            </div>
          </div>
          <Button size="sm" variant="tinted" style={{ whiteSpace: 'nowrap', flexShrink: 0 }} onClick={() => nav('/forja-coach')}>
            Chat
          </Button>
        </div>

        <div className="fj-grid2" style={{ marginTop: 8 }}>
          <Button
            size="sm"
            icon="calendar"
            style={{ whiteSpace: 'nowrap' }}
            onClick={() => {
              nav('/forja-coach');
              void sendCoachMessage({ text: '', isWeeklyReview: true });
            }}
          >
            Revisión semanal
          </Button>
          <Button
            size="sm"
            icon="machine"
            style={{ whiteSpace: 'nowrap' }}
            onClick={() => {
              installSmartFitRoutinesInOpenGym();
              nav('/plan');
            }}
          >
            {ogRoutines.length === 0 ? 'Cargar SmartFit' : 'Plan SmartFit'}
          </Button>
        </div>
      </div>
    </>
  );
}
