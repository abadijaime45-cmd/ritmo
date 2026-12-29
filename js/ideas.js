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
const PLATOS = `Huevos con nopales y frijoles|d|pv|huevo|1|Saltea los nopales, añade 2 huevos y sirve con frijoles.
Avena con plátano y nueces|d|fh|gluten,nueces|1|Cuece la avena con leche o agua y ponle el plátano encima.
Yogur con fruta y avena|ds|pfh|lacteos,gluten|1|Yogur natural, fruta picada y un puño de avena.
Pan tostado con aguacate y huevo|de|ph|gluten,huevo|1|Tuesta el pan, machaca el aguacate y pon el huevo encima.
Omelette de espinaca y champiñones|de|pv|huevo|1|Saltea las verduras, vierte 2 o 3 huevos y dobla.
Tacos de huevo con frijoles|d|ph|huevo|1|Huevo revuelto y frijoles en tortilla de maíz.
Licuado de plátano, avena y yogur|ds|pfh|lacteos,gluten|1|Licúa todo con hielo.
Fruta con crema de cacahuate|ds|f|nueces|1|Manzana o plátano en rebanadas con una cucharada.
Pollo con arroz y brócoli|ce|pvh|pollo|0|Pollo a la plancha, arroz blanco y brócoli al vapor.
Carne asada con nopales y frijoles|ce|pv|carne|0|Asa la carne y los nopales; acompaña con frijoles de olla.
Pescado con camote y ensalada|ce|pvh|pescado|0|Pescado a la plancha y camote al horno.
Bowl de atún, arroz y pepino|ce|pvh|pescado|1|Atún escurrido, arroz ya cocido, pepino, zanahoria y limón.
Lentejas con verduras|ce|pv||0|Cuece las lentejas con zanahoria, jitomate y cebolla.
Pasta con pollo y verduras|ce|pvh|gluten,pollo|0|Pasta corta, pollo en trozos, calabacita y jitomate.
Tinga de pollo en tostadas con lechuga|ce|pvh|pollo|0|Pollo deshebrado con jitomate y chipotle, mucha lechuga encima.
Fajitas de res con pimientos|ce|pvh|carne|1|Saltea tiras de res con pimiento y cebolla; sirve con tortillas.
Camarones al ajo con arroz y ensalada|ce|pvh|pescado|1|Saltea los camarones con ajo y sirve con arroz ya cocido.
Tofu salteado con verduras y arroz|ce|pvh|soya|1|Dora el tofu, añade verduras y un poco de limón.
Bowl de frijoles, arroz y aguacate|ce|pvh||1|Frijoles, arroz, jitomate, lechuga, elote y aguacate.
Sopa de verduras con pollo|ce|pv|pollo|0|Caldo con calabacita, zanahoria, chayote y pollo.
Ensalada de atún con aguacate|ce|pv|pescado|1|Lechuga, jitomate, atún, aguacate y limón.
Quesadillas con champiñones y ensalada|e|pvh|lacteos|1|Tortilla de maíz, queso y champiñones; ensalada al lado.
Papa rellena de pollo y brócoli|ce|pvh|pollo|0|Papa al horno abierta con pollo deshebrado y brócoli.
Ensalada de garbanzos y jitomate|ces|pv||1|Garbanzos cocidos, jitomate, pepino, cebolla y limón.
Jícama y pepino con limón|s|v||1|Pica todo y ponle limón y chile.
Yogur con fresas|s|pf|lacteos|1|Un tazón de yogur natural con fresas picadas.
Manzana con un puño de nueces|s|f|nueces|1|Para llevar.
Huevo duro con zanahoria|s|pv|huevo|1|Deja varios huevos cocidos en el refri.
Batido de proteína con plátano|s|pf|lacteos|1|Licúa la proteína con plátano y agua o leche.
Hummus con zanahoria y pepino|s|v||1|Garbanzos molidos con limón; sirve con verdura cruda.`.split('\n').map(l => { const [name, meals, tags, no, quick, how] = l.split('|'); return { name, meals, tags, no: no ? no.split(',') : [], quick: quick === '1', how }; });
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
  const l = PLATOS.filter(x => x.meals.includes(meal) && puedo(x) && (ui.ideaF === 'p' ? x.tags.includes('p') : ui.ideaF === 'v' ? x.tags.includes('v') : ui.ideaF === 'q' ? x.quick : true));
  return Logic.rankIdeas(l, { have: foodOf(date).map(f => aporta(f.t)).join(''), any: foodOf(date).length > 0, gym: date === TODAY && entrenoHoy(), recent: l.filter(x => recent.includes(plain(x.name))).map(x => x.name), seed: Number(date.slice(8)) });
}
function ideasHtml(meal, date) {
  const l = ideasComida(meal, date), n = Math.min(3, l.length), at = l.length ? (ui.ideaN || 0) * 3 % l.length : 0, show = Array.from({ length: n }, (_, i) => l[(at + i) % l.length]);
  return `<section class="ideas"><header class="sh"><h2>Ideas para ${{ d: 'el desayuno', c: 'la comida', e: 'la cena', s: 'entre comidas' }[meal]}</h2>${l.length > 3 ? btn('ideaMore', 'Ver otras', { cls: 'link' }) : ''}</header>
  <div class="chips slide" role="group" aria-label="Tipo de idea">${[['', 'Para ti'], ['p', 'Con proteína'], ['v', 'Con verdura'], ['q', 'Rápidas']].map(([v, t]) => btn('ideaF', t, { cls: 'chip', pressed: (ui.ideaF || '') === v, d: { v } })).join('')}</div>
  ${show.length ? `<ul class="rows">${show.map(x => `<li><div><strong>${x.name}</strong><p>${x.how}</p><small>${x.why}${x.quick ? ' · menos de 15 min' : ''}</small></div>${btn('foodQuick', 'La comí', { cls: 'btn small', d: { t: x.name }, aria: 'Anotar ' + x.name })}</li>`).join('')}</ul>` : '<p class="muted">Con lo que evitas no me queda ninguna de este tipo. Prueba otro filtro.</p>'}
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
  return `<section class="card reco"><p class="tag">${r.soon ? 'Lo siguiente' : 'Recomendado para hoy'}</p><h2>${muscles(r.groups.slice(0, 4))}</h2><p class="muted">${r.why}${r.rest ? ' ' + r.rest : ''}</p>
  ${open ? `<ol class="rows">${items.map(i => `<li><button type="button" data-act="exLog" data-n="${esc(i.ex.name)}"><strong>${esc(i.ex.name)}</strong><small>${i.text}</small></button></li>`).join('')}</ol><div class="row">${btn('recoStart', 'Empezar', { cls: 'btn primary' })}${btn('recoMore', 'Cambiar ejercicios', { cls: 'link' })}</div><p class="muted">Elige un peso que controles. Si algo duele, para.</p>` : btn('recoOpen', 'Ver el entrenamiento')}</section>`;
}
