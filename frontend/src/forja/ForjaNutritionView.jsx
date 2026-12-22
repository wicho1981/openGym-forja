import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { computeAdaptiveTdee, getOpenGymWeights, useForjaStore } from './useForjaStore.ts';
import { QUICK_COLOMBIAN_COMBOS } from './foodsColombia.ts';
import { ForjaCalorieRing } from './ForjaWidgets.jsx';
import { openForjaMealSheet } from './ForjaMealModal.jsx';
import { openForjaSetupSheet } from './ForjaSetupSheet.jsx';
import { useStore } from '../store/useStore.js';
import Icon from '../components/Icon.jsx';
import { Button } from '../components/ui.jsx';
import './forja.css';

const SLOT_META = [
  { id: 'desayuno', label: 'Desayuno' },
  { id: 'almuerzo', label: 'Almuerzo' },
  { id: 'snack', label: 'Snack' },
  { id: 'cena', label: 'Cena' },
];

export default function ForjaNutritionView() {
  const nav = useNavigate();
  const profile = useForjaStore((s) => s.profile);
  const meals = useForjaStore((s) => s.meals);
  const weeklyMenu = useForjaStore((s) => s.weeklyMenu);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);
  const addMeals = useForjaStore((s) => s.addMeals);
  const deleteMeal = useForjaStore((s) => s.deleteMeal);
  const repeatYesterdayMeals = useForjaStore((s) => s.repeatYesterdayMeals);
  const toggleShoppingItem = useForjaStore((s) => s.toggleShoppingItem);
  const regenerateMenu = useForjaStore((s) => s.regenerateMenu);

  const ogWeightsLen = useStore((s) => (s.S.bodyweight || []).length);

  useEffect(() => {
    void hydrateNative();
  }, [hydrateNative]);

  const [tab, setTab] = useState('diary');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dayIdx, setDayIdx] = useState(() => {
    const d = new Date().getDay();
    return d === 0 ? 6 : d - 1;
  });

  const dayMeals = useMemo(() => meals.filter((m) => m.date === selectedDate), [meals, selectedDate]);

  const totals = useMemo(
    () =>
      dayMeals.reduce(
        (acc, m) => ({
          kcal: acc.kcal + m.kcal,
          protein: acc.protein + m.proteinG,
          carbs: acc.carbs + m.carbsG,
          fat: acc.fat + m.fatG,
          fiber: acc.fiber + m.fiberG,
        }),
        { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
      ),
    [dayMeals]
  );

  const adaptive = useMemo(
    () =>
      computeAdaptiveTdee({
        profile,
        weights: getOpenGymWeights(profile.currentWeightKg),
        meals,
        referenceDate: selectedDate,
      }),
    [profile, meals, selectedDate, ogWeightsLen]
  );

  const shoppingByCategory = useMemo(() => {
    const groups = new Map();
    for (const item of weeklyMenu.shoppingList) {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [weeklyMenu]);

  const logFromMenu = (menuMeal) => {
    addMeals([
      {
        date: selectedDate,
        time: new Date().toTimeString().slice(0, 5),
        slot: menuMeal.slot,
        name: menuMeal.title,
        grams: 350,
        portionLabel: '1 plato del menú',
        kcal: menuMeal.kcal,
        proteinG: menuMeal.proteinG,
        carbsG: menuMeal.carbsG,
        fatG: menuMeal.fatG,
        fiberG: 6,
        source: 'menu_plan',
        isEstimated: false,
      },
    ]);
  };

  return (
    <div className="narrow">
      <div className="hdr">
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="iconbtn" data-back="/cerebro" onClick={() => nav('/cerebro')} aria-label="Volver">
            <Icon name="chevronLeft" />
          </button>
          <div>
            <h1>Nutrición</h1>
            <div className="sub">
              Meta {profile.targetKcal} kcal · {profile.targetProteinG}g proteína
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="iconbtn" onClick={() => nav('/forja-coach')} aria-label="Coach IA" title="Coach Aliado IA">
            <Icon name="sparkles" style={{ color: 'var(--acc-ink)' }} />
          </button>
          <button type="button" className="iconbtn" onClick={openForjaSetupSheet} aria-label="Calibrar metas" title="Calibrar metas">
            <Icon name="gear" />
          </button>
        </div>
      </div>

      <div className="fj-seg">
        <button type="button" className={tab === 'diary' ? 'on' : ''} onClick={() => setTab('diary')}>
          Diario
        </button>
        <button type="button" className={tab === 'menu' ? 'on' : ''} onClick={() => setTab('menu')}>
          Menú Semanal
        </button>
        <button type="button" className={tab === 'shopping' ? 'on' : ''} onClick={() => setTab('shopping')}>
          Lista D1/Ara
        </button>
      </div>

      {tab === 'diary' && (
        <>
          <div className="card">
            <div className="row between" style={{ marginBottom: 12, gap: 8 }}>
              <input
                type="date"
                className="input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                style={{ width: 'auto', padding: '6px 10px', fontSize: 12.5 }}
              />
              <Button size="sm" variant="ghost" onClick={() => repeatYesterdayMeals(selectedDate)}>
                Repetir ayer
              </Button>
            </div>

            <div className="row" style={{ gap: 14, alignItems: 'center' }}>
              <ForjaCalorieRing consumed={totals.kcal} target={profile.targetKcal} size={134} />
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

            <div className="fj-grid2" style={{ marginTop: 12 }}>
              <Button variant="primary" size="sm" icon="mic" style={{ whiteSpace: 'nowrap' }} onClick={() => openForjaMealSheet('voice_text', 'almuerzo', selectedDate)}>
                Voz / texto
              </Button>
              <Button size="sm" icon="plus" style={{ whiteSpace: 'nowrap' }} onClick={() => openForjaMealSheet('photo', 'almuerzo', selectedDate)}>
                Foto plato
              </Button>
            </div>

            <div className="small muted" style={{ marginTop: 10, lineHeight: 1.4 }}>
              <strong>TDEE Adaptativo:</strong> {adaptive.explanation}
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <div className="small muted" style={{ margin: '0 4px 6px', fontWeight: 600 }}>
              Registro en 1 toque (Colombia)
            </div>
            <div className="fj-scroll-row">
              {QUICK_COLOMBIAN_COMBOS.map((combo) => (
                <button
                  key={combo.label}
                  type="button"
                  className="fj-combo"
                  onClick={() =>
                    addMeals([
                      {
                        date: selectedDate,
                        time: new Date().toTimeString().slice(0, 5),
                        slot: combo.slot,
                        name: combo.label,
                        grams: combo.grams,
                        portionLabel: 'Combo rápido',
                        kcal: combo.kcal,
                        proteinG: combo.proteinG,
                        carbsG: combo.carbsG,
                        fatG: combo.fatG,
                        fiberG: combo.fiberG,
                        source: 'quick_combo',
                        isEstimated: false,
                      },
                    ])
                  }
                >
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>{combo.label}</div>
                  <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 600, marginTop: 2 }}>
                    +{combo.kcal} kcal · {combo.proteinG}g P
                  </div>
                </button>
              ))}
            </div>
          </div>

          {SLOT_META.map((slot) => {
            const items = dayMeals.filter((m) => m.slot === slot.id);
            const slotKcal = Math.round(items.reduce((a, m) => a + m.kcal, 0));
            const slotProt = Math.round(items.reduce((a, m) => a + m.proteinG, 0));
            const hitProt = slotProt >= profile.proteinPerMealG;

            return (
              <div key={slot.id} className="card">
                <div className="row between" style={{ gap: 8 }}>
                  <div className="row" style={{ gap: 6, minWidth: 0 }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{slot.label}</span>
                    {hitProt && (
                      <span className="tag acc" style={{ fontSize: 10.5 }}>
                        ✓ Prot
                      </span>
                    )}
                  </div>
                  <div className="row" style={{ gap: 8, flexShrink: 0 }}>
                    <span className="small muted" style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {slotKcal} kcal · {slotProt}g P
                    </span>
                    <button
                      type="button"
                      className="fj-icon-sq"
                      style={{ width: 30, height: 30 }}
                      onClick={() => openForjaMealSheet('voice_text', slot.id, selectedDate)}
                      aria-label={`Añadir a ${slot.label}`}
                    >
                      <Icon name="plus" style={{ fontSize: 16 }} />
                    </button>
                  </div>
                </div>

                {items.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                    {items.map((item) => (
                      <div key={item.id} className="fj-item-row">
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{item.name}</div>
                          <div className="small dim" style={{ fontVariantNumeric: 'tabular-nums' }}>
                            {item.portionLabel ?? `${item.grams} g`} · P {item.proteinG}g · C {item.carbsG}g · G {item.fatG}g
                          </div>
                        </div>
                        <div className="row" style={{ gap: 6, flexShrink: 0 }}>
                          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--acc-ink)' }}>{item.kcal}</span>
                          <button type="button" onClick={() => deleteMeal(item.id)} style={{ padding: 4, color: 'var(--label-2)' }} aria-label="Borrar comida">
                            <Icon name="trash" style={{ fontSize: 15 }} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {tab === 'menu' && (
        <>
          <div className="card">
            <div className="row between" style={{ gap: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{weeklyMenu.title}</div>
              <Button size="sm" variant="ghost" onClick={regenerateMenu}>
                Recalcular
              </Button>
            </div>
            <div className="small muted" style={{ marginTop: 6, lineHeight: 1.45 }}>
              {weeklyMenu.mealPrepNotes}
            </div>
          </div>

          <div className="fj-scroll-row" style={{ marginBottom: 10 }}>
            {weeklyMenu.days.map((d, idx) => (
              <button
                key={d.dayLabel}
                type="button"
                className={'fj-pill' + (dayIdx === idx ? ' on' : '')}
                style={{ padding: '8px 14px', flexShrink: 0 }}
                onClick={() => setDayIdx(idx)}
              >
                {d.dayLabel.slice(0, 3)}
              </button>
            ))}
          </div>

          {weeklyMenu.days[dayIdx] && (
            <>
              <div className="row between" style={{ margin: '0 4px 8px', fontSize: 13 }}>
                <strong>{weeklyMenu.days[dayIdx].dayLabel}</strong>
                <span style={{ color: 'var(--acc-ink)', fontWeight: 700 }}>
                  {weeklyMenu.days[dayIdx].totalKcal} kcal · {weeklyMenu.days[dayIdx].totalProteinG}g P
                </span>
              </div>
              {weeklyMenu.days[dayIdx].meals.map((m, i) => (
                <div key={i} className="card">
                  <div className="row between" style={{ gap: 8, alignItems: 'flex-start' }}>
                    <div>
                      <div className="small" style={{ color: 'var(--acc-ink)', textTransform: 'uppercase', fontWeight: 700 }}>
                        {m.slot}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 14.5, marginTop: 2 }}>{m.title}</div>
                    </div>
                    <Button size="sm" variant="primary" onClick={() => logFromMenu(m)}>
                      + Registrar
                    </Button>
                  </div>
                  <div className="small muted" style={{ marginTop: 8, lineHeight: 1.5 }}>
                    {m.ingredients.map((ing, idx) => (
                      <div key={idx}>• {ing}</div>
                    ))}
                  </div>
                  <div className="small" style={{ marginTop: 8, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {m.kcal} kcal · P {m.proteinG}g · C {m.carbsG}g · G {m.fatG}g
                  </div>
                </div>
              ))}
            </>
          )}
        </>
      )}

      {tab === 'shopping' && (
        <>
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 15 }}>Mercado Semanal Colombia</div>
            <div className="small muted" style={{ marginTop: 3 }}>
              {weeklyMenu.shoppingList.filter((i) => i.checked).length} de {weeklyMenu.shoppingList.length} ítems en carrito
            </div>
          </div>

          {shoppingByCategory.map(([cat, items]) => (
            <div key={cat} className="card">
              <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>
                {cat}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="fj-item-row"
                    style={{ width: '100%', textAlign: 'left', opacity: item.checked ? 0.52 : 1 }}
                    onClick={() => toggleShoppingItem(item.id)}
                  >
                    <div className="row" style={{ gap: 10, minWidth: 0, flex: 1 }}>
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 6,
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: item.checked ? 'var(--acc)' : 'transparent',
                          color: 'var(--on-acc)',
                          border: item.checked ? 'none' : '1.5px solid var(--sep)',
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        {item.checked ? '✓' : ''}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, textDecoration: item.checked ? 'line-through' : 'none' }}>
                          {item.name}
                        </div>
                        <div className="small dim">{item.quantity}</div>
                      </div>
                    </div>
                    <span className={`fj-store-badge fj-store-${item.storeHint}`}>{item.storeHint}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
