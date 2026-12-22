import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore.js';
import { useUI } from '../store/useUI.js';
import Icon from '../components/Icon.jsx';
import { Button } from '../components/ui.jsx';
import { getOpenGymWeights, useForjaStore } from './useForjaStore.ts';
import {
  connectAllAndroidSensors,
  openSensorSettings,
  readLiveSensors,
  refreshAndroidSensors,
} from './sensorEngine.ts';
import { hasGeminiKey } from './geminiClient.ts';
import { openForjaSetupSheet } from './ForjaSetupSheet.jsx';
import './forja.css';

export default function ForjaBrainView() {
  const nav = useNavigate();
  const profile = useForjaStore((s) => s.profile);
  const aiSettings = useForjaStore((s) => s.aiSettings);
  const memories = useForjaStore((s) => s.memories);
  const manualCheckin = useForjaStore((s) => s.manualCheckin);
  const hydrateNative = useForjaStore((s) => s.hydrateNative);
  const updateAiSettings = useForjaStore((s) => s.updateAiSettings);
  const addMemory = useForjaStore((s) => s.addMemory);
  const toggleMemoryActive = useForjaStore((s) => s.toggleMemoryActive);
  const deleteMemory = useForjaStore((s) => s.deleteMemory);

  const ogWorkouts = useStore((s) => s.S.workouts || []);
  const ogWeights = useStore((s) => s.S.bodyweight || []);

  const [sensors, setSensors] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const [keyDraft, setKeyDraft] = useState(aiSettings.geminiApiKey);
  const [memContent, setMemContent] = useState('');
  const [memLayer, setMemLayer] = useState('semantic');
  const [memCat, setMemCat] = useState('lesion_molestia');
  const [memDaysStr, setMemDaysStr] = useState('7');

  const refreshSensorsState = async () => {
    const snap = await readLiveSensors({
      fallbackWeightKg: profile.currentWeightKg,
      weights: getOpenGymWeights(profile.currentWeightKg),
      manualCheckin,
    });
    setSensors(snap);
  };

  useEffect(() => {
    void hydrateNative();
    void refreshSensorsState();
  }, [hydrateNative, ogWeights.length, manualCheckin]);

  const handleConnectHealth = async () => {
    setSyncing(true);
    try {
      const res = await connectAllAndroidSensors();
      useUI.getState().toast(res.message);
      await refreshSensorsState();
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await refreshAndroidSensors();
      await refreshSensorsState();
      useUI.getState().toast('Sensores actualizados');
    } finally {
      setSyncing(false);
    }
  };

  const connectedAi = hasGeminiKey(aiSettings);
  const hc = sensors?.healthConnect;

  return (
    <div className="fj-v3-page">
      <div className="hdr" style={{ marginBottom: 12 }}>
        <div>
          <h1 style={{ fontSize: 23 }}>Mi Cerebro</h1>
          <div className="sub">Sensores, estadísticas y lo que Aliado sabe de ti</div>
        </div>
        <Button size="sm" variant="tinted" onClick={openForjaSetupSheet}>
          Perfil
        </Button>
      </div>

      {/* 1. Android Health Connect Sensors */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            Báscula · Reloj · Celular (Health Connect)
          </div>
          <span className="tag" style={{ fontSize: 11 }}>
            {hc?.readWeight || hc?.readVitals ? 'Conectado' : hc?.available ? 'Disponible' : 'Manual'}
          </span>
        </div>
        <div className="small muted" style={{ lineHeight: 1.4, marginBottom: 10 }}>
          Lee automáticamente tu peso y grasa (báscula), sueño/FC/HRV (reloj inteligente) y pasos (celular) para decidir tu rutina de cada día.
        </div>

        <div className="fj-grid2">
          <Button
            size="sm"
            variant="primary"
            disabled={syncing}
            onClick={hc?.readWeight || hc?.readVitals ? handleSyncNow : handleConnectHealth}
          >
            {syncing
              ? 'Sincronizando...'
              : hc?.readWeight || hc?.readVitals
                ? 'Sincronizar ahora'
                : 'Conectar sensores'}
          </Button>
          <Button size="sm" onClick={() => void openSensorSettings()}>
            Ajustes Health Connect
          </Button>
        </div>
      </div>

      {/* 2. Clean Stats Summary + Optional Nutrition access */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 8 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Tus estadísticas clave</div>
          <span className="small dim">{ogWorkouts.length} sesiones totales</span>
        </div>
        <div className="fj-grid3">
          <div style={{ padding: '10px 8px', borderRadius: 12, background: 'var(--surface-2)', textAlign: 'center' }}>
            <div className="small dim">Peso actual</div>
            <div style={{ fontWeight: 700, fontSize: 17, marginTop: 2 }}>
              {(sensors?.weightKg ?? profile.currentWeightKg).toFixed(1)} kg
            </div>
          </div>
          <div style={{ padding: '10px 8px', borderRadius: 12, background: 'var(--surface-2)', textAlign: 'center' }}>
            <div className="small dim">Meta</div>
            <div style={{ fontWeight: 700, fontSize: 17, marginTop: 2 }}>
              {profile.goalWeightKg} kg
            </div>
          </div>
          <div style={{ padding: '10px 8px', borderRadius: 12, background: 'var(--surface-2)', textAlign: 'center' }}>
            <div className="small dim">Calorías est.</div>
            <div style={{ fontWeight: 700, fontSize: 17, marginTop: 2 }}>
              {profile.targetKcal}
            </div>
          </div>
        </div>
        <div className="fj-grid2" style={{ marginTop: 10 }}>
          <Button size="sm" icon="flame" onClick={() => nav('/nutrition')}>
            Nutrición y Menú D1/Ara
          </Button>
          <Button size="sm" icon="sparkles" onClick={() => nav('/forja-coach')}>
            Abrir Chat Aliado
          </Button>
        </div>
      </div>

      {/* 3. Gemini API Key */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Cerebro IA (Gemini API Key gratis)</div>
          <span className="tag" style={{ fontSize: 11, color: connectedAi ? 'var(--green)' : 'var(--orange)' }}>
            {connectedAi ? aiSettings.coachModel : 'Pendiente'}
          </span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <input
            className="input"
            type="password"
            value={keyDraft}
            onChange={(e) => setKeyDraft(e.target.value)}
            placeholder="AIza..."
            style={{ flex: 1, minWidth: 0 }}
          />
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              updateAiSettings({
                geminiApiKey: keyDraft.trim(),
                coachModel: 'gemini-3.8-flash',
                fastModel: 'gemini-3.5-flash-lite',
              });
              useUI.getState().toast('Clave Gemini guardada (gemini-3.8-flash)');
            }}
          >
            Guardar
          </Button>
        </div>
      </div>

      {/* 4. Transparent 3-Layer Memory */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Lo que tu Agente sabe de ti</div>
        <div className="small dim" style={{ marginBottom: 8 }}>
          Agrega gustos, horarios o molestias (las temporales caducan solas).
        </div>
        <input
          className="input"
          value={memContent}
          onChange={(e) => setMemContent(e.target.value)}
          placeholder='Ej: "Me molesta la rodilla derecha" o "Solo tengo 35 min"'
          style={{ fontSize: 13 }}
        />
        <div className="fj-grid2" style={{ marginTop: 6 }}>
          <select className="input" value={memLayer} onChange={(e) => setMemLayer(e.target.value)} style={{ fontSize: 12.5 }}>
            <option value="semantic">Largo plazo</option>
            <option value="episodic_temp">Temporal</option>
          </select>
          <select className="input" value={memCat} onChange={(e) => setMemCat(e.target.value)} style={{ fontSize: 12.5 }}>
            <option value="lesion_molestia">Lesión / Molestia</option>
            <option value="preferencia_comida">Gusto comida</option>
            <option value="restriccion_comida">Evitar comida</option>
            <option value="equipo_gym">Equipo / Gym</option>
            <option value="horario_rutina">Horario</option>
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

      {/* Discrete link to classic openGym catalogue if ever desired */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 6 }}>
        <Button size="sm" variant="ghost" className="dim" onClick={() => nav('/library')}>
          Explorar catálogo openGym (5.632 ejercicios)
        </Button>
      </div>
    </div>
  );
}
