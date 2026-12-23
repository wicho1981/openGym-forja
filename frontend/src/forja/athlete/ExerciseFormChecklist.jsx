import { getExerciseFormGuide } from './cristianScience.ts';

/**
 * Crisp zero-emoji 5-point technique & breathing checklist.
 */
export default function ExerciseFormChecklist({ exerciseId }) {
  const guide = getExerciseFormGuide(exerciseId);

  const rows = [
    { k: 'Ajuste', v: guide.setup, dot: 'var(--label-2)' },
    { k: 'Ejecución', v: guide.execution, dot: 'var(--label)' },
    { k: 'Respiración', v: guide.breathing, dot: 'var(--acc)' },
    { k: 'Señal correcta', v: guide.feelRight, dot: 'var(--green)' },
    { k: 'Corregir si...', v: guide.watchOut, dot: 'var(--orange)' },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '12px 13px',
        borderRadius: 16,
        background: 'var(--surface-2)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
      }}
    >
      {rows.map((r) => (
        <div key={r.k} style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: r.dot,
              marginTop: 5,
              flexShrink: 0,
            }}
          />
          <div className="small" style={{ lineHeight: 1.42, color: 'var(--label)' }}>
            <span style={{ fontWeight: 700 }}>{r.k}: </span>
            <span style={{ color: 'var(--label-2)' }}>{r.v}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
