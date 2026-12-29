/* Comida: tocas lo que comiste y queda anotado. Sin calorías: Ritmo no las puede saber. */
const MEALS = [['desayuno', 'Desayuno', 'd'], ['comida', 'Comida', 'c'], ['cena', 'Cena', 'e'], ['snack', 'Entre comidas', 's']];
const foodOf = date => { const f = (S.journal.find(j => j.id === date) || {}).food; return Array.isArray(f) ? f : []; };
const mealName = m => (MEALS.find(x => x[0] === m) || MEALS[3])[1];
const mealNow = () => { const h = new Date().getHours(); return h >= 4 && h < 12 ? 'desayuno' : h >= 12 && h < 18 ? 'comida' : 'cena'; };
const foodDays = (a, b) => S.journal.filter(j => Array.isArray(j.food) && j.food.length && j.date >= a && j.date <= b);
V.comida = () => {
  const date = ui.foodDate || TODAY, m = ui.meal || mealNow(), k = MEALS.find(x => x[0] === m)[2], l = foodOf(date), hs = sorted(S.habits.filter(h => h.categoryId === 'nutricion' && Logic.isScheduled(h, date))), old = foodDays('0000-01-01', TODAY).filter(j => j.date !== date).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 7);
  const on = new Set(l.filter(f => f.m === m).map(f => plain(f.t))), often = foodOften(m), known = new Set(often.map(plain)), icons = new Map(ALIMENTOS.map(a => [plain(a.name), a.icon]));
  const all = [...often.map(t => ({ name: t, icon: icons.get(plain(t)) || '🍽️' })), ...ALIMENTOS.filter(a => a.meals.includes(k) && puedo(a) && !known.has(plain(a.name)))], show = ui.foodAll ? all : all.slice(0, 11);
  const have = l.map(f => aporta(f.t)).join('');
  return `${head('Comida', date === TODAY ? 'Toca lo que comiste.' : cap(long(date)), (date !== TODAY ? btn('foodToday', 'Volver a hoy') : '') + pager('foodMove', date === TODAY ? 'Hoy' : short(date), date < TODAY))}
  <div class="cols"><section>
    <div class="chips slide" role="group" aria-label="Qué comida">${MEALS.map(([v, t]) => btn('meal', t, { cls: 'chip', pressed: v === m, d: { v } })).join('')}</div>
    <div class="foods">${show.map(a => btn('foodTap', `<span aria-hidden="true">${a.icon}</span>${esc(a.name)}`, { cls: '', pressed: on.has(plain(a.name)), d: { t: a.name } })).join('')}${btn('foodAdd', '<span aria-hidden="true">✏️</span>Otra cosa', { cls: '', d: { m, date } })}</div>
    ${all.length > 11 ? btn('foodAll', ui.foodAll ? 'Ver menos' : `Ver más (${all.length - 11})`, { cls: 'link' }) : ''}
    ${ideasHtml(k, date)}
  </section><aside><section class="card"><h2>${date === TODAY ? 'Lo que llevas hoy' : 'Lo de ese día'}</h2>${l.length ? `<ul class="foodm">${MEALS.map(([v, t]) => { const x = l.filter(f => f.m === v); return x.length ? `<li><span>${t}</span><div class="chips">${x.map(f => btn('foodEdit', esc(f.t), { cls: 'chip', d: { id: f.id, date }, aria: 'Cambiar o quitar ' + f.t })).join('')}</div></li>` : ''; }).join('')}</ul><p class="bal">${APORTA.map(([c, t]) => `<span class="${have.includes(c) ? 'ok' : ''}">${have.includes(c) ? icon('check') : ''}${t}${have.includes(c) ? '' : ': sin anotar'}</span>`).join('')}</p>` : '<p class="muted">Aún no hay nada anotado.</p>'}</section>
  ${hs.length ? `<section><h2 class="gh">Tus hábitos de comida</h2><ul class="habits">${hs.map(h => habitRow(h, date)).join('')}</ul></section>` : ''}
  ${old.length ? `<section><h2 class="gh">Otros días</h2><ul class="list">${old.map(j => `<li><button type="button" class="hname" data-act="foodDay" data-date="${j.date}"><span><strong>${cap(long(j.date))}</strong><small>${j.food.map(f => esc(f.t)).join(', ')}</small></span></button></li>`).join('')}</ul></section>` : ''}</aside></div>`;
};
// Lo que más repites en esa comida, para no volver a escribirlo.
function foodOften(m) {
  const n = new Map(); S.journal.forEach(j => (Array.isArray(j.food) ? j.food : []).filter(f => f.m === m).forEach(f => { const k = plain(f.t), x = n.get(k) || { t: f.t, n: 0, d: '' }; x.n++; if (j.date > x.d) { x.d = j.date; x.t = f.t; } n.set(k, x); }));
  return [...n.values()].filter(x => x.t.length <= 34).sort((a, b) => b.n - a.n || (a.d < b.d ? 1 : -1)).slice(0, 5).map(x => x.t);
}
function foodDialog(date, m, f) {
  dialog(f ? 'Cambiar' : '¿Qué comiste?', `<form data-form="food" data-date="${date}" data-id="${f ? esc(f.id) : ''}" class="form"><div class="chips" role="radiogroup" aria-label="Qué comida">${MEALS.map(x => `<label class="chip"><input type="radio" name="m" value="${x[0]}" ${x[0] === m ? 'checked' : ''}>${x[1]}</label>`).join('')}</div>
  ${field('Escríbelo con tus palabras', `<textarea name="t" rows="2" maxlength="300" placeholder="Mole con arroz">${f ? esc(f.t) : ''}</textarea>`)}
  <p class="err" role="alert"></p><footer>${f ? btn('foodDel', 'Quitar', { cls: 'btn danger', d: { id: f.id, date } }) : btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);
}
const putFood = (date, food) => put('journal', { ...(S.journal.find(j => j.id === date) || { id: date, date, text: '' }), food });
function foodCard() {
  const l = foodOf(TODAY), k = MEALS.find(x => x[0] === mealNow()), x = l.some(f => f.m === k[0]) ? null : (i => i.find(y => COMIDA_FOTO[y.name]) || i[0])(ideasComida(k[2], TODAY));
  return `<section class="card"><h2>Comida</h2>${l.length ? `<p>${l.map(f => esc(f.t)).join(', ')}</p>` : '<p class="muted">Aún no has anotado nada hoy.</p>'}${x ? `${fotoComida(x.name)}<p class="muted">Idea para ${k[0] === 'desayuno' ? 'el desayuno' : 'la ' + k[0]}: <strong>${x.name}</strong></p>` : ''}<a class="btn small" href="#comida">Anotar</a></section>`;
}
