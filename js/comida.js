/* Comida: lo que comes cada día, con tus palabras. Sin calorías: Ritmo no las puede saber. */
const MEALS = [['desayuno', 'Desayuno'], ['comida', 'Comida'], ['cena', 'Cena'], ['snack', 'Entre comidas']];
const foodOf = date => { const f = (S.journal.find(j => j.id === date) || {}).food; return Array.isArray(f) ? f : []; };
const mealName = m => (MEALS.find(x => x[0] === m) || MEALS[3])[1];
const mealNow = () => { const h = new Date().getHours(); return h >= 4 && h < 12 ? 'desayuno' : h >= 12 && h < 18 ? 'comida' : 'cena'; };
const foodDays = (a, b) => S.journal.filter(j => Array.isArray(j.food) && j.food.length && j.date >= a && j.date <= b);
V.comida = () => {
  const date = ui.foodDate || TODAY, l = foodOf(date), hs = sorted(S.habits.filter(h => h.categoryId === 'nutricion' && Logic.isScheduled(h, date))), old = foodDays('0000-01-01', D.add(TODAY, 0)).filter(j => j.date !== date).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 14);
  return `${head('Comida', date === TODAY ? 'Anota lo que comes, con tus palabras.' : cap(long(date)), (date !== TODAY ? btn('foodToday', 'Volver a hoy') : '') + pager('foodMove', date === TODAY ? 'Hoy' : short(date), date < TODAY))}
  <div class="mealg">${MEALS.map(([m, t]) => { const x = l.filter(f => f.m === m); return `<section class="card meal"><header><h2>${t}</h2>${ib('foodAdd', 'plus', 'Añadir a ' + t.toLowerCase(), { m, date }, 'round plus')}</header>${x.length ? `<ul>${x.map(f => `<li><button type="button" data-act="foodEdit" data-id="${esc(f.id)}" data-date="${date}" aria-label="Cambiar ${esc(f.t)}">${esc(f.t)}</button></li>`).join('')}</ul>` : '<p class="muted">Nada anotado.</p>'}</section>`; }).join('')}</div>
  ${hs.length ? `<h2 class="gh">Tus hábitos de comida</h2><ul class="habits">${hs.map(h => habitRow(h, date)).join('')}</ul>` : ''}
  ${old.length ? `<h2 class="gh">Otros días</h2><ul class="list">${old.map(j => `<li><button type="button" class="hname" data-act="foodDay" data-date="${j.date}"><span><strong>${cap(long(j.date))}</strong>${MEALS.map(([m, t]) => { const x = j.food.filter(f => f.m === m); return x.length ? `<small>${t}: ${x.map(f => esc(f.t)).join(', ')}</small>` : ''; }).join('')}</span></button></li>`).join('')}</ul>` : ''}`;
};
// Lo que más repites en esa comida, para no volver a escribirlo.
function foodOften(m) {
  const n = new Map(); S.journal.forEach(j => (Array.isArray(j.food) ? j.food : []).filter(f => f.m === m).forEach(f => { const k = plain(f.t), x = n.get(k) || { t: f.t, n: 0, d: '' }; x.n++; if (j.date > x.d) { x.d = j.date; x.t = f.t; } n.set(k, x); }));
  return [...n.values()].sort((a, b) => b.n - a.n || (a.d < b.d ? 1 : -1)).slice(0, 8).map(x => x.t);
}
function foodDialog(date, m, f) {
  const often = f ? [] : foodOften(m);
  dialog(f ? 'Cambiar' : mealName(m), `<form data-form="food" data-date="${date}" data-id="${f ? esc(f.id) : ''}" class="form"><div class="chips" role="radiogroup" aria-label="Qué comida">${MEALS.map(x => `<label class="chip"><input type="radio" name="m" value="${x[0]}" ${x[0] === m ? 'checked' : ''}>${x[1]}</label>`).join('')}</div>
  ${field('¿Qué comiste?', `<textarea name="t" rows="3" maxlength="300" placeholder="Huevos con jamón, un café…">${f ? esc(f.t) : ''}</textarea>`)}
  ${often.length ? `<div><p class="muted">Lo que sueles poner</p><div class="chips">${often.map(t => btn('foodPick', esc(t), { cls: 'chip', d: { t } })).join('')}</div></div>` : ''}
  <p class="err" role="alert"></p><footer>${f ? btn('foodDel', 'Quitar', { cls: 'btn danger', d: { id: f.id, date } }) : btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);
}
const putFood = (date, food) => put('journal', { ...(S.journal.find(j => j.id === date) || { id: date, date, text: '' }), food });
function foodCard() {
  const l = foodOf(TODAY);
  return `<section class="card"><h2>Comida de hoy</h2>${l.length ? `<ul class="foodm">${MEALS.map(([m, t]) => { const x = l.filter(f => f.m === m); return x.length ? `<li><span>${t}</span>${x.map(f => esc(f.t)).join(', ')}</li>` : ''; }).join('')}</ul>` : '<p class="muted">Aún no has anotado nada.</p>'}<div class="row">${btn('foodAdd', 'Anotar comida', { cls: 'btn small', d: { m: '', date: TODAY } })}<a href="#comida">Ver todo</a></div></section>`;
}
