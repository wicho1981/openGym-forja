import type {
  CoachMessage,
  DetectedPattern,
  FoodItem,
  ForjaAiSettings,
  ForjaProfile,
  MealEntry,
  MealSlot,
  MemoryCategory,
  MemoryItem,
  MemoryLayer,
  PreviewCard,
  WeightSample,
} from './types.ts';
import {
  computeAdaptiveTdee,
  enforceNutritionGuardrails,
} from './nutritionEngine.ts';
import {
  groundParsedIngredients,
  parseMealTextOffline,
  type ParsedFoodIngredient,
} from './foodMatcher.ts';
import { formatMemoryContextForPrompt } from './memoryManager.ts';
import { generateGeminiContent, hasGeminiKey, parseLooseJson } from './geminiClient.ts';
import {
  buildTailoredDayRoutineOffline,
  getSmartFitExercisePoolSummary,
  groundCoachExerciseList,
} from './routineBuilder.ts';

export async function parseMealMultimodal(params: {
  settings: ForjaAiSettings;
  catalog: FoodItem[];
  slot: MealSlot;
  date: string;
  text?: string;
  image?: { base64: string; mimeType: string };
  audio?: { base64: string; mimeType: string };
}): Promise<{ entries: Omit<MealEntry, 'id' | 'createdAt'>[]; note: string }> {
  const { settings, catalog, slot, date, text, image, audio } = params;
  const time = new Date().toTimeString().slice(0, 5);

  if (text && !image && !audio && !hasGeminiKey(settings)) {
    const offline = parseMealTextOffline(text, catalog, slot, date, time);
    return {
      entries: offline,
      note:
        offline.length > 0
          ? 'Analizado offline contra la tabla colombiana TCAC / D1 / Ara. Ajusta gramos si lo necesitas.'
          : 'No reconocí ingredientes exactos offline. Prueba buscar en TCAC Local o pega tu Gemini API Key.',
    };
  }

  if (!hasGeminiKey(settings)) {
    throw new Error(
      'Para analizar fotos o notas de audio, pega tu Gemini API Key gratuita en Coach → Ajustes IA.'
    );
  }

  const systemInstruction = `Eres el analizador nutricional de openGym Forja para Colombia.
Extrae los ingredientes individuales visibles en la foto o mencionados en texto/audio y estima sus gramos reales en porciones colombianas.
Responde ÚNICAMENTE con JSON válido:
{
  "ingredients": [
    {
      "name": "nombre simple en español colombiano (ej: pechuga de pollo a la plancha, arroz blanco cocido, arepa de maiz, lentejas, aguacate)",
      "grams": 180,
      "portionLabel": "1 filete grande",
      "fallbackKcal": 297,
      "fallbackProteinG": 55,
      "fallbackCarbsG": 0,
      "fallbackFatG": 6.5
    }
  ],
  "note": "breve nota útil en español (máx 1 frase)"
}`;

  const res = await generateGeminiContent(settings, {
    systemInstruction,
    userText:
      text?.trim() ||
      (image
        ? 'Analiza este plato colombiano e identifica cada ingrediente con sus gramos estimados.'
        : 'Escucha esta nota de voz sobre comida y extrae ingredientes y gramos.'),
    image,
    audio,
    expectJson: true,
    tier: image || audio ? 'coach' : 'fast',
  });

  const parsed = parseLooseJson<{
    ingredients?: ParsedFoodIngredient[];
    note?: string;
  }>(res.text);

  const source: MealEntry['source'] = image ? 'ai_photo' : audio ? 'ai_voice' : 'ai_text';
  const grounded = groundParsedIngredients({
    ingredients: parsed.ingredients ?? [],
    catalog,
    slot,
    date,
    time,
    source,
  });

  return {
    entries: grounded,
    note:
      parsed.note ??
      `Analizado con ${res.modelUsed} y verificado contra la tabla colombiana TCAC.`,
  };
}

interface RawCoachJson {
  reply: string;
  proposals?: Array<{
    type: PreviewCard['type'];
    title: string;
    summary: string;
    diffLines?: string[];
    rationale?: string;
    payload?: Record<string, unknown>;
  }>;
}

