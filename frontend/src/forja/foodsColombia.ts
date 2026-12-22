import type { FoodItem, MealSlot } from './types.ts';

type CompactFood = [
  id: string,
  name: string,
  aliases: string[],
  category: FoodItem['category'],
  source: FoodItem['source'],
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  fiber: number,
  portions: Array<[string, number]>,
  storeHint?: FoodItem['storeHint'],
  isCooked?: boolean,
];

const RAW_COLOMBIAN_FOODS: CompactFood[] = [
  // PROTEÍNAS MAGRAS & CARNES (TCAC ICBF + D1/Ara)
  ['pechuga_plancha', 'Pechuga de pollo a la plancha', ['pechuga', 'pollo a la plancha', 'pechuga asada', 'filete de pollo'], 'proteina', 'tcac_icbf', 165, 31, 0, 3.6, 0, [['1 filete mediano (150 g)', 150], ['1 porción grande (200 g)', 200], ['100 g', 100]], 'D1', true],
  ['pechuga_desmechada', 'Pollo desmechado cocido', ['pechuga desmechada', 'pollo desmenuzado'], 'proteina', 'tcac_icbf', 158, 30, 0, 3.2, 0, [['1 taza (120 g)', 120], ['100 g', 100]], 'Supermercado', true],
  ['muslo_sin_piel', 'Contramuslo / muslo de pollo sin piel cocido', ['muslo de pollo', 'contramuslo', 'pernil sin piel'], 'proteina', 'tcac_icbf', 178, 25, 0, 8.2, 0, [['1 unidad sin hueso (130 g)', 130], ['100 g', 100]], 'D1', true],
  ['pollo_asado', 'Pollo asado (cuarto sin piel)', ['pollo asado', 'cuarto de pollo'], 'proteina', 'tcac_icbf', 190, 27, 0, 8.5, 0, [['1 cuarto sin piel (180 g)', 180], ['100 g', 100]], 'Supermercado', true],
  ['carne_molida_magra', 'Carne de res molida magra (90/10) cocida', ['carne molida', 'carne picada', 'res molida'], 'proteina', 'tcac_icbf', 205, 26, 0, 10.5, 0, [['1 porción (150 g)', 150], ['100 g', 100]], 'D1', true],
  ['lomo_res', 'Lomo de res / chatas a la plancha', ['carne asada', 'bistec', 'lomo de res', 'carne de res', 'punta de anca magra'], 'proteina', 'tcac_icbf', 185, 28, 0, 7.5, 0, [['1 filete (150 g)', 150], ['1 porción grande (200 g)', 200], ['100 g', 100]], 'Supermercado', true],
  ['sobrebarriga', 'Sobrebarriga a la criolla / plancha', ['sobrebarriga'], 'proteina', 'tcac_icbf', 228, 25, 1.5, 13.5, 0, [['1 porción (150 g)', 150], ['100 g', 100]], 'Supermercado', true],
  ['carne_desmechada', 'Carne desmechada (ropa vieja)', ['carne desmechada', 'ropa vieja'], 'proteina', 'tcac_icbf', 210, 26, 2.5, 10, 0.4, [['1 porción (140 g)', 140], ['100 g', 100]], 'Supermercado', true],
  ['lomo_cerdo', 'Lomo de cerdo a la plancha', ['lomo de cerdo', 'cerdo a la plancha', 'chuleta magra'], 'proteina', 'tcac_icbf', 172, 27, 0, 6.5, 0, [['1 filete (150 g)', 150], ['100 g', 100]], 'D1', true],
  ['tilapia', 'Filete de tilapia / mojarra a la plancha', ['tilapia', 'mojarra', 'pescado a la plancha'], 'proteina', 'tcac_icbf', 128, 26, 0, 2.7, 0, [['1 filete (150 g)', 150], ['100 g', 100]], 'D1', true],
  ['salmon', 'Salmón a la plancha / airfryer', ['salmon', 'salmón'], 'proteina', 'tcac_icbf', 208, 22, 0, 13, 0, [['1 filete (150 g)', 150], ['100 g', 100]], 'D1', true],
  ['trucha', 'Trucha arcoíris a la plancha', ['trucha'], 'proteina', 'tcac_icbf', 148, 24, 0, 5.5, 0, [['1 filete (180 g)', 180], ['100 g', 100]], 'Supermercado', true],
  ['atun_agua', 'Atún en agua escurrido (lata)', ['atun', 'atún', 'atun en agua', 'lata de atun', 'van camps agua'], 'd1_ara', 'd1_ara', 116, 25.5, 0, 1.0, 0, [['1 lata escurrida (112 g)', 112], ['100 g', 100]], 'D1', true],
  ['atun_aceite', 'Atún en aceite escurrido (lata)', ['atun en aceite', 'atún en aceite'], 'd1_ara', 'd1_ara', 186, 24, 0, 9.5, 0, [['1 lata escurrida (112 g)', 112], ['100 g', 100]], 'D1', true],
  ['sardinas', 'Sardinas en salsa de tomate / agua', ['sardinas'], 'd1_ara', 'd1_ara', 175, 21, 1.5, 9.5, 0, [['1 porción (100 g)', 100]], 'D1', true],
  ['jamon_pavo', 'Jamón de pechuga de pavo / pollo', ['jamon de pavo', 'jamón de pollo', 'jamon'], 'd1_ara', 'd1_ara', 108, 17, 3, 2.8, 0, [['2 tajadas (40 g)', 40], ['100 g', 100]], 'D1', true],
  ['higado_res', 'Hígado de res encebollado', ['higado', 'hígado'], 'proteina', 'tcac_icbf', 175, 26, 4.5, 5.2, 0.3, [['1 porción (130 g)', 130], ['100 g', 100]], 'Supermercado', true],
  ['chicharron', 'Chicharrón de cerdo (airfryer/frito)', ['chicharron', 'chicharrón'], 'proteina', 'tcac_icbf', 518, 28, 0, 45, 0, [['1 porción pequeña (60 g)', 60], ['100 g', 100]], 'Supermercado', true],
  ['chorizo_colombiano', 'Chorizo santarrosano / colombiano', ['chorizo'], 'proteina', 'tcac_icbf', 310, 16, 2.5, 26, 0, [['1 unidad (80 g)', 80], ['100 g', 100]], 'Supermercado', true],

  // HUEVOS Y LÁCTEOS COLOMBIANOS
  ['huevo_cocido', 'Huevo de gallina cocido / duro / tibio', ['huevo', 'huevos', 'huevo duro', 'huevo cocido'], 'lacteo', 'tcac_icbf', 147, 12.6, 1.1, 10.0, 0, [['1 huevo AA (55 g)', 55], ['2 huevos (110 g)', 110], ['3 huevos (165 g)', 165]], 'D1', true],
  ['huevos_pericos', 'Huevos pericos (con tomate y cebolla)', ['pericos', 'huevos pericos', 'huevo revuelto', 'huevos revueltos'], 'plato_colombiano', 'tcac_icbf', 155, 11.2, 2.5, 11.0, 0.5, [['Porción de 2 huevos (145 g)', 145], ['Porción de 3 huevos (210 g)', 210], ['100 g', 100]], 'D1', true],
  ['clara_huevo', 'Clara de huevo cocida / líquida', ['claras', 'clara de huevo'], 'proteina', 'tcac_icbf', 52, 11.0, 0.7, 0.2, 0, [['1 clara (35 g)', 35], ['3 claras (105 g)', 105], ['100 g', 100]], 'D1', true],
  ['queso_campesino', 'Queso campesino fresco', ['queso campesino', 'queso fresco', 'quesito'], 'lacteo', 'tcac_icbf', 260, 18.5, 2.5, 19.5, 0, [['1 tajada (40 g)', 40], ['1 porción (60 g)', 60], ['100 g', 100]], 'D1', true],
  ['cuajada', 'Cuajada fresca colombiana', ['cuajada'], 'lacteo', 'tcac_icbf', 235, 16.5, 3.0, 17.5, 0, [['1 porción (50 g)', 50], ['100 g', 100]], 'Supermercado', true],
  ['queso_mozzarella', 'Queso mozzarella tajado / rallado', ['mozzarella', 'queso doble crema', 'queso tajado'], 'lacteo', 'd1_ara', 280, 22, 2.2, 20, 0, [['1 tajada (25 g)', 25], ['2 tajadas (50 g)', 50], ['100 g', 100]], 'D1', true],
  ['queso_cottage', 'Queso cottage / ricotta descremado', ['cottage', 'ricotta'], 'lacteo', 'd1_ara', 98, 11.5, 3.4, 4.3, 0, [['1/2 taza (110 g)', 110], ['100 g', 100]], 'Supermercado', true],
  ['yogur_griego_d1', 'Yogur griego natural sin azúcar (D1 / Alpina)', ['yogur griego', 'yogurt griego', 'griego d1', 'latti griego'], 'd1_ara', 'd1_ara', 72, 9.5, 4.2, 1.8, 0, [['1 vaso (150 g)', 150], ['1 porción grande (200 g)', 200], ['100 g', 100]], 'D1', true],
  ['leche_descremada', 'Leche descremada / deslactosada light', ['leche descremada', 'leche light', 'leche'], 'lacteo', 'd1_ara', 38, 3.4, 5.0, 0.5, 0, [['1 vaso (240 ml)', 240], ['100 ml', 100]], 'D1', true],
  ['leche_entera', 'Leche entera', ['leche entera'], 'lacteo', 'tcac_icbf', 62, 3.2, 4.8, 3.4, 0, [['1 vaso (240 ml)', 240], ['100 ml', 100]], 'D1', true],
  ['kumis', 'Kumis natural / bajo en azúcar', ['kumis'], 'lacteo', 'tcac_icbf', 78, 3.5, 11.5, 2.0, 0, [['1 vaso (200 g)', 200], ['100 g', 100]], 'Supermercado', true],

  // CARBOHIDRATOS & CEREALES COLOMBIANOS
  ['arroz_blanco', 'Arroz blanco cocido', ['arroz', 'arroz blanco', 'arroz cocido'], 'carbohidrato', 'tcac_icbf', 130, 2.7, 28.2, 0.4, 0.4, [['1 porción estándar (150 g)', 150], ['1/2 taza (90 g)', 90], ['1 taza (180 g)', 180], ['100 g', 100]], 'D1', true],
  ['arroz_integral', 'Arroz integral cocido', ['arroz integral'], 'carbohidrato', 'tcac_icbf', 118, 2.6, 24.5, 0.9, 1.8, [['1 porción (150 g)', 150], ['100 g', 100]], 'D1', true],
  ['arepa_maiz', 'Arepa de maíz blanco / amarillo asada (sin queso)', ['arepa', 'arepa paisa', 'arepa de maiz', 'arepa tela'], 'plato_colombiano', 'tcac_icbf', 218, 4.5, 45.0, 2.0, 3.8, [['1 arepa mediana (85 g)', 85], ['1 arepa delgada/tela (60 g)', 60], ['100 g', 100]], 'D1', true],
  ['arepa_queso', 'Arepa de queso / choclo con queso', ['arepa con queso', 'arepa de queso', 'arepa de choclo'], 'plato_colombiano', 'tcac_icbf', 252, 8.2, 36.0, 8.5, 2.6, [['1 arepa con queso (120 g)', 120], ['100 g', 100]], 'Supermercado', true],
  ['avena_hojuelas', 'Avena en hojuelas (cruda/seca)', ['avena', 'avena en hojuelas', 'quaker'], 'carbohidrato', 'd1_ara', 379, 13.5, 66.0, 6.9, 10.1, [['4 cucharadas (40 g)', 40], ['1/2 taza (45 g)', 45], ['60 g', 60], ['100 g', 100]], 'D1', false],
  ['papa_sabanera', 'Papa sabanera / pastusa cocida o al horno', ['papa', 'papa cocida', 'papa salada', 'papa sudada'], 'carbohidrato', 'tcac_icbf', 87, 1.9, 20.1, 0.1, 1.8, [['1 papa mediana (150 g)', 150], ['100 g', 100]], 'Plaza', true],
  ['papa_criolla', 'Papa criolla cocida / airfryer', ['papa criolla', 'papita criolla'], 'carbohidrato', 'tcac_icbf', 96, 2.2, 21.5, 0.3, 2.1, [['4 papas criollas (140 g)', 140], ['100 g', 100]], 'Plaza', true],
  ['yuca_cocida', 'Yuca blanca cocida / sudada', ['yuca', 'yuca cocida'], 'carbohidrato', 'tcac_icbf', 152, 1.3, 36.5, 0.3, 1.8, [['1 astilla mediana (120 g)', 120], ['100 g', 100]], 'Plaza', true],
  ['platano_maduro_asado', 'Plátano maduro asado / horneado / airfryer', ['platano maduro', 'plátano maduro', 'maduro asado'], 'carbohidrato', 'tcac_icbf', 128, 1.3, 32.0, 0.4, 2.3, [['1/2 plátano maduro (110 g)', 110], ['100 g', 100]], 'Plaza', true],
  ['tajada_maduro', 'Tajada de plátano maduro frito', ['tajada', 'tajada de maduro', 'tajadas'], 'plato_colombiano', 'tcac_icbf', 215, 1.4, 38.0, 7.2, 2.2, [['2 tajadas (80 g)', 80], ['100 g', 100]], 'Plaza', true],
  ['patacon', 'Patacón de plátano verde (airfryer / frito suave)', ['patacon', 'patacón', 'patacones'], 'plato_colombiano', 'tcac_icbf', 235, 1.8, 39.5, 8.0, 3.0, [['1 patacón mediano (70 g)', 70], ['2 patacones (140 g)', 140], ['100 g', 100]], 'Plaza', true],
  ['pasta_cocida', 'Pasta / espagueti cocido', ['pasta', 'espagueti', 'fideos', 'macarrones'], 'carbohidrato', 'd1_ara', 138, 5.0, 27.5, 0.9, 1.4, [['1 taza cocida (150 g)', 150], ['100 g', 100]], 'D1', true],
  ['pan_integral', 'Pan tajado integral (D1 / Bimbo)', ['pan integral', 'pan tajado', 'tostada'], 'd1_ara', 'd1_ara', 252, 9.5, 44.0, 3.8, 6.5, [['1 tajada (28 g)', 28], ['2 tajadas (56 g)', 56], ['100 g', 100]], 'D1', true],
  ['tortilla_trigo', 'Tortilla de trigo integral (wrap D1 / Ara)', ['tortilla', 'wrap'], 'd1_ara', 'd1_ara', 295, 8.5, 49.0, 6.8, 5.0, [['1 tortilla mediana (40 g)', 40], ['100 g', 100]], 'D1', true],
  ['pandebono', 'Pandebono / almojábana', ['pandebono', 'almojabana', 'almojábana', 'pan de yuca'], 'plato_colombiano', 'tcac_icbf', 325, 9.2, 41.0, 14.0, 1.2, [['1 unidad mediana (60 g)', 60], ['100 g', 100]], 'Supermercado', true],
  ['tostadas_arroz', 'Tostadas / galletas de arroz inflado', ['galletas de arroz', 'tostadas de arroz'], 'd1_ara', 'd1_ara', 382, 8.0, 81.0, 2.8, 3.0, [['2 unidades (18 g)', 18], ['4 unidades (36 g)', 36]], 'D1', true],
  ['envuelto_mazorca', 'Envuelto de mazorca / bollo limpio', ['envuelto', 'bollo limpio'], 'plato_colombiano', 'tcac_icbf', 185, 4.2, 34.0, 3.6, 2.8, [['1 unidad (120 g)', 120], ['100 g', 100]], 'Supermercado', true],

  // LEGUMBRES / GRANOS
  ['lentejas_cocidas', 'Lentejas guisadas / cocidas', ['lentejas', 'lenteja'], 'legumbre', 'tcac_icbf', 118, 9.0, 20.0, 0.8, 7.9, [['1 cucharón / taza (150 g)', 150], ['100 g', 100]], 'D1', true],
  ['frijoles_cocidos', 'Fríjoles rojos cargamanto cocidos', ['frijoles', 'fríjoles', 'frijol', 'frijoles antioquenos'], 'legumbre', 'tcac_icbf', 132, 8.5, 22.8, 1.2, 7.4, [['1 taza / porción (160 g)', 160], ['100 g', 100]], 'D1', true],
  ['garbanzos_cocidos', 'Garbanzos cocidos / guisados', ['garbanzos', 'garbanzo'], 'legumbre', 'tcac_icbf', 164, 8.9, 27.4, 2.6, 7.6, [['1 taza (150 g)', 150], ['100 g', 100]], 'D1', true],
  ['arveja_verde', 'Arveja verde cocida', ['arveja', 'arvejas'], 'legumbre', 'tcac_icbf', 84, 5.4, 15.6, 0.4, 5.5, [['1/2 taza (80 g)', 80], ['100 g', 100]], 'Plaza', true],

  // GRASAS SALUDABLES
  ['aguacate_hass', 'Aguacate Hass / papelillo', ['aguacate', 'palta'], 'grasa', 'tcac_icbf', 160, 2.0, 8.5, 14.7, 6.7, [['1/4 aguacate (50 g)', 50], ['1/2 aguacate (100 g)', 100]], 'Plaza', true],
  ['aceite_oliva', 'Aceite de oliva virgen extra', ['aceite de oliva', 'aceite'], 'grasa', 'd1_ara', 884, 0, 0, 100, 0, [['1 cucharadita (5 g)', 5], ['1 cucharada (14 g)', 14]], 'D1', true],
  ['mantequilla_mani', 'Mantequilla de maní sin azúcar (D1 / Ara)', ['mantequilla de mani', 'crema de mani', 'mani'], 'd1_ara', 'd1_ara', 595, 25.0, 19.0, 50.0, 7.5, [['1 cucharada (16 g)', 16], ['2 cucharadas (32 g)', 32]], 'D1', true],
  ['mani_tostado', 'Maní tostado natural sin sal', ['mani', 'maní', 'cacahuate'], 'grasa', 'd1_ara', 585, 25.8, 16.5, 49.2, 8.5, [['1 puñado (30 g)', 30], ['100 g', 100]], 'D1', true],
  ['almendras', 'Almendras naturales', ['almendras'], 'grasa', 'd1_ara', 579, 21.2, 21.6, 49.9, 12.5, [['1 puñado (25 g)', 25], ['100 g', 100]], 'D1', true],
  ['semillas_chia', 'Semillas de chía', ['chia', 'chía'], 'grasa', 'd1_ara', 486, 16.5, 42.1, 30.7, 34.4, [['1 cucharada (12 g)', 12]], 'D1', true],
  ['mantequilla', 'Mantequilla de vaca', ['mantequilla'], 'grasa', 'tcac_icbf', 717, 0.8, 0.1, 81.1, 0, [['1 cucharadita (5 g)', 5], ['1 cucharada (14 g)', 14]], 'D1', true],

  // VERDURAS & FRUTAS
  ['ensalada_mixta', 'Ensalada fresca mixta (lechuga, tomate, pepino, cebolla)', ['ensalada', 'ensalada fresca', 'ensalada de la casa'], 'verdura', 'tcac_icbf', 22, 1.2, 4.0, 0.2, 1.8, [['1 plato abundante (150 g)', 150], ['100 g', 100]], 'Plaza', true],
  ['brocoli', 'Brócoli al vapor / salteado', ['brocoli', 'brócoli'], 'verdura', 'tcac_icbf', 35, 2.4, 7.2, 0.4, 3.3, [['1 taza (100 g)', 100], ['150 g', 150]], 'Plaza', true],
  ['tomate_chonto', 'Tomate chonto fresco', ['tomate'], 'verdura', 'tcac_icbf', 18, 0.9, 3.9, 0.2, 1.2, [['1 tomate mediano (120 g)', 120], ['100 g', 100]], 'Plaza', true],
  ['zanahoria', 'Zanahoria cruda o cocida', ['zanahoria'], 'verdura', 'tcac_icbf', 41, 0.9, 9.6, 0.2, 2.8, [['1 mediana (80 g)', 80], ['100 g', 100]], 'Plaza', true],
  ['espinaca', 'Espinaca fresca / salteada', ['espinaca', 'espinacas'], 'verdura', 'tcac_icbf', 23, 2.9, 3.6, 0.4, 2.2, [['2 tazas (60 g)', 60], ['100 g', 100]], 'Plaza', true],
  ['pepino', 'Pepino cohombro', ['pepino'], 'verdura', 'tcac_icbf', 15, 0.7, 3.6, 0.1, 0.5, [['1/2 pepino (120 g)', 120], ['100 g', 100]], 'Plaza', true],
  ['champinones', 'Champiñones salteados', ['champinones', 'champiñones'], 'verdura', 'tcac_icbf', 28, 3.1, 4.1, 0.4, 1.0, [['1 taza (100 g)', 100]], 'D1', true],
  ['habichuela', 'Habichuela cocida', ['habichuela', 'habichuelas'], 'verdura', 'tcac_icbf', 31, 1.8, 7.0, 0.2, 2.7, [['1 taza (110 g)', 110]], 'Plaza', true],
  ['calabacin', 'Calabacín / zucchini salteado', ['calabacin', 'zucchini'], 'verdura', 'tcac_icbf', 17, 1.2, 3.1, 0.3, 1.0, [['1 taza (120 g)', 120]], 'Plaza', true],
  ['hogao', 'Hogao colombiano (tomate y cebolla larga)', ['hogao', 'guiso'], 'verdura', 'tcac_icbf', 68, 1.3, 6.8, 4.0, 1.6, [['2 cucharadas (40 g)', 40]], 'Plaza', true],
  ['banano', 'Banano criollo / común', ['banano', 'banana', 'cambur'], 'fruta', 'tcac_icbf', 89, 1.1, 22.8, 0.3, 2.6, [['1 banano mediano (110 g)', 110], ['100 g', 100]], 'Plaza', true],
  ['papaya', 'Papaya picada', ['papaya'], 'fruta', 'tcac_icbf', 43, 0.5, 10.8, 0.3, 1.7, [['1 taza (150 g)', 150], ['100 g', 100]], 'Plaza', true],
  ['mango_tommy', 'Mango Tommy / azúcar', ['mango'], 'fruta', 'tcac_icbf', 60, 0.8, 15.0, 0.4, 1.6, [['1 taza (160 g)', 160], ['100 g', 100]], 'Plaza', true],
  ['fresas', 'Fresas frescas', ['fresas', 'fresa'], 'fruta', 'tcac_icbf', 32, 0.7, 7.7, 0.3, 2.0, [['1 taza (150 g)', 150], ['100 g', 100]], 'Plaza', true],
  ['manzana', 'Manzana verde o roja', ['manzana'], 'fruta', 'tcac_icbf', 52, 0.3, 13.8, 0.2, 2.4, [['1 mediana (160 g)', 160], ['100 g', 100]], 'D1', true],
  ['pina', 'Piña oro miel', ['pina', 'piña'], 'fruta', 'tcac_icbf', 50, 0.5, 13.1, 0.1, 1.4, [['1 tajada / taza (150 g)', 150]], 'Plaza', true],
  ['sandia', 'Sandía / patilla', ['sandia', 'patilla'], 'fruta', 'tcac_icbf', 30, 0.6, 7.6, 0.2, 0.4, [['1 porción grande (250 g)', 250]], 'Plaza', true],
  ['mandarina', 'Mandarina', ['mandarina', 'naranja'], 'fruta', 'tcac_icbf', 53, 0.8, 13.3, 0.3, 1.8, [['1 grande (120 g)', 120]], 'Plaza', true],
  ['guayaba', 'Guayaba pera', ['guayaba'], 'fruta', 'tcac_icbf', 68, 2.6, 14.3, 1.0, 5.4, [['1 unidad (100 g)', 100]], 'Plaza', true],
  ['mora', 'Mora de castilla (fruta)', ['mora'], 'fruta', 'tcac_icbf', 43, 1.4, 9.6, 0.5, 5.3, [['1 taza (140 g)', 140]], 'Plaza', true],
  ['lulo', 'Lulo (pulpa sin azúcar)', ['lulo'], 'fruta', 'tcac_icbf', 25, 0.6, 5.9, 0.2, 1.1, [['100 g', 100]], 'Plaza', true],

  // PLATOS COLOMBIANOS TÍPICOS
  ['corrientazo_pollo', 'Almuerzo corrientazo balanceado (pechuga, arroz, grano, ensalada)', ['corrientazo', 'almuerzo ejecutivo', 'menu del dia'], 'plato_colombiano', 'tcac_icbf', 142, 10.5, 17.5, 3.2, 2.4, [['1 plato completo sin sopa (450 g)', 450], ['1 plato con poco arroz (380 g)', 380]], 'Supermercado', true],
  ['ajiaco', 'Ajiaco santafereño (con pechuga, papa y mazorca)', ['ajiaco', 'ajiaco santafereño'], 'plato_colombiano', 'tcac_icbf', 112, 8.2, 13.0, 3.0, 1.8, [['1 plato hondo (420 g)', 420], ['100 g', 100]], 'Supermercado', true],
  ['sancocho_pollo', 'Sancocho de pollo (sin piel, con papa y yuca)', ['sancocho', 'sancocho de pollo'], 'plato_colombiano', 'tcac_icbf', 95, 7.5, 11.5, 2.2, 1.4, [['1 plato hondo (450 g)', 450]], 'Supermercado', true],
  ['calentao_fit', 'Calentao casero (arroz, fríjol y huevo)', ['calentao', 'calentado'], 'plato_colombiano', 'tcac_icbf', 152, 7.8, 21.0, 4.2, 3.8, [['1 plato (280 g)', 280]], 'Supermercado', true],
  ['bandeja_paisa', 'Bandeja paisa tradicional completa', ['bandeja paisa'], 'plato_colombiano', 'tcac_icbf', 218, 9.8, 19.0, 11.5, 3.4, [['1 bandeja completa (650 g)', 650], ['Media bandeja (350 g)', 350]], 'Supermercado', true],
  ['empanada_colombiana', 'Empanada colombiana de carne/papa frita', ['empanada', 'empanadas'], 'plato_colombiano', 'tcac_icbf', 275, 6.5, 33.0, 13.0, 2.0, [['1 empanada (85 g)', 85], ['2 empanadas (170 g)', 170]], 'Supermercado', true],
  ['tamal_tolimense', 'Tamal tolimense', ['tamal'], 'plato_colombiano', 'tcac_icbf', 176, 8.5, 19.5, 7.2, 1.8, [['1 tamal mediano (400 g)', 400]], 'Supermercado', true],
  ['changua', 'Changua con 2 huevos y calado', ['changua'], 'plato_colombiano', 'tcac_icbf', 92, 6.2, 6.5, 4.5, 0.3, [['1 plato (350 g)', 350]], 'Supermercado', true],
  ['arroz_con_pollo', 'Arroz con pollo colombiano', ['arroz con pollo'], 'plato_colombiano', 'tcac_icbf', 158, 9.2, 21.5, 3.8, 1.5, [['1 plato (300 g)', 300]], 'Supermercado', true],
  ['hamburguesa_artesanal', 'Hamburguesa artesanal sencilla (carne, pan, queso, vegetales)', ['hamburguesa', 'burger'], 'plato_colombiano', 'tcac_icbf', 245, 13.5, 22.0, 11.5, 1.8, [['1 hamburguesa (260 g)', 260]], 'Supermercado', true],

  // SUPLEMENTOS & BEBIDAS
  ['proteina_whey', 'Proteína Whey aislada / concentrada (scoop)', ['whey', 'proteina en polvo', 'proteina', 'batido de proteina', 'bi pro', 'gold standard'], 'suplemento', 'd1_ara', 380, 78.0, 7.0, 4.0, 1.0, [['1 scoop (32 g)', 32], ['1.5 scoops (48 g)', 48]], 'Supermercado', true],
  ['tinto_cafe', 'Café tinto negro sin azúcar', ['tinto', 'cafe', 'café', 'americano'], 'bebida', 'tcac_icbf', 2, 0.2, 0.2, 0, 0, [['1 pocillo (150 ml)', 150], ['1 mug (250 ml)', 250]], 'D1', true],
  ['cafe_con_leche', 'Café con leche descremada sin azúcar', ['cafe con leche', 'café con leche', 'perico'], 'bebida', 'tcac_icbf', 32, 2.5, 3.8, 0.6, 0, [['1 taza (240 ml)', 240]], 'D1', true],
  ['jugo_en_agua_sin_azucar', 'Jugo natural en agua sin azúcar (mora/lulo/maracuyá)', ['jugo natural', 'jugo en agua', 'limonada'], 'bebida', 'tcac_icbf', 24, 0.4, 5.5, 0.1, 0.8, [['1 vaso (250 ml)', 250]], 'Plaza', true],
  ['aguapanela', 'Aguapanela tradicional', ['aguapanela', 'agua de panela'], 'bebida', 'tcac_icbf', 48, 0.1, 12.0, 0, 0, [['1 vaso (250 ml)', 250]], 'D1', true],
  ['gaseosa_zero', 'Gaseosa Zero / agua con gas', ['coca zero', 'gaseosa zero', 'agua con gas', 'bretana'], 'bebida', 'd1_ara', 0, 0, 0, 0, 0, [['1 botella (400 ml)', 400]], 'D1', true],
];

