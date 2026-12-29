/* Recomendaciones: qué comer y qué entrenar. Listas fijas, ordenadas con lo que tú has anotado. */
// Alimentos: icono | nombre | comidas (d desayuno, c comida, e cena, s snack) | aporta (p proteína, v verdura, f fruta, h carbohidrato) | contiene
const ALIMENTOS = `🍳|Huevos|de|p|huevo
🥣|Avena|d|h|gluten
🍞|Pan tostado|de|h|gluten
🥛|Yogur|dse|p|lacteos
🍌|Plátano|ds|f|
🍎|Manzana|ds|f|
🍓|Fresas|ds|f|
🥭|Papaya|d|f|
☕|Café|ds||
🥤|Licuado|ds||
🥜|Crema de cacahuate|ds|p|nueces
🧀|Queso|dse|p|lacteos
🥓|Jamón|de|p|carne
🫔|Chilaquiles|d|h|
🥞|Hot cakes|d|h|gluten,huevo,lacteos
🍗|Pollo|ce|p|pollo
🥩|Carne de res|ce|p|carne
🐟|Pescado|ce|p|pescado
🥫|Atún|ce|p|pescado
🦐|Camarones|ce|p|pescado
🥓|Cerdo|ce|p|carne
🍚|Arroz|ce|h|
🫘|Frijoles|dce|p|
🌮|Tacos|ce|h|
🫓|Tortillas de maíz|dce|h|
🍝|Pasta|ce|h|gluten
🥔|Papa|ce|h|
🍠|Camote|ce|h|
🥗|Ensalada|ce|v|
🥦|Brócoli|ce|v|
🥕|Verduras cocidas|ce|v|
🌵|Nopales|dce|v|
🥑|Aguacate|dce||
🍲|Sopa|ce||
🥣|Lentejas|ce|p|
🧊|Tofu|ce|p|soya
🫔|Quesadillas|dce|h|lacteos
🥪|Sándwich|des|h|gluten
🍕|Pizza|ce|h|gluten,lacteos
🍔|Hamburguesa|ce|h|gluten,carne
🍣|Sushi|ce|h|pescado
🌰|Nueces|s||nueces
🥕|Pepino y zanahoria|s|v|
🍊|Naranja|ds|f|
🍉|Sandía|s|f|
🥤|Batido de proteína|ds|p|lacteos
🍿|Palomitas|s|h|
🍫|Chocolate|s||lacteos
🍪|Galletas|s|h|gluten`.split('\n').map(l => { const [icon, name, meals, tags, no] = l.split('|'); return { icon, name, meals, tags, no: no ? no.split(',') : [] }; });
// Platos: nombre | comidas | aporta | contiene | rápido (menos de 15 min) | cómo se hace
const PLATOS = `Huevos revueltos con champiñones y queso|de|pv|huevo,lacteos|1|Saltea los champiñones, añade 2 huevos y un poco de queso.
Huevos revueltos con jamón y albahaca|de|p|huevo,lacteos,carne|1|Dora el jamón, añade 2 huevos y termina con albahaca.
Pan tostado con aguacate y huevo|de|ph|gluten,huevo|1|Machaca el aguacate sobre el pan y pon el huevo cocido encima.
Pan tostado con aguacate y semillas|des|h|gluten|1|Aguacate machacado con limón y un puño de semillas.
Yogur con granola y frutos rojos|ds|pfh|lacteos,gluten|1|Yogur natural, granola y la fruta que tengas.
Licuado espeso de plátano y espinaca|d|fv||1|Licúa plátano congelado con espinaca y agua; ponle semillas encima.
Pudín de chía con kiwi y moras azules|ds|f|lacteos|0|Chía con leche o yogur; déjala en el refri toda la noche.
Chía con frutos rojos|ds|f||0|Chía con bebida vegetal desde la noche anterior y fruta al servir.
Naranja, kiwi y fresas|ds|f||1|Pica la fruta y listo.
Pechuga de pollo con ensalada y elote|ce|pvh|pollo|0|Pollo a la plancha sobre lechuga, con elote y limón.
Pollo con elote, huevo y lechuga|ce|pvh|pollo,huevo|0|Pollo ya cocido, elote, huevo cocido y mucha lechuga.
Ensalada de pollo con piña|ce|pvf|pollo|0|Pollo en trozos, hojas verdes y piña fresca.
Pollo a la parrilla|ce|p|pollo|0|Marínalo con limón y especias; sírvelo con la verdura que quieras.
Pescado a la plancha con verduras|ce|pv|pescado|0|Pescado a la plancha con limón, salsa de jitomate y verduras.
Pescado con arroz y verduras|ce|pvh|pescado|0|Pescado asado, arroz blanco y verdura al lado.
Atún sellado con papas y ensalada|ce|pvh|pescado|0|Atún fresco vuelta y vuelta, papas al horno y ensalada.
Sopa de lentejas con verduras|ce|pv||0|Cuece las lentejas con zanahoria, jitomate y cebolla.
Lentejas con pan tostado|ce|ph|gluten|0|Lentejas guisadas con una rebanada de pan.
Fajitas con pimientos|ce|pv|carne,pollo|1|Saltea tiras de pollo o res con pimiento y cebolla.
Quesadillas de pollo|ce|ph|gluten,lacteos,pollo|1|Tortilla, queso y pollo deshebrado al comal.
Quesadillas con ensalada y aguacate|ce|pvh|gluten,lacteos|1|Quesadillas al comal con ensalada y aguacate al lado.
Pasta con pollo y jitomate|ce|ph|gluten,pollo|0|Pasta corta con pollo en trozos y salsa de jitomate.
Pasta con salmón|ce|ph|gluten,pescado|0|Pasta con trozos de salmón y hierbas.
Papas al horno con atún|ce|ph|pescado|0|Abre las papas ya horneadas y rellénalas con atún.
Arroz integral con pollo, jitomate y frijoles|ce|pvh|pollo|0|Arroz integral, frijoles negros, pollo y jitomate.
Arroz con frijoles, carne y aguacate|ce|pvh|carne|0|Carne molida guisada, frijoles negros, arroz y aguacate.
Tofu salteado con verduras|ce|pv|soya|1|Dora el tofu en tiras y saltéalo con verduras.
Ensalada de garbanzos y jitomate|ces|pv||1|Garbanzos cocidos, jitomate, pimiento y limón.
Tazón de garbanzos con germinados|ce|pv||1|Garbanzos, zanahoria, hojas verdes y germinados.
Ensalada de frijoles y ejotes|ce|pv||1|Frijoles, garbanzos y ejotes con cebolla y vinagre.
Tazón de verduras con huevo cocido|ce|pvh|huevo|1|Hojas verdes, zanahoria, granos cocidos y huevo.
Hummus con pimiento y apio|s|v||1|Hummus con verdura cruda en tiras.
Edamames con sal|s|p|soya|1|Hiérvelos 5 minutos; limón y poca sal.
Guacamole con zanahorias|s|v||1|Zanahoria en lugar de totopos.
Piña fresca|s|f||1|En trozos, con limón y chile si te gusta.
Naranja en gajos|s|f||1|Fácil de llevar.
Garbanzos especiados|s|p||0|Tuéstalos unos 30 minutos al horno con aceite y especias.
Brochetas de jitomate y queso fresco|s|pv|lacteos|1|Jitomate cherry, queso fresco y albahaca.
Sandía bien fría|s|f||1|En rebanadas, con limón.
Un vaso de frutos rojos|s|f||1|Frescos o congelados.
Un puño de almendras|s||nueces|1|Naturales o tostadas, sin sal.
Un puño de pistaches|s||nueces|1|Sin sal, para llevar.
Un puño de nueces|s||nueces|1|Con una fruta queda más completo.
Huevo cocido|s|p|huevo|1|Deja varios listos en el refri.
Pepino con limón|s|v||1|En rebanadas, con limón y chile.
Fresas|s|f||1|Lávalas y listo.
Omelette de espinaca y queso|de|pv|huevo,lacteos|1|Bate 2 huevos, añade espinaca y queso, y dobla.
Huevos a la mexicana|de|pv|huevo|1|Huevo revuelto con jitomate, cebolla y chile.
Huevos con nopales|de|pv|huevo|1|Saltea los nopales y añade 2 huevos.
Huevo con ejotes|de|pv|huevo|1|Ejotes cocidos en trocitos con huevo revuelto.
Claras con champiñones|de|pv|huevo|1|Champiñones salteados y claras en el mismo sartén.
Huevo estrellado con frijoles|dce|p|huevo|1|Frijoles de la olla, un huevo y salsa casera.
Taquitos de huevo y calabacita|de|pvh|huevo|1|Calabacita salteada con huevo en tortilla de maíz.
Avena con manzana y canela|d|fh|gluten|1|Cuece la avena con manzana en cubos y canela.
Avena con plátano y nueces|d|fh|gluten,nueces|1|Avena cocida, medio plátano y un puño de nueces.
Avena de refri con fresas|ds|pfh|gluten,lacteos|0|Avena con yogur en un frasco toda la noche; fresas al servir.
Yogur natural con papaya|ds|pf|lacteos|1|Papaya en cubos y yogur sin azúcar.
Yogur con mango y chía|ds|pf|lacteos|1|Mango picado y una cucharada de chía.
Queso cottage con piña|ds|pf|lacteos|1|Media taza de queso con piña en trozos.
Tostadas de frijol y queso panela|de|ph|lacteos|1|Tostada horneada, frijoles, panela y jitomate.
Pan integral con queso panela y jitomate|de|pvh|gluten,lacteos|1|Tuesta el pan y monta todo encima.
Pan integral con crema de cacahuate y plátano|ds|fh|gluten,nueces|1|Una capa delgada y plátano en rodajas.
Licuado de fresa y avena|d|pfh|gluten,lacteos|1|Leche, fresas y 2 cucharadas de avena; sin azúcar.
Licuado de papaya y linaza|d|f||1|Papaya, agua o bebida vegetal y una cucharada de linaza.
Fruta picada con semillas|ds|f||1|La fruta que tengas y semillas de calabaza encima.
Tazón de quinoa con fruta|d|fh||0|Quinoa ya cocida, fruta y canela.
Molletes ligeros con pico de gallo|de|pvh|gluten,lacteos|1|Pan integral, frijoles, poco queso y pico de gallo.
Camote con yogur y canela|ds|ph|lacteos|1|Camote cocido, yogur natural y canela.
Tostadas de atún con aguacate|ce|pvh|pescado|1|Atún con jitomate, cebolla y limón sobre tostada horneada.
Ensalada de atún con frijoles|ce|pv|pescado|1|Atún, frijoles escurridos, cebolla, jitomate y limón.
Aguacate relleno de atún|ce|pv|pescado|1|Medio aguacate con atún, jitomate y limón.
Lechuga rellena de atún|ce|pv|pescado|1|Usa las hojas como tortilla.
Ceviche de atún en lata|ce|pv|pescado|1|Atún, pepino, jitomate, cebolla y mucho limón.
Tinga de pollo con tostadas|ce|pvh|pollo|0|Pollo deshebrado con jitomate, cebolla y chipotle.
Tacos de pollo con nopales|ce|pvh|pollo|1|Pollo ya cocido y nopales asados en tortilla de maíz.
Caldo de pollo con verduras|ce|pv|pollo|0|Pollo, zanahoria, calabacita y chayote en una olla.
Pollo con brócoli salteado|ce|pv|pollo|1|Pollo en tiras y brócoli con ajo.
Pollo al limón con arroz integral|ce|ph|pollo|0|Pollo a la plancha con limón y arroz ya cocido.
Pollo al horno con papa y zanahoria|ce|pvh|pollo|0|Todo en una charola con aceite de oliva y orégano.
Pollo con calabacitas y elote|ce|pvh|pollo|0|Guisa todo con jitomate en un solo sartén.
Wrap de pollo y verduras|ce|pvh|gluten,pollo,lacteos|1|Tortilla integral, pollo, lechuga, jitomate y yogur.
Ensalada de pollo con manzana|ce|pvf|pollo|1|Pollo ya cocido, manzana, apio y lechuga.
Brochetas de pollo y pimiento|ce|pv|pollo|0|Alterna pollo y pimiento; al sartén o al horno.
Picadillo de pavo con verduras|ce|pv|pollo|0|Pavo molido con zanahoria, papa y jitomate.
Hamburguesa de pavo sin pan|ce|pv|pollo|0|Pavo molido a la plancha, envuelto en lechuga.
Tortitas de pollo y zanahoria|ce|pv|pollo,huevo|0|Pollo deshebrado, zanahoria rallada y huevo; al sartén.
Res magra con brócoli|ce|pv|carne|1|Tiras de res a fuego alto con brócoli y ajo.
Bistec con nopales asados|ce|pv|carne|1|Bistec delgado, nopales y cebolla a la plancha.
Picadillo de res con verduras|ce|pv|carne|0|Carne molida magra, zanahoria, calabacita y jitomate.
Tacos de bistec con ensalada|ce|pvh|carne|1|Bistec en tiras, tortilla de maíz y ensalada al lado.
Lomo de cerdo con ejotes|ce|pv|carne|0|Lomo magro a la plancha y ejotes al vapor.
Salmón con espárragos|ce|pv|pescado|0|Al horno en la misma charola con limón.
Pescado empapelado con verduras|ce|pv|pescado|0|Envuélvelo con jitomate, cebolla y calabacita; 20 minutos al horno.
Tacos de pescado con col|ce|pvh|pescado|1|Pescado a la plancha, col rallada y limón.
Camarones al ajo con calabacita|ce|pv|pescado|1|Camarones 4 minutos al sartén con ajo y calabacita.
Camarones con arroz y verduras|ce|pvh|pescado|0|Usa arroz ya cocido y la verdura que tengas.
Ceviche de pescado|ce|pv|pescado|0|Pescado ya cocido, picado con limón, pepino y jitomate.
Sardinas con jitomate y pan integral|ce|pvh|pescado,gluten|1|Sardinas de lata, jitomate y cebolla sobre pan.
Sopa de verduras|ce|v||0|Zanahoria, calabacita, ejotes y jitomate en caldo.
Sopa de frijol|ce|p||1|Licúa frijoles con caldo y jitomate; calienta y sirve.
Crema de calabacita sin crema|ce|v||0|Calabacita y cebolla cocidas, licuadas con su caldo.
Crema de brócoli ligera|ce|v||0|Brócoli y papa cocidos, licuados con su caldo.
Sopa de garbanzo con espinaca|ce|pv||1|Garbanzos cocidos, caldo, jitomate y espinaca.
Caldo tlalpeño|ce|pv|pollo|0|Caldo de pollo con garbanzo, zanahoria y chipotle.
Lentejas con arroz|ce|ph||0|Lentejas guisadas sobre arroz integral.
Ensalada de lentejas|ce|pv||1|Lentejas cocidas, pepino, jitomate, cebolla y limón.
Quinoa con verduras salteadas|ce|vh||0|Quinoa cocida y verdura salteada con ajo.
Ensalada de quinoa y pepino|ce|vh||0|Quinoa fría, pepino, jitomate, perejil y limón.
Arroz integral con huevo y verduras|ce|pvh|huevo|1|Arroz ya cocido, verdura picada y huevo al sartén.
Tazón de arroz, frijoles y aguacate|ce|pvh||1|Arroz, frijoles, pico de gallo y aguacate.
Pasta integral con verduras|ce|vh|gluten|0|Pasta con calabacita, jitomate y espinaca.
Pasta integral con atún y jitomate|ce|pvh|gluten,pescado|0|Pasta, atún y salsa casera de jitomate.
Espagueti de calabacita con pollo|ce|pv|pollo|1|Calabacita en tiras delgadas, pollo y jitomate.
Pimientos rellenos de pollo|ce|pv|pollo|0|Rellena con pollo y verdura; 25 minutos al horno.
Calabacitas rellenas de queso panela|ce|pv|lacteos|0|Ahueca, rellena con panela y jitomate, y hornea.
Calabacitas a la mexicana|ce|v||1|Calabacita, elote, jitomate y cebolla en un sartén.
Ensalada de nopales|ce|v||1|Nopales cocidos, jitomate, cebolla, cilantro y limón.
Ensalada de espinaca, fresa y nuez|ce|vf|nueces|1|Espinaca, fresas y unas cuantas nueces.
Ensalada griega|ce|pv|lacteos|1|Pepino, jitomate, cebolla, aceitunas y queso feta.
Ensalada de betabel y naranja|ce|vf||1|Betabel cocido, naranja y hojas verdes.
Ensalada de col y zanahoria|ce|v||1|Todo rallado con limón y un poco de aceite de oliva.
Tacos de champiñones|ce|vh||1|Champiñones con ajo y epazote en tortilla de maíz.
Tacos de frijol y aguacate|ce|pvh||1|Tortilla de maíz, frijoles, aguacate y pico de gallo.
Quesadillas de champiñones|ce|pvh|lacteos|1|Tortilla de maíz, queso y champiñones al comal.
Tostadas de nopales y panela|ce|pvh|lacteos|1|Nopales, panela y salsa sobre tostada horneada.
Coliflor al horno con garbanzos|ce|pv||0|Una charola, aceite de oliva y especias; 30 minutos.
Verduras al horno con pollo|ce|pv|pollo|0|Corta todo parecido y hornea en la misma charola.
Arroz de coliflor con pollo|ce|pv|pollo|1|Coliflor rallada salteada con pollo y verdura.
Tofu a la mexicana|dce|pv|soya|1|Desmorona el tofu y guísalo con jitomate, cebolla y chile.
Tofu con brócoli y arroz|ce|pvh|soya|0|Tofu dorado, brócoli al vapor y arroz ya cocido.
Papa al horno con queso cottage|ce|ph|lacteos|0|Papa con cáscara, queso cottage y cebollín.
Camote relleno de frijoles|ce|ph||0|Camote al horno, frijoles, aguacate y limón.
Panela asada con ensalada|ce|pv|lacteos|1|Dora la panela 2 minutos por lado y sirve con verdura.
Pavo con pepino y aguacate en rollitos|ces|pv|pollo|1|Enrolla el pepino y el aguacate en pechuga de pavo.
Manzana con crema de cacahuate|s|f|nueces|1|Una manzana en rebanadas y una cucharada.
Plátano con canela|s|f||1|En rodajas, con canela.
Pera en rebanadas|s|f||1|Bien lavada y con cáscara.
Mango con chile y limón|s|f||1|En cubos, con chile sin azúcar.
Papaya con limón|s|f||1|Una taza en cubos.
Melón en cubos|s|f||1|Déjalo cortado en el refri.
Uvas congeladas|s|f||1|Lávalas y congélalas; son como un dulce.
Kiwi|s|f||1|Córtalo a la mitad y cómelo con cuchara.
Mandarinas|s|f||1|Dos piezas, fáciles de llevar.
Guayabas|s|f||1|Bien lavadas, enteras o en gajos.
Jícama con limón y chile|s|v||1|En bastones, con chile sin azúcar.
Zanahoria con limón|s|v||1|En bastones, lista en el refri.
Apio con crema de cacahuate|s|v|nueces|1|Dos tallos y una cucharada.
Jitomates cherry con panela|s|pv|lacteos|1|Un puño de jitomates y cubos de queso.
Verduras con yogur y limón|s|pv|lacteos|1|Yogur natural, limón y ajo como aderezo.
Totopos horneados con pico de gallo|s|vh||1|Hornea tortilla de maíz en triángulos.
Palomitas naturales|s|h||1|Hechas en olla, con poca sal.
Yogur natural con nueces|s|p|lacteos,nueces|1|Sin azúcar; dulce con fruta si quieres.
Rollitos de pavo y queso|s|p|pollo,lacteos|1|Dos rebanadas de pavo con queso.
Semillas de calabaza tostadas|s|p||1|Un puño, sin mucha sal.
Cacahuates naturales|s|p|nueces|1|Un puño, sin freír.
Paleta de yogur y fruta|s|pf|lacteos|0|Licúa, congela en moldes y listo.
Licuado de plátano y cacao|s|f|lacteos|1|Leche, plátano y cacao sin azúcar.
Queso panela con orégano|s|p|lacteos|1|En cubos, con orégano y limón.
Chayote cocido con limón|s|v||1|En cubos, con limón y chile.
Elote cocido con limón|s|h||1|Con limón y chile, sin mayonesa.`.split('\n').map(l => { const [name, meals, tags, no, quick, how] = l.split('|'); return { name, meals, tags, no: no ? no.split(',') : [], quick: quick === '1', how }; });
const EVITAR = [['carne', 'Carne roja y cerdo'], ['pollo', 'Pollo'], ['pescado', 'Pescado y mariscos'], ['huevo', 'Huevo'], ['lacteos', 'Lácteos'], ['gluten', 'Gluten'], ['nueces', 'Nueces y cacahuate'], ['soya', 'Soya']];
const APORTA = [['p', 'Proteína'], ['v', 'Verdura'], ['f', 'Fruta']];
const evito = () => (S.settings.find(s => s.id === 'comida') || {}).no || [];
const puedo = x => !x.no.some(k => evito().includes(k));
// Lo que aporta un texto escrito por ti, si reconozco algún alimento de las listas.
function aporta(text) {
  const t = plain(text), d = PLATOS.find(x => plain(x.name) === t); if (d) return d.tags;
  return ALIMENTOS.filter(a => t.includes(plain(a.name).replace(/s$/, ''))).map(a => a.tags).join('');
}
const entrenoHoy = () => { const d = gymWeek().days.find(x => x.date === TODAY); return !!d && (d.plan.length > 0 || d.ws.length > 0); };
function ideasComida(meal, date) {
  const recent = S.journal.filter(j => j.date >= D.add(date, -2) && j.date <= date).flatMap(j => foodOf(j.date).map(f => plain(f.t)));
  const l = PLATOS.filter(x => x.meals.includes(meal) && puedo(x) && (ui.ideaF === 'p' ? x.tags.includes('p') : ui.ideaF === 'v' ? x.tags.includes('v') : ui.ideaF === 'f' ? x.tags.includes('f') : ui.ideaF === 'q' ? x.quick : true));
  return Logic.rankIdeas(l, { have: foodOf(date).map(f => aporta(f.t)).join(''), any: foodOf(date).length > 0, gym: date === TODAY && entrenoHoy(), recent: l.filter(x => recent.includes(plain(x.name))).map(x => x.name), seed: Number(date.slice(8)) });
}
// Dibujo para los platos sin foto: el primer ingrediente que reconozco en el nombre.
const ICONOS = [['huevo|omelette|claras', '🍳'], ['avena|yogur|cottage|quinoa', '🥣'], ['licuado', '🥤'], ['atun|pescado|salmon|sardina', '🐟'], ['camaron', '🦐'], ['sopa|caldo|crema de|lenteja', '🍲'], ['taco|tostada|quesadilla|tinga|totopos', '🌮'], ['wrap', '🌯'], ['pollo|pavo', '🍗'], ['res|bistec|cerdo', '🥩'], ['pasta|espagueti', '🍝'], ['arroz', '🍚'], ['pan |molletes', '🍞'], ['ensalada|lechuga|chayote', '🥗'], ['manzana', '🍎'], ['platano', '🍌'], ['pera', '🍐'], ['mango|papaya', '🥭'], ['melon', '🍈'], ['uvas', '🍇'], ['kiwi', '🥝'], ['mandarina', '🍊'], ['zanahoria', '🥕'], ['jitomate', '🍅'], ['palomitas', '🍿'], ['elote', '🌽'], ['camote', '🍠'], ['papa', '🥔'], ['panela|queso', '🧀'], ['cacahuate|semilla', '🥜'], ['jicama', '🥕'], ['calabacita|coliflor', '🥦'], ['pimiento', '🫑'], ['fruta|guayaba', '🍓'], ['tofu', '🧊'], ['frijol', '🫘']].map(([r, i]) => [new RegExp('(^| )(' + r + ')'), i]);
const iconoPlato = x => (ICONOS.find(([r]) => r.test(plain(x.name))) || [0, '🥬'])[1];
function ideasHtml(meal, date) {
  const all = ideasComida(meal, date), l = all.filter(x => COMIDA_FOTO[x.name]), n = Math.min(4, l.length), at = l.length ? (ui.ideaN || 0) * 4 % l.length : 0, show = Array.from({ length: n }, (_, i) => l[(at + i) % l.length]), mas = all.filter(x => !show.includes(x)), ver = ui.ideaAll ? mas : mas.slice(0, 6);
  return `<section class="ideas"><header class="sh"><h2>${{ d: 'Ideas para el desayuno', c: 'Ideas para la comida', e: 'Ideas para la cena', s: 'Snacks saludables' }[meal]}</h2>${l.length > 4 ? btn('ideaMore', 'Ver otras', { cls: 'link' }) : ''}</header>
  <div class="chips slide" role="group" aria-label="Tipo de idea">${[['', 'Para ti'], ['p', 'Con proteína'], ...(meal === 's' ? [['f', 'Con fruta']] : [['v', 'Con verdura']]), ['q', 'Rápidas']].map(([v, t]) => btn('ideaF', t, { cls: 'chip', pressed: (ui.ideaF || '') === v, d: { v } })).join('')}</div>
  ${show.length ? `<ul class="platos">${show.map(x => `<li>${fotoComida(x.name)}<div><strong>${x.name}</strong><p>${x.how}</p><small>${x.why}${x.quick ? ' · menos de 15 min' : ''}</small>${btn('foodQuick', 'Lo comí', { cls: 'btn small', d: { t: x.name }, aria: 'Anotar ' + x.name })}</div></li>`).join('')}</ul>` : all.length ? '' : '<p class="muted">Con lo que evitas no me queda ninguna de este tipo. Prueba otro filtro.</p>'}
  ${mas.length ? `<h3>Más opciones fáciles</h3><ul class="rows ideal">${ver.map(x => `<li>${COMIDA_FOTO[x.name] ? img(`img/co/${COMIDA_FOTO[x.name]}.jpg`, 'th') : `<span class="th emo" aria-hidden="true">${iconoPlato(x)}</span>`}<span><strong>${x.name}</strong><small>${x.how}</small></span>${btn('foodQuick', 'Lo comí', { cls: 'btn small', d: { t: x.name }, aria: 'Anotar ' + x.name })}</li>`).join('')}</ul>${mas.length > 6 ? btn('ideaAll', ui.ideaAll ? 'Ver menos' : `Ver las ${all.length} opciones`) : ''}` : ''}
  <p class="muted">Ideas generales, no una dieta. ${evito().length ? 'Sin ' + EVITAR.filter(e => evito().includes(e[0])).map(e => e[1].toLowerCase()).join(', ') + '. Si tienes alergias, revisa siempre los ingredientes.' : ''} ${btn('foodAvoid', evito().length ? 'Cambiar lo que evito' : 'Hay cosas que no como', { cls: 'link' })}</p></section>`;
}
const avoidDialog = () => dialog('Lo que no como', `<form data-form="foodAvoid" class="form"><p>Lo quito de las opciones y de las ideas.</p><div class="chips">${EVITAR.map(([v, t]) => `<label class="chip"><input type="checkbox" name="no" value="${v}" ${evito().includes(v) ? 'checked' : ''}>${t}</label>`).join('')}</div><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);

/* ---------- Qué entrenar ---------- */
const BASE = {
  pecho: ['Press de banca', 'Press inclinado con mancuernas', 'Aperturas en máquina', 'Press de pecho en máquina', 'Cruce de poleas', 'Flexiones'], espalda: ['Jalón al pecho', 'Remo con mancuerna', 'Remo en polea', 'Remo en máquina', 'Remo con barra', 'Jalón con agarre cerrado'],
  hombros: ['Press de hombros con mancuernas', 'Elevaciones laterales', 'Pájaros en máquina', 'Press de hombros en máquina', 'Face pull', 'Elevaciones laterales en polea'], biceps: ['Curl con mancuernas', 'Curl martillo', 'Curl en polea', 'Curl con barra Z', 'Curl predicador'],
  triceps: ['Extensión de tríceps con cuerda', 'Extensión sobre la cabeza en polea', 'Extensión de tríceps en polea', 'Press francés', 'Fondos en máquina'], antebrazo: ['Curl de muñeca', 'Curl de muñeca inverso', 'Curl inverso con barra'],
  cuadriceps: ['Prensa de piernas', 'Sentadilla goblet', 'Extensión de cuádriceps', 'Sentadilla', 'Zancadas', 'Sentadilla búlgara'], femoral: ['Peso muerto rumano con mancuernas', 'Curl femoral sentado', 'Curl femoral acostado', 'Peso muerto rumano'], gluteo: ['Hip thrust', 'Abducción en máquina', 'Puente de glúteo', 'Patada de glúteo en polea'],
  pantorrilla: ['Elevación de gemelos de pie en máquina', 'Elevación de gemelos sentado', 'Elevación de gemelos en prensa'], abdomen: ['Plancha', 'Abdominales en polea', 'Elevación de rodillas colgado', 'Bicho muerto', 'Abdominales en máquina'], completo: ['Swing con pesa rusa', 'Thruster', 'Caminata del granjero'], cardio: ['Caminar en cinta inclinada', 'Elíptica', 'Bicicleta', 'Máquina de remo']
};
function recoGym() {
  const w = gymWeek(), done = doneWorkouts(), can = l => l.filter(g => BASE[g]);
  if (done.some(x => x.date === TODAY)) return null;
  const n = w.next.map(d => ({ ...d, left: can(d.left) })).filter(d => d.left.length)[0], any = w.days.some(d => d.plan.length); let run = 0; while (done.some(x => x.date === D.add(TODAY, -1 - run))) run++;
  const rest = run >= 3 ? `Llevas ${run} días seguidos entrenando. Descansar hoy también cuenta.` : '';
  if (n) { const late = n.date < TODAY, soon = n.date > TODAY, day = DIAS[D.dow(n.date)]; return { groups: n.left, soon, rest, why: soon ? `Hoy no tienes nada previsto. Lo siguiente es el ${day}, pero puedes adelantarlo.` : late ? `Quedó pendiente del ${day}.` : 'Es lo que tienes previsto para hoy.' }; }
  if (any) return { done: true };
  const last = g => done.filter(x => groupsOf(x.items).includes(g)).map(x => x.date).sort().pop() || '', c = Logic.oldestGroup(Object.values(EJEMPLO).map(groups => ({ groups, last: groups.map(last).sort().pop() })));
  return { groups: c.groups, rest, why: c.last ? `Es lo que llevas más tiempo sin entrenar: ${plural(D.diff(c.last, TODAY), 'día', 'días')}.` : done.length ? 'Todavía no lo has entrenado.' : 'Aún no tengo datos tuyos: es un buen punto de partida.' };
}
// Primero lo que ya haces, para que se note el avance; fuera lo que anotaste con dolor.
function recoItems(groups) {
  const per = groups.length === 1 ? 4 : groups.length === 2 ? 3 : 2, hist = new Map(S.exercises.map(e => [plain(e.name), Logic.exerciseHistory(e.id, S.workouts)]).filter(x => x[1].length));
  return groups.slice(0, 4).flatMap((g, i) => {
    const mine = S.exercises.filter(e => groupOf(e) === g && hist.has(plain(e.name))).map(e => e.name), pain = n => { const h = hist.get(plain(n)); return h && h[h.length - 1].pain; };
    const l = [...new Set([...mine, ...BASE[g]])].filter(n => !pain(n)), k = Math.min(g === 'cardio' ? 1 : groups.length === 2 && i ? 2 : per, l.length), at = (ui.recoN || 0) * k;
    return Array.from({ length: k }, (_, j) => l[(at + j) % l.length]);
  }).map(name => { const ex = findEx(name) || fromCatalog(findCat(name)), s = Logic.suggest(ex, S.workouts, TODAY); return { ex, sets: ex.kind === 'cardio' ? 1 : 3, text: ex.kind === 'cardio' ? '15 a 20 minutos, a tu ritmo' : ex.kind === 'time' ? '3 series de 20 a 40 segundos' : `3 series de ${ex.repMin || 8} a ${ex.repMax || 12}${s.weight ? ` · ${s.kind === 'up' ? 'sube a' : 'con'} ${fmt(s.weight)} kg` : ''}` }; });
}
function recoCard() {
  const r = recoGym(); if (!r) return '';
  if (r.done) return '<section class="card reco"><p class="tag">Recomendación</p><h2>Ya hiciste lo de esta semana</h2><p class="muted">Descansa, o elige abajo un músculo si te apetece más.</p></section>';
  const open = !r.soon || ui.recoOpen, items = open ? recoItems(r.groups) : [];
  return `<section class="card reco"><div class="rh">${fotoMus(r.groups[0])}<div><p class="tag">${r.soon ? 'Lo siguiente' : 'Recomendado para hoy'}</p><h2>${muscles(r.groups.slice(0, 4))}</h2></div></div><p class="muted">${r.why}${r.rest ? ' ' + r.rest : ''}</p>
  ${open ? `<ol class="rows">${items.map(i => `<li><button type="button" data-act="exLog" data-n="${esc(i.ex.name)}">${fotoEj(i.ex.name)}<span><strong>${esc(i.ex.name)}</strong><small>${i.text}</small></span></button></li>`).join('')}</ol><div class="row">${btn('recoStart', 'Empezar', { cls: 'btn primary' })}${btn('recoMore', 'Cambiar ejercicios', { cls: 'link' })}</div><p class="muted">Elige un peso que controles. Si algo duele, para.</p>` : btn('recoOpen', 'Ver el entrenamiento')}</section>`;
}
