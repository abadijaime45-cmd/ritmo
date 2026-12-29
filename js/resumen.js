/* Progreso: resumen de la semana, dinero acumulado y medidas del cuerpo. */
const TABS = [['semana', 'Semana'], ['habitos', 'Hábitos'], ['ejercicio', 'Ejercicio'], ['dinero', 'Dinero'], ['cuerpo', 'Cuerpo']];
const progHead = () => head('Progreso') + `<div class="chips tabs" role="group" aria-label="Sección">${TABS.map(([v, t]) => btn('progTab', t, { cls: 'chip', pressed: ui.progTab === v, d: { v } })).join('')}</div>`;
const signed = (n, u, dec = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n), dec) + ' ' + u;

/* ---------- Semana ---------- */
const weekHasData = a => { const b = D.add(a, 6), first = S.habits.map(h => h.startDate).sort()[0]; return !!first && first <= D.add(a, 4) && (S.entries.some(e => e.date >= a && e.date <= b) || S.workouts.some(w => w.status === 'done' && w.date >= a && w.date <= b)); };
// El domingo se ofrece la semana que acaba; lunes y martes, la anterior si no se vio.
function weekCard() {
  const dow = D.dow(TODAY), a = dow === 6 ? D.weekStart(TODAY) : dow < 2 ? D.add(D.weekStart(TODAY), -7) : null;
  if (!a || settings().weekSeen === a || !weekHasData(a)) return '';
  return `<section class="card weekc"><h2>Tu resumen de la semana</h2><p>Lo que cumpliste, lo que se complicó y en qué ejercicios subiste.</p>${btn('weekOpen', 'Ver mi semana', { cls: 'btn primary', d: { a } })}</section>`;
}
function weekTab(top) {
  const now = D.weekStart(TODAY), a = ui.week || now, b = D.add(a, 6), pa = D.add(a, -7), pb = D.add(a, -1), hs = S.habits;
  const nav = pager('weekMove', a === now ? 'Esta semana' : short(a) + ' – ' + short(b), a < now);
  if (!weekHasData(a)) return top + nav + empty('Sin registros esta semana', 'Marca tus hábitos en Hoy y aquí verás cómo te fue.', '<a class="btn primary" href="#hoy">Ir a Hoy</a>');
  const c = Logic.compliance(hs, IDX, a, b, TODAY), p = Logic.compliance(hs, IDX, pa, pb, TODAY), delta = c.rate != null && p.rate != null ? Math.round((c.rate - p.rate) * 100) : null;
  const rows = sorted(hs).map(h => ({ h, c: Logic.compliance([h], IDX, a, b, TODAY) })).filter(x => x.c.expected), good = rows.filter(x => x.c.rate >= .8).sort((x, y) => y.c.rate - x.c.rate || y.c.done - x.c.done), hard = rows.filter(x => x.c.rate < .5).sort((x, y) => x.c.rate - y.c.rate).slice(0, 3);
  const ws = S.workouts.filter(w => w.status === 'done' && w.date >= a && w.date <= b), ex = S.exercises.map(e => ({ e, w: Logic.exerciseWeeks(e, S.workouts).find(w => w.week === a) })).filter(x => x.w), up = ex.filter(x => x.w.change && x.w.change.by > 0);
  const money = moneyHabits().map(h => ({ h, t: Logic.total(h, IDX, a, b) })).filter(x => x.t > 0), moods = S.journal.filter(j => j.mood && j.date >= a && j.date <= b), kg = Logic.bodyRows(S.journal, 'weight').filter(x => x.date <= b), kgNow = kg.filter(x => x.date >= a).pop(), kgOld = kg.filter(x => x.date < a).pop();
  const food = foodDays(a, b).length, li = x => `<li><span class="hname">${bubble(x.h)}<span><strong>${esc(x.h.name)}</strong><small>${x.c.done} de ${x.c.expected}</small></span></span></li>`, rev = S.reviews.some(r => r.id === 'week|' + a);
  return `${top}${nav}<div class="tiles"><div><b>${pct(c.rate)}</b><span>cumplido, ${c.done} de ${c.expected}</span></div>${delta == null ? '' : `<div><b>${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(delta)} puntos</b><span>frente a la semana anterior</span></div>`}<div><b>${ws.length}</b><span>${ws.length === 1 ? 'entrenamiento' : 'entrenamientos'}</span></div>${moods.length ? `<div><b>${fmt(moods.reduce((t, j) => t + j.mood, 0) / moods.length)} de 5</b><span>ánimo medio</span></div>` : ''}</div>
  ${b >= TODAY ? '<p class="muted">La semana sigue abierta: lo de hoy cuenta cuando lo marcas.</p>' : ''}
  <h2 class="gh">Lo que cumpliste</h2>${good.length ? `<ul class="list">${good.map(li).join('')}</ul>` : '<p class="muted">Ningún hábito llegó a 8 de cada 10. Hay semanas así.</p>'}
  ${hard.length ? `<h2 class="gh">Lo que se te complicó</h2><ul class="list">${hard.map(li).join('')}</ul><p class="muted">Si se repite, prueba un mínimo más pequeño, otro momento del día o menos días.</p>` : ''}
  <h2 class="gh">En el gimnasio</h2>${up.length ? `<ul class="list prog">${up.map(x => `<li><button type="button" class="hname" data-act="exProgress" data-id="${esc(x.e.id)}"><span><strong>${esc(x.e.name)}</strong><small>${setText(x.w.best, x.e.kind)}</small></span></button><span class="chg up">${changeText(x.w.change)}</span></li>`).join('')}</ul>` : `<p class="muted">${!ex.length ? 'No anotaste ejercicios esta semana.' : ex.every(x => !x.w.change) ? `Anotaste ${plural(ex.length, 'ejercicio', 'ejercicios')} por primera vez. La próxima semana verás si subes.` : `Anotaste ${plural(ex.length, 'ejercicio', 'ejercicios')} y ninguno subió. Es normal: importa la tendencia.`}</p>`}
  ${money.length || kgNow || food ? `<h2 class="gh">También</h2><div class="tiles">${money.map(x => `<div><b>${fmt(x.t)} ${esc(x.h.unit)}</b><span>${esc(x.h.name)}</span></div>`).join('')}${food ? `<div><b>${plural(food, 'día', 'días')}</b><span>con comida anotada</span></div>` : ''}${kgNow ? `<div><b>${fmt(kgNow.value)} kg</b><span>peso${kgOld ? ', ' + signed(kgNow.value - kgOld.value, 'kg') + ' desde el ' + short(kgOld.date) : ''}</span></div>` : ''}</div>` : ''}
  <div class="row">${btn('review', rev ? 'Editar mis notas de la semana' : 'Escribir qué cambiaría', { d: { type: 'week', date: a } })}</div>`;
}

