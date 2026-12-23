export interface SciencePillar {
  id: string;
  badge: string;
  title: string;
  summary: string;
  rule: string;
}

export interface ExerciseFormGuide {
  setup: string;
  execution: string;
  breathing: string;
  feelRight: string;
  watchOut: string;
}

export interface MedicalConditionCard {
  id: string;
  emoji: string;
  title: string;
  priority: string;
  action: string;
}

/**
 * Cristian's real clinical conditions integrated safely into daily training & nutrition.
 */
export const CRISTIAN_MEDICAL_PROTOCOL: MedicalConditionCard[] = [
  {
    id: 'apnea',
    emoji: '😴',
    title: 'Apnea del sueño + Fatiga crónica',
    priority: 'Prioridad #1',
    action:
      'Tu cansancio NO es pereza: son microdespertares sin oxígeno. Si aún no usas CPAP, pide polisomnografía en tu EPS cuanto antes. Duerme de lado, cena 2h antes de acostarte y los días agotados usa modo Suave (20 min) sin culpa.',
  },
  {
    id: 'hipertension',
    emoji: '❤️',
    title: 'Hipertensión arterial',
    priority: 'Seguridad gym',
    action:
      'NUNCA aguantes la respiración al hacer fuerza (cero maniobra de Valsalva). Exhala por la boca al empujar/jalar e inhala al bajar. Descansa 90 seg entre series, modera sal/salsas y frena de inmediato si sientes mareo u opresión.',
  },
  {
    id: 'prediabetes',
    emoji: '🩸',
    title: 'Prediabetes (Sensibilidad a la insulina)',
    priority: 'Hack diario',
    action:
      'Camina suave 10 min justo después de almorzar y cenar (activa GLUT4 y recorta el pico de glucosa 22–50%). Come en orden: 1) pepino/verduras, 2) proteína, 3) papa criolla/arepa/puré.',
  },
  {
    id: 'higado_graso',
    emoji: '🫀',
    title: 'Hígado graso (MASLD)',
    priority: 'Nutrición clave',
    action:
      'Cero gaseosas azucaradas, jugos de caja/colados con azúcar ni alcohol (la fructosa líquida va directo al hígado). Tu entrenamiento de máquinas 5 días/sem vacía grasa del hígado desde las primeras semanas.',
  },
];

/**
 * Sports physics, biomechanics & body recomposition cues integrated directly
 * into Cristian's guided-machine SmartFit program.
 */
export const CRISTIAN_SCIENCE_PILLARS: SciencePillar[] = [
  {
    id: 'machines_physics',
    badge: 'Biomecánica',
    title: 'Por qué 100% Máquinas Guiadas',
    summary:
      'La ciencia (metaanálisis Haugen 2023, 1.016 personas) demuestra que las máquinas guiadas crean igual músculo que el peso libre, pero con máxima estabilidad externa y cero desgaste innecesario en espalda baja o equilibrio.',
    rule: 'Regla: cero mancuernas inestables, cero suelo. Toda tu energía va directo al músculo objetivo.',
  },
  {
    id: 'knee_forces',
    badge: 'Física articular',
    title: 'Escudo de Rodillas (150 kg)',
    summary:
      'Correr mete ~5.2× tu peso corporal en la rótula (~780 kg). Caminar o bici fija meten <1× (~135 kg). Curl Femoral primero lubrica la articulación y Abducción de Cadera fortalece el glúteo medio para estabilizar la rótula.',
    rule: 'Regla: pies altos en Prensa 45°, cero saltos, baja lento y sin dolor punzante.',
  },
  {
    id: 'mechanical_tension',
    badge: 'Hipertrofia',
    title: 'Tensión Mecánica (Tempo 2-1-3 y RIR 1–2)',
    summary:
      'El músculo crece por tensión mecánica (vía mTORC1), no por rebotar placas. Bajar en 2–3 segundos y parar 1–2 reps antes del fallo (RIR 1–2) maximiza crecimiento con mínima fatiga articular y presión arterial segura.',
    rule: 'Regla: cuando hagas 3×12 limpio y lo sientas "Suave/Justo", subimos +1 placa la próxima semana.',
  },
  {
    id: 'recomp_sleep',
    badge: 'Recomposición',
    title: 'Bajar Grasa + Crear Músculo + Sueño',
    summary:
      'A los 25 años con 180 g de proteína diaria y 5 días de fuerza, tu cuerpo financia músculo nuevo usando reservas de grasa. Tratar tu apnea del sueño dispara la pérdida de grasa y protege tu masa muscular.',
    rule: 'Regla: 2.550 kcal · 180 g proteína · caminata de 10 min post-comida · respira continuo.',
  },
];

/**
 * Step-by-step execution, anti-hypertension breathing, and self-check cues
 * for every guided SmartFit machine & low-impact cardio exercise in Cristian's plan.
 */
