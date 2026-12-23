import { useState } from 'react';
import { getExerciseFormGuide } from './cristianScience.ts';

/**
 * Step-by-step execution checklist so Cristian knows with 100% confidence
 * if he is performing each guided SmartFit machine properly & safely for hypertension/knees.
 */
export default function ExerciseFormChecklist({ exerciseId, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const guide = getExerciseFormGuide(exerciseId);

  return (
    <div style={{ marginTop: 8 }}>
      {!defaultOpen && (
        <button
          type="button"
          className="fj-pill"
          style={{
            width: '100%',
            justifyContent: 'space-between',
            padding: '8px 12px',
            borderRadius: 12,
            fontSize: 12.5,
          }}
          onClick={() => setOpen((v) => !v)}
        >
          <span>✓ ¿Cómo saber si lo hago bien? (Paso a paso)</span>
          <span>{open ? 'Ocultar ▲' : 'Ver ▼'}</span>
        </button>
      )}

      {open && (
        <div
          style={{
            marginTop: defaultOpen ? 0 : 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            padding: '10px 12px',
            borderRadius: 14,
            background: 'var(--surface-2)',
            border: 'var(--hair) solid var(--sep-op)',
          }}
        >
          <div className="small" style={{ lineHeight: 1.42 }}>
            <strong>🔧 1. Ajuste en máquina:</strong> {guide.setup}
          </div>
          <div className="small" style={{ lineHeight: 1.42 }}>
            <strong>🎯 2. Ejecución (tempo 2-1-3):</strong> {guide.execution}
          </div>
          <div
            className="small"
            style={{
              lineHeight: 1.42,
              padding: '7px 9px',
              borderRadius: 10,
              background: 'color-mix(in srgb, var(--acc) 14%, transparent)',
              color: 'var(--label)',
            }}
          >
            <strong>💨 3. Respiración (cuida tu presión):</strong> {guide.breathing}
          </div>
          <div className="small" style={{ lineHeight: 1.42, color: 'var(--green)' }}>
            <strong>✅ Señal de que está BIEN:</strong>{' '}
            <span style={{ color: 'var(--label)' }}>{guide.feelRight}</span>
          </div>
          <div className="small" style={{ lineHeight: 1.42, color: 'var(--orange)' }}>
            <strong>⚠️ Corrige si pasa esto:</strong>{' '}
            <span style={{ color: 'var(--label-2)' }}>{guide.watchOut}</span>
          </div>
        </div>
      )}
    </div>
  );
}
