import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForjaStore } from './useForjaStore.ts';
import { hasGeminiKey } from './geminiClient.ts';
import {
  dictateSpanishColombia,
  pickMealPhoto,
  stopDictation,
  VoiceNoteRecorder,
} from './mediaCapture.ts';
import Icon from '../components/Icon.jsx';
import { EXIDX } from '../lib/exercises.ts';
import { Thumb } from '../components/Media.jsx';
import { startOrPreview } from '../components/StartSheets.jsx';
import { Button } from '../components/ui.jsx';
import './forja.css';

const QUICK_PROMPTS = [
  'Solo tengo 30 min hoy para SmartFit, ¿cómo adaptamos la sesión?',
  'Tengo pechuga, 3 huevos, queso campesino y plátano maduro: dame una cena alta en proteína.',
  'Hoy me invitaron a comer por fuera, ¿cómo cuadro el resto del día sin culpa?',
  'Me molestó la rodilla derecha hoy, guárdalo temporalmente y cuídame esa zona.',
];

export default function ForjaCoachView() {
  const nav = useNavigate();
  const aiSettings = useForjaStore((s) => s.aiSettings);
  const chatMessages = useForjaStore((s) => s.chatMessages);
  const coachThinking = useForjaStore((s) => s.coachThinking);
  const memories = useForjaStore((s) => s.memories);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);
  const updateAiSettings = useForjaStore((s) => s.updateAiSettings);
  const addMemory = useForjaStore((s) => s.addMemory);
  const toggleMemoryActive = useForjaStore((s) => s.toggleMemoryActive);
  const deleteMemory = useForjaStore((s) => s.deleteMemory);
  const sendCoachMessage = useForjaStore((s) => s.sendCoachMessage);
  const confirmPreviewCard = useForjaStore((s) => s.confirmPreviewCard);
  const rejectPreviewCard = useForjaStore((s) => s.rejectPreviewCard);
  const undoPreviewCard = useForjaStore((s) => s.undoPreviewCard);

  useEffect(() => {
    void hydrateNative();
  }, [hydrateNative]);

  // Keep chat height locked to real visible viewport when Android/iOS keyboard opens
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = () => {
      document.documentElement.style.setProperty('--fj-vvh', `${Math.round(vv.height)}px`);
    };
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => {
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', sync);
      document.documentElement.style.removeProperty('--fj-vvh');
    };
  }, []);

  const [panel, setPanel] = useState('none');
  const [input, setInput] = useState('');
  const [dictating, setDictating] = useState(false);
  const [recording, setRecording] = useState(false);

  const [keyDraft, setKeyDraft] = useState(aiSettings.geminiApiKey);
  const [coachModelDraft, setCoachModelDraft] = useState(aiSettings.coachModel);
  const [fastModelDraft, setFastModelDraft] = useState(aiSettings.fastModel);

  const [memContent, setMemContent] = useState('');
  const [memLayer, setMemLayer] = useState('semantic');
  const [memCat, setMemCat] = useState('preferencia_comida');
  const [memDaysStr, setMemDaysStr] = useState('7');

  const recorderRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages.length, coachThinking]);

  const connected = hasGeminiKey(aiSettings);

  const handleSend = async (override) => {
    const txt = (override ?? input).trim();
    if (!txt || coachThinking) return;
    if (!override) setInput('');
    await sendCoachMessage({ text: txt });
  };

  const handleDictate = async () => {
    if (dictating) {
      stopDictation();
      setDictating(false);
      return;
    }
    setDictating(true);
    try {
      const spoken = await dictateSpanishColombia((p) => setInput(p));
      if (spoken) setInput(spoken);
    } finally {
      setDictating(false);
    }
  };

  const handleAudio = async () => {
    if (recording) {
      setRecording(false);
      const audio = await recorderRef.current?.stop();
      if (!audio) return;
      await sendCoachMessage({ text: input.trim(), audio });
      setInput('');
    } else {
      const rec = new VoiceNoteRecorder();
      recorderRef.current = rec;
      const ok = await rec.start();
      if (ok) setRecording(true);
    }
  };

  const handlePhoto = async () => {
    const img = await pickMealPhoto(true);
    if (!img) return;
    await sendCoachMessage({
      text: input.trim() || 'Te mando foto de mi plato para consejo o cálculo.',
      image: { base64: img.base64, mimeType: img.mimeType, previewUrl: img.dataUrl },
    });
    setInput('');
  };

  return (
    <div className="fj-coach-shell">
      <div className="hdr" style={{ marginBottom: 8, flexShrink: 0 }}>
        <div className="row" style={{ gap: 8, minWidth: 0 }}>
          <button type="button" className="iconbtn" data-back="/hoy" onClick={() => nav('/hoy')} aria-label="Volver">
            <Icon name="chevronLeft" />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: 19 }}>Aliado</h1>
            <div className="sub">
              {coachThinking
                ? 'Pensando en tu plan...'
                : connected
                  ? `Conectado · ${aiSettings.coachModel}`
                  : 'Modo local (toca 🔑 para Gemini Key)'}
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="iconbtn"
            onClick={() => setPanel((p) => (p === 'key' ? 'none' : 'key'))}
            aria-label="Clave Gemini"
            title="Configurar Gemini API Key"
            style={connected ? { color: 'var(--acc-ink)' } : { color: 'var(--orange)' }}
          >
            <Icon name="key" />
          </button>
          <button
            type="button"
            className="iconbtn"
            onClick={() => setPanel((p) => (p === 'memory' ? 'none' : 'memory'))}
            aria-label="Memoria del Coach"
            title="Lo que sabe de mí (3 capas)"
          >
            <Icon name="list" />
          </button>
          <button
            type="button"
            className="iconbtn"
            disabled={coachThinking}
            onClick={() => void sendCoachMessage({ text: '', isWeeklyReview: true })}
            aria-label="Revisión semanal"
            title="Revisión semanal"
          >
            <Icon name="calendar" />
          </button>
        </div>
      </div>

      {panel === 'key' && (
        <div className="card" style={{ marginBottom: 8, flexShrink: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
            Gemini API Key (Capa gratuita · 100% local)
          </div>
          <input className="input" type="password" value={keyDraft} onChange={(e) => setKeyDraft(e.target.value)} placeholder="AIza..." />
          <div className="fj-grid2" style={{ marginTop: 8 }}>
            <input className="input" value={coachModelDraft} onChange={(e) => setCoachModelDraft(e.target.value)} placeholder="gemini-3.8-flash" style={{ fontSize: 12.5 }} />
            <input className="input" value={fastModelDraft} onChange={(e) => setFastModelDraft(e.target.value)} placeholder="gemini-3.5-flash-lite" style={{ fontSize: 12.5 }} />
          </div>
          <div style={{ marginTop: 8 }}>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                updateAiSettings({
                  geminiApiKey: keyDraft.trim(),
                  coachModel: coachModelDraft.trim() || 'gemini-3.8-flash',
                  fastModel: fastModelDraft.trim() || 'gemini-3.5-flash-lite',
                });
                setPanel('none');
              }}
            >
              Guardar clave IA
            </Button>
          </div>
        </div>
      )}

      {panel === 'memory' && (
        <div className="card" style={{ marginBottom: 8, maxHeight: 300, overflowY: 'auto', flexShrink: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Lo que el Coach sabe de mí (3 capas)</div>
          <div className="small dim" style={{ marginBottom: 8 }}>
            Pausa, edita o borra cualquier recuerdo. Los temporales caducan solos.
          </div>
          <input
            className="input"
            value={memContent}
            onChange={(e) => setMemContent(e.target.value)}
            placeholder='Ej: "No me gusta el atún" o "Esta semana solo tengo 35 min"'
            style={{ fontSize: 13 }}
          />
          <div className="fj-grid2" style={{ marginTop: 6 }}>
            <select className="input" value={memLayer} onChange={(e) => setMemLayer(e.target.value)} style={{ fontSize: 12.5 }}>
              <option value="semantic">Largo plazo</option>
              <option value="episodic_temp">Temporal</option>
            </select>
            <select className="input" value={memCat} onChange={(e) => setMemCat(e.target.value)} style={{ fontSize: 12.5 }}>
              <option value="preferencia_comida">Gusto comida</option>
              <option value="restriccion_comida">Evitar comida</option>
              <option value="lesion_molestia">Lesión</option>
              <option value="equipo_gym">Equipo / Gym</option>
              <option value="horario_rutina">Horario</option>
              <option value="viaje_evento">Viaje / Evento</option>
            </select>
          </div>
          {memLayer === 'episodic_temp' && (
            <div className="row between" style={{ marginTop: 6, fontSize: 12.5 }}>
              <span className="muted">Caduca en (días):</span>
              <input
                type="text"
                inputMode="numeric"
                className="input"
                value={memDaysStr}
                onChange={(e) => setMemDaysStr(e.target.value.replace(/[^0-9]/g, ''))}
                onBlur={() => {
                  const n = parseInt(memDaysStr, 10);
                  if (Number.isNaN(n) || n < 1) setMemDaysStr('7');
                  else if (n > 60) setMemDaysStr('60');
                }}
                style={{ width: 64, textAlign: 'center', padding: '5px 8px' }}
              />
            </div>
          )}
          <div style={{ marginTop: 8 }}>
            <Button
              size="sm"
              variant="primary"
              disabled={!memContent.trim()}
              onClick={() => {
                const days = Math.min(60, Math.max(1, parseInt(memDaysStr, 10) || 7));
                addMemory({
                  layer: memLayer,
                  category: memCat,
                  content: memContent.trim(),
                  expiresInDays: memLayer === 'episodic_temp' ? days : null,
                });
                setMemContent('');
              }}
            >
              Guardar recuerdo
            </Button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
            {memories.map((m) => (
              <div key={m.id} className="fj-item-row" style={{ opacity: m.active ? 1 : 0.5, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="small" style={{ color: 'var(--acc-ink)', fontWeight: 700 }}>
                    {m.layer === 'semantic' ? 'Largo plazo' : `Temporal hasta ${m.expiresAt ?? ''}`}
                  </div>
                  <div className="small" style={{ marginTop: 2 }}>{m.content}</div>
                </div>
                <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                  <button type="button" className="fj-pill" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => toggleMemoryActive(m.id)}>
                    {m.active ? 'Pausar' : 'Activar'}
                  </button>
                  <button type="button" onClick={() => deleteMemory(m.id)} style={{ padding: 4, color: 'var(--label-2)' }} aria-label="Borrar recuerdo">
                    <Icon name="trash" style={{ fontSize: 14 }} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="fj-chat-scroll" ref={scrollRef}>
        {chatMessages.map((msg) => (
          <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div className={`fj-bubble ${msg.role}`}>
              {msg.attachmentPreview && (
                <img src={msg.attachmentPreview} alt="Adjunto" style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 10, marginBottom: 6 }} />
              )}
              {msg.content.split('\n').map((line, i) => {
                const segs = line.split(/(\*\*[^*]+\*\*)/g);
                return (
                  <div key={i} style={{ minHeight: line ? undefined : 6 }}>
                    {segs.map((seg, j) =>
                      seg.startsWith('**') && seg.endsWith('**') ? (
                        <strong key={j}>{seg.slice(2, -2)}</strong>
                      ) : (
                        seg
                      )
                    )}
                  </div>
                );
              })}
            </div>

            {msg.previewCards && msg.previewCards.length > 0 && (
              <div style={{ width: '94%' }}>
                {msg.previewCards.map((card) => (
                  <CoachPreviewCard
                    key={card.id}
                    card={card}
                    onConfirm={() => confirmPreviewCard(msg.id, card.id)}
                    onReject={() => rejectPreviewCard(msg.id, card.id)}
                    onUndo={() => undoPreviewCard(msg.id, card.id)}
                  />
                ))}
              </div>
            )}
          </div>
        ))}

        {coachThinking && (
          <div className="fj-bubble assistant">Revisando tu memoria, rutinas de openGym y TDEE...</div>
        )}
      </div>

      <div className="fj-scroll-row" style={{ marginBottom: 6, flexShrink: 0 }}>
        {QUICK_PROMPTS.map((q, idx) => (
          <button
            key={idx}
            type="button"
            disabled={coachThinking}
            className="fj-pill"
            style={{ flexShrink: 0, fontSize: 11.5 }}
            onClick={() => void handleSend(q)}
          >
            {q.length > 42 ? `${q.slice(0, 42)}…` : q}
          </button>
        ))}
      </div>

      <div className="fj-composer">
        <button type="button" className="fj-icon-sq" disabled={coachThinking} onClick={handlePhoto} title="Foto del plato" aria-label="Foto del plato">
          <Icon name="plus" style={{ fontSize: 17 }} />
        </button>
        <button type="button" className={'fj-icon-sq' + (dictating ? ' recording' : '')} disabled={coachThinking} onClick={handleDictate} title="Dictar español Colombia" aria-label="Dictar">
          <Icon name="mic" style={{ fontSize: 17 }} />
        </button>
        <button type="button" className={'fj-icon-sq' + (recording ? ' recording' : '')} disabled={coachThinking} onClick={handleAudio} title="Grabar nota de audio directa a Gemini" aria-label="Nota de audio">
          <Icon name={recording ? 'stop' : 'sparkles'} style={{ fontSize: 17 }} />
        </button>
        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          placeholder="Escríbele a Aliado..."
        />
        <button type="button" className="fj-icon-sq primary" disabled={coachThinking || !input.trim()} onClick={() => void handleSend()} aria-label="Enviar">
          <Icon name="arrowUp" style={{ fontSize: 17 }} />
        </button>
      </div>
    </div>
  );
}

function CoachPreviewCard({ card, onConfirm, onReject, onUndo }) {
  const exercises =
    card.type === 'build_day_routine' && Array.isArray(card.payload?.exercises)
      ? card.payload.exercises
      : null;
  const builtRoutineId =
    card.type === 'build_day_routine' && typeof card.previousSnapshot?.createdRoutineId === 'string'
      ? card.previousSnapshot.createdRoutineId
      : null;

  return (
    <div className="fj-preview-card">
      <div className="row between" style={{ gap: 8 }}>
        <span className="small" style={{ color: 'var(--acc-ink)', fontWeight: 700, textTransform: 'uppercase' }}>
          {card.type === 'build_day_routine' ? 'Rutina de Hoy · Aliado' : 'Vista Previa · Forja'}
        </span>
        {card.status !== 'pending' && (
          <span className="tag" style={{ fontSize: 11 }}>
            {card.status === 'confirmed' ? 'Aplicado' : card.status === 'rejected' ? 'Descartado' : 'Revertido'}
          </span>
        )}
      </div>
      <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>{card.title}</div>
      <div className="small" style={{ color: 'var(--acc-ink)', marginTop: 2 }}>{card.summary}</div>

      {exercises && exercises.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
          {exercises.map((ex, i) => (
            <div
              key={`${ex.id}_${i}`}
              className="row"
              style={{
                gap: 8,
                padding: '6px 8px',
                borderRadius: 10,
                background: 'var(--surface-2)',
                alignItems: 'center',
              }}
            >
              {EXIDX[ex.id] && <Thumb ex={EXIDX[ex.id]} />}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="small" style={{ fontWeight: 600, lineHeight: 1.25 }}>
                  {ex.name}
                </div>
                <div className="small dim">
                  {ex.sec
                    ? `${Math.round(ex.sec / 60)} min`
                    : `${ex.sets}×${ex.reps ?? 12}${ex.weight ? ` · ${ex.weight} kg` : ''}`}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        card.diffLines.length > 0 && (
          <div className="small" style={{ marginTop: 8, padding: '8px 10px', borderRadius: 10, background: 'var(--surface-2)', lineHeight: 1.45 }}>
            {card.diffLines.map((line, i) => (
              <div key={i}>• {line}</div>
            ))}
          </div>
        )
      )}

      {card.rationale && <div className="small muted" style={{ marginTop: 6, lineHeight: 1.4 }}>{card.rationale}</div>}

      {card.guardrailNote && (
        <div
          className="small"
          style={{
            marginTop: 6,
            padding: '6px 8px',
            borderRadius: 8,
            background: 'color-mix(in srgb, var(--orange) 14%, transparent)',
            color: 'var(--orange)',
          }}
        >
          {card.guardrailNote}
        </div>
      )}

      {card.status === 'pending' && (
        <div className="fj-grid2" style={{ marginTop: 10 }}>
          <Button size="sm" variant="primary" icon="check" onClick={onConfirm}>
            {card.type === 'build_day_routine' ? 'Poner para hoy' : 'Confirmar'}
          </Button>
          <Button size="sm" onClick={onReject}>
            No ahora
          </Button>
        </div>
      )}

      {card.status === 'confirmed' && (
        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          {builtRoutineId ? (
            <Button size="sm" variant="primary" icon="play" onClick={() => startOrPreview([builtRoutineId])}>
              Empezar entreno
            </Button>
          ) : <span />}
          {card.previousSnapshot && (
            <Button size="sm" variant="ghost" icon="undo" onClick={onUndo}>
              Deshacer
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
