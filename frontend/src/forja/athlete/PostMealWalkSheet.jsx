import { useEffect, useState } from 'react';
import { useUI } from '../../store/useUI.js';
import Icon from '../../components/Icon.jsx';
import { Button } from '../../components/ui.jsx';
import { useForjaStore } from '../useForjaStore.ts';

function fmtClock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function openPostMealWalkSheet(defaultSlot = 'almuerzo') {
  useUI.getState().openSheet((close) => (
    <PostMealWalkBody defaultSlot={defaultSlot} onClose={close} />
  ));
}

function PostMealWalkBody({ defaultSlot, onClose }) {
  const logPostMealWalk = useForjaStore((s) => s.logPostMealWalk);
  const [slot, setSlot] = useState(defaultSlot === 'cena' ? 'cena' : 'almuerzo');
  const [totalSec] = useState(600);
  const [leftSec, setLeftSec] = useState(600);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || leftSec <= 0) return;
    const t = setInterval(() => {
      setLeftSec((s) => {
        if (s <= 1) {
          setRunning(false);
          try {
            navigator.vibrate?.([140, 80, 140]);
          } catch {
            // ignore
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, leftSec > 0]);

  const elapsedMin = Math.max(1, Math.round((totalSec - leftSec) / 60)) || 10;
  const pct = Math.max(0.02, (totalSec - leftSec) / totalSec);
  const size = 152;
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  const handleSave = (minutes) => {
    logPostMealWalk(minutes, slot);
    onClose();
  };

  return (
    <div>
      <div className="row between" style={{ marginBottom: 10 }}>
        <div>
          <div className="fj-ed-kicker">Glucosa e hígado</div>
          <h3 style={{ margin: '2px 0 0', letterSpacing: '-0.02em' }}>Caminata 10 min</h3>
        </div>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>

      <div className="fj-grid2" style={{ marginBottom: 14 }}>
        {[
          { id: 'almuerzo', label: 'Post-almuerzo' },
          { id: 'cena', label: 'Post-cena' },
        ].map((o) => (
          <button
            key={o.id}
            type="button"
            className={'fj-pill' + (slot === o.id ? ' on' : '')}
            style={{ justifyContent: 'center', padding: '8px 6px' }}
            onClick={() => setSlot(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', placeItems: 'center', margin: '10px 0 16px' }}>
        <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center' }}>
          <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="var(--green)"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${c * pct} ${c}`}
            />
          </svg>
          <div style={{ position: 'absolute', textAlign: 'center' }}>
            <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>
              {fmtClock(leftSec)}
            </div>
            <div className="small dim">Paso suave</div>
          </div>
        </div>
      </div>

      <div className="fj-grid2">
        <Button variant={running ? 'tinted' : 'primary'} onClick={() => setRunning((v) => !v)}>
          {running ? 'Pausar' : leftSec < totalSec ? 'Reanudar' : 'Iniciar 10:00'}
        </Button>
        <Button variant="tinted" onClick={() => handleSave(leftSec === totalSec ? 10 : elapsedMin)}>
          {leftSec === 0 ? 'Guardar 10m' : 'Marcar hecha'}
        </Button>
      </div>
    </div>
  );
}