export const COLOMBIAN_FOODS_CATALOG: FoodItem[] = RAW_COLOMBIAN_FOODS.map(
  ([id, name, aliases, category, source, kcal, protein, carbs, fat, fiber, portions, storeHint, isCooked]) => ({
    id,
    name,
    aliases,
    category,
    source,
    kcalPer100g: kcal,
    proteinPer100g: protein,
    carbsPer100g: carbs,
    fatPer100g: fat,
    fiberPer100g: fiber,
    portions: portions.map(([label, grams]) => ({ label, grams })),
    defaultPortionIndex: 0,
    storeHint,
    isCooked,
  })
);

export interface QuickCombo {
  label: string;
  slot: MealSlot;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  grams: number;
}

export const QUICK_COLOMBIAN_COMBOS: QuickCombo[] = [
  { label: 'Pericos + Arepa + Queso', slot: 'desayuno', kcal: 490, proteinG: 35, carbsG: 34, fatG: 23, fiberG: 3, grams: 280 },
  { label: 'Pechuga + Arroz + Lentejas', slot: 'almuerzo', kcal: 690, proteinG: 62, carbsG: 68, fatG: 14, fiberG: 10, grams: 450 },
  { label: 'Yogur Griego D1 + Banano', slot: 'snack', kcal: 245, proteinG: 20, carbsG: 34, fatG: 4, fiberG: 3, grams: 310 },
  { label: 'Scoop Proteína Whey', slot: 'snack', kcal: 122, proteinG: 25, carbsG: 2, fatG: 1, fiberG: 0, grams: 32 },
  { label: 'Atún en agua + Arepa tela', slot: 'cena', kcal: 260, proteinG: 31, carbsG: 27, fatG: 2.5, fiberG: 2.3, grams: 172 },
];
