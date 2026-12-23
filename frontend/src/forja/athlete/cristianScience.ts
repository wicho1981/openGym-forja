export interface SciencePillar {
  id: string;
  badge: string;
  title: string;
  summary: string;
  rule: string;
}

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
      'El músculo crece por tensión mecánica (vía mTORC1), no por rebotar placas. Bajar en 2–3 segundos y parar 1–2 reps antes del fallo (RIR 1–2) maximiza crecimiento con mínima fatiga articular.',
    rule: 'Regla: cuando hagas 3×12 limpio y lo sientas "Suave/Justo", subimos +1 placa la próxima semana.',
  },
  {
    id: 'recomp_sleep',
    badge: 'Recomposición',
    title: 'Bajar Grasa + Crear Músculo + Sueño',
    summary:
      'A los 25 años con 180 g de proteína diaria y 5 días de fuerza, tu cuerpo financia músculo nuevo usando reservas de grasa. Dormir 7–8h es crítico: dormir 5.5h reduce la pérdida de grasa en 55% y aumenta pérdida muscular en 60%.',
    rule: 'Regla: 2.550 kcal · 180 g proteína · si duermes <6h usa modo Suave.',
  },
];

/** Biomechanics & sports-physics technique cues per verified SmartFit machine ID */
export const MACHINE_PHYSICS_TIPS: Record<string, string> = {
  '0577':
    'Física: asiento a altura media del pecho, escápulas pegadas al respaldo y codos a ~45°. Empuja firme y frena 3 seg al volver (tensión máxima sin cargar hombros).',
  '0596':
    'Física: codos ligeramente doblados fijos como bisagra. Cierra hasta juntar pectorales 1 seg y abre lento sintiendo el estiramiento sin perder postura.',
  '0603':
    'Física: espalda y cabeza pegadas al respaldo para 0 tensión lumbar. Empuja arriba sin bloquear codos al 100% y baja controlado en 3 seg.',
  '0584':
    'Física: máquina guiada = brazo de palanca constante en deltoides lateral. Sube los codos hasta la altura del hombro (sin encoger trapecios) y frena lento al bajar.',
  '0200':
    'Física: codos clavados a las costillas (eje fijo). Abre la cuerda abajo apretando tríceps 1 seg y vuelve despacio hasta 90° sin columpiar el torso.',
  '0607':
    'Física: espalda firme al respaldo y codos alineados al eje de la máquina. Extiende completo sin golpear placas al volver.',
  '0198':
    'Física: pecho arriba, jala la barra hacia la clavícula llevando los codos hacia abajo y atrás. Aguanta 1 seg abajo y sube lento en 3 seg.',
  '0861':
    'Física: torso erguido (no te inclines atrás con impulso). Lleva los codos pegados a las costillas y aprieta la espalda media 1 seg.',
  '1350':
    'Física: apoya el pecho firme en el pad — elimina 100% la fatiga lumbar. Jala atrás con los codos y controla el retorno sin soltar la tensión.',
  '0203':
    'Física: jala la cuerda hacia tu frente separando las manos y rotando externamente los hombros; blinda tu postura y manguito rotador.',
  '0592':
    'Física: brazos apoyados en el predicador = 0 balanceo. Sube apretando bíceps 1 seg y baja en 3 seg hasta casi extender (estiramiento real).',
  '0868':
    'Física: la polea mantiene tensión constante incluso abajo. Codos quietos a los costados, sube firme y baja lento en 3 seg.',
  '0599':
    'Física (Escudo rodillas): rodillo justo sobre los tobillos y cadera pegada al asiento. Flexiona controlado para lubricar rodillas y estimular isquiotibiales en estiramiento.',
  '0739':
    'Física (Escudo rodillas): pies ALTOS en la plataforma y espalda baja siempre pegada al respaldo. Carga dosificable sin comprimir tu columna; nunca bloquees rodillas al subir.',
  '0585':
    'Física: alinea tu rodilla con el eje rojo de la máquina. Sube controlado, sostén 1 seg arriba (fortalece tendón rotuliano) y baja en 3 seg sin peso brusco.',
  '0597':
    'Física (Escudo rodillas): 0 impacto en rótula. Empuja los pads hacia afuera abriendo rodillas, sostén 1 seg y regresa lento; fortalece glúteo medio para estabilizar tu pisada.',
  '0598':
    'Física: 0 impacto en rodillas. Cierra los pads controlado desde un rango cómodo, aprieta 1 seg y abre lento sin rebotes.',
  '0595':
    'Física (Core en máquina): en vez de tirarte al suelo, enrolla el torso llevando costillas hacia la pelvis (no jales con los brazos), sostén 1 seg y sube lento en 3 seg.',
  '0798':
    'Física (<1× BW en rodillas): sillín alto para que la rodilla nunca se cierre demasiado. Cadencia fluida Zona 2 (puedes hablar frases cortas) = máxima oxidación de grasa.',
  '2259':
    'Física (~0.9× BW): inclinación moderada (3–6%) a paso firme sin agarrarte fuerte de las barras; quema mucha más energía que caminar plano con 0 impacto de trote.',
  '2141':
    'Física (0 impacto de talón): pies siempre apoyados en los pedales, torso erguido y zancada fluida para sumar gasto calórico protegiendo articulaciones.',
};
