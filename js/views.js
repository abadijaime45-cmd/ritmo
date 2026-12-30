/* Pantallas. Cada función devuelve HTML a partir del estado; todo texto del usuario pasa por esc(). */
const NAV = [['hoy', 'Hoy'], ['habitos', 'Hábitos'], ['gimnasio', 'Entrenar'], ['comida', 'Comida'], ['progreso', 'Progreso'], ['calendario', 'Calendario'], ['objetivos', 'Objetivos'], ['reflexion', 'Diario'], ['logros', 'Logros'], ['ajustes', 'Ajustes']];
const MAIN = ['hoy', 'habitos', 'gimnasio', 'comida', 'progreso'];
const ABOUT = { calendario: 'Tu mes de un vistazo', progreso: 'Qué funciona y qué conviene cambiar', objetivos: 'A dónde quieres llegar', reflexion: 'Cómo te sientes y qué has aprendido', logros: 'Puntos, retos y recompensas', ajustes: 'Copias, sincronización y aspecto' };
const head = (title, sub = '', right = '') => `<header class="top"><div><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div class="row">${right}</div></header>`;
const pager = (act, label, next = true) => `<div class="pager">${ib(act, 'prev', 'Anterior', { n: -1 })}<strong>${label}</strong>${btn(act, icon('next'), { cls: 'ib', aria: 'Siguiente', d: { n: 1 }, dis: !next })}</div>`;
const V = {};

