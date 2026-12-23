import { useState } from 'react';
import { useUI } from '../../store/useUI.js';
import Icon from '../../components/Icon.jsx';
import { Button } from '../../components/ui.jsx';
import { CRISTIAN_MEAL_SYSTEM } from './cristianProfile.ts';
import { useForjaStore } from '../useForjaStore.ts';

const SLOT_TABS = [
  { id: 'desayuno', label: 'Desayuno' },
  { id: 'almuerzo', label: 'Almuerzo' },
  { id: 'snack', label: 'Escudo' },
  { id: 'cena', label: 'Cena casa' },
];

function guessDefaultSlot() {
  const h = new Date().getHours();
  if (h < 11) return 'desayuno';
  if (h < 15) return 'almuerzo';
  if (h < 18) return 'snack';
  return 'cena';
}

export function openCristianMealSheet({ dateIso, onOpenFullDiary } = {}) {
  const targetDate = dateIso || new Date().toISOString().slice(0, 10);
  useUI.getState().openSheet((close) => (
    <CristianMealSheetBody
      dateIso={targetDate}
      onClose={close}
      onOpenFullDiary={
        onOpenFullDiary
          ? () => {
              close();
              onOpenFullDiary();
            }
          : null
      }
    />
  ));
}

function CristianMealSheetBody({ dateIso, onClose, onOpenFullDiary }) {
  const addMeals = useForjaStore((s) => s.addMeals);
  const [slot, setSlot] = useState(guessDefaultSlot);

  const items = CRISTIAN_MEAL_SYSTEM.filter((m) => m.slot === slot);

  const handlePick = (item) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    addMeals([
      {
        date: dateIso,
        time: nowTime,
        slot: item.slot,
        foodName: item.label,
        grams: item.grams,
        kcal: item.kcal,
        proteinG: item.proteinG,
        carbsG: item.carbsG,
        fatG: item.fatG,
        fiberG: item.fiberG,
        source: 'manual',
      },
    ]);
    onClose();
  };

  return (
    <div>
      <div className="row between" style={{ marginBottom: 8 }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: 0 }}>Tu Sistema de Comida</h3>
          <div className="small dim">Toca 1 opción real para registrarla en 1 segundo</div>
        </div>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Cerrar">
          <Icon name="xmark" />
        </button>
      </div>

      <div className="fj-grid4" style={{ marginBottom: 12 }}>
        {SLOT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={'fj-pill' + (slot === t.id ? ' on' : '')}
            style={{ justifyContent: 'center', padding: '7px 4px', fontSize: 11.5 }}
            onClick={() => setSlot(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={'fj-meal-btn' + (item.recommended ? ' rec' : '')}
            onClick={() => handlePick(item)}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.25 }}>
                {item.label}
                {item.recommended && (
                  <span
                    className="tag acc"
                    style={{ fontSize: 10, marginLeft: 6, verticalAlign: 'middle' }}
                  >
                    Coach
                  </span>
                )}
              </div>
              <div className="small dim" style={{ marginTop: 2, lineHeight: 1.3 }}>
                {item.subtitle}
              </div>
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--acc-ink)' }}>
                {item.kcal} kcal
              </div>
              <div className="small dim">{item.proteinG}g prot</div>
            </div>
          </button>
        ))}
      </div>

      {slot === 'cena' && (
        <div
          className="small"
          style={{
            marginTop: 10,
            padding: '8px 10px',
            borderRadius: 11,
            background: 'var(--surface-2)',
            lineHeight: 1.4,
            color: 'var(--label-2)',
          }}
        >
          💡 <strong>Regla de casa:</strong> come tranquilo lo que haya, sirve porción moderada y, si puedes, súmale el <strong>+ Apoyo de proteína</strong>.
        </div>
      )}

      {onOpenFullDiary && (
        <div style={{ marginTop: 12 }}>
          <Button size="sm" variant="tinted" style={{ width: '100%' }} onClick={onOpenFullDiary}>
            Abrir diario completo y lista D1 / Ara
          </Button>
        </div>
      )}
    </div>
  );
}
