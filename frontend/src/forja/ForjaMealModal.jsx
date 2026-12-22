import { useMemo, useRef, useState } from 'react';
import { COLOMBIAN_FOODS_CATALOG, useForjaStore } from './useForjaStore.ts';
import { computeMacrosForGrams, searchFoods } from './foodMatcher.ts';
import { parseMealMultimodal } from './coachService.ts';
import {
  dictateSpanishColombia,
  pickMealPhoto,
  stopDictation,
  VoiceNoteRecorder,
} from './mediaCapture.ts';
import { DraftGramsField } from './ForjaWidgets.jsx';
import { useUI } from '../store/useUI.js';
import { Button } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import './forja.css';

const SLOTS = [
  { id: 'desayuno', label: 'Desayuno' },
  { id: 'almuerzo', label: 'Almuerzo' },
  { id: 'cena', label: 'Cena' },
  { id: 'snack', label: 'Snack' },
];

function ForjaMealSheetContent({ initialMode, defaultSlot, date, close }) {
  const aiSettings = useForjaStore((s) => s.aiSettings);
  const addMeals = useForjaStore((s) => s.addMeals);

  const [mode, setMode] = useState(initialMode);
  const [slot, setSlot] = useState(defaultSlot);
  const [freeText, setFreeText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dictating, setDictating] = useState(false);
  const [recording, setRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [note, setNote] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const recorderRef = useRef(null);

  const searchResults = useMemo(
    () => searchFoods(searchQuery, COLOMBIAN_FOODS_CATALOG, 18),
    [searchQuery]
  );

  const handleAnalyzeText = async () => {
    if (!freeText.trim()) return;
    setAnalyzing(true);
    setNote(null);
    try {
      const res = await parseMealMultimodal({
        settings: aiSettings,
        catalog: COLOMBIAN_FOODS_CATALOG,
        slot,
        date,
        text: freeText.trim(),
      });
      setDrafts(res.entries);
      setNote(res.note);
    } catch (err) {
      setNote(err instanceof Error ? err.message : String(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDictate = async () => {
    if (dictating) {
      stopDictation();
      setDictating(false);
      return;
    }
    setDictating(true);
    try {
      const spoken = await dictateSpanishColombia((p) => setFreeText(p));
      if (spoken) setFreeText(spoken);
      else setNote('Dictado directo no disponible en este navegador; usa "Nota audio a IA" o escribe.');
    } finally {
      setDictating(false);
    }
  };

  const handleAudioNote = async () => {
    if (recording) {
      setRecording(false);
      const audio = await recorderRef.current?.stop();
      if (!audio) return;
      setAnalyzing(true);
      setNote('Analizando nota de voz con Gemini...');
      try {
        const res = await parseMealMultimodal({
          settings: aiSettings,
          catalog: COLOMBIAN_FOODS_CATALOG,
          slot,
          date,
          audio: { base64: audio.base64, mimeType: audio.mimeType },
        });
        setDrafts(res.entries);
        setNote(res.note);
      } catch (err) {
        setNote(err instanceof Error ? err.message : String(err));
      } finally {
        setAnalyzing(false);
      }
    } else {
      const rec = new VoiceNoteRecorder();
      recorderRef.current = rec;
      const ok = await rec.start();
      if (ok) setRecording(true);
      else setNote('No se pudo abrir el micrófono. Revisa permisos en Android.');
    }
  };

  const handlePhoto = async (useCamera) => {
    const img = await pickMealPhoto(useCamera);
    if (!img) return;
    setPhotoPreview(img.dataUrl);
    setAnalyzing(true);
    setNote('Identificando ingredientes colombianos y cruzando con tabla TCAC...');
    try {
      const res = await parseMealMultimodal({
        settings: aiSettings,
        catalog: COLOMBIAN_FOODS_CATALOG,
        slot,
        date,
        image: { base64: img.base64, mimeType: img.mimeType },
      });
      setDrafts(res.entries);
      setNote(res.note);
    } catch (err) {
      setNote(err instanceof Error ? err.message : String(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const addCatalogItem = (foodId) => {
    const food = COLOMBIAN_FOODS_CATALOG.find((f) => f.id === foodId);
    if (!food) return;
    const def = food.portions[food.defaultPortionIndex] ?? { label: '100 g', grams: 100 };
    const macros = computeMacrosForGrams(food, def.grams);
    setDrafts((prev) => [
      ...prev,
      {
        date,
        time: new Date().toTimeString().slice(0, 5),
        slot,
        foodId: food.id,
        name: food.name,
        grams: def.grams,
        portionLabel: def.label,
        ...macros,
        source: 'catalog',
        isEstimated: false,
      },
    ]);
  };

  const updateGrams = (idx, newGrams) => {
    const grams = Math.max(5, Math.min(3000, Math.round(newGrams)));
    setDrafts((prev) =>
      prev.map((m, i) => {
        if (i !== idx) return m;
        const ratio = grams / Math.max(1, m.grams);
        return {
          ...m,
          grams,
          portionLabel: `${grams} g`,
          kcal: Math.round(m.kcal * ratio),
          proteinG: Number((m.proteinG * ratio).toFixed(1)),
          carbsG: Number((m.carbsG * ratio).toFixed(1)),
          fatG: Number((m.fatG * ratio).toFixed(1)),
          fiberG: Number((m.fiberG * ratio).toFixed(1)),
        };
      })
    );
  };

  const totals = drafts.reduce(
    (a, m) => ({ kcal: a.kcal + m.kcal, prot: a.prot + m.proteinG }),
    { kcal: 0, prot: 0 }
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 14 }}>
      <h3 style={{ margin: 0 }}>Registrar comida</h3>

      <div className="fj-grid4">
        {SLOTS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={'fj-pill' + (slot === s.id ? ' on' : '')}
            style={{ justifyContent: 'center', padding: '7px 4px' }}
            onClick={() => setSlot(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="fj-seg" style={{ marginBottom: 0 }}>
        <button type="button" className={mode === 'voice_text' ? 'on' : ''} onClick={() => setMode('voice_text')}>
          Voz / Texto
        </button>
        <button type="button" className={mode === 'photo' ? 'on' : ''} onClick={() => setMode('photo')}>
          Foto plato
        </button>
        <button type="button" className={mode === 'search' ? 'on' : ''} onClick={() => setMode('search')}>
          TCAC Local
        </button>
      </div>

      {mode === 'voice_text' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <textarea
            className="input"
            rows={3}
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder='Ej: "200g pechuga a la plancha, 150g arroz, lentejas y medio aguacate"'
            style={{ resize: 'none', lineHeight: 1.4 }}
          />
          <div className="fj-grid2">
            <Button size="sm" icon="mic" onClick={handleDictate}>
              {dictating ? 'Detener dictado' : 'Dictar (es-CO)'}
            </Button>
            <Button size="sm" icon={recording ? 'stop' : 'sparkles'} onClick={handleAudioNote}>
              {recording ? 'Enviar audio' : 'Nota audio IA'}
            </Button>
          </div>
          <Button size="sm" variant="tinted" icon="sparkles" disabled={analyzing || !freeText.trim()} onClick={handleAnalyzeText}>
            {analyzing ? 'Analizando...' : 'Analizar y calcular macros'}
          </Button>
        </div>
      )}

      {mode === 'photo' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="fj-grid2">
            <Button variant="tinted" onClick={() => handlePhoto(true)} disabled={analyzing}>
              Tomar foto
            </Button>
            <Button onClick={() => handlePhoto(false)} disabled={analyzing}>
              Galería
            </Button>
          </div>
          {photoPreview && (
            <img src={photoPreview} alt="Plato" style={{ width: '100%', maxHeight: 170, objectFit: 'cover', borderRadius: 14 }} />
          )}
        </div>
      )}

      {mode === 'search' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input
            className="input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar: arepa, pechuga, yogur D1, lentejas..."
          />
          <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {searchResults.map(({ food }) => {
              const def = food.portions[food.defaultPortionIndex] ?? { label: '100 g', grams: 100 };
              const m = computeMacrosForGrams(food, def.grams);
              return (
                <button
                  key={food.id}
                  type="button"
                  className="fj-item-row"
                  onClick={() => addCatalogItem(food.id)}
                  style={{ width: '100%', textAlign: 'left' }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{food.name}</div>
                    <div className="small dim">
                      {def.label} {food.storeHint ? `· ${food.storeHint}` : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--acc-ink)' }}>{m.kcal} kcal</div>
                    <div className="small dim">{m.proteinG}g P</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {note && (
        <div className="small muted" style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--surface-2)' }}>
          {note}
        </div>
      )}

      {drafts.length > 0 && (
        <div
          style={{
            padding: 10,
            borderRadius: 14,
            background: 'color-mix(in srgb, var(--acc) 8%, var(--surface-2))',
            border: '1px solid var(--acc-line)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div className="row between" style={{ fontSize: 12.5, fontWeight: 700 }}>
            <span style={{ color: 'var(--acc-ink)' }}>Borrador ({drafts.length})</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {Math.round(totals.kcal)} kcal · {Math.round(totals.prot)}g P
            </span>
          </div>
          {drafts.map((item, idx) => (
            <div key={`${item.name}_${idx}`} className="fj-item-row">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 12.5 }}>{item.name}</div>
                <div className="small dim" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {item.kcal} kcal · P {item.proteinG}g · C {item.carbsG}g · G {item.fatG}g
                </div>
              </div>
              <div className="row" style={{ gap: 5, flexShrink: 0 }}>
                <DraftGramsField grams={item.grams} onCommit={(g) => updateGrams(idx, g)} />
                <span className="small dim">g</span>
                <button
                  type="button"
                  onClick={() => setDrafts((p) => p.filter((_, i) => i !== idx))}
                  style={{ padding: 4, color: 'var(--label-2)' }}
                  aria-label="Eliminar"
                >
                  <Icon name="trash" style={{ fontSize: 15 }} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Button
        variant="primary"
        icon="check"
        disabled={drafts.length === 0}
        onClick={() => {
          addMeals(drafts.map((d) => ({ ...d, slot })));
          close();
        }}
      >
        Confirmar y registrar ({Math.round(totals.kcal)} kcal)
      </Button>
    </div>
  );
}

export function openForjaMealSheet(
  initialMode = 'voice_text',
  defaultSlot = 'almuerzo',
  date = new Date().toISOString().slice(0, 10)
) {
  useUI.getState().openSheet((close) => (
    <ForjaMealSheetContent initialMode={initialMode} defaultSlot={defaultSlot} date={date} close={close} />
  ));
}