/* ---------- Dinero ---------- */
const moneyHabits = () => sorted(S.habits.filter(h => Logic.isMoney(h) && (!h.archivedAt || S.entries.some(e => e.habitId === h.id))));
function moneyTab(top) {
  const l = moneyHabits(); if (!l.length) return top + empty('Aún no llevas cuentas aquí', 'Añade Invertir o Ahorrar, o cualquier hábito que se mida en pesos.', '<a class="btn primary" href="#habitos">Ir a Hábitos</a>');
  return top + l.map(h => {
    const y = h.startDate > TODAY ? h.startDate.slice(0, 4) : TODAY.slice(0, 4), from = y + '-01-01', sum = Logic.total(h, IDX, from, TODAY), all = Logic.total(h, IDX, '0000-01-01', TODAY), goal = Logic.yearGoal(h, y), left = Math.max(0, goal - sum), m = Number(TODAY.slice(5, 7)), wait = h.startDate > TODAY, u = esc(h.unit), first = h.startDate > from ? Number(h.startDate.slice(5, 7)) : 1;
    const start = Math.min(first, ...S.entries.filter(e => e.habitId === h.id && e.date >= from && e.value > 0).map(e => Number(e.date.slice(5, 7)))), months = wait ? [] : Array.from({ length: Math.max(0, m - start + 1) }, (_, i) => { const a = D.addMonths(from, start - 1 + i); return { a, t: Logic.total(h, IDX, a, D.monthEnd(a)) }; }); let acc = 0;
    const line = months.map(x => ({ label: dt(x.a, { month: 'short' }), value: acc += x.t, extra: signed(x.t, h.unit, 0) + ' ese mes' })), rest = 13 - m;
    return `<section class="money"><h2 class="gh">${esc(h.icon)} ${esc(h.name)} en ${y}</h2><div class="card"><div class="tiles"><div><b>${fmt(sum)} ${u}</b><span>llevas este año</span></div><div><b>${left ? fmt(left) + ' ' + u : 'Meta cumplida'}</b><span>${left ? 'te faltan' : 'vas por encima de tu meta'}</span></div>${all > sum ? `<div><b>${fmt(all)} ${u}</b><span>en total, desde que empezaste</span></div>` : ''}</div>
    ${bar(goal ? sum / goal : 0, `${pct(goal ? sum / goal : 0)} de la meta del año`)}
    <p class="muted">Meta de ${y}: ${fmt(goal)} ${u}${h.yearGoal ? '' : ', según tu plan de ' + planHtml(h).replace(/^./, c => c.toLowerCase())}. ${wait ? 'Empiezas el ' + dt(h.startDate, { day: 'numeric', month: 'long' }) + '.' : left ? `Para llegar tocan unos ${fmt(Math.ceil(left / rest))} ${u} al mes, contando este.` : ''}</p>
    <div class="row">${wait || h.archivedAt ? '' : btn('entry', 'Anotar hoy', { cls: 'btn primary', d: { id: h.id, date: TODAY } })}${btn('moneyGoal', 'Cambiar meta del año', { cls: 'link', d: { id: h.id, y } })}</div></div>
    ${wait ? '' : `<div class="charts">${chart('line', `Acumulado en ${y} (${u})`, line, { f: v => fmt(v, 0), empty: 'La gráfica aparece desde el segundo mes.' })}</div>`}</section>`;
  }).join('') + '<p class="muted">Suma lo que tú anotas. No incluye ganancias ni pérdidas de tus inversiones.</p>';
}
function moneyGoalDialog(h, y) {
  dialog('Meta del año', `<form data-form="moneyGoal" data-id="${esc(h.id)}" class="form">${field(`${esc(h.name)}: ${esc(h.unit)} al año`, input('goal', h.yearGoal || '', `inputmode="decimal" autocomplete="off" placeholder="${Logic.yearGoal({ ...h, yearGoal: null }, y)}"`), 'Déjalo vacío para usar la que sale de tu plan.')}<p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);
}

/* ---------- Cuerpo ---------- */
const BODY = [['weight', 'Peso', 'kg', 20, 400], ['waist', 'Cintura', 'cm', 30, 250], ['chest', 'Pecho', 'cm', 30, 250], ['hips', 'Cadera', 'cm', 30, 250], ['arm', 'Brazo', 'cm', 10, 100], ['thigh', 'Pierna', 'cm', 20, 150]];
function bodyTab(top) {
  const add = btn('bodyForm', 'Anotar peso o medidas', { cls: 'btn primary', d: { date: TODAY } }), has = BODY.map(m => ({ m, r: Logic.bodyRows(S.journal, m[0]) })).filter(x => x.r.length);
  if (!has.length) return top + empty('Aún no has anotado nada', 'Anota tu peso o tus medidas cuando quieras, todo es opcional. Una vez por semana basta.', add);
  const cur = has.find(x => x.m[0] === ui.body) || has[0], [k, name, u] = cur.m, ws = D.weekStart(TODAY), n = Math.min(26, Math.max(4, D.diff(D.weekStart(cur.r[0].date), ws) / 7 + 1)), days = S.journal.filter(j => BODY.some(m => j.body && j.body[m[0]] > 0)).sort((a, b) => a.date < b.date ? 1 : -1);
  return `${top}<div class="row">${add}</div><div class="tiles">${has.map(({ m, r }) => { const a = r[0], z = r[r.length - 1]; return `<div><b>${fmt(z.value)} ${m[2]}</b><span>${m[1]}, ${short(z.date)}${r.length > 1 ? `<br>${z.value === a.value ? 'igual que' : signed(z.value - a.value, m[2]) + ' desde'} el ${short(a.date)}` : ''}</span></div>`; }).join('')}</div>
  ${has.length > 1 ? `<div class="chips" role="group" aria-label="Medida">${has.map(x => btn('body', x.m[1], { cls: 'chip', pressed: x === cur, d: { v: x.m[0] } })).join('')}</div>` : ''}
  <div class="charts">${chart('line', `${name} (${u})`, weekly(n, (a, b) => { const x = cur.r.filter(r => r.date >= a && r.date <= b).pop(); return x ? x.value : null; }), { near: true, join: true, f: v => fmt(v), note: 'La última medida de cada semana.', empty: 'La gráfica aparece con dos semanas anotadas.' })}
  ${chart('bar', 'Kilos levantados en el gimnasio', weekly(n, (a, b) => S.workouts.filter(w => w.status === 'done' && w.date >= a && w.date <= b).reduce((t, w) => t + Logic.workoutVolume(w), 0) || null), { f: v => fmt(v, 0), note: 'Kilos × repeticiones de cada semana, en las mismas semanas.', empty: 'Aparece con dos semanas de entrenamientos.' })}</div>
  <h2 class="gh">Lo que has anotado</h2><div class="scroll"><table class="cmp"><thead><tr><th>Día</th>${has.map(x => `<th>${x.m[1]}</th>`).join('')}<th></th></tr></thead><tbody>${days.slice(0, 60).map(j => `<tr><th scope="row">${short(j.date)}</th>${has.map(x => `<td>${j.body[x.m[0]] > 0 ? fmt(j.body[x.m[0]]) : '—'}</td>`).join('')}<td>${btn('bodyForm', 'Editar', { cls: 'link', aria: 'Editar ' + short(j.date), d: { date: j.date } })}</td></tr>`).join('')}</tbody></table></div>
  <p class="muted">El peso cambia de un día a otro por agua y comida; mira la tendencia de varias semanas. Mídete siempre a la misma hora.</p>`;
}
function bodyDialog(date) {
  const b = (S.journal.find(j => j.id === date) || {}).body || {};
  dialog('Peso y medidas', `<form data-form="body" class="form">${field('Día', `<input type="date" name="date" value="${date}" max="${TODAY}" data-change="bodyDate">`)}<div class="two">${BODY.map(m => field(`${m[1]} (${m[2]})`, input(m[0], b[m[0]] ? String(b[m[0]]).replace('.', ',') : '', 'inputmode="decimal" autocomplete="off"'))).join('')}</div><p class="muted">Llena solo lo que quieras.</p><p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);
}
