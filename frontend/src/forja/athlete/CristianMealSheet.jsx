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
  { id: 'cena', label: 'Cena' },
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
      {/* Editorial Food Hero Header */}
      <div
        style={{
          position: 'relative',
          borderRadius: 18,
          overflow: 'hidden',
          height: 92,
          marginBottom: 12,
          display: 'flex',
          alignItems: 'flex-end',
          padding: '12px 14px',
        }}
      >
        <img
          src="./forja-art/nutrition.jpg"
          alt="Comida real"
          className="fj-cinema-bg"
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(9,11,15,0.2) 0%, rgba(9,11,15,0.88) 100%)',
          }}
        />
        <div
          className="row between"
          style={{ position: 'relative', zIndex: 2, width: '100%', alignItems: 'center' }}
        >
          <div>
            <div className="fj-cinema-tag">1 toque</div>
            <h3 style={{ margin: 0, color: '#fff', fontSize: 19, letterSpacing: '-0.02em' }}>
              Tu comida
            </h3>
          </div>
          <button
            type="button"
            className="iconbtn"
            onClick={onClose}
            aria-label="Cerrar"
            style={{ background: 'rgba(15,17,22,0.72)', color: '#fff' }}
          >
            <Icon name="xmark" />
          </button>
        </div>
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={'fj-meal-btn' + (item.recommended ? ' rec' : '')}
            onClick={() => handlePick(item)}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.22 }}>
                {item.label}
              </div>
              <div className="small dim" style={{ marginTop: 2 }}>
                {item.proteinG}g prot · {item.kcal} kcal
              </div>
            </div>
            <Icon name="plus" style={{ fontSize: 15, color: 'var(--acc-ink)', flexShrink: 0 }} />
          </button>
        ))}
      </div>

      {(slot === 'almuerzo' || slot === 'cena') && (
        <div style={{ marginTop: 10 }}>
          <Button
            size="sm"
            variant="primary"
            style={{ width: '100%' }}
            onClick={() => {
              onClose();
              setTimeout(() => {
                void import('./PostMealWalkSheet.jsx').then((m) =>
                  m.openPostMealWalkSheet(slot)
                );
              }, 80);
            }}
          >
            Iniciar caminata 10 min post-{slot}
          </Button>
        </div>
      )}

      {onOpenFullDiary && (
        <div style={{ marginTop: 8 }}>
          <Button size="sm" variant="tinted" style={{ width: '100%' }} onClick={onOpenFullDiary}>
            Diario completo y lista D1 / Ara
          </Button>
        </div>
      )}
    </div>
  );
}
