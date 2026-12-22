import { useMemo, useState } from 'react';
import { useForjaStore } from './useForjaStore.ts';
import { calculateMacroTargets } from './nutritionEngine.ts';
import { ForjaCalorieRing, ForjaNumberStepper } from './ForjaWidgets.jsx';
import { useUI } from '../store/useUI.js';
import { Button } from '../components/ui.jsx';
import './forja.css';

const CARE_ZONES = ['Ninguna', 'Rodillas', 'Espalda baja', 'Hombros', 'Tobillos', 'Muñecas'];
const COLOMBIAN_FAVES = [
  'Pechuga',
  'Huevos',
  'Arepa',
  'Arroz',
  'Lentejas',
  'Fríjoles',
  'Aguacate',
  'Yogur Griego D1',
  'Queso campesino',
  'Tilapia',
];

function ForjaSetupContent({ close }) {
  const profile = useForjaStore((s) => s.profile);
  const aiSettings = useForjaStore((s) => s.aiSettings);
  const saveProfileSetup = useForjaStore((s) => s.saveProfileSetup);

  const [name, setName] = useState(profile.name === 'Atleta' ? '' : profile.name);
  const [sex, setSex] = useState(profile.sex);
  const [ageStr, setAgeStr] = useState(String(profile.age));
  const [heightStr, setHeightStr] = useState(String(profile.heightCm));
  const [weightStr, setWeightStr] = useState(String(profile.currentWeightKg));
  const [goalWeightStr, setGoalWeightStr] = useState(String(profile.goalWeightKg));
  const [goal, setGoal] = useState(profile.goal);
  const [daysPerWeek, setDaysPerWeek] = useState(profile.trainingDaysPerWeek || 3);
  const [gymName, setGymName] = useState(profile.gymName || 'SmartFit');
  const [careZones, setCareZones] = useState(['Rodillas']);
  const [faves, setFaves] = useState(['Pechuga', 'Huevos', 'Arepa', 'Arroz', 'Lentejas', 'Yogur Griego D1']);
  const [geminiKey, setGeminiKey] = useState(aiSettings.geminiApiKey);
  const [loadSmartFit, setLoadSmartFit] = useState(true);

  const parsedAge = Math.min(90, Math.max(15, parseInt(ageStr, 10) || 30));
  const parsedHeight = Math.min(230, Math.max(120, parseInt(heightStr, 10) || 175));
  const parsedWeight = Math.min(300, Math.max(35, parseFloat(weightStr) || 100));
  const parsedGoalWeight = Math.min(250, Math.max(35, parseFloat(goalWeightStr) || 85));

  const preview = useMemo(
    () =>
      calculateMacroTargets({
        weightKg: parsedWeight,
        heightCm: parsedHeight,
        age: parsedAge,
        sex,
        goal,
        weeklyRatePct: goal === 'lose' ? -0.65 : goal === 'gain' ? 0.25 : 0,
        avgDailySteps: 4500,
        trainingDaysPerWeek: daysPerWeek,
      }),
    [parsedWeight, parsedHeight, parsedAge, sex, goal, daysPerWeek]
  );

  const toggleZone = (z) => {
    if (z === 'Ninguna') {
      setCareZones(['Ninguna']);
      return;
    }
    setCareZones((prev) => {
      const clean = prev.filter((x) => x !== 'Ninguna');
      if (clean.includes(z)) {
        const next = clean.filter((x) => x !== z);
        return next.length ? next : ['Ninguna'];
      }
      return [...clean, z];
    });
  };

  const toggleFood = (f) => {
    setFaves((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  const handleConfirm = () => {
    const activeZones = careZones.filter((z) => z !== 'Ninguna');
    saveProfileSetup({
      name: name.trim() || 'Atleta',
      age: parsedAge,
      sex,
      heightCm: parsedHeight,
      weightKg: parsedWeight,
      goalWeightKg: parsedGoalWeight,
      goal,
      trainingDaysPerWeek: daysPerWeek,
      gymName: gymName.trim() || 'SmartFit',
      careZonesNote: activeZones.length ? `Cuidar articulaciones: ${activeZones.join(', ')}` : '',
      foodLikesNote: faves.join(', '),
      geminiApiKey: geminiKey.trim(),
      installSmartFitRoutines: loadSmartFit,
    });
    close();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 16 }}>
      <div>
        <h3 style={{ margin: 0 }}>Calibrar Plan Forja</h3>
        <div className="small muted" style={{ marginTop: 4 }}>
          Borra o escribe cualquier número libremente, o ajusta con − / +.
        </div>
      </div>

      <div
        className="row"
        style={{
          gap: 14,
          padding: 12,
          borderRadius: 16,
          background: 'var(--surface-2)',
          alignItems: 'center',
        }}
      >
        <ForjaCalorieRing
          consumed={preview.targetKcal}
          target={preview.estimatedTdeeKcal}
          centerValue={preview.targetKcal}
          label="Meta diaria"
          bottomText={`TDEE ${preview.estimatedTdeeKcal}`}
          size={112}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 13.5 }}>
            {preview.targetKcal} kcal/día · {preview.proteinG}g Proteína
          </div>
          <div className="small muted" style={{ marginTop: 4 }}>
            Carbos {preview.carbsG}g · Grasas {preview.fatG}g · Fibra {preview.fiberG}g
          </div>
          <div className="small dim" style={{ marginTop: 5, lineHeight: 1.35 }}>
            Peso ref. proteína: {preview.referenceWeightKg} kg (sostenible y seguro).
          </div>
        </div>
      </div>

      <input className="input" placeholder="Tu nombre (ej: Luis)" value={name} onChange={(e) => setName(e.target.value)} />

      <div className="fj-grid3">
        {[
          ['male', 'Hombre'],
          ['female', 'Mujer'],
          ['other', 'Otro'],
        ].map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            className={'fj-pill' + (sex === id ? ' on' : '')}
            style={{ justifyContent: 'center', padding: '9px 6px' }}
            onClick={() => setSex(id)}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="fj-grid2">
        <ForjaNumberStepper label="Edad" unit="años" value={ageStr} onChange={setAgeStr} min={15} max={90} placeholder="35" />
        <ForjaNumberStepper label="Estatura" unit="cm" value={heightStr} onChange={setHeightStr} min={120} max={230} placeholder="178" />
      </div>

      <div className="fj-grid2">
        <ForjaNumberStepper label="Peso actual" unit="kg" value={weightStr} onChange={setWeightStr} step={0.5} min={35} max={300} allowDecimal placeholder="150" />
        <ForjaNumberStepper label="Peso meta" unit="kg" value={goalWeightStr} onChange={setGoalWeightStr} step={1} min={35} max={250} allowDecimal placeholder="95" />
      </div>

      <div>
        <div className="small muted" style={{ marginBottom: 6, fontWeight: 600 }}>Objetivo</div>
        <div className="fj-grid2">
          {[
            ['lose', 'Bajar grasa'],
            ['recomp', 'Recomposición'],
            ['maintain', 'Mantener'],
            ['gain', 'Ganar músculo'],
          ].map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              className={'fj-pill' + (goal === id ? ' on' : '')}
              style={{ justifyContent: 'center', padding: '9px 8px' }}
              onClick={() => setGoal(id)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="fj-grid2">
        <div>
          <div className="small muted" style={{ marginBottom: 5, fontWeight: 600 }}>Gimnasio</div>
          <input className="input" value={gymName} onChange={(e) => setGymName(e.target.value)} placeholder="SmartFit" />
        </div>
        <div>
          <div className="small muted" style={{ marginBottom: 5, fontWeight: 600 }}>Días/semana</div>
          <div className="fj-grid4">
            {[2, 3, 4, 5].map((d) => (
              <button
                key={d}
                type="button"
                className={'fj-pill' + (daysPerWeek === d ? ' on' : '')}
                style={{ justifyContent: 'center', padding: '10px 0' }}
                onClick={() => setDaysPerWeek(d)}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <div className="small muted" style={{ marginBottom: 6, fontWeight: 600 }}>Articulaciones a cuidar</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {CARE_ZONES.map((z) => (
            <button key={z} type="button" className={'fj-pill' + (careZones.includes(z) ? ' on' : '')} onClick={() => toggleZone(z)}>
              {careZones.includes(z) ? '✓ ' : ''}
              {z}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="small muted" style={{ marginBottom: 6, fontWeight: 600 }}>Comidas colombianas favoritas</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {COLOMBIAN_FAVES.map((f) => (
            <button key={f} type="button" className={'fj-pill' + (faves.includes(f) ? ' on' : '')} onClick={() => toggleFood(f)}>
              {faves.includes(f) ? '✓ ' : '+ '}
              {f}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="small muted" style={{ marginBottom: 5, fontWeight: 600 }}>
          Gemini API Key gratuita (opcional, puedes ponerla después)
        </div>
        <input className="input" type="password" value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} placeholder="AIza..." />
      </div>

      <label
        className="row between"
        style={{
          padding: '10px 12px',
          borderRadius: 12,
          background: 'var(--surface-2)',
          fontSize: 13,
        }}
      >
        <span>Cargar rutina SmartFit (3 días con animaciones MP4)</span>
        <input
          type="checkbox"
          checked={loadSmartFit}
          onChange={(e) => setLoadSmartFit(e.target.checked)}
          style={{ width: 18, height: 18, accentColor: 'var(--acc)' }}
        />
      </label>

      <Button variant="primary" icon="check" onClick={handleConfirm}>
        Confirmar y activar Plan Forja
      </Button>
    </div>
  );
}

export function openForjaSetupSheet() {
  useUI.getState().openSheet((close) => <ForjaSetupContent close={close} />);
}