export const EXERCISE_FORM_GUIDES: Record<string, ExerciseFormGuide> = {
  '0577': {
    setup: 'Ajusta el asiento para que las manijas queden a la altura media de tu pecho (no en los hombros). Pega espalda alta y cabeza al respaldo; pies firmes en el piso.',
    execution: 'Empuja hacia adelante sin bloquear los codos del todo, sostén 1 seg y regresa despacio contando 3 segundos hasta que las placas casi se toquen.',
    breathing: 'Exhala por la boca al empujar · Inhala suave al regresar. NUNCA aguantes el aire (cuida tu presión).',
    feelRight: 'Sientes tensión pareja en el centro del pecho y parte trasera de los brazos (tríceps), con hombros relajados abajo.',
    watchOut: 'Si sientes pinchazo delante del hombro o se te suben los hombros hacia las orejas, baja el asiento 1 punto y baja los codos a 45°.',
  },
  '0596': {
    setup: 'Asiento de modo que tus manos queden alineadas con la mitad del pecho. Espalda bien pegada al respaldo.',
    execution: 'Mantén los codos semiflexionados fijos (como si abrazaras un árbol). Junta las manos al frente 1 seg y abre lento en 3 seg hasta sentir un estiramiento cómodo.',
    breathing: 'Exhala al cerrar los brazos · Inhala lento al abrir. Respiración continua.',
    feelRight: 'Sensación clara de "apretón" y estiramiento en el pecho sin que trabajen los bíceps ni la espalda baja.',
    watchOut: 'No dejes que los brazos se vayan demasiado atrás del torso ni despegues la espalda del pad.',
  },
  '0603': {
    setup: 'Ajusta el asiento para que las manijas arranquen justo a la altura de tus orejas. Apoya toda la espalda y cabeza.',
    execution: 'Empuja hacia arriba suavemente sin chocar ni trabar codos arriba, y baja controlado en 3 segundos.',
    breathing: 'Exhala al subir las manijas · Inhala al bajar. Cero retención de aire (hipertensión).',
    feelRight: 'Trabajo limpio en la parte lateral y frontal de los hombros sin arqueo lumbar.',
    watchOut: 'Si se te arquea la espalda baja o sientes molestia en cuello, baja 1 placa y mantén el abdomen firme.',
  },
  '0584': {
    setup: 'Alinea el eje de giro de la máquina con tus hombros y apoya los antebrazos cómodos en los pads.',
    execution: 'Eleva los codos hacia los lados hasta la altura de los hombros (no más arriba), pausa 1 seg y frena la bajada en 3 seg.',
    breathing: 'Exhala al subir · Inhala suave al bajar.',
    feelRight: 'Ardor localizado justo en el costado del hombro (deltoides lateral).',
    watchOut: 'Evita encoger los hombros hacia el cuello (trapecio) o dar impulso con el torso.',
  },
  '0200': {
    setup: 'Párate firme frente a la polea alta con rodillas ligeramente sueltas y codos pegados a tus costillas.',
    execution: 'Sin mover los codos de sitio, empuja la cuerda hacia abajo separando ligeramente las puntas al final (1 seg) y sube lento hasta 90°.',
    breathing: 'Exhala al bajar la cuerda · Inhala al subirla.',
    feelRight: 'Tensión directa en la parte posterior del brazo (tríceps).',
    watchOut: 'No te eches encima del peso ni abras los codos hacia afuera; si se mueven, baja 1 placa.',
  },
  '0607': {
    setup: 'Siéntate pegado al respaldo, alinea tus codos con el pivote de la máquina y sujeta las manijas sin apretar excesivamente.',
    execution: 'Extiende los brazos controlado (1 seg apretando tríceps) y regresa en 3 seg sin dejar golpear las placas.',
    breathing: 'Exhala al extender · Inhala al regresar.',
    feelRight: 'Trabajo limpio en la parte posterior de ambos brazos con 0 molestia en codos.',
    watchOut: 'Evita bloquear el codo de golpe al final del movimiento.',
  },
  '0198': {
    setup: 'Ajusta el rodillo sobre tus muslos para quedar fijo. Toma la barra un poco más ancho que tus hombros y saca pecho.',
    execution: 'Jala la barra hacia la parte alta de tu pecho imaginando que bajas los codos hacia tus bolsillos. Aguanta 1 seg y sube lento en 3 seg.',
    breathing: 'Exhala al jalar hacia abajo · Inhala al estirar arriba.',
    feelRight: 'Sientes trabajo amplio debajo de las axilas y en la espalda alta (dorsales), no solo en los brazos.',
    watchOut: 'No te columpies hacia atrás con la espalda baja ni jales la barra detrás de la nuca.',
  },
  '1350': {
    setup: 'Ajusta el cojín delantero para que tu pecho quede firme contra el pad y alcances las manijas con los brazos estirados.',
    execution: 'Jala hacia atrás llevando los codos cerca del cuerpo, junta los omóplatos 1 seg y vuelve despacio en 3 seg.',
    breathing: 'Exhala al jalar atrás · Inhala al estirar adelante.',
    feelRight: 'Apretón firme en el centro de la espalda con la zona lumbar 100% relajada.',
    watchOut: 'No despegues el pecho del apoyo ni encojas los hombros hacia las orejas.',
  },
  '0861': {
    setup: 'Pies firmes en las plataformas con rodillas semiflexionadas, torso recto y pecho orgulloso.',
    execution: 'Jala el agarre hacia tu ombligo llevando codos atrás, pausa 1 seg apretando espalda y estira controlado en 3 seg.',
    breathing: 'Exhala al jalar · Inhala al regresar.',
    feelRight: 'Espalda media firme y postura abierta sin tirón en la cintura.',
    watchOut: 'No te inclines demasiado adelante y atrás como remando un bote.',
  },
  '0203': {
    setup: 'Polea a la altura de tu frente con cuerda. Da un paso atrás y afirma los pies.',
    execution: 'Jala la cuerda hacia tu frente separando las manos al final (como haciendo una pose de doble bíceps) y vuelve lento.',
    breathing: 'Exhala al jalar hacia la frente · Inhala al extender.',
    feelRight: 'Trabajo suave detrás de los hombros y entre los omóplatos (excelente para postura).',
    watchOut: 'No uses peso pesado aquí; el secreto es control limpio, cero balanceo.',
  },
  '0592': {
    setup: 'Ajusta el asiento para que las axilas descansen cómodas en el borde del pad y los codos queden alineados al eje.',
    execution: 'Sube doblando los codos hasta apretar bíceps 1 seg y baja en 3 seg hasta casi estirar por completo.',
    breathing: 'Exhala al subir · Inhala lento al bajar.',
    feelRight: 'Trabajo aislado al 100% en la parte delantera del brazo (bíceps) sin balancear el cuerpo.',
    watchOut: 'No despegues los codos del pad ni rebotes en el fondo del recorrido.',
  },
  '0868': {
    setup: 'Polea abajo con barra o cuerda, pies estables y codos pegados a tus costados.',
    execution: 'Sube llevando las manos hacia los hombros sin mover los codos hacia adelante; pausa 1 seg y baja lento en 3 seg.',
    breathing: 'Exhala al subir · Inhala al bajar.',
    feelRight: 'Tensión continua en bíceps desde el inicio hasta el final.',
    watchOut: 'No balancees la espalda baja para ayudar a subir el peso.',
  },
  '0599': {
    setup: 'Alinea tus rodillas con el eje de la máquina, ajusta el rodillo justo arriba de los tobillos y asegura el pad sobre los muslos.',
    execution: 'Flexiona las piernas llevando los talones debajo del asiento con control, sostén 1 seg y vuelve lento en 3 seg.',
    breathing: 'Exhala al doblar las piernas · Inhala al estirar.',
    feelRight: 'Trabajo claro detrás del muslo (isquiotibiales) y rodillas calientes y cómodas.',
    watchOut: 'Evita despegar la cadera del asiento o golpear las placas al volver.',
  },
  '0597': {
    setup: 'Siéntate pegado al respaldo, coloca la parte externa de tus rodillas/muslos contra los pads.',
    execution: 'Abre las piernas empujando los pads hacia afuera de forma controlada, sostén 1 seg y cierra lento en 3 seg.',
    breathing: 'Exhala al abrir · Inhala al cerrar.',
    feelRight: 'Ardor suave en los costados de los glúteos (glúteo medio) con 0 molestia en rodillas.',
    watchOut: 'No rebotes rápido ni te inclines brusco hacia adelante.',
  },
  '0598': {
    setup: 'Ajusta la apertura inicial a un rango cómodo que no tire en la ingle; espalda firme en el respaldo.',
    execution: 'Cierra los muslos juntando los pads suavemente, pausa 1 seg y abre despacio en 3 seg.',
    breathing: 'Exhala al cerrar · Inhala al abrir.',
    feelRight: 'Trabajo parejo en la cara interna de los muslos con 0 carga en las rodillas.',
    watchOut: 'Nunca arranques desde una apertura forzada o dolorosa.',
  },
  '0739': {
    setup: 'Espalda baja y glúteos SIEMPRE pegados al respaldo. Coloca los pies ALTOS en la plataforma al ancho de tus hombros, puntas levemente afuera.',
    execution: 'Baja lento en 3 seg SOLO hasta donde tus rodillas se sientan 100% cómodas y tu cadera no se levante del asiento. Empuja firme sin bloquear las rodillas arriba.',
    breathing: 'MUY IMPORTANTE (Hipertensión): Inhala al bajar · EXHALA fuerte y continuo por la boca mientras empujas. JAMÁS aguantes el aire en Prensa.',
    feelRight: 'Fuerza en muslos y glúteos sin pinchazo en la rótula ni presión en la cabeza.',
    watchOut: 'Si tus rodillas se meten hacia adentro, si sientes dolor punzante frontal o si se despega tu cola del respaldo, reduce el recorrido o baja peso.',
  },
  '0585': {
    setup: 'Espalda bien apoyada, eje de giro alineado con tu rodilla y rodillo justo encima del tobillo.',
    execution: 'Sube suave hasta casi extender, sostén 1 seg arriba apretando el muslo y baja lento en 3 seg.',
    breathing: 'Exhala al subir · Inhala al bajar.',
    feelRight: 'Tensión firme en la parte frontal del muslo (cuádriceps) sin chasquidos dolorosos.',
    watchOut: 'No patees con impulso ni uses pesos bruscos; si la rodilla avisa, reduce peso y haz rango cómodo.',
  },
  '0595': {
    setup: 'Siéntate bien atrás, acomoda el cojín del pecho o las manijas a la altura de los hombros y apoya firme los pies.',
    execution: 'Enrolla el torso hacia adelante acercando tus costillas a la pelvis (piensa en doblar el abdomen, NO en jalar con los brazos). Pausa 1 seg y sube lento en 3 seg.',
    breathing: 'Exhala vaciando el aire al encogerte · Inhala al volver arriba.',
    feelRight: 'Contracción clara en el abdomen sin dolor en cuello ni en la espalda baja.',
    watchOut: 'Evita tirar fuerte con cuello o brazos; si sientes la espalda baja, baja 1 placa.',
  },
  '0798': {
    setup: 'Sube el sillín de modo que al llegar abajo tu rodilla quede casi estirada (leve flexión ~15°); si queda muy bajo, carga la rótula.',
    execution: 'Pedalea fluido a ritmo Zona 2: sientes esfuerzo constante pero puedes hablar frases cortas sin ahogarte.',
    breathing: 'Respiración rítmica y nasal/bucal fluida todo el tiempo.',
    feelRight: 'Piernas calientes, respiración estable, sudor progresivo y 0 dolor en rodillas.',
    watchOut: 'Si sientes presión en la parte delantera de la rodilla, sube el sillín 1–2 puntos y baja resistencia.',
  },
  '2259': {
    setup: 'Inclinación moderada (3% a 6%) y velocidad cómoda (3.5 a 4.5 km/h). Empieza los primeros 3 min plano para calentar.',
    execution: 'Camina erguido con paso natural sin colgarte de las barras laterales; al final baja inclinación 2 min para enfriar.',
    breathing: 'Respiración profunda y constante (ritmo donde puedas hablar frases cortas).',
    feelRight: 'Glúteos y pantorrillas activos, pulso estable y 0 impacto seco en rodillas.',
    watchOut: 'No trotes ni te cuelgues de los pasamanos; si te mareas o falta el aire, baja velocidad de inmediato.',
  },
  '2141': {
    setup: 'Sube con el pedal más bajo primero, apoya toda la planta del pie (no solo las puntas) y mantén el torso erguido.',
    execution: 'Desliza con paso largo y fluido usando los agarres móviles a intensidad cómoda Zona 2.',
    breathing: 'Fluida y constante durante toda la sesión.',
    feelRight: 'Trabajo cardiovascular parejo de todo el cuerpo con cero impacto de talón.',
    watchOut: 'No rebotes ni te inclines sobre la consola.',
  },
};

/** Compact 1-line summary tip derived directly from the detailed form guides */
export const MACHINE_PHYSICS_TIPS: Record<string, string> = Object.fromEntries(
  Object.entries(EXERCISE_FORM_GUIDES).map(([id, g]) => [id, `${g.execution} ${g.breathing}`])
);

export function getExerciseFormGuide(id: string): ExerciseFormGuide {
  return (
    EXERCISE_FORM_GUIDES[id] ?? {
      setup: 'Ajusta el asiento y los apoyos para mantener la espalda firme y la articulación alineada con el eje de la máquina.',
      execution: 'Empuja o jala con control, haz una pausa de 1 segundo y regresa lento contando 3 segundos.',
      breathing: 'Exhala por la boca al hacer el esfuerzo e inhala al regresar. Nunca aguantes la respiración.',
      feelRight: 'Sientes trabajo estable en el músculo objetivo sin pinchazos articulares.',
      watchOut: 'Si sientes mareo, dolor punzante o balanceas el cuerpo, detente o baja 1 placa.',
    }
  );
}