export async function runForjaCoachTurn(params: {
  settings: ForjaAiSettings;
  profile: ForjaProfile;
  meals: MealEntry[];
  weights: WeightSample[];
  memories: MemoryItem[];
  patterns: DetectedPattern[];
  recentWorkoutsSummary: string;
  routinesSummary: string;
  history: CoachMessage[];
  userText: string;
  image?: { base64: string; mimeType: string };
  audio?: { base64: string; mimeType: string };
  isWeeklyReview?: boolean;
}): Promise<{ reply: string; previewCards: PreviewCard[] }> {
  const {
    settings,
    profile,
    meals,
    weights,
    memories,
    patterns,
    recentWorkoutsSummary,
    routinesSummary,
    history,
    userText,
    image,
    audio,
    isWeeklyReview,
  } = params;

  const today = new Date().toISOString().slice(0, 10);
  const todayMeals = meals.filter((m) => m.date === today);
  const todayKcal = Math.round(todayMeals.reduce((a, m) => a + m.kcal, 0));
  const todayProt = Math.round(todayMeals.reduce((a, m) => a + m.proteinG, 0));
  const adaptive = computeAdaptiveTdee({ profile, weights, meals, referenceDate: today });

  const wantsRoutine =
    !isWeeklyReview &&
    /rutina|entreno|entrenar|sesi[oó]n|hoy|min|pierna|pecho|espalda|hombro|brazo|cardio|suave|energ[ií]a|molest|duele|rodilla|full/.test(
      userText.toLowerCase()
    );

  if (!hasGeminiKey(settings)) {
    const cards: PreviewCard[] = [];
    if (isWeeklyReview && adaptive.weeklyDeltaKcal !== 0) {
      const safe = enforceNutritionGuardrails(profile, adaptive.suggestedTargetKcal);
      cards.push({
        id: `card_${Date.now()}`,
        type: 'update_nutrition_targets',
        title: 'Ajuste semanal por TDEE adaptativo',
        summary: `${profile.targetKcal} → ${safe.safeKcal} kcal/día`,
        diffLines: [
          `Calorías: ${profile.targetKcal} → ${safe.safeKcal} kcal`,
          `TDEE estimado: ${profile.currentTdeeKcal} → ${adaptive.suggestedTdeeKcal} kcal`,
        ],
        rationale: adaptive.explanation,
        guardrailNote: safe.warning,
        payload: { targetKcal: safe.safeKcal, tdeeKcal: adaptive.suggestedTdeeKcal },
        status: 'pending',
      });
    }

    if (wantsRoutine) {
      const built = buildTailoredDayRoutineOffline({
        profile,
        memories,
        recentWorkoutsSummary,
        userText,
      });
      cards.push({
        id: `card_${Date.now()}_rt`,
        type: 'build_day_routine',
        title: built.routineName,
        summary: `${built.exercises.length} ejercicios reales · ~${built.estimatedMinutes} min`,
        diffLines: built.exercises.map((e) =>
          e.sec
            ? `${e.name} · ${Math.round(e.sec / 60)} min`
            : `${e.name} · ${e.sets}×${e.reps}${e.weight ? ` (${e.weight} kg)` : ''}`
        ),
        rationale: built.rationale,
        guardrailNote: built.guardrailNote,
        payload: {
          routineName: built.routineName,
          emoji: built.emoji,
          exercises: built.exercises,
        },
        status: 'pending',
      });

      return {
        reply:
          `Te armé **${built.routineName}** con base en lo que sé de ti y tus máquinas de **${profile.gymName || 'SmartFit'}**.\n\n` +
          `Revisa la tarjeta abajo: si te gusta, toca **"Poner para hoy"** o **"Empezar ahora"** y openGym te guía con las animaciones reales.`,
        previewCards: cards,
      };
    }

    return {
      reply:
        `Estoy en **modo local sin Gemini API Key**.\n\n` +
        `• Hoy llevas **${todayKcal} / ${profile.targetKcal} kcal** y **${todayProt} / ${profile.targetProteinG} g proteína**.\n` +
        `• **TDEE Adaptativo:** ${adaptive.explanation}\n` +
        `• También puedo armarte tu **rutina del día** al instante si me dices cuánto tiempo tienes o qué zona quieres cuidar.\n\n` +
        `Pega tu **Gemini API Key gratuita** arriba en el ícono de llave para conversar por voz o foto.`,
      previewCards: cards,
    };
  }

  const memoryBlock = formatMemoryContextForPrompt(memories, patterns);
  const exercisePool = getSmartFitExercisePoolSummary();

  const systemInstruction = `Eres **Coach Aliado** dentro de openGym Forja: asistente personal de gimnasio y nutrición deportiva colombiana, empático, directo, científico y cero regaños.

PERFIL DEL ATLETA:
- Nombre: ${profile.name}, ${profile.age} años, ${profile.heightCm} cm
- Peso actual: ${profile.currentWeightKg} kg (inicio ${profile.startWeightKg} kg → meta ${profile.goalWeightKg} kg)
- Gimnasio: ${profile.gymName} (${profile.trainingDaysPerWeek} días/sem)
- Meta diaria: ${profile.targetKcal} kcal | Proteína ${profile.targetProteinG}g (peso ref magro ${profile.referenceWeightKg} kg) | Carbos ${profile.targetCarbsG}g | Grasas ${profile.targetFatG}g
- Hoy consumido: ${todayKcal} kcal y ${todayProt} g proteína
- Estado TDEE adaptativo: ${adaptive.explanation}

ENTRENAMIENTO REAL EN OPENGYM:
- Rutinas activas: ${routinesSummary}
- Últimos entrenamientos: ${recentWorkoutsSummary}

MEMORIA DE 3 CAPAS (úsalas SIEMPRE para adaptar la rutina y comida):
${memoryBlock}

CATÁLOGO VERIFICADO DE EJERCICIOS OPENGYM (tienen animación MP4 real):
${exercisePool}

REGLAS CLAVE:
1. Cuando el usuario pida rutina del día, diga cuánto tiempo tiene, o reporte una molestia/energía, propón SIEMPRE una tarjeta "build_day_routine" usando ÚNICAMENTE IDs del catálogo verificado de arriba.
2. Seguridad articular para principiantes / peso alto: prioriza máquinas guiadas y poleas de SmartFit y cardio bajo impacto; si reporta molestia, guarda además una memoria temporal ("save_memory" con layer "episodic_temp") Y excluye ejercicios que carguen esa articulación.
3. Contexto Colombia: recomienda alimentos reales y asequibles (D1, Ara, plaza).
4. NUNCA bajes calorías de golpe (>300 kcal/sem) ni propongas dietas extremas.
5. Responde SIEMPRE en JSON válido con este formato exacto:
{
  "reply": "Tu respuesta clara en español colombiano con **negritas** y viñetas breves.",
  "proposals": [
    {
      "type": "build_day_routine" | "save_memory" | "update_nutrition_targets" | "load_smartfit_routines",
      "title": "Título breve de la tarjeta de vista previa",
      "summary": "Resumen en 1 línea",
      "diffLines": ["Cambio 1", "Cambio 2"],
      "rationale": "Por qué beneficia al usuario",
      "payload": {}
    }
  ]
}
Para "build_day_routine" usa payload: {"routineName": "Hoy · Espalda y Core (35m)", "emoji": "machine", "exercises": [{"id": "0198", "sets": 3, "reps": 12, "weight": 30}, {"id": "0798", "sets": 1, "sec": 600, "weight": 0}]}.
Para "save_memory" usa payload: {"layer": "semantic"|"episodic_temp", "category": "preferencia_comida"|"restriccion_comida"|"lesion_molestia"|"equipo_gym"|"horario_rutina"|"viaje_evento", "content": "texto", "expiresInDays": 7}.
Para "update_nutrition_targets" usa payload: {"targetKcal": 2300, "tdeeKcal": 3100}.
Para "load_smartfit_routines" usa payload: {}.
Si no hace falta cambiar nada, deja "proposals": [].`;

  const res = await generateGeminiContent(settings, {
    systemInstruction,
    userText: isWeeklyReview
      ? `Haz mi Revisión Semanal completa de nutrición (TDEE adaptativo, proteína, saciedad) y entrenamiento en ${profile.gymName}. Propón cambios solo si los datos lo justifican.`
      : userText,
    history: history.slice(-8).map((m) => ({ role: m.role, text: m.content })),
    image,
    audio,
    expectJson: true,
    tier: 'coach',
  });

  try {
    const parsed = parseLooseJson<RawCoachJson>(res.text);
    const cards: PreviewCard[] = [];

    for (let idx = 0; idx < (parsed.proposals ?? []).length; idx++) {
      const p = parsed.proposals![idx]!;
      const payload = { ...(p.payload ?? {}) };
      let guardrailNote: string | undefined;

      if (p.type === 'build_day_routine') {
        const rawExercises = Array.isArray(payload.exercises)
          ? (payload.exercises as Array<{ id?: string; sets?: number; reps?: number; sec?: number; weight?: number; reason?: string }>)
          : [];
        const grounded = groundCoachExerciseList(rawExercises);
        const finalExercises =
          grounded.length >= 2
            ? grounded
            : buildTailoredDayRoutineOffline({
                profile,
                memories,
                recentWorkoutsSummary,
                userText,
              }).exercises;
        payload.exercises = finalExercises;
        payload.routineName = String(payload.routineName || p.title || 'Hoy · Rutina Aliado');
        payload.emoji = String(payload.emoji || 'machine');
      }

      if (p.type === 'update_nutrition_targets' && typeof payload.targetKcal === 'number') {
        const check = enforceNutritionGuardrails(profile, payload.targetKcal);
        payload.targetKcal = check.safeKcal;
        guardrailNote = check.warning;
      }

      if (p.type === 'save_memory') {
        const validLayers: MemoryLayer[] = ['semantic', 'episodic_temp'];
        const validCats: MemoryCategory[] = [
          'preferencia_comida',
          'restriccion_comida',
          'lesion_molestia',
          'equipo_gym',
          'horario_rutina',
          'viaje_evento',
        ];
        if (!validLayers.includes(payload.layer as MemoryLayer)) payload.layer = 'episodic_temp';
        if (!validCats.includes(payload.category as MemoryCategory)) {
          payload.category = 'horario_rutina';
        }
      }

      cards.push({
        id: `card_${Date.now()}_${idx}`,
        type: p.type,
        title: p.title,
        summary: p.summary,
        diffLines: p.diffLines ?? [],
        rationale: p.rationale ?? '',
        guardrailNote,
        payload,
        status: 'pending',
      });
    }

    return {
      reply: parsed.reply || res.text,
      previewCards: cards,
    };
  } catch {
    return { reply: res.text, previewCards: [] };
  }
}