/* ---------- Hoy ---------- */
function habitRow(h, date) {
  const e = IDX.get(Logic.entryId(h.id, date)), v = e && !e.rest ? Number(e.value) || 0 : 0, l = Logic.levelOf(h, date, e), g = Logic.configAt(h, date).goals;
  const pp = Logic.periodProgress(h, IDX, date, TODAY), sum = pp && pp.sum, done = sum ? pp.done >= pp.quota : Logic.isDone(h, date, IDX), numeric = isNum(h), d = { id: h.id }, bits = [];
  if (l === 'rest') bits.push('Descanso');
  else if (sum) bits.push(`<b>${fmt(pp.done)}</b> de ${fmt(pp.quota)} ${esc(h.unit)} ${THIS[pp.unit]}`, v ? 'hoy ' + fmt(v) : '');
  else if (numeric) bits.push(`<b>${fmt(v)}</b> de ${fmt(g.target)} ${esc(h.unit)}`, l === 'min' ? 'mínimo hecho' : l === 'ideal' ? '¡ideal!' : '');
  else if (h.type === 'list') bits.push(`${v} de ${g.target}`);
  else if (h.type === 'rating') bits.push(v ? `Nota: <b>${fmt(v)}</b> de ${h.scale}` : 'Ponle una nota');
  if (pp && !sum) bits.push(`${pp.done} de ${pp.quota} ${THIS[pp.unit]}`);
  if (e && e.note) bits.push('con nota escrita');
  // Un solo botón. Si son muchos toques hasta la meta, abre la ficha para escribir la cantidad.
  const near = numeric && g.target / (h.step || 1) <= 6, part = sum ? pp.done / pp.quota : v / g.target, full = numeric && l !== 'rest' ? part >= 1 : done; // con el mínimo cuenta, pero se puede seguir sumando
  const ctl = h.type === 'workout' && !done ? btn('startAny', 'Entrenar', { cls: 'btn small' }) : h.type === 'list' || h.type === 'rating' ? '' : numeric && !full ? btn(near ? 'step' : 'entry', icon('plus'), { cls: 'tick add', aria: near ? `Sumar ${fmt(h.step)} ${h.unit} a ${h.name}` : 'Anotar ' + h.name, d: { ...d, n: 1 } }).replace('<button', `<button style="--p:${Math.min(100, Math.round(part * 100)) || 0}%"`) : btn(numeric ? 'entry' : 'toggle', icon('check'), { cls: 'tick', aria: (numeric ? 'Corregir ' : done ? 'Desmarcar ' : 'Completar ') + h.name, pressed: done, d });
  return `<li class="habit ${full ? 'done' : ''}" style="${colorOf(h.categoryId)}"><button type="button" class="hname" data-act="entry" data-id="${esc(h.id)}">${bubble(h)}<span><strong>${esc(h.name)}</strong>${bits.filter(Boolean).length ? `<small>${bits.filter(Boolean).join(' · ')}</small>` : ''}</span></button>
  <div class="ctl">${ctl}</div>
  ${h.type === 'rating' ? `<div class="rate${h.scale === 5 ? ' stars' : ''}" role="group" aria-label="Nota de ${esc(h.name)}">${Array.from({ length: h.scale }, (_, i) => btn('rate', h.scale === 5 ? '★' : i + 1, { cls: h.scale === 5 ? (i < v ? 'on' : '') : v === i + 1 ? 'on' : '', aria: (i + 1) + ' de ' + h.scale, pressed: v === i + 1, d: { ...d, v: i + 1 } })).join('')}</div>` : ''}${h.type === 'list' ? `<div class="chips">${h.items.map(i => btn('item', esc(i.name), { cls: 'chip', pressed: !!(e && (e.items || []).includes(i.id)), d: { ...d, item: i.id } })).join('')}</div>` : ''}</li>`;
}
const ring = (done, total, big = `${done}/${total}`) => `<div class="ring" style="--p:${total ? done / total * 100 : 0}%" role="img" aria-label="${done} de ${total}"><b>${big}</b></div>`;
function strip(date) {
  const a = D.weekStart(date);
  return `<nav class="strip" aria-label="Días">${D.range(a, D.add(a, 6)).map((d, i) => { const r = d > TODAY ? { due: 0 } : Logic.dayStats(S.habits, IDX, d); return `<button type="button" data-act="openDay" data-date="${d}" ${d > TODAY ? 'disabled' : ''} ${d === date ? 'aria-current="date"' : ''} aria-label="${cap(long(d))}${r.due ? ': ' + r.done + ' de ' + r.due : ''}" style="--p:${r.due ? r.done / r.due * 100 : 0}%"><span>${DIAS[i][0].toUpperCase()}</span><i>${Number(d.slice(8))}</i></button>`; }).join('')}</nav>`;
}
/* Hoy por momentos: primero lo de ahora, abierto; lo demás, plegado si hay muchos hábitos. */
const MOMENTS = [['mañana', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']];
function momentGroups(list, date) {
  const now = date === TODAY ? Logic.momentAt(new Date().getHours()) : '', loose = h => { const f = Logic.configAt(h, date).freq; return Logic.isQuota(f) && f.kind !== 'perWeek'; }, few = list.length <= 6;
  const of = k => list.filter(h => (MOMENTS.some(m => m[0] === h.moment) ? h.moment : loose(h) ? 'libre' : 'todo') === k);
  const all = [...MOMENTS.map(([k, t]) => ({ k, t, now: k === now })), { k: 'todo', t: 'A cualquier hora' }, { k: 'libre', t: 'Sin día fijo' }].map(g => ({ ...g, l: of(g.k) })).filter(g => g.l.length);
  const rank = g => g.now ? 0 : g.k === 'todo' ? 1 : g.k === 'libre' ? 3 : 2;
  if (now) all.sort((a, b) => rank(a) - rank(b));
  return all.map(g => ({ ...g, id: now + '|' + g.k, open: ui.sect[now + '|' + g.k] ?? (few || !now || g.now || g.k === 'todo') }));
}
function groupHtml(g, date, n) {
  const rows = `<ul class="habits" id="g-${g.k}" ${g.open || n === 1 ? '' : 'hidden'}>${g.l.map(h => habitRow(h, date)).join('')}</ul>`; if (n === 1) return rows;
  const due = g.l.filter(h => !Logic.isQuota(Logic.configAt(h, date).freq) && Logic.level(h, date, IDX) !== 'rest'), ok = due.filter(h => Logic.isDone(h, date, IDX)).length;
  const count = !due.length ? plural(g.l.length, 'hábito', 'hábitos') : ok === due.length ? 'Listo' : `${ok} de ${due.length}`;
  return `<h2 class="gh sect"><button type="button" data-act="sect" data-id="${g.id}" data-open="${g.open ? 1 : ''}" aria-expanded="${!!g.open}" aria-controls="g-${g.k}"><span>${g.t}${g.now ? ' <b>Ahora</b>' : ''}</span><small>${count}</small></button></h2>${rows}`;
}
function momentsDialog() {
  const l = sorted(activeHabits());
  dialog('Momento de cada hábito', `<form data-form="moments" class="form"><p>Así se ordenan en Hoy.</p><div class="rem">${l.map(h => `<label>${bubble(h)}<span><strong>${esc(h.name)}</strong><small>${planHtml(h)}</small></span><select name="m-${esc(h.id)}" aria-label="Momento de ${esc(h.name)}">${opts([['', 'Cualquiera'], ...MOMENTS], h.moment || '')}</select></label>`).join('')}</div><p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`, true);
}
V.hoy = () => {
  if (!S.habits.length) return V.inicio();
  const date = ui.date || TODAY, list = sorted(S.habits.filter(h => Logic.isScheduled(h, date))), mine = activeHabits(), first = mine.map(h => h.startDate).sort()[0];
  const fixed = list.filter(h => !Logic.isQuota(Logic.configAt(h, date).freq) && Logic.level(h, date, IDX) !== 'rest'), ok = fixed.filter(h => Logic.isDone(h, date, IDX)).length, left = fixed.length - ok;
  const j = S.journal.find(x => x.id === date), hr = new Date().getHours(), hi = hr < 6 ? 'Buenas noches' : hr < 13 ? 'Buenos días' : hr < 21 ? 'Buenas tardes' : 'Buenas noches';
  const groups = momentGroups(list, date);
  const wait = !list.length && first && first > date, days = wait ? D.diff(date, first) : 0;
  const msg = wait ? `Empiezas el ${dt(first, { day: 'numeric', month: 'long' })}` : !list.length ? 'Día libre' : !fixed.length ? 'Hoy, a tu aire' : !left ? '¡Todo hecho!' : ok ? (left === 1 ? 'Te queda 1' : 'Te quedan ' + left) : plural(left, 'hábito', 'hábitos') + ' para hoy';
  return `<div class="cover"><header class="top"><div><p class="muted">${date === TODAY ? hi + (yo() ? ', ' + esc(yo().name) : '') : cap(long(date))}</p><h1>${date === TODAY || !fixed.length ? msg : `${ok} de ${fixed.length} hechos`}</h1></div>${wait ? ring(0, days, `${days}<small>${days === 1 ? 'día' : 'días'}</small>`) : fixed.length ? ring(ok, fixed.length) : ''}</header>${strip(date)}${date !== TODAY ? btn('goToday', 'Volver a hoy', { cls: 'link' }) : ''}</div>
  <div class="cols"><section>
    ${date === TODAY ? weekCard() : ''}${wait ? `<h2 class="gh">Mientras tanto</h2><div class="cat"><a class="pickc" href="#habitos">${icon('habitos')}<span><strong>Revisa tus hábitos</strong><small>Tienes ${mine.length} preparados</small></span></a><a class="pickc" href="#gimnasio">${icon('gimnasio')}<span><strong>Arma tu semana de gimnasio</strong><small>Qué músculo toca cada día</small></span></a><a class="pickc" href="#progreso" data-act="bodyGo">${icon('progreso')}<span><strong>Anota tu punto de partida</strong><small>Peso y medidas, para comparar después</small></span></a></div>` : ''}
    ${groups.map(g => groupHtml(g, date, groups.length)).join('')}${!list.length && !wait ? '<p class="muted">Ningún hábito toca este día. <a href="#habitos">Elegir hábitos</a></p>' : ''}
  </section><aside>${moodCard(date, j)}${date === TODAY ? foodCard() + sideToday() : ''}</aside></div>`;
};
const MOODS = ['Muy bajo', 'Bajo', 'Normal', 'Bueno', 'Muy bueno'];
const scale = (name, v, date) => `<div class="scale" role="group" aria-label="${name === 'mood' ? 'Ánimo' : 'Energía'}">${MOODS.map((m, i) => btn('mood', i + 1, { cls: '', pressed: v === i + 1, aria: m, d: { k: name, v: i + 1, date } })).join('')}</div>`;
const moodCard = (date, j = {}) => `<section class="card"><h2>¿Cómo estás?</h2><div class="kv"><span>Ánimo</span>${scale('mood', j.mood, date)}<span>Energía</span>${scale('energy', j.energy, date)}</div>${btn('writeDay', j.text ? 'Seguir escribiendo' : 'Escribir en el diario', { cls: 'link', d: { date } })}</section>`;
function sideToday() {
  const tips = Logic.insights(S, IDX, TODAY), goals = S.goals.filter(g => g.status === 'active').sort((a, b) => b.priority - a.priority || (a.dueDate < b.dueDate ? -1 : 1)).slice(0, 3);
  return `${tips.length ? tipCard(tips[0]) : ''}
  ${goals.length ? `<section class="card"><h2>Objetivos</h2>${goals.map(g => { const x = Logic.goalDiagnosis(g, IDX, S.habits, TODAY); return `<a class="mini" href="#objetivos"><span>${esc(g.title)}</span><span>${pct(x.progress)}</span>${bar(x.progress, 'Avance ' + pct(x.progress))}</a>`; }).join('')}</section>` : ''}`;
}
const levelCard = () => { const i = Logic.levelInfo(Logic.xpTotal(S.habits, IDX)); return `<section class="card"><h2>Nivel ${i.level}</h2>${bar(i.progress, 'Progreso de nivel')}<p class="muted">Faltan ${fmt(i.next - Logic.xpTotal(S.habits, IDX), 0)} puntos para el nivel ${i.level + 1}</p></section>`; };
const tipCard = i => `<section class="card tipc"><p class="tag">${i.kind === 'patrón' ? 'Patrón en tus datos' : 'Idea según tus datos'}</p><h2>${esc(i.title)}</h2><p>${esc(i.why)}</p><div class="row">${i.action ? btn('tipApply', esc(i.action), { cls: 'btn small primary', d: { id: i.id } }) : ''}${btn('tipDismiss', i.action ? 'No, gracias' : 'Entendido', { cls: 'btn small', d: { id: i.id } })}</div></section>`;
V.inicio = () => `${head('Elige tus primeros hábitos', 'Con dos o tres basta. Luego decides cuánto, cuándo y cómo calificarlos.')}
  <form data-form="onboard" class="pick">${TEMPLATES.map((t, i) => t.pop ? `<label><input type="checkbox" name="t" value="${i}">${bubble(t)}<span><strong>${t.name}</strong><small>${planHtml(t, t)}</small></span></label>` : '').join('')}
  <div class="row full"><button class="btn primary">Empezar con los elegidos</button><a class="btn" href="#habitos">Ver todos los hábitos</a>${btn('demoOn', 'Ver un ejemplo con datos inventados', { cls: 'link' })}</div></form>
  <p>¿Ya usas Ritmo en otro dispositivo? ${btn('syncForm', 'Conéctalo antes de crear nada', { cls: 'link' })}</p><p class="muted">Todo se guarda en este navegador. Sincronizar es opcional.</p>`;

/* ---------- Calendario ---------- */
V.calendario = () => {
  const c = ui.calDate || TODAY, m = ui.calMode, cell = (d, big) => { const r = d > TODAY ? { rate: null } : Logic.dayStats(S.habits, IDX, d), w = S.workouts.some(x => x.date === d && x.status === 'done'); return `<button type="button" class="cell ${heat(r.rate)}${d === TODAY ? ' now' : ''}" data-act="openDay" data-date="${d}" ${d > TODAY ? 'disabled' : ''} aria-label="${long(d)}${r.due ? ': ' + r.done + ' de ' + r.due : ''}"${big ? '' : ` data-tip="${short(d)}${r.due ? ': ' + r.done + ' de ' + r.due : ''}"`}>${big ? `<span>${Number(d.slice(8))}</span><small>${r.due ? r.done + '/' + r.due : ''}</small>${w ? '<em title="Entrenamiento">●</em>' : ''}` : ''}</button>`; };
  let label, body, next;
  if (m === 'week') {
    const a = D.weekStart(c), days = D.range(a, D.add(a, 6)), hs = sorted(S.habits.filter(h => days.some(d => Logic.isScheduled(h, d)))); label = short(a) + ' – ' + short(days[6]); next = days[6] < TODAY;
    body = `<div class="scroll"><table class="matrix"><thead><tr><th>Hábito</th>${days.map((d, i) => `<th>${DIAS[i][0].toUpperCase()}<br>${Number(d.slice(8))}</th>`).join('')}</tr></thead><tbody>${hs.map(h => `<tr><th scope="row">${esc(h.name)}</th>${days.map(d => { const l = Logic.level(h, d, IDX), s = Logic.isScheduled(h, d); return `<td>${s && d <= TODAY ? `<button type="button" class="lv ${l}" data-act="entry" data-id="${esc(h.id)}" data-date="${d}" aria-label="${esc(h.name)}, ${long(d)}: ${LEVELS[l]}">${l === 'rest' ? '–' : Logic.isDone(h, d, IDX) ? icon('check') : l === 'partial' ? '·' : ''}</button>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="muted">Toca una casilla para ver o corregir el registro.</p>`;
  } else if (m === 'year') {
    const y = c.slice(0, 4), a = y + '-01-01', b = y + '-12-31'; label = y; next = b < TODAY;
    const t = Logic.compliance(S.habits, IDX, a, b, TODAY);
    body = `<div class="year">${Array.from({ length: 12 }, (_, i) => { const s = D.addMonths(a, i), e = D.monthEnd(s), r = Logic.compliance(S.habits, IDX, s, e, TODAY); return `<section><h3>${cap(dt(s, { month: 'long' }))} <small class="muted">${r.rate == null ? '' : pct(r.rate)}</small></h3><div class="grid7 mini7">${'<span></span>'.repeat(D.dow(s))}${D.range(s, e).map(d => cell(d)).join('')}</div></section>`; }).join('')}</div>${heatLegend}<p class="muted">Cumplimiento del año: ${pct(t.rate)}.</p>`;
  } else {
    const s = D.monthStart(c), e = D.monthEnd(c); label = cap(dt(s, { month: 'long', year: 'numeric' })); next = e < TODAY; const r = Logic.compliance(S.habits, IDX, s, e, TODAY);
    body = `<div class="grid7 dows">${DIAS.map(d => `<span>${d.slice(0, 3)}</span>`).join('')}</div><div class="grid7">${'<span></span>'.repeat(D.dow(s))}${D.range(s, e).map(d => cell(d, 1)).join('')}</div>${heatLegend}<p class="muted">Cumplimiento del mes: ${pct(r.rate)}. Toca un día para verlo o corregirlo.</p>`;
  }
  return head('Calendario', '', seg('calMode', [['day', 'Día'], ['week', 'Semana'], ['month', 'Mes'], ['year', 'Año']], m, 'Vista')) + pager('calMove', label, next) + body;
};

/* ---------- Hábitos ---------- */
V.habitos = () => {
  const tab = S.habits.length ? ui.habTab : 'elegir', gone = ui.hState === 'archived', names = new Set(S.habits.filter(h => !h.archivedAt).map(h => plain(h.name)));
  const top = head('Hábitos', '', S.habits.length ? seg('habTab', [['mios', 'Los míos'], ['elegir', 'Añadir']], tab, 'Sección') : '');
  if (tab === 'elegir') {
    const cats = CATEGORIES.filter(c => !ui.cat || c.id === ui.cat);
    return `${top}<div class="chips slide" role="group" aria-label="Tema">${[{ id: '', name: 'Todos' }, ...CATEGORIES].map(c => btn('cat', c.name, { cls: 'chip', pressed: ui.cat === c.id, d: { v: c.id } })).join('')}</div>
    <p class="muted">Toca + para añadirlo ya, o el nombre para ajustarlo antes. ${btn('newHabit', 'Crear uno desde cero', { cls: 'link' })}</p>
    ${cats.map(c => `<h2 class="gh">${c.name}</h2><ul class="habits two-c">${TEMPLATES.map((t, i) => { const has = names.has(plain(t.name)); return t.categoryId !== c.id ? '' : `<li class="habit" style="--c:var(--s${c.color})"><button type="button" class="hname" data-act="design" data-i="${i}"><span class="em" aria-hidden="true">${t.icon}</span><span><strong>${t.name}</strong><small>${planHtml(t, t)}</small></span></button><div class="ctl">${has ? `<span class="has">${icon('check')}<small>Lo tienes</small></span>` : btn('quickAdd', icon('plus'), { cls: 'tick add', aria: 'Añadir ' + t.name, d: { i } })}</div></li>`; }).join('')}</ul>`).join('')}`;
  }
  const l = sorted(S.habits).filter(h => gone === !!h.archivedAt), row = h => { const paused = (h.pauses || []).some(p => !p.to), k = Logic.streak(h, IDX, TODAY);
    return `<li class="habit" style="${colorOf(h.categoryId)}"><button type="button" class="hname" data-act="habitInfo" data-id="${esc(h.id)}">${bubble(h)}<span><strong>${esc(h.name)}</strong><small>${planHtml(h)}${paused && !gone ? ' · en pausa' : k.current > 1 ? ' · racha de ' + streakText(k.current, k.unit) : ''}</small></span></button>
    <div class="ctl">${ui.order ? ib('move', 'up', 'Subir ' + h.name, { id: h.id, n: -1 }) + ib('move', 'down', 'Bajar ' + h.name, { id: h.id, n: 1 }) : `<span class="go" aria-hidden="true">${icon('next')}</span>`}</div></li>`; };
  const first = l.map(h => h.startDate).sort()[0], parts = ui.order || gone ? [['', l]] : [...MOMENTS, ['', 'A cualquier hora']].map(([m, t]) => [t, l.filter(h => (h.moment || '') === m)]).filter(x => x[1].length);
  return `${top}<div class="row between"><p class="muted">${gone ? 'Archivados. Su historial sigue guardado.' : ui.order ? 'Usa las flechas para ordenar.' : `${plural(l.length, 'hábito', 'hábitos')}${first && first > TODAY ? ', desde el ' + dt(first, { day: 'numeric', month: 'long' }) : ''}`}</p>${ui.order ? btn('order', 'Listo', { cls: 'btn small primary' }) : gone ? btn('archived', 'Volver', { cls: 'btn small' }) : btn('organize', 'Organizar', { cls: 'btn small' })}</div>
  ${parts.map(([t, x]) => `${t ? `<h2 class="gh">${t}</h2>` : ''}<ul class="habits two-c">${x.map(row).join('') || '<li class="muted">No hay ninguno aquí.</li>'}</ul>`).join('')}`;
};
function organizeDialog() {
  const old = S.habits.filter(h => h.archivedAt).length, r = (act, t, s) => `<li><button type="button" data-act="${act}"><strong>${t}</strong><small>${s}</small></button></li>`;
  dialog('Organizar', `<ul class="rows">${r('moments', 'Momento del día', 'Mañana, tarde o noche')}${r('reminders', 'Horas de aviso', 'Para que el teléfono te lo recuerde')}${r('order', 'Orden', 'Cuál va primero')}${r('categories', 'Categorías', 'Nombres y colores')}${old ? r('archived', 'Archivados', plural(old, 'hábito', 'hábitos')) : ''}</ul>`);
}
const MEASURE = [['check', '✓', 'Sí o no', 'Lo hice o no lo hice'], ['number', '123', 'Una cantidad', 'Páginas, km, vasos…'], ['duration', '⏱', 'Minutos', 'Cuánto tiempo le dediqué'], ['rating', '★', 'Una nota', 'Qué tal me ha salido'], ['list', '☰', 'Varios pasos', 'Una lista para ir marcando'], ['workout', '🏋️', 'Un entrenamiento', 'Se marca solo al entrenar']];
const stepper = (name, v, by, label) => `<span class="stepper">${ib('bump', 'minus', 'Menos ' + label, { name, by: -by }, 'round')}<input name="${name}" value="${esc(String(v == null ? '' : v).replace('.', ','))}" inputmode="decimal" autocomplete="off" aria-label="${label}">${ib('bump', 'plus', 'Más ' + label, { name, by }, 'round')}</span>`;
function habitForm(h, preset) {
  const c = cfg(h), g = c.goals, f = c.freq, isNew = !habit(h.id), locked = !isNew && S.entries.some(e => e.habitId === h.id), N = 'inputmode="decimal" autocomplete="off"';
  const type = h.type === 'counter' ? 'number' : h.type, period = f.kind === 'weekTotal' || f.kind === 'perWeek' ? 'week' : ['perMonth', 'interval', 'monthTotal', 'biweekly'].includes(f.kind) ? 'other' : 'day', days = f.kind === 'weekdays' ? f.days : [0, 1, 2, 3, 4, 5, 6];
  const radio = (name, v, cur, t, cls = 'chip') => `<label class="${cls}"><input type="radio" name="${name}" value="${v}" ${v === cur ? 'checked' : ''}>${t}</label>`;
  dialog(isNew ? 'Diseña tu hábito' : 'Cambiar hábito', `<form data-form="habit" data-id="${esc(h.id)}" class="form design" novalidate>
  <section><h3>1. ¿Qué quieres hacer?</h3><div class="two narrow">${field('Icono', input('icon', h.icon, 'maxlength="4"'))}${field('Nombre', input('name', h.name, 'maxlength="60" placeholder="Por ejemplo, leer"'))}</div></section>
  <section><h3>2. ¿Cómo lo quieres calificar?</h3>${locked ? '<p class="muted">Ya tiene registros, así que esto no se puede cambiar. Si quieres otra forma, archívalo y crea uno nuevo.</p>' : ''}
    <div class="meas">${MEASURE.concat(type === 'percent' ? [['percent', '%', 'Porcentaje', 'De 0 a 100']] : []).filter(m => !locked || m[0] === type).map(m => `<label><input type="radio" name="type" value="${m[0]}" ${m[0] === type ? 'checked' : ''} ${locked ? 'disabled' : ''}><b aria-hidden="true">${m[1]}</b><span><strong>${m[2]}</strong><small>${m[3]}</small></span></label>`).join('')}</div>
    <div data-if="rating" class="chips">${radio('scale', '5', String(h.scale || 5), 'Estrellas, de 1 a 5').replace('<input', locked ? '<input disabled' : '<input')}${radio('scale', '10', String(h.scale || 5), 'Nota, de 1 a 10').replace('<input', locked ? '<input disabled' : '<input')}</div>
    <div data-if="list">${field('Escribe los pasos, uno por línea', `<textarea name="items" rows="4">${esc((h.items || []).map(i => i.name).join('\n'))}</textarea>`)}</div></section>
  <section><h3>3. ¿Cuánto y cuándo?</h3>
    <div class="chips big">${radio('period', 'day', period, 'Al día')}${radio('period', 'week', period, 'A la semana')}${radio('period', 'other', period, 'Otra')}</div>
    <div data-if="week-num" class="chips">${radio('wk', 'total', f.kind === 'perWeek' ? 'times' : 'total', 'Un total, repartido como quiera')}${radio('wk', 'times', f.kind === 'perWeek' ? 'times' : 'total', 'Unos días a la semana')}</div>
    <div data-if="other" class="two">${field('Se repite', `<select name="otherKind">${opts([['monthTotal', 'Un total al mes'], ['perMonth', 'Varias veces al mes'], ['biweekly', 'Cada dos semanas'], ['interval', 'Cada varios días']], period === 'other' ? f.kind : 'perMonth')}</select>`)}</div>
    <div data-if="amount" class="amount"><span data-t="target"></span>${stepper('target', g.target, h.step || 1, 'cantidad')}<input name="unit" value="${esc(h.unit)}" maxlength="20" placeholder="páginas" aria-label="Unidad"></div>
    <div data-if="times" class="amount"><span data-t="times"></span>${stepper('times', f.times || 3, 1, 'veces')}</div>
    <div data-if="every" class="amount"><span>Cada cuántos días</span>${stepper('every', f.every || 2, 1, 'días')}</div>
    <div data-if="days"><p class="muted">¿Qué días?</p><div class="chips dow">${DIAS.map((d, i) => `<label class="chip" title="${d}"><input type="checkbox" name="day" value="${i}" aria-label="${d}" ${days.includes(i) ? 'checked' : ''}>${d.slice(0, 3)}</label>`).join('')}</div></div></section>
  <p class="plan" aria-live="polite"></p>
  <details ${preset ? 'open' : ''}><summary>Más opciones</summary><div class="form">
    <div class="two" data-if="levels">${field('Mínimo para un día malo', input('min', g.min || '', N), 'Opcional. También cuenta como hecho.')}${field('Ideal para un día muy bueno', input('ideal', g.ideal || '', N), 'Opcional.')}</div>
    <div data-if="amount">${field('Cuánto suma cada toque de «+»', input('step', h.step || 1, N))}</div>
    <div class="two">${field('Tema', `<select name="categoryId">${opts(S.categories.map(x => [x.id, x.name]), h.categoryId)}</select>`)}${field('Momento del día', `<select name="moment">${opts([['', 'Cualquiera'], ['mañana', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']], h.moment)}</select>`)}</div>
    <div class="two">${field('Empieza el', `<input type="date" name="startDate" value="${h.startDate}" max="${D.add(TODAY, 365)}">`)}${field('Recordatorio', `<input type="time" name="reminder" value="${esc(h.reminder || '')}">`, 'Para que suene en tu celular, pásalo a tu calendario en «Horas de aviso».')}</div></div></details>
  ${isNew ? '' : '<p class="muted">Lo que cambies vale desde hoy. Los días anteriores se quedan como estaban.</p>'}
  <p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">${isNew ? 'Añadir hábito' : 'Guardar'}</button></footer></form>`, true);
  const form = $('#dlg form'); form.draft = h; form.lastType = type; if (preset) Object.entries(preset).forEach(([k, v]) => { form.elements[k].value = v == null ? '' : v; }); syncHabitForm(form);
}
// Lee el formulario y devuelve el hábito que describe, todavía sin guardar ni comprobar.
function readHabit(f) {
  const base = f.draft, E = f.elements, type = E.type.value, t = k => (E[k].value || '').trim(), int = k => Math.round(num(t(k)) || 0), isNew = !habit(base.id), start = t('startDate');
  const items = type === 'list' ? [...new Set(t('items').split('\n').map(x => x.trim()).filter(Boolean))].map(name => (base.items || []).find(i => i.name === name) || { id: uid(), name }) : [];
  const simple = type === 'check' || type === 'workout', lv = !simple && type !== 'rating' && type !== 'list', numeric = lv && type !== 'percent';
  const goals = simple ? { min: null, target: 1, ideal: null } : { min: lv ? num(t('min')) || null : null, target: num(t('target')) || 0, ideal: lv ? num(t('ideal')) || null : null };
  const days = [...f.querySelectorAll('[name=day]:checked')].map(x => Number(x.value)), old = cfg(base).freq, every = int('every'), p = E.period.value, times = int('times');
  const freq = p === 'day' ? (days.length === 7 ? { kind: 'daily' } : { kind: 'weekdays', days }) : p === 'week' ? (numeric && E.wk.value === 'total' ? { kind: 'weekTotal' } : { kind: 'perWeek', times }) : t('otherKind') === 'monthTotal' ? { kind: 'monthTotal' } : t('otherKind') !== 'interval' ? { kind: t('otherKind'), times } : { kind: 'interval', every, anchor: isNew ? start : old.kind === 'interval' && old.every === every ? old.anchor : TODAY };
  const h = { ...base, icon: t('icon'), name: t('name'), categoryId: t('categoryId'), moment: t('moment'), type: type === 'number' && base.type === 'counter' ? 'counter' : type, items, reminder: t('reminder'), avisos: t('reminder') === (base.reminder || '') ? base.avisos || [] : [], startDate: start, unit: type === 'duration' ? 'min' : type === 'percent' ? '%' : type === 'number' ? t('unit') : '', step: num(t('step')) || 1 };
  if (type === 'rating') h.scale = Number(E.scale.value); else delete h.scale;
  return { h, freq, goals, isNew };
}
function syncHabitForm(f, changed) {
  const E = f.elements, type = E.type.value;
  if (changed === 'type' && type !== f.lastType) { // valores de partida razonables para cada forma de calificar
    E.target.value = { number: 10, duration: 15, rating: E.scale.value === '10' ? 6 : 3, list: 1, percent: 100 }[type] || 1; E.min.value = ''; E.ideal.value = ''; E.step.value = type === 'duration' ? 5 : 1; f.lastType = type;
  }
  if (changed === 'scale') E.target.value = E.scale.value === '10' ? 6 : 3;
  const p = E.period.value, numeric = ['number', 'duration'].includes(type), ok = E.otherKind.value, monthSum = p === 'other' && ok === 'monthTotal', total = monthSum || (p === 'week' && numeric && E.wk.value === 'total'), times = p === 'other' && (ok === 'perMonth' || ok === 'biweekly');
  const show = { rating: type === 'rating', list: type === 'list', 'week-num': p === 'week' && numeric, other: p === 'other', amount: !['check', 'workout'].includes(type), levels: numeric || type === 'percent', days: p === 'day', times: (p === 'week' && !total) || times, every: p === 'other' && ok === 'interval' };
  f.querySelectorAll('[data-if]').forEach(e => { e.hidden = !show[e.dataset.if]; });
  E.unit.hidden = type !== 'number'; f.querySelector('[data-if=amount] .stepper').dataset.u = type === 'duration' ? 'min' : type === 'percent' ? '%' : '';
  f.querySelector('[data-t=target]').textContent = type === 'rating' ? 'Cuenta como hecho desde' : type === 'list' ? 'Pasos que bastan' : monthSum ? 'En todo el mes' : total ? 'En toda la semana' : p === 'day' ? 'Cada día' : 'Cada vez';
  f.querySelector('[data-t=times]').textContent = !times ? 'Días a la semana' : ok === 'biweekly' ? 'Veces en dos semanas' : 'Veces al mes';
  const { h, freq, goals } = readHabit(f), bad = freq.kind === 'weekdays' && !freq.days.length;
  f.querySelector('.plan').innerHTML = bad ? 'Elige al menos un día.' : `Tu plan: <strong>${esc(h.name || 'tu hábito')}</strong>, ${planHtml(h, { freq, goals }).replace(/^./, c => c.toLowerCase())}.`;
}
/* Avisos: Ritmo no puede despertar al teléfono, pero el calendario sí. */
const RITMO_URL = self.EN_CLAUDE ? 'https://claude.ai/artifact/3jGyaVwGaFWPqNNb3GM5PQ' : 'https://abadijaime45-cmd.github.io/ritmo/';
function gcal(h, v) {
  const d = Logic.firstReminder(h, TODAY, v).replace(/-/g, ''), rr = Logic.avisoRule(h, v), [a, b] = v.h.split(':').map(Number), end = Math.min(1439, a * 60 + b + 10), t = m => String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0') + '00';
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&' + new URLSearchParams({ text: h.name, dates: `${d}T${t(a * 60 + b)}/${d}T${t(end)}`, details: '¿Ya lo hiciste? Márcalo en Ritmo: ' + RITMO_URL, ...(rr ? { recur: 'RRULE:' + rr } : {}) });
}
const cuando = a => a.f ? 'el ' + dt(a.f, { day: 'numeric', month: 'long' }) : a.m ? 'el día ' + a.m.join(' y ') + ' de cada mes' : a.n ? a.n.map(n => n + '.º').join(' y ') + ' ' + a.d.map(x => DIAS[x]).join(' y ') + ' del mes' : a.d ? a.d.map(x => DIAS[x]).join(', ').replace(/, ([^,]*)$/, ' y $1') : '';
const avisosText = h => (h.avisos || []).map(a => `${esc(a.h)}${cuando(a) ? ' ' + cuando(a) : ''}`).join(' · ');
function remindersDialog() {
  const l = activeHabits().filter(h => !(h.pauses || []).some(p => !p.to));
  dialog('Horas de aviso', l.length ? `<form data-form="reminders" class="form"><p>Pon hora solo a los hábitos que quieras. Los demás déjalos vacíos.</p><div class="rem">${l.map(h => `<label>${bubble(h)}<span><strong>${esc(h.name)}</strong><small>${(h.avisos || []).length ? avisosText(h) + '. Si cambias la hora, será una sola para todos los días.' : planHtml(h)}</small></span><input type="time" name="r-${esc(h.id)}" value="${esc(h.reminder || '')}" aria-label="Hora de ${esc(h.name)}"></label>`).join('')}</div><p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar y seguir</button></footer></form>` : '<p>Primero añade algún hábito.</p>', true);
}
function calendarDialog() {
const l = activeHabits().filter(h => Logic.remindable(h, TODAY)).flatMap(h => Logic.avisosOf(h).filter(a => !a.f || a.f >= TODAY).map(a => [h, a])).sort((a, b) => a[1].h < b[1].h ? -1 : 1);
  dialog('Pásalos a tu calendario', `<p>Tus horas están guardadas. Falta este paso para que tu celular te avise. Hazlo desde el celular, con <strong>una</strong> de las dos formas.</p>
  <h3>iPhone: todos a la vez</h3><p>Descarga el archivo, ábrelo y toca «Añadir todos».</p>${btn('ics', `Descargar ${plural(l.length, 'aviso', 'avisos')}`, { cls: 'btn primary' })}
  <h3>Google Calendar: uno por uno</h3><p>Toca el hábito y luego «Guardar». Revisa que la notificación sea «a la hora del evento».</p><ul class="list">${l.map(([h, a]) => `<li><span class="hname">${bubble(h)}<span><strong>${esc(h.name)}</strong><small>${esc(a.h)} · ${cuando(a) || { day: 'cada día', biweek: 'cada dos semanas', month: 'cada mes' }[/INTERVAL=2$/.test(Logic.rrule(cfg(h).freq)) && cfg(h).freq.kind === 'biweekly' ? 'biweek' : /MONTHLY/.test(Logic.rrule(cfg(h).freq)) ? 'month' : 'day'].replace('cada día', ['weekdays', 'interval'].includes(cfg(h).freq.kind) ? freqText(cfg(h).freq).toLowerCase() : 'cada día')}</small></span></span><a class="btn small" href="${esc(gcal(h, a))}" target="_blank" rel="noopener">Añadir</a></li>`).join('')}</ul>
  <p class="muted">Si cambias una hora más adelante, borra el aviso viejo de tu calendario y añade el nuevo. Tu calendario verá el nombre del hábito.</p><footer>${btn('closeDialog', 'Listo')}</footer>`, true);
}
function habitInfo(h) {
  const k = Logic.streak(h, IDX, TODAY), r = Logic.compliance([h], IDX, D.add(TODAY, -27), TODAY, TODAY), es = S.entries.filter(e => e.habitId === h.id).sort((a, b) => a.date < b.date ? 1 : -1), paused = (h.pauses || []).some(p => !p.to), d = { id: h.id };
  dialog(esc(h.name), `<p class="muted">${planHtml(h)}</p><div class="tiles"><div><b>${pct(r.rate)}</b><span>últimos 28 días</span></div><div><b>${streakText(k.current, k.unit)}</b><span>racha actual</span></div><div><b>${streakText(k.best, k.unit)}</b><span>mejor racha</span></div></div>
  <h3>Historial</h3>${es.length ? `<ul class="hist">${es.slice(0, 60).map(e => `<li><button type="button" data-act="entry" data-id="${esc(h.id)}" data-date="${e.date}"><span>${cap(dt(e.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</span><span>${e.rest ? 'Descanso' : ['check', 'workout'].includes(h.type) ? LEVELS[Logic.levelOf(h, e.date, e)] : fmt(e.value) + (h.type === 'rating' ? ' de ' + h.scale : ' ' + esc(h.unit || ''))}</span>${e.note ? `<small>${esc(e.note)}</small>` : ''}</button></li>`).join('')}</ul>${es.length > 60 ? `<p class="muted">Se muestran los 60 más recientes de ${es.length}. El resto está en Calendario y en la exportación.</p>` : ''}` : '<p class="muted">Todavía no hay registros propios.</p>'}
  <footer class="wrap">${h.archivedAt ? btn('unarchive', 'Reactivar', { d }) : btn('pause', paused ? 'Reanudar' : 'Pausar', { d }) + btn('archive', 'Archivar', { d })}${btn('deleteHabit', 'Eliminar', { cls: 'btn danger', d })}${btn('editHabit', 'Cambiar', { cls: 'btn primary', d })}</footer>`);
}
function entryDialog(h, date) {
  const e = IDX.get(Logic.entryId(h.id, date)) || {}, simple = ['check', 'workout', 'list'].includes(h.type), quota = Logic.isQuota(Logic.configAt(h, date).freq), used = Logic.restsUsed(h, IDX, date);
  dialog(esc(h.name), `<form data-form="entry" data-id="${esc(h.id)}" data-date="${date}" class="form"><p class="muted">${cap(long(date))}</p>
  ${simple ? `<p>${LEVELS[Logic.level(h, date, IDX)]}${h.type === 'list' ? '. Marca las actividades desde Hoy.' : ''}</p>${h.type === 'list' ? '' : `<label class="chk"><input type="checkbox" name="done" ${e.value > 0 && !e.rest ? 'checked' : ''} ${e.auto ? 'disabled' : ''}> Hecho</label>${e.auto ? '<p class="muted">Se cumple solo gracias al entrenamiento registrado ese día.</p>' : ''}`}` : field(h.type === 'rating' ? 'Nota del 1 al ' + h.scale : 'Cuánto, en ' + esc(h.unit || 'unidades'), input('value', e.rest ? '' : e.value || '', 'inputmode="decimal" autocomplete="off"'))}
  ${isNum(h) && !e.value && !/Total$/.test(Logic.configAt(h, date).freq.kind) ? btn('fillGoal', `Poner mi meta: ${fmt(Logic.configAt(h, date).goals.target)} ${esc(h.unit)}`, { cls: 'chip', d: { v: Logic.configAt(h, date).goals.target } }) : ''}
  ${field('Nota', `<textarea name="note" rows="2" maxlength="500">${esc(e.note)}</textarea>`)}
  ${quota || e.auto ? '' : `<label class="chk"><input type="checkbox" name="rest" ${e.rest ? 'checked' : ''} ${!e.rest && used >= Logic.MAX_REST ? 'disabled' : ''}> Día de descanso</label><p class="muted">Protege la racha sin sumar. ${used} de ${Logic.MAX_REST} usados este mes. Para algo más largo, pausa el hábito.</p>`}
  <p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);
}

/* ---------- Objetivos ---------- */
const HORIZON = [['week', 'Semanal'], ['month', 'Mensual'], ['quarter', 'Trimestral'], ['year', 'Anual']], P3 = [[1, 'Baja'], [2, 'Media'], [3, 'Alta']], name3 = v => (P3.find(p => p[0] === v) || P3[1])[1].toLowerCase();
V.objetivos = () => {
  const card = g => { const x = Logic.goalDiagnosis(g, IDX, S.habits, TODAY), d = { id: g.id }, sum = habit(g.sumHabitId), left = D.diff(TODAY, g.dueDate);
    return `<article class="card goal"><div class="row between"><p class="tag">${HORIZON.find(h => h[0] === g.horizon)[1]} · prioridad ${name3(g.priority)} · dificultad ${name3(g.difficulty)}</p>${btn('editGoal', 'Editar', { cls: 'btn small', d })}</div><h2>${esc(g.title)}</h2>${g.why ? `<p class="muted">${esc(g.why)}</p>` : ''}
    <div class="kv"><span>Avance</span><span class="barv">${bar(x.progress, 'Avance')}<b>${pct(x.progress)}</b></span><span>Tiempo</span><span class="barv time">${bar(x.elapsed, 'Tiempo transcurrido')}<b>${pct(x.elapsed)}</b></span></div>
    <p class="muted">${short(g.startDate)} – ${dt(g.dueDate, { day: 'numeric', month: 'short', year: 'numeric' })}${g.status === 'active' ? left >= 0 ? ' · quedan ' + plural(left, 'día', 'días') : ' · vencido' : ''}</p>
    ${g.mode === 'milestones' ? (g.milestones.length ? `<div class="mil">${g.milestones.map(m => `<label class="chk"><input type="checkbox" data-change="milestone" data-id="${esc(g.id)}" data-m="${esc(m.id)}" ${m.done ? 'checked' : ''}> ${esc(m.title)}</label>`).join('')}</div>` : '<p class="muted">Sin hitos: edita el objetivo para añadirlos.</p>') : ''}
    ${g.mode === 'metric' ? `<div class="row"><span>${fmt(g.current)} → ${fmt(g.target)} ${esc(g.unit)}</span>${btn('goalValue', 'Actualizar valor', { cls: 'btn small', d })}</div>` : ''}
    ${g.mode === 'habit' && sum ? `<p>${fmt(Logic.total(sum, IDX, g.startDate, g.dueDate < TODAY ? g.dueDate : TODAY))} de ${fmt(g.target)} ${esc(sum.unit)}, sumados de «${esc(sum.name)}»</p>` : ''}
    <p class="diag ${x.status}"><strong>${{ ok: 'Va bien', warn: 'Atención', info: 'Sin conclusión' }[x.status]}.</strong> ${x.text}</p>
    <p class="muted">${g.habitIds.map(habit).filter(Boolean).map(h => esc(h.name)).join(', ') || 'Sin hábitos vinculados'}${x.rate == null ? '' : ' · cumplimiento reciente ' + pct(x.rate)}</p>
    <div class="row">${g.status === 'active' ? btn('goalDone', 'Marcar como logrado', { cls: 'btn small', d }) : btn('goalOpen', 'Reabrir', { cls: 'btn small', d })}</div></article>`; };
  const act = S.goals.filter(g => g.status === 'active').sort((a, b) => b.priority - a.priority || (a.dueDate < b.dueDate ? -1 : 1)), done = S.goals.filter(g => g.status !== 'active');
  return `${head('Objetivos', 'Los hábitos son el camino; aquí ves si llevan a algún sitio.', btn('newGoal', 'Nuevo objetivo', { cls: 'btn primary' }))}
  ${act.length ? `<div class="cards">${act.map(card).join('')}</div>` : empty('Sin objetivos activos', 'Define un resultado, divídelo en hitos y vincúlalo a los hábitos que lo sostienen.', btn('newGoal', 'Crear objetivo', { cls: 'btn primary' }))}${done.length ? `<h2 class="gh">Logrados</h2><div class="cards">${done.map(card).join('')}</div>` : ''}`;
};
function goalForm(g) {
  const isNew = !S.goals.some(x => x.id === g.id), sums = S.habits.filter(h => !['check', 'workout', 'list', 'percent', 'rating'].includes(h.type));
  dialog(isNew ? 'Nuevo objetivo' : 'Editar objetivo', `<form data-form="goal" data-id="${esc(g.id)}" class="form" novalidate>
  ${field('Qué quieres conseguir', input('title', g.title, 'maxlength="100"'))}${field('Por qué te importa', input('why', g.why, 'maxlength="200"'), 'Opcional. Ayuda cuando baja la motivación.')}
  <div class="three">${field('Plazo', `<select name="horizon">${opts(HORIZON, g.horizon)}</select>`)}${field('Prioridad', `<select name="priority">${opts(P3, g.priority)}</select>`)}${field('Dificultad', `<select name="difficulty">${opts(P3, g.difficulty)}</select>`)}</div>
  <div class="two">${field('Inicio', `<input type="date" name="startDate" value="${g.startDate}">`)}${field('Fecha límite', `<input type="date" name="dueDate" value="${g.dueDate}">`)}</div>
  ${field('Cómo se mide', `<select name="mode">${opts([['milestones', 'Hitos completados'], ['metric', 'Un número que actualizo yo'], ...(sums.length ? [['habit', 'La suma de un hábito']] : [])], g.mode)}</select>`)}
  <div data-mode="milestones">${field('Hitos, uno por línea', `<textarea name="milestones" rows="4">${esc(g.milestones.map(m => m.title).join('\n'))}</textarea>`)}</div>
  <div data-mode="habit">${field('Hábito que suma', `<select name="sumHabitId">${opts(sums.map(h => [h.id, h.name + ' (' + h.unit + ')']), g.sumHabitId)}</select>`)}</div>
  <div class="three" data-mode="metric habit"><div data-mode="metric">${field('Valor inicial', input('initial', g.initial, 'inputmode="decimal"'))}</div>${field('Valor final', input('target', g.target, 'inputmode="decimal"'))}<div data-mode="metric">${field('Unidad', input('unit', g.unit, 'maxlength="20"'))}</div></div>
  <fieldset><legend>Hábitos que lo sostienen</legend><div class="chips">${activeHabits().map(h => `<label class="chip"><input type="checkbox" name="habit" value="${esc(h.id)}" ${g.habitIds.includes(h.id) ? 'checked' : ''}>${esc(h.name)}</label>`).join('') || '<span class="muted">Aún no hay hábitos.</span>'}</div></fieldset>
  <p class="err" role="alert"></p><footer>${isNew ? '' : btn('deleteGoal', 'Eliminar', { cls: 'btn danger', d: { id: g.id } })}${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`, true);
  const f = $('#dlg form'); f.draft = g; syncGoalForm(f);
}
const syncGoalForm = f => f.querySelectorAll('[data-mode]').forEach(e => { e.hidden = !e.dataset.mode.split(' ').includes(f.elements.mode.value); });

/* ---------- Gimnasio ---------- */
const exName = id => (S.exercises.find(e => e.id === id) || { name: 'Ejercicio eliminado' }).name;
const exOf = id => S.exercises.find(e => e.id === id) || { id, name: 'Ejercicio eliminado', kind: 'strength' };
const setText = (s, kind) => kind === 'strength' ? s.weight ? `${fmt(s.weight, 2)} kg × ${fmt(s.reps)}` : fmt(s.reps) + ' rep.' : kind === 'time' ? fmt(s.seconds) + ' s' : [s.minutes ? fmt(s.minutes) + ' min' : '', s.km ? fmt(s.km, 2) + ' km' : ''].filter(Boolean).join(', ');
const RECORD = { weight: ['Mayor peso', 'kg'], reps: ['Más repeticiones', ''], volume: ['Mayor volumen', 'kg'], e1rm: ['1RM estimado', 'kg'], seconds: ['Más tiempo', 's'], km: ['Más distancia', 'km'], minutes: ['Más minutos', 'min'] };
const activeWorkout = () => S.workouts.find(w => w.status === 'active');
const doneWorkouts = () => S.workouts.filter(w => w.status === 'done').sort((a, b) => a.date === b.date ? b.startedAt - a.startedAt : a.date < b.date ? 1 : -1);
V.gimnasio = () => {
  const w = activeWorkout(), t = ui.gymTab, tabs = seg('gymTab', [['entrenar', 'Hoy'], ['rutinas', 'Mis rutinas'], ['historial', 'Historial']], t, 'Sección');
  if (t === 'historial') { const l = doneWorkouts(); return head('Entrenar', 'Todo lo que has entrenado. Toca un día para verlo o corregirlo.', tabs) + `<div class="row">${btn('logPast', 'Añadir un día pasado')}</div>` + (l.length ? chart('bar', 'Volumen por semana (kg)', weekly(12, (a, b) => l.filter(x => x.date >= a && x.date <= b).reduce((s, x) => s + Logic.workoutVolume(x), 0)), { note: 'Peso × repeticiones de las series hechas. Una subida brusca de una semana a otra pide prudencia.' }) + `<ul class="list">${l.slice(0, 100).map(x => `<li><button type="button" class="hname" data-act="workoutInfo" data-id="${esc(x.id)}"><span><strong>${esc(x.name)}</strong><small>${cap(long(x.date))} · ${plural(x.items.length, 'ejercicio', 'ejercicios')} · ${x.minutes ? mins(x.minutes) : 'sin duración'}</small></span></button><span class="nums"><b>${fmt(Logic.workoutVolume(x), 0)}</b><small>kg</small></span></li>`).join('')}</ul>` : empty('Sin entrenamientos', 'Cuando termines el primero aparecerá aquí.')); }
  if (t === 'ejercicios') return btn('gymTab', '‹ Volver', { cls: 'link back', d: { v: 'entrenar' } }) + head(ui.mus ? groupName(ui.mus) : 'Todos los ejercicios', 'Toca un ejercicio para escribir tus kilos y repeticiones.') + exerciseList();
  if (t === 'rutinas') return head('Entrenar', '', tabs) + routineList();
  if (w) return liveWorkout(w);
  const own = S.exercises.filter(e => !findCat(e.name)), count = g => CATALOGO.filter(c => c.group === g).length + own.filter(e => groupOf(e) === g).length;
  const ws = doneWorkouts().filter(x => x.date === TODAY), items = ws.flatMap(x => x.items), done = g => items.filter(i => groupOf(exOf(i.exerciseId)) === g).length, rs = S.routines.filter(r => r.days.includes(D.dow(TODAY)) && !ws.some(x => x.routineId === r.id));
  const wk = gymWeek().days, week = g => wk.some(d => d.done.includes(g));
  return head('Entrenar', '', tabs)
  + rs.map(r => `<section class="card today"><p class="tag">Hoy te toca</p><h2>${esc(r.name)}</h2><p class="muted">${routineText(r)}</p>${btn('startRoutine', 'Empezar', { cls: 'btn primary', d: { id: r.id } })}</section>`).join('')
  + (rs.length ? '' : recoCard())
  + weekGym()
  + `<div><h2 class="ask">${items.length ? '¿Qué más vas a hacer?' : 'O elige tú el músculo'}</h2><p class="muted">Toca un músculo, elige el ejercicio y escribe tus kilos.</p></div>
  <div class="muscles">${GRUPOS.filter(g => count(g[0])).map(g => { const n = done(g[0]); return `<button type="button" data-act="goMus" data-v="${g[0]}" class="${n || week(g[0]) ? 'on' : ''}">${fotoMus(g[0])}<strong>${g[1]}</strong><small>${n ? `✓ ${n} hoy` : week(g[0]) ? '✓ esta semana' : plural(count(g[0]), 'ejercicio', 'ejercicios')}</small></button>`; }).join('')}<button type="button" data-act="goMus" data-v=""><strong>Buscar</strong><small>por nombre</small></button></div>`
  + (items.length ? `<section class="card today"><h2>Hoy llevas ${plural(items.length, 'ejercicio', 'ejercicios')}</h2><ul class="list">${items.map(i => { const e = exOf(i.exerciseId); return `<li><button type="button" class="hname" data-act="exLog" data-n="${esc(e.name)}">${fotoEj(e.name)}<span><strong>${esc(e.name)}</strong><small>${i.sets.filter(x => x.done).map(x => setText(x, e.kind)).join(' · ')}</small></span></button></li>`; }).join('')}</ul><div class="row">${ws.map(x => btn('workoutInfo', ws.length > 1 ? 'Corregir ' + esc(x.name) : 'Ver o corregir', { cls: 'btn small', d: { id: x.id } })).join('')}${btn('gymProgress', 'Ver cómo mejoro', { cls: 'btn small' })}</div></section>` : '');
};
const routineText = r => [...new Set(r.items.map(i => groupName(groupOf(exOf(i.exerciseId)))))].join(', ') + ' · ' + plural(r.items.length, 'ejercicio', 'ejercicios');
function routineList() {
  const dow = D.dow(TODAY), rs = S.routines.slice().sort((a, b) => b.days.includes(dow) - a.days.includes(dow));
  if (!rs.length) return empty('¿Qué es una rutina?', 'Es una lista de ejercicios que repites, por ejemplo «Día de pecho». La armas una vez y luego solo tocas Empezar.', btn('newRoutine', 'Crear mi primera rutina', { cls: 'btn primary' }));
  return `<p class="muted">Listas de ejercicios que repites. Toca Empezar cuando vayas a hacer una.</p><div class="cards">${rs.map(r => `<article class="card"><p class="tag">${r.days.includes(dow) ? 'Te toca hoy' : r.days.length ? cap(r.days.map(x => DIAS[x]).join(', ')) : 'Sin día fijo'}</p><h2>${esc(r.name)}</h2><ul class="muted">${r.items.map(i => `<li>${esc(exName(i.exerciseId))}: ${plural(i.sets, 'serie', 'series')}${i.reps ? ' de ' + esc(i.reps) : ''}</li>`).join('')}</ul><div class="row">${btn('startRoutine', 'Empezar', { cls: 'btn primary', d: { id: r.id } })}${btn('editRoutine', 'Cambiar', { d: { id: r.id } })}</div></article>`).join('')}</div><div class="row">${btn('newRoutine', 'Crear otra rutina')}</div>`;
}
// Todos los ejercicios por músculo: los del catálogo y los que se hayan creado.
const musShows = (g, text) => ui.musQ.trim() ? plain(ui.musQ).trim().split(/\s+/).every(x => text.includes(x)) : !ui.mus || ui.mus === g;
function exerciseList() {
  const own = S.exercises.filter(e => !findCat(e.name) || plain(findCat(e.name).name) !== plain(e.name)), all = GRUPOS.map(([g, t, en]) => [g, t, en, CATALOGO.filter(c => c.group === g).concat(own.filter(e => groupOf(e) === g))]).filter(x => x[3].length);
  const today = new Set(doneWorkouts().filter(x => x.date === TODAY).flatMap(x => x.items.map(i => i.exerciseId)));
  const hist = c => { const e = findEx(c.name), h = e ? Logic.exerciseHistory(e.id, S.workouts) : []; return { c, e, last: h[h.length - 1] }; };
  const row = ({ c, e, last }, g, gt) => { const text = plain([c.name, c.en || '', gt].join(' ')), now = last && today.has(e.id);
    return `<li data-g="${g}" data-s="${esc(text)}" ${musShows(g, text) ? '' : 'hidden'}><button type="button" class="exrow" data-act="exLog" data-n="${esc(c.name)}">${fotoEj(c.name)}<span><strong>${esc(c.name)}</strong>${c.en ? `<small>${esc(c.en)}</small>` : ''}${last ? `<small class="${now ? 'dn' : ''}"><b>${now ? '✓ Hoy' : 'Última vez'}: ${last.sets.map(x => setText(x, e.kind)).slice(0, 4).join(' · ')}</b></small>` : ''}</span><i aria-hidden="true">${now ? 'Sumar' : 'Anotar'}</i></button></li>`; };
  return `<input id="mus-q" type="search" value="${esc(ui.musQ)}" placeholder="Buscar: press, curl, bench…" aria-label="Buscar ejercicio" autocomplete="off">
  <div class="chips slide" role="group" aria-label="Músculo">${[['', 'Todos'], ...all].map(x => btn('mus', x[1], { cls: 'chip', pressed: !ui.musQ && ui.mus === x[0], d: { v: x[0] } })).join('')}</div>
  ${all.map(([g, t, en, l]) => { const rows = l.map(hist).sort((a, b) => !!b.last - !!a.last || CON_FOTO.has(slugFoto(b.c.name)) - CON_FOTO.has(slugFoto(a.c.name))).map(x => row(x, g, t + ' ' + en)); return `<section class="mus" ${rows.some(x => !/^<li [^>]* hidden>/.test(x)) ? '' : 'hidden'}><h2 class="gh" ${ui.mus && !ui.musQ ? 'hidden' : ''}>${t}</h2><ul class="exs">${rows.join('')}</ul></section>`; }).join('')}
  <p class="muted" id="mus-none" hidden>No está en la lista. Créalo con tu propio nombre.</p><div class="row">${btn('newExercise', '¿Falta alguno? Créalo')}</div>`;
}
function syncMus() {
  let any = false; document.querySelectorAll('.mus').forEach(x => { let n = 0; x.querySelectorAll('li').forEach(l => { l.hidden = !musShows(l.dataset.g, l.dataset.s); if (!l.hidden) n++; }); x.hidden = !n; x.querySelector('h2').hidden = !!ui.mus && !ui.musQ; any = any || n > 0; });
  $('#mus-none').hidden = any; document.querySelectorAll('[data-act=mus]').forEach(b => b.setAttribute('aria-pressed', !ui.musQ && ui.mus === b.dataset.v));
}
// Lista para elegir, agrupada por músculo. El valor es el nombre: si no se ha usado nunca, se guarda al añadirlo.
const exNames = g => [...new Set([...CATALOGO.filter(c => c.group === g).map(c => c.name), ...S.exercises.filter(e => groupOf(e) === g).map(e => e.name)])];
const exOptions = () => GRUPOS.map(([g, t]) => { const l = exNames(g); return l.length ? `<optgroup label="${t}">${opts(l.map(n => [n, n]))}</optgroup>` : ''; }).join('');
const LOGF = { strength: [['weight', 'Kilos'], ['reps', 'Repeticiones']], time: [['seconds', 'Segundos']], cardio: [['minutes', 'Minutos'], ['km', 'Kilómetros']] };
const logRow = (kind, last) => `<div class="lr">${LOGF[kind].map(([k, t]) => `<input name="${k}" inputmode="decimal" autocomplete="off" aria-label="${t}" placeholder="${last && last[k] ? esc(fmt(last[k], 2)) : ''}">`).join('')}</div>`;
function logForm(name) {
  const e = findEx(name) || fromCatalog(findCat(name)), h = Logic.exerciseHistory(e.id, S.workouts), last = h[h.length - 1], c = findCat(e.name), n = last ? last.sets.length : e.kind === 'cardio' ? 1 : 3;
  dialog(esc(e.name), `<form data-form="log" class="form" novalidate>${fotoEj(e.name, 'big')}<p class="muted">${groupName(groupOf(e))}${c && c.en !== e.name ? ' · ' + esc(c.en) : ''}</p>
  ${last ? `<p>Última vez, ${short(last.date)}: <strong>${last.sets.map(x => setText(x, e.kind)).join(' · ')}</strong></p>${btn('logRepeat', 'Poner lo mismo que la última vez', { cls: 'btn small' })}` : ''}
  <div class="logs"><div class="lr lh" aria-hidden="true">${LOGF[e.kind].map(x => `<span>${x[1]}</span>`).join('')}</div>${Array.from({ length: Math.max(n, 1) }, (_, i) => logRow(e.kind, last && last.sets[i])).join('')}</div>${btn('logAdd', 'Añadir serie', { cls: 'btn small' })}
  <p class="muted">Cada renglón es una serie. ${e.kind === 'strength' ? 'Sin peso, deja los kilos vacíos.' : ''}</p>
  ${field('Qué día', `<input type="date" name="date" value="${TODAY}" max="${TODAY}" required>`)}<p class="err" role="alert"></p><footer>${last ? btn('exerciseInfo', 'Ver historial', { d: { id: e.id } }) : btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);
  Object.assign($('#dlg form'), { draft: e, last });
}
function liveWorkout(w) {
  const sets = w.items.flatMap(i => i.sets), ok = sets.filter(x => x.done).length;
  return `${head(esc(w.name), w.past ? 'Del ' + long(w.date) + '. Se guarda solo.' : 'Empezaste a las ' + new Date(w.startedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) + '. Se guarda solo.')}
  <div class="live"><strong>${ok} de ${plural(sets.length, 'serie', 'series')}</strong>${bar(sets.length ? ok / sets.length : 0, ok + ' de ' + sets.length)}</div>
  <p>Escribe tus kilos y repeticiones, y toca <strong>✓</strong> al terminar cada serie.</p>
  ${w.items.map((it, i) => { const e = exOf(it.exerciseId), h = Logic.exerciseHistory(e.id, S.workouts), last = h[h.length - 1], s = Logic.suggest(e, S.workouts, w.date), F = LOGF[e.kind], plan = ((S.routines.find(x => x.id === w.routineId) || { items: [] }).items.find(x => x.exerciseId === e.id)) || {};
    return `<section class="card ex"><div class="exh">${fotoEj(e.name)}<div><p class="tag">${groupName(groupOf(e))}</p><h2>${esc(e.name)}</h2></div>${ib('exRemove', 'close', 'Quitar ' + e.name, { i })}</div>${plan.reps || plan.note ? `<p>${plan.reps ? '<strong>Tu plan: ' + plural(plan.sets, 'serie', 'series') + ' de ' + esc(plan.reps) + '.</strong> ' : ''}${esc(plan.note)}</p>` : ''}${last ? `<p class="muted">Última vez, ${short(last.date)}: ${last.sets.map(x => setText(x, e.kind)).join(' · ')}</p><p class="hint ${s.kind}">${esc(s.text)}</p>` : ''}
    <table class="sets"><thead><tr><th>Serie</th>${F.map(f => `<th>${f[1]}</th>`).join('')}<th>Hecha</th></tr></thead><tbody>${it.sets.map((x, j) => `<tr class="${x.done ? 'done' : ''}"><td>${j + 1}</td>${F.map(f => `<td><input inputmode="decimal" autocomplete="off" aria-label="${f[1]}, serie ${j + 1} de ${esc(e.name)}" data-set="${i},${j},${f[0]}" value="${x[f[0]] == null ? '' : String(x[f[0]]).replace('.', ',')}"></td>`).join('')}<td>${btn('setDone', icon('check'), { cls: 'tick', aria: 'Serie ' + (j + 1) + ' hecha', pressed: x.done, d: { i, j } })}</td></tr>`).join('')}</tbody></table>
    <div class="row">${btn('setAdd', 'Añadir serie', { cls: 'btn small', d: { i } })}${it.sets.length > 1 ? btn('setRemove', 'Quitar la última', { cls: 'btn small', d: { i, j: it.sets.length - 1 } }) : ''}</div>
    <details ${it.pain || it.note ? 'open' : ''}><summary>Nota o dolor</summary><input class="exnote" data-exnote="${i}" value="${esc(it.note)}" maxlength="300" placeholder="Técnica, sensaciones…" aria-label="Nota de ${esc(e.name)}"><label class="chk"><input type="checkbox" data-change="pain" data-i="${i}" ${it.pain ? 'checked' : ''}> Sentí dolor</label>${it.pain ? '<p class="diag warn">Si el dolor es agudo o no se va, para y consulta a un profesional sanitario.</p>' : ''}</details></section>`; }).join('')}
  <section class="card"><h2>¿Hiciste otro ejercicio?</h2><div class="row"><select id="addEx" aria-label="Ejercicio">${exOptions()}</select>${btn('exAdd', 'Añadir')}</div>${btn('exNew', 'No está en la lista', { cls: 'link' })}</section>
  <div class="row endrow">${btn('finishWorkout', 'Terminar y guardar', { cls: 'btn primary' })}${btn('discardWorkout', 'Borrar este entrenamiento', { cls: 'link' })}</div>`;
}
const MEDIDA = { strength: ['Reps', '8-12', ''], time: ['Segundos', '30-45', ' s'], cardio: ['Minutos', '20', ' min'] };
// Encuentra un ejercicio guardado por su nombre, también si se escribe en inglés («bench press»).
const findEx = name => { const p = plain(name).trim(), c = findCat(name), by = q => S.exercises.find(e => plain(e.name).trim() === q); return by(p) || (c && by(plain(c.name))); };
const exKind = name => (findEx(name) || findCat(name) || {}).kind || null;
// Una fila por ejercicio: se escribe el nombre que se quiera y, si no existe, se crea al guardar.
// Músculos y, debajo, los ejercicios del elegido: un toque lo añade a la rutina y otro lo quita.
const rowOf = name => [...document.querySelectorAll('#rts .rt')].find(x => { const v = $('[name=ex]', x).value, c = findCat(v); return plain(c ? c.name : v).trim() === plain(name).trim(); });
function syncPick() {
  const box = $('#pick'); if (!box) return; const g = box.dataset.g || '';
  box.innerHTML = `<div class="chips" role="group" aria-label="Músculo">${GRUPOS.filter(x => exNames(x[0]).length).map(x => btn('rtMus', x[1], { cls: 'chip', pressed: g === x[0], d: { v: x[0] } })).join('')}</div>${g ? `<div class="picks" role="group" aria-label="Ejercicios de ${groupName(g)}">${exNames(g).map(n => { const on = !!rowOf(n), c = findCat(n); return `<button type="button" data-act="rtPick" data-n="${esc(n)}" aria-pressed="${on}"><span><strong>${esc(n)}</strong>${c ? `<small>${esc(c.en)}</small>` : ''}</span><b aria-hidden="true">${on ? '✓' : '+'}</b></button>`; }).join('')}</div>` : ''}`;
  const n = document.querySelectorAll('#rts .rt').length; $('#rt-n').textContent = n ? `En tu rutina: ${plural(n, 'ejercicio', 'ejercicios')}` : 'Toca un músculo y elige sus ejercicios.';
}
function routineRow(i, name) {
  const k = uid(), e = i ? exOf(i.exerciseId) : name ? findEx(name) || findCat(name) : null, kind = e ? e.kind : 'strength', m = MEDIDA[kind];
  return `<div class="rt" id="rt-${k}"><div class="rtname"><input name="ex" list="ex-list" value="${e ? esc(e.name) : ''}" maxlength="60" autocomplete="off" placeholder="Escribe o elige uno" aria-label="Ejercicio">${ib('rtDel', 'close', 'Quitar ejercicio', { k })}</div>
  <div class="three">${field('Series', input('sets', i ? i.sets : 3, 'inputmode="numeric"'))}${field(`<span class="rtm">${m[0]}</span>`, input('reps', i && i.reps ? String(i.reps).replace(/\s*(s|min)$/, '') : '', `autocomplete="off" placeholder="${m[1]}"`))}${field('Medida', `<select name="kind" ${i || (name && findEx(name)) ? 'disabled' : ''}>${opts([['strength', 'Kilos'], ['time', 'Segundos'], ['cardio', 'Minutos']], kind)}</select>`)}</div></div>`;
}
function syncRoutine(row, typed) {
  if (!row) return; const sel = $('[name=kind]', row), name = $('[name=ex]', row).value;
  if (typed === 'ex') { const k = exKind(name); if (k) sel.value = k; sel.disabled = !!findEx(name); }
  const m = MEDIDA[sel.value]; $('.rtm', row).textContent = m[0]; $('[name=reps]', row).placeholder = m[1]; if (typed === 'ex') syncPick();
}
function routineForm(r) {
  const old = S.routines.some(x => x.id === r.id), names = [...new Set([...S.exercises.map(e => e.name), ...CATALOGO.map(c => c.name)])].sort((a, b) => a.localeCompare(b, 'es'));
  dialog(old ? 'Editar rutina' : 'Nueva rutina', `<form data-form="routine" data-id="${esc(r.id)}" class="form" novalidate>${field('Nombre', input('name', r.name, 'maxlength="60" placeholder="Pierna, Día A…"'))}
  <fieldset><legend>Días</legend><div class="chips">${DIAS.map((d, i) => `<label class="chip"><input type="checkbox" name="day" value="${i}" ${r.days.includes(i) ? 'checked' : ''}>${d.slice(0, 3)}</label>`).join('')}</div></fieldset>
  <fieldset><legend>Ejercicios</legend><datalist id="ex-list">${names.map(n => `<option value="${esc(n)}">${esc((findCat(n) || { en: '' }).en)}</option>`).join('')}</datalist><div id="pick"></div><p id="rt-n" aria-live="polite"></p><div id="rts">${r.items.map(i => routineRow(i)).join('')}</div>${btn('rtAdd', 'Escribir uno a mano')}</fieldset>
  ${field('Descanso entre series, en segundos', input('rest', r.rest, 'inputmode="numeric"'))}
  <p class="err" role="alert"></p><footer>${old ? btn('deleteRoutine', 'Eliminar', { cls: 'btn danger', d: { id: r.id } }) : ''}${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar rutina</button></footer></form>`, true);
  syncPick();
}
function pastForm() {
  dialog('Apuntar un entrenamiento hecho', `<form data-form="past" class="form"><p>Elige qué hiciste y qué día. Después escribes tus series y lo guardas.</p>${field('Qué hiciste', `<select name="routine">${opts([...S.routines.map(r => [r.id, r.name]), ['', 'Otra cosa, sin rutina']], (S.routines.find(r => r.days.includes(D.dow(TODAY))) || S.routines[0] || {}).id)}</select>`)}${field('Qué día', `<input type="date" name="date" value="${TODAY}" max="${TODAY}" required>`)}<p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Continuar</button></footer></form>`);
}
function exerciseForm(e) {
  const used = S.workouts.some(w => w.items.some(i => i.exerciseId === e.id)) || S.routines.some(r => r.items.some(i => i.exerciseId === e.id)), isNew = !S.exercises.some(x => x.id === e.id);
  dialog(isNew ? 'Nuevo ejercicio' : 'Editar ejercicio', `<form data-form="exercise" data-id="${esc(e.id)}" class="form" novalidate>${field('Nombre', input('name', e.name, 'maxlength="60"'))}${field('Qué se registra', `<select name="kind" ${used ? 'disabled' : ''}>${opts([['strength', 'Peso y repeticiones'], ['time', 'Tiempo en segundos'], ['cardio', 'Minutos y distancia']], e.kind)}</select>`, used ? 'No se puede cambiar porque ya se usa.' : '')}
  ${field('Músculo', `<select name="group">${opts(GRUPOS.map(g => [g[0], g[1]]), isNew && !e.name ? ui.mus || 'otros' : groupOf(e))}</select>`)}
  <div class="three">${field('Repeticiones mín.', input('repMin', e.repMin || 8, 'inputmode="numeric"'))}${field('Repeticiones máx.', input('repMax', e.repMax || 12, 'inputmode="numeric"'))}${field('Salto de peso (kg)', input('increment', e.increment || 2.5, 'inputmode="decimal"'))}</div><p class="muted">El rango y el salto solo se usan para sugerir progresión en ejercicios de fuerza.</p>
  <p class="err" role="alert"></p><footer>${isNew || used ? '' : btn('deleteExercise', 'Eliminar', { cls: 'btn danger', d: { id: e.id } })}${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);
}
function exerciseInfo(e) {
  const h = Logic.exerciseHistory(e.id, S.workouts), r = Logic.records(e, S.workouts), k = Logic.recordFields[e.kind][0], s = Logic.suggest(e, S.workouts, TODAY); CHARTS = [];
  dialog(esc(e.name), `<p class="hint ${s.kind}">${esc(s.text)}</p><div class="tiles">${Object.entries(r).map(([f, v]) => `<div><b>${fmt(v.value)} ${RECORD[f][1]}</b><span>${RECORD[f][0]}, ${short(v.date)}</span></div>`).join('')}</div>${chart('line', `${RECORD[k][0]} por sesión${RECORD[k][1] ? ' (' + RECORD[k][1] + ')' : ''}`, h.slice(-30).map(x => ({ label: short(x.date), value: x[k] })))}
  <h3>Historial</h3>${h.length ? `<ul class="hist">${h.slice(-40).reverse().map(x => `<li><button type="button" data-act="workoutInfo" data-id="${esc(x.workoutId)}"><span>${short(x.date)}</span><span>${x.sets.map(y => setText(y, e.kind)).join(' · ')}</span>${x.note || x.pain ? `<small>${x.pain ? 'Dolor. ' : ''}${esc(x.note)}</small>` : ''}</button></li>`).join('')}</ul>` : '<p class="muted">Sin sesiones todavía.</p>'}${e.kind === 'strength' ? '<p class="muted">El 1RM es una estimación con la fórmula de Epley, no una marca real ni una carga recomendada.</p>' : ''}<footer>${btn('editExercise', 'Editar', { d: { id: e.id } })}${btn('exProgress', 'Ver por semanas', { d: { id: e.id } })}${btn('exLog', 'Anotar', { cls: 'btn primary', d: { n: e.name } })}</footer>`, true); drawCharts();
}
function workoutInfo(w) {
  const all = doneWorkouts(), prev = all.slice(all.indexOf(w) + 1).find(x => w.routineId ? x.routineId === w.routineId : x.name === w.name);
  dialog(esc(w.name), `<p class="muted">${cap(long(w.date))}${w.minutes ? ' · ' + mins(w.minutes) : ''}${w.energy ? ' · energía ' + w.energy + ' de 5' : ''}</p>${w.note ? `<p>${esc(w.note)}</p>` : ''}<table class="cmp"><thead><tr><th>Ejercicio</th><th>Esta vez</th><th>${prev ? short(prev.date) : 'Anterior'}</th></tr></thead><tbody>${w.items.map(it => { const e = exOf(it.exerciseId), p = prev && prev.items.find(x => x.exerciseId === it.exerciseId), t = x => x ? x.sets.filter(s => s.done).map(s => setText(s, e.kind)).join('<br>') || '—' : '—'; return `<tr><th scope="row">${esc(e.name)}${it.pain ? '<small>Dolor anotado</small>' : ''}${it.note ? `<small>${esc(it.note)}</small>` : ''}</th><td>${t(it)}</td><td>${t(p)}</td></tr>`; }).join('')}<tr><th scope="row">Volumen total</th><td>${fmt(Logic.workoutVolume(w), 0)} kg</td><td>${prev ? fmt(Logic.workoutVolume(prev), 0) + ' kg' : '—'}</td></tr></tbody></table><footer>${btn('deleteWorkout', 'Eliminar', { cls: 'btn danger', d: { id: w.id } })}${btn('asRoutine', 'Guardar como rutina', { d: { id: w.id } })}${btn('reopenWorkout', 'Corregir', { d: { id: w.id } })}</footer>`, true);
}

/* ---------- Progreso ---------- */
const weekly = (n, f) => Array.from({ length: n }, (_, i) => { const a = D.add(D.weekStart(TODAY), -7 * (n - 1 - i)); return { label: short(a), value: f(a, D.add(a, 6)) }; });
// Progreso en el gimnasio: la mejor serie de cada semana frente a la semana entrenada anterior.
const UNIT = { weight: ' kg', reps: ' rep.', seconds: ' s', km: ' km', minutes: ' min' };
const changeText = c => !c ? 'Primera semana' : !c.by ? 'Igual' : (c.by > 0 ? '+' : '−') + fmt(Math.abs(c.by), 2) + UNIT[c.field];
const changeCls = c => c && c.by > 0 ? 'up' : c && c.by < 0 ? 'down' : '';
function gymProgress(top) {
  const all = S.exercises.map(e => ({ e, g: groupOf(e), w: Logic.exerciseWeeks(e, S.workouts) })).filter(x => x.w.length).sort((a, b) => { const p = a.w[a.w.length - 1].week, q = b.w[b.w.length - 1].week; return p === q ? a.e.name.localeCompare(b.e.name, 'es') : p < q ? 1 : -1; });
  if (!all.length) return top + empty('Aquí verás cómo mejoras', 'Anota tus kilos y repeticiones. Desde la segunda semana verás cuánto has subido en cada ejercicio.', btn('goExercises', 'Anotar un ejercicio', { cls: 'btn primary' }));
  const has = GRUPOS.filter(g => all.some(x => x.g === g[0])), g = has.some(x => x[0] === ui.pMus) ? ui.pMus : '', l = all.filter(x => !g || x.g === g), cur = l.find(x => x.e.id === ui.exId) || l[0], ws = D.weekStart(TODAY), last = D.add(ws, -7), k = cur.e.kind;
  const load = cur.w.some(x => x.best.weight > 0), dist = cur.w.some(x => x.best.km > 0), f = k === 'strength' ? (load ? 'weight' : 'reps') : k === 'time' ? 'seconds' : dist ? 'km' : 'minutes', at = a => cur.w.find(x => x.week === a);
  const n = Math.min(26, Math.max(4, D.diff(cur.w[0].week, ws) / 7 + 1)), sets = a => { const m = {}; S.workouts.filter(w => w.status === 'done' && D.weekStart(w.date) === a).forEach(w => w.items.forEach(i => { const q = groupOf(exOf(i.exerciseId)); m[q] = (m[q] || 0) + i.sets.filter(s => s.done).length; })); return m; }, a = sets(ws), b = sets(last), now = all.filter(x => x.w[x.w.length - 1].week === ws), up = now.filter(x => (x.w[x.w.length - 1].change || { by: 0 }).by > 0).length;
  return `${top}<div class="tiles"><div><b>${plural(now.length, 'ejercicio', 'ejercicios')}</b><span>esta semana</span></div><div><b>${up}</b><span>${up === 1 ? 'mejoró' : 'mejoraron'} frente a su semana anterior</span></div></div>
  <div class="chips" role="group" aria-label="Músculo">${[['', 'Todos'], ...has].map(x => btn('pMus', x[1], { cls: 'chip', pressed: g === x[0], d: { v: x[0] } })).join('')}</div>
  <ul class="list prog">${l.map(x => { const w = x.w[x.w.length - 1]; return `<li><button type="button" class="hname" data-act="exProgress" data-id="${esc(x.e.id)}" aria-pressed="${x === cur}"><span><strong>${esc(x.e.name)}</strong><small>${groupName(x.g)} · ${w.week === ws ? 'esta semana' : 'semana del ' + short(w.week)}: ${setText(w.best, x.e.kind)}</small></span></button><span class="chg ${changeCls(w.change)}">${changeText(w.change)}</span></li>`; }).join('')}</ul>
  <h2 class="gh" id="ex-sel">${esc(cur.e.name)}, semana a semana</h2>
  <div class="charts">${chart('line', { weight: 'Mayor peso (kg)', reps: 'Más repeticiones', seconds: 'Más segundos', km: 'Más distancia (km)', minutes: 'Más minutos' }[f], weekly(n, x => { const w = at(x); return w && w.best[f] ? Number(w.best[f]) : null; }), { f: v => fmt(v, 2), empty: 'La gráfica aparece con dos semanas anotadas.' })}
  ${k === 'strength' && load ? chart('bar', 'Volumen total (kg)', weekly(n, x => { const w = at(x); return w ? w.volume : null; }), { f: v => fmt(v, 0), note: 'Kilos × repeticiones de todas las series de la semana.', empty: 'La gráfica aparece con dos semanas anotadas.' }) : ''}</div>
  <div class="scroll"><table class="cmp"><thead><tr><th>Semana</th><th>Mejor serie</th><th>Series</th><th>Cambio</th></tr></thead><tbody>${cur.w.slice(-26).reverse().map(w => `<tr><th scope="row">${short(w.week)}</th><td>${setText(w.best, k)}</td><td>${w.sets}</td><td><span class="chg ${changeCls(w.change)}">${changeText(w.change)}</span></td></tr>`).join('')}</tbody></table></div>
  <div class="row">${btn('exLog', 'Anotar ' + esc(cur.e.name), { cls: 'btn primary', d: { n: cur.e.name } })}${btn('exerciseInfo', 'Ver historial', { d: { id: cur.e.id } })}</div>
  ${Object.keys({ ...a, ...b }).length ? `<h2 class="gh">Series por músculo</h2><div class="scroll"><table class="cmp"><thead><tr><th>Músculo</th><th>Esta semana</th><th>La anterior</th></tr></thead><tbody>${GRUPOS.filter(x => a[x[0]] || b[x[0]]).map(x => `<tr><th scope="row">${x[1]}</th><td>${a[x[0]] || 0}</td><td>${b[x[0]] || 0}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <p class="muted">Compara la mejor serie de cada semana: primero los kilos y, si son iguales, las repeticiones. Una semana más baja es normal; importa la tendencia.</p>`;
}
V.progreso = () => {
  const top = progHead(), other = { semana: weekTab, ejercicio: gymProgress, dinero: moneyTab, cuerpo: bodyTab }[ui.progTab]; if (other) return other(top);
  if (!S.entries.length && !doneWorkouts().length) return top + empty('Aún no hay nada que medir', 'Registra unos días y aquí verás qué funciona y qué conviene cambiar.', '<a class="btn primary" href="#hoy">Ir a Hoy</a>');
  const goal = S.goals.find(g => g.id === ui.fGoal), hs = S.habits.filter(h => (!ui.fCat || h.categoryId === ui.fCat) && (!ui.fHabit || h.id === ui.fHabit) && (!goal || goal.habitIds.includes(h.id)));
  const n = Number(ui.range), from = D.add(TODAY, 1 - n), pf = D.add(from, -n), pt = D.add(from, -1), c = Logic.compliance(hs, IDX, from, TODAY, TODAY), p = Logic.compliance(hs, IDX, pf, pt, TODAY);
  const time = (a, b) => hs.filter(h => h.type === 'duration').reduce((t, h) => t + Logic.total(h, IDX, a, b), 0) + (hs.some(h => h.type === 'workout') || (!ui.fCat && !ui.fHabit && !goal) ? S.workouts.filter(w => w.status === 'done' && w.date >= a && w.date <= b).reduce((t, w) => t + (w.minutes || 0), 0) : 0);
  const rows = hs.filter(h => !h.archivedAt).map(h => ({ h, a: Logic.compliance([h], IDX, from, TODAY, TODAY), b: Logic.compliance([h], IDX, pf, pt, TODAY), k: Logic.streak(h, IDX, TODAY) })).sort((x, y) => (y.a.rate == null ? -1 : y.a.rate) - (x.a.rate == null ? -1 : x.a.rate));
  const wd = Logic.weekdayStats(hs, IDX, from, TODAY, TODAY), okd = wd.map((x, i) => ({ ...x, i })).filter(x => x.expected >= 3), hi = okd.length > 1 && okd.reduce((a, b) => b.rate > a.rate ? b : a), lo = okd.length > 1 && okd.reduce((a, b) => b.rate < a.rate ? b : a);
  const nw = Math.min(26, Math.max(6, Math.ceil(n / 7))), delta = c.rate != null && p.rate != null ? Math.round((c.rate - p.rate) * 100) : null, one = ui.fHabit && habit(ui.fHabit), t1 = time(from, TODAY), t0 = time(pf, pt), dead = rows.filter(r => r.a.expected >= 3 && r.a.rate < .3);
  const sums = hs.filter(h => ['number', 'counter'].includes(h.type)), months = Array.from({ length: 12 }, (_, i) => { const s = D.addMonths(TODAY, i - 11), r = Logic.compliance(hs, IDX, s, D.monthEnd(s), TODAY); return { label: dt(s, { month: 'short' }), value: r.rate, extra: r.expected ? r.done + ' de ' + r.expected : '' }; });
  const tips = Logic.insights(S, IDX, TODAY).filter(i => hs.some(h => h.id === i.habitId));
  return `${top}<div class="filters"><select data-filter="range" aria-label="Periodo">${opts([[7, 'Última semana'], [28, 'Últimas 4 semanas'], [91, 'Últimos 3 meses'], [182, 'Últimos 6 meses'], [364, 'Último año']], ui.range)}</select><select data-filter="fCat" aria-label="Categoría">${opts([['', 'Todas las categorías'], ...S.categories.map(x => [x.id, x.name])], ui.fCat)}</select><select data-filter="fHabit" aria-label="Hábito">${opts([['', 'Todos los hábitos'], ...sorted(S.habits).map(h => [h.id, h.name])], ui.fHabit)}</select><select data-filter="fGoal" aria-label="Objetivo">${opts([['', 'Todos los objetivos'], ...S.goals.map(g => [g.id, g.title])], ui.fGoal)}</select></div>
  ${hs.length ? `<div class="tiles"><div><b>${pct(c.rate)}</b><span>cumplimiento, ${c.done} de ${c.expected}</span></div><div><b>${delta == null ? '—' : (delta > 0 ? '+' : '') + delta + ' puntos'}</b><span>frente al periodo anterior</span></div><div><b>${mins(t1)}</b><span>invertidos${t0 ? ', antes ' + mins(t0) : ''}</span></div>${rows[0] && rows[0].a.rate != null && rows.length > 1 ? `<div><b>${esc(rows[0].h.name)}</b><span>el más constante, ${pct(rows[0].a.rate)}</span></div>` : ''}</div>
  ${dead.length ? `<p class="diag warn"><strong>Se están abandonando:</strong> ${dead.map(r => esc(r.h.name)).join(', ')}. Baja el mínimo, páusalos o archívalos: menos hábitos suele dar más constancia.</p>` : ''}
  <div class="charts">${chart('line', 'Cumplimiento por semana', weekly(nw + 1, (a, b) => Logic.compliance(hs, IDX, a, b, TODAY).rate).slice(0, -1), { f: pct, max: 1, note: 'Solo semanas completas; la actual está en Hoy.', empty: 'Aparecerá cuando completes dos semanas.' })}
  ${chart('bar', 'Cumplimiento por día de la semana', wd.map((x, i) => ({ label: DIAS[i].slice(0, 3), value: x.rate, extra: x.done + ' de ' + x.expected })), { f: pct, max: 1, note: hi && lo && hi.rate - lo.rate >= .1 ? `Tu mejor día es el ${DIAS[hi.i]} y el más flojo el ${DIAS[lo.i]}: aligera ese día o mueve algo.` : 'No hay un día claramente peor. Solo cuenta hábitos con días fijos.' })}
  ${one && one.type === 'rating' ? chart('line', `${esc(one.name)}: nota media por semana`, weekly(nw, (a, b) => { const x = S.entries.filter(e => e.habitId === one.id && e.value > 0 && !e.rest && e.date >= a && e.date <= b); return x.length ? x.reduce((t, e) => t + e.value, 0) / x.length : null; }), { max: one.scale }) : ''}
  ${one && !['check', 'workout', 'list', 'rating'].includes(one.type) ? chart('bar', `${esc(one.name)} por semana (${esc(one.unit)})`, weekly(nw, (a, b) => Logic.total(one, IDX, a, b))) : ''}
  ${chart('bar', 'Cumplimiento por mes', months.slice(Math.max(0, months.findIndex(m => m.value != null))), { f: pct, max: 1, note: 'Compara meses completos antes de sacar conclusiones.' })}</div>
  <h2 class="gh">Por hábito</h2><div class="scroll"><table class="cmp"><thead><tr><th>Hábito</th><th>Ahora</th><th>Antes</th><th>Racha</th><th>Récord</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(r.h.name)}</th><td>${pct(r.a.rate)}</td><td>${pct(r.b.rate)}</td><td>${streakText(r.k.current, r.k.unit)}</td><td>${streakText(r.k.best, r.k.unit)}</td></tr>`).join('')}</tbody></table></div>
  ${sums.length ? `<h2 class="gh">Totales del periodo</h2><div class="tiles">${sums.map(h => { const t = Logic.total(h, IDX, from, TODAY), days = D.range(from, TODAY).filter(d => { const e = IDX.get(Logic.entryId(h.id, d)); return e && e.value > 0; }).length; return `<div><b>${fmt(t)} ${esc(h.unit)}</b><span>${esc(h.name)}, media ${fmt(days ? t / days : 0)} por día registrado</span></div>`; }).join('')}</div>` : ''}` : empty('Sin datos con estos filtros', 'Cambia la categoría, el hábito o el objetivo.')}
  ${tips.length ? `<h2 class="gh">Patrones y sugerencias</h2><p class="muted">Calculados con reglas fijas sobre tus registros. Que dos cosas coincidan no significa que una cause la otra.</p><div class="cards">${tips.map(tipCard).join('')}</div>` : ''}`;
};

/* ---------- Reflexión ---------- */
const QUESTIONS = ['¿Qué salió mejor de lo que esperabas?', '¿Qué te costó hoy y qué lo haría más fácil mañana?', '¿Por qué das las gracias hoy?', '¿Qué hiciste hoy que tu yo de dentro de un año agradecerá?', '¿Qué te dio energía y qué te la quitó?', '¿Qué dejarías de hacer si nadie te mirara?', '¿Cuál es la única cosa importante de mañana?'];
const question = d => QUESTIONS[D.diff('2026-01-01', d) % 7 < 0 ? 0 : D.diff('2026-01-01', d) % 7];
V.reflexion = () => {
  const items = S.journal.filter(j => j.text).map(j => ({ date: j.date, t: cap(long(j.date)), body: j.text, act: 'writeDay' })).concat(S.reviews.map(r => ({ date: r.date, t: r.type === 'week' ? 'Revisión de la semana' : 'Revisión del mes', body: [r.good, r.hard, r.change].filter(Boolean).join('\n'), act: 'review', type: r.type }))).sort((a, b) => a.date < b.date ? 1 : -1);
  const card = (type, t, a, b) => { const c = Logic.compliance(S.habits, IDX, a, b, TODAY), r = S.reviews.find(x => x.id === type + '|' + a); return `<section class="card"><p class="tag">Hechos registrados</p><h2>${t}</h2><p>${c.expected ? `${c.done} de ${c.expected} (${pct(c.rate)})` : 'Sin registros evaluables'}, ${plural(S.workouts.filter(w => w.status === 'done' && w.date >= a && w.date <= b).length, 'entrenamiento', 'entrenamientos')}.</p>${btn('review', r ? 'Editar revisión' : 'Hacer revisión', { cls: 'btn' + (r ? '' : ' primary'), d: { type, date: a } })}</section>`; };
  return `${head('Diario')}<div class="cards">${moodCard(TODAY, S.journal.find(j => j.id === TODAY))}${card('week', 'Semana del ' + short(D.weekStart(TODAY)), D.weekStart(TODAY), D.weekEnd(TODAY))}${card('month', cap(dt(TODAY, { month: 'long' })), D.monthStart(TODAY), D.monthEnd(TODAY))}</div>
  ${chart('line', 'Ánimo medio por semana', weekly(12, (a, b) => { const x = S.journal.filter(j => j.mood && j.date >= a && j.date <= b); return x.length ? x.reduce((t, j) => t + j.mood, 0) / x.length : null; }), { max: 5 })}
  <h2 class="gh">Entradas</h2>${items.length ? items.slice(0, 80).map(i => `<article class="entry"><h3>${i.t}</h3><p>${esc(i.body)}</p>${btn(i.act, 'Editar', { cls: 'link', d: { date: i.date, type: i.type || '' } })}</article>`).join('') : '<p class="muted">Todavía no has escrito nada.</p>'}`;
};
function dayDialog(date) { const j = S.journal.find(x => x.id === date) || {}; dialog(cap(long(date)), `<form data-form="journal" data-date="${date}" class="form">${field(question(date), `<textarea name="text" rows="7" maxlength="5000">${esc(j.text)}</textarea>`, 'La pregunta es una idea; escribe lo que quieras.')}<footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`); }
function reviewDialog(type, a) {
  const b = type === 'week' ? D.weekEnd(a) : D.monthEnd(a), r = S.reviews.find(x => x.id === type + '|' + a) || {}, rows = activeHabits().map(h => ({ h, c: Logic.compliance([h], IDX, a, b, TODAY) })).filter(x => x.c.expected);
  dialog(type === 'week' ? 'Revisión semanal' : 'Revisión mensual', `<form data-form="review" data-type="${type}" data-date="${a}" class="form"><p class="tag">Hechos registrados</p><table class="cmp"><tbody>${rows.map(x => `<tr><th scope="row">${esc(x.h.name)}</th><td>${x.c.done} de ${x.c.expected}</td><td>${pct(x.c.rate)}</td></tr>`).join('') || '<tr><td>Sin registros evaluables.</td></tr>'}</tbody></table>
  ${field('¿Qué funcionó?', `<textarea name="good" rows="2">${esc(r.good)}</textarea>`)}${field('¿Qué te frenó?', `<textarea name="hard" rows="2">${esc(r.hard)}</textarea>`)}${field('Un solo cambio para el próximo periodo', `<textarea name="change" rows="2">${esc(r.change)}</textarea>`)}<footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`, true);
}

/* ---------- Logros ---------- */
V.logros = () => {
  if (!settings().gamify) return head('Logros') + empty('Los logros están desactivados', 'Tus hábitos y estadísticas funcionan igual sin ellos.', '<a class="btn" href="#ajustes">Abrir Ajustes</a>');
  const xp = Logic.xpTotal(S.habits, IDX), spent = S.rewards.reduce((t, r) => t + r.claimed.length * r.cost, 0), free = Math.max(0, xp - spent);
  return `${head('Logros', 'El mínimo da casi los mismos puntos que la meta: cuenta aparecer, no hacerlo perfecto.')}<div class="cards">${levelCard()}<section class="card"><h2>${fmt(free, 0)} puntos para recompensas</h2><p class="muted">${fmt(xp, 0)} ganados en total. Canjear no baja tu nivel.</p></section></div>
  <h2 class="gh">Recompensas</h2><ul class="list">${S.rewards.map(r => `<li><span class="hname"><span><strong>${esc(r.title)}</strong><small>${fmt(r.cost, 0)} puntos${r.claimed.length ? ' · canjeada ' + plural(r.claimed.length, 'vez', 'veces') : ''}</small></span></span>${btn('claim', 'Canjear', { cls: 'btn small', d: { id: r.id }, dis: free < r.cost })}${ib('deleteReward', 'close', 'Eliminar ' + r.title, { id: r.id })}</li>`).join('')}</ul>${btn('newReward', 'Añadir recompensa')}
  <h2 class="gh">Desafíos personales</h2><ul class="list">${S.challenges.map(c => { const h = habit(c.habitId), n = h ? D.range(c.startDate, c.dueDate < TODAY ? c.dueDate : TODAY).filter(d => Logic.isDone(h, d, IDX)).length : 0; return `<li><span class="hname"><span><strong>${esc(h ? h.name : 'Hábito eliminado')}: ${c.times} veces</strong><small>${n >= c.times ? 'Conseguido' : c.dueDate < TODAY ? 'Terminó con ' + n : n + ' de ' + c.times + ' · hasta el ' + short(c.dueDate)}</small>${bar(n / c.times, 'Progreso')}</span></span>${ib('deleteChallenge', 'close', 'Eliminar desafío', { id: c.id })}</li>`; }).join('')}</ul>${S.habits.length ? btn('newChallenge', 'Crear desafío') : ''}
  <h2 class="gh">Insignias</h2><div class="badges">${Logic.badges(S, IDX, TODAY).map(b => `<div class="${b.earned ? 'on' : ''}"><strong>${b.name}</strong><span>${b.desc}</span>${b.earned ? '<small>Conseguida</small>' : bar(b.value / b.goal, b.value + ' de ' + b.goal) + `<small>${b.value} de ${b.goal}</small>`}</div>`).join('')}</div>`;
};

/* ---------- Ajustes ---------- */
V.ajustes = () => {
  const s = settings(), perm = 'Notification' in window ? Notification.permission : 'no', last = s.lastBackup;
  return `${head('Ajustes')}<div class="cards wide">
  <section class="card"><h2>Preferencias</h2>${field('Aspecto', `<select data-setting="theme">${opts([['auto', 'Como el sistema'], ['light', 'Claro'], ['dark', 'Oscuro']], s.theme)}</select>`)}${field('El día termina a las', `<select data-setting="dayEndsAt">${opts([[0, '00:00'], [1, '01:00'], [2, '02:00'], [3, '03:00'], [4, '04:00'], [5, '05:00']], s.dayEndsAt)}</select>`, 'Si te acuestas tarde, lo que marques de madrugada contará para el día anterior.')}<label class="chk"><input type="checkbox" data-setting="gamify" ${s.gamify ? 'checked' : ''}> Puntos, niveles e insignias</label></section>
  ${typeof Avisos !== 'undefined' && Avisos.hay ? avisosCard() : `<section class="card"><h2>Avisos en tu celular</h2><p>Elige la hora de cada hábito y pásalos a tu calendario: él te avisa aunque Ritmo esté cerrado.</p>${btn('reminders', 'Poner mis horas', { cls: 'btn primary' })}${!self.EN_CLAUDE && perm === 'default' ? btn('askNotify', 'Avisar también con Ritmo abierto', { cls: 'link' }) : ''}</section>`}
  ${yo() ? `<section class="card"><h2>Tu registro</h2><form data-form="yo" class="form">${field('Tu nombre', input('name', yo().name, 'maxlength="40"'), 'Desde el ' + long(yo().since))}<p class="err" role="alert"></p><button class="btn">Guardar nombre</button></form></section>` : ''}
  <section class="card"><h2>Sincronización</h2>${isDemo() ? '<p>No disponible en la demostración.</p>' : self.EN_CLAUDE ? `<p>Tus datos están en tu cuenta de Claude. Abre esta misma página en el móvil o el ordenador y verás lo mismo.${Sync.info.at ? ' Última vez: ' + new Date(Sync.info.at).toLocaleTimeString('es-ES', { timeStyle: 'short' }) + '.' : ''}</p>${Sync.error ? `<p class="diag warn">${esc(Sync.error.msg)}</p>` : ''}${btn('syncNow', 'Guardar ahora')}` : Sync.on ? `<p>${Sync.busy ? 'Sincronizando…' : Sync.info.at ? 'Última vez: ' + new Date(Sync.info.at).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) + '.' : 'Aún no se ha completado.'} Cifrado en <strong>${esc(Sync.info.repo)}</strong>.</p>${Sync.error ? `<p class="diag warn">${esc(Sync.error.msg)}</p>` : ''}<div class="row">${btn('syncNow', 'Sincronizar ahora')}${btn('syncForm', 'Cambiar clave')}${btn('syncOff', 'Desconectar')}</div>` : `<p>Usa los mismos datos en el móvil y el ordenador. Se cifran aquí antes de guardarse en un repositorio privado de tu cuenta de GitHub.</p>${btn('syncForm', 'Conectar', { cls: 'btn primary' })}`}</section>
  <section class="card"><h2>Copias de seguridad</h2><p>${last ? 'Última copia descargada el ' + dt(last, { day: 'numeric', month: 'long', year: 'numeric' }) + '.' : 'Aún no has descargado ninguna copia.'} Si borras los datos del navegador o cambias de dispositivo, solo podrás recuperarlos con una.</p><div class="row">${btn('copyData', 'Copiar mis datos', { cls: 'btn primary' })}${btn('pasteData', 'Pegar mis datos')}${btn('export', 'Descargar copia')}${btn('exportLock', 'Copia cifrada')}${btn('import', 'Importar')}${btn('csv', 'Registros en CSV')}</div>${btn('snaps', 'Recuperar una copia automática', { cls: 'link' })}</section>
  <section class="card"><h2>Tus datos y privacidad</h2><ul class="plain">${self.EN_CLAUDE ? '<li>Tus hábitos, registros, entrenamientos, comidas, medidas, ánimo y notas se guardan en un espacio privado de tu cuenta de Claude, con una copia en este navegador.</li><li>No hay analítica ni publicidad.</li>' : `<li>Se guardan hábitos, registros, objetivos, entrenamientos, comidas, medidas, ánimo y notas en este navegador${Sync.on ? ', y una copia cifrada en tu repositorio de GitHub' : ''}.</li><li>No hay analítica ni publicidad.${Sync.on ? ' GitHub no puede leer la copia.' : ''}</li>${Sync.on ? '<li>La clave de acceso se guarda en este navegador. Si pierdes el dispositivo, revócala en GitHub.</li>' : ''}${typeof Avisos !== 'undefined' && Avisos.activos ? '<li>Con los avisos activados, un servicio en Cloudflare guarda la hora y el nombre de lo que te falta marcar. Al apagarlos se borra.</li>' : ''}<li>No están cifrados en el disco: quien use tu sesión del ordenador podría verlos.</li>`}</ul><p class="muted">${plural(S.habits.length, 'hábito', 'hábitos')}, ${plural(S.entries.length, 'registro', 'registros')}, ${plural(S.workouts.length, 'entrenamiento', 'entrenamientos')}.</p><div class="row">${isDemo() ? btn('demoOff', 'Salir de la demostración') : btn('demoOn', 'Ver demostración')}${isDemo() ? '' : btn('wipe', 'Eliminar todos mis datos', { cls: 'btn danger' })}</div></section></div>`;
};
V.mas = () => head('Más') + `<div class="cat">${NAV.filter(n => !MAIN.includes(n[0]) && (n[0] !== 'logros' || settings().gamify)).map(n => `<a class="pickc" href="#${n[0]}"><span class="em">${icon(n[0])}</span><span><strong>${n[1]}</strong><small>${ABOUT[n[0]]}</small></span></a>`).join('')}</div>`;
