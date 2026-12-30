/* Acciones, guardado, navegación y arranque. */
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('ritmo') : null;
const reindex = () => { IDX = Logic.buildIndex(S.entries, S.workouts, S.habits); };

// Guarda primero en disco y solo entonces en pantalla: si falla, lo que ves sigue siendo verdad.
let queue = Promise.resolve(), lastStamp = 0;
const lock = f => (queue = queue.then(f, f)); // las escrituras propias y las recibidas nunca se cruzan
const stamp = () => (lastStamp = Math.max(Date.now(), lastStamp + 1));
function applyOps(ops) {
  ops.forEach(([s, act, v]) => {
    const id = act === 'del' ? v : v.id, i = S[s].findIndex(x => x.id === id);
    if (act === 'del') { if (i >= 0) S[s].splice(i, 1); } else if (i >= 0) S[s][i] = v; else S[s].push(v);
  });
  reindex(); if (chan) chan.postMessage(DB.name);
}
const save = (...list) => lock(async () => {
  const ops = list.flatMap(([s, act, v]) => act === 'del' ? [[s, act, v], ['deleted', 'put', { id: s + '|' + v, at: stamp() }]] : [[s, act, { ...v, updatedAt: stamp() }]]);
  try { await DB.write(ops); } catch (e) { console.error(e); toast('No se pudo guardar. Comprueba el espacio libre o si estás en navegación privada.', null, true); return false; }
  applyOps(ops); Sync.touched(); if (typeof Avisos !== 'undefined') Avisos.soon(); return true;
});
const applyRemote = data => lock(async () => {
  const ops = Logic.mergeOps(S, data); if (!ops.length) return;
  await DB.write(ops); applyOps(ops); TODAY = D.today(Number(settings().dayEndsAt)); theme(); ui.stale = true; if (typeof Avisos !== 'undefined') Avisos.soon();
});
// No redibujar mientras se escribe: se espera a que se cierre el formulario o se salga del campo.
function refreshIfStale() { const a = document.activeElement; if (ui.stale && !$('#dlg').open && !(a && a.matches('input:not([type=checkbox]),textarea,select'))) { ui.stale = false; render(); } }
function syncChanged() { if (route() === 'ajustes' || (Sync.error && Sync.error.kind !== 'offline')) ui.stale = true; refreshIfStale(); }
const put = (s, v) => save([s, 'put', v]), del = (s, id) => save([s, 'del', id]);
const setSettings = o => put('settings', { ...settings(), ...o });

const route = () => { const r = location.hash.slice(1); return V[r] ? r : 'hoy'; };
function render(top) {
  const r = route(), el = $('#main'), a = document.activeElement, key = a && el.contains(a) ? (a.id ? '#' + CSS.escape(a.id) : a.dataset.act ? [...Object.entries(a.dataset)].map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('') : '') : '';
  const reg = needsReg(); document.body.classList.toggle('reg', reg); CHARTS = [];
  try { el.innerHTML = reg ? regView() : V[r](); } catch (e) { console.error(e); el.innerHTML = empty('Esta pantalla no se pudo mostrar', 'Tus datos siguen guardados. Recarga la página; si se repite, descarga una copia desde Ajustes.', btn('reload', 'Recargar')); }
  drawCharts();
  const cur = MAIN.includes(r) ? r : 'mas', bot = NAV.filter(n => n[0] !== 'logros' || settings().gamify), link = ([id, t], c = '') => `<a href="#${id}" class="${c}" ${id === r || (id === 'mas' && cur === 'mas') ? 'aria-current="page"' : ''}>${icon(id)}<span>${t}</span></a>`;
  $('#nav').innerHTML = '<div class="brand">Ritmo</div>' + bot.filter(n => MAIN.includes(n[0])).map(n => link(n)).join('') + '<p class="sep only-d">Más</p>' + bot.filter(n => !MAIN.includes(n[0])).map(n => link(n, 'only-d minor')).join('') + link(['mas', 'Más'], 'only-m');
  const bad = !isDemo() && Sync.error && Sync.error.kind !== 'offline', old = !isDemo() && !Sync.on && S.entries.length > 20 && (!settings().lastBackup || D.diff(settings().lastBackup, TODAY) > 30);
  $('#banner').innerHTML = isDemo() ? `<span><strong>Datos de demostración.</strong> Son inventados y están separados de los tuyos.</span> ${btn('demoOff', 'Salir', { cls: 'btn small' })}` : bad ? `<span>Sincronización detenida. ${esc(Sync.error.msg)}</span> <a class="btn small" href="#ajustes">Revisar</a>` : old ? `<span>Hace tiempo que no guardas una copia de seguridad.</span> ${btn('export', 'Descargar copia', { cls: 'btn small' })}` : '';
  document.title = reg ? 'Te damos la bienvenida · Ritmo' : (NAV.find(n => n[0] === r) || ['', 'Más'])[1] + ' · Ritmo';
  if (top) { scrollTo(0, 0); el.focus({ preventScroll: true }); } else if (key) { const f = el.querySelector(key); if (f) f.focus({ preventScroll: true }); }
}
// En claude.ai el aspecto «como el sistema» lo pone el visor: solo se cambia si se eligió claro u oscuro.
const theme = () => {
  const t = settings().theme, d = document.documentElement.dataset;
  if (t !== 'auto') { if (!d.visor) d.visor = d.theme || 'auto'; d.theme = t; }
  else if (d.visor) { if (d.visor === 'auto') delete d.theme; else d.theme = d.visor; delete d.visor; }
};

/* ---------- Registros ---------- */
// En un total semanal, «hecho» es llegar a la suma de la semana, no apuntar algo un día.
const fulfilled = (h, date) => { const p = Logic.periodProgress(h, IDX, date, TODAY); return p && p.sum ? p.done >= p.quota : Logic.isDone(h, date, IDX); };
async function setEntry(h, date, patch, silent) {
  const id = Logic.entryId(h.id, date), prev = S.entries.find(e => e.id === id), e = { id, habitId: h.id, date, value: 0, ...prev, ...patch, updatedAt: Date.now() };
  delete e.auto; if (e.rest) { e.value = 0; e.items = []; }
  const blank = !(e.value > 0) && !e.note && !e.rest;
  if (blank && !prev) return true;
  const was = fulfilled(h, date), lv = Logic.levelInfo(Logic.xpTotal(S.habits, IDX)).level;
  if (!await (blank ? del('entries', id) : put('entries', e))) return false;
  render();
  const undo = async () => { await (prev ? put('entries', prev) : del('entries', id)); render(); };
  const now = fulfilled(h, date), up = settings().gamify && Logic.levelInfo(Logic.xpTotal(S.habits, IDX)).level;
  if (up > lv) toast('Has llegado al nivel ' + up + '.', undo);
  else if (now && !was) { const k = Logic.streak(h, IDX, TODAY); toast(k.current > 1 && k.current === k.best && k.current % 5 === 0 ? `«${h.name}»: tu mejor racha, ${streakText(k.current, k.unit)}.` : `«${h.name}» hecho.`, undo); }
  else if (!silent && was && !now) toast(`«${h.name}» desmarcado.`, undo);
  return true;
}

/* ---------- Archivos ---------- */
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const backup = () => JSON.stringify({ app: 'ritmo', version: 1, exportedAt: new Date().toISOString(), data: S });
const fileName = ext => 'ritmo' + (isDemo() ? '-demo' : '') + '-' + TODAY + ext;
async function snapshot(id) {
  if (isDemo() || !S.habits.length) return;
  const old = (await DB.snapshots()).sort((a, b) => a.at - b.at); if (id === TODAY && old.some(s => s.id === id)) return;
  const ops = [['snapshots', 'put', { id, at: Date.now(), json: backup() }]]; old.slice(0, Math.max(0, old.length - 6)).forEach(s => ops.push(['snapshots', 'del', s.id])); await DB.write(ops);
}
function importPreview(data) {
  $('#dlg').draft = data;
  if (!S.habits.length && !S.entries.length && !S.workouts.length) return A.importMerge(); // aún no hay nada aquí: no hay qué decidir
  dialog('Importar datos', `<p>El archivo contiene ${plural(data.habits.length, 'hábito', 'hábitos')}, ${plural(data.entries.length, 'registro', 'registros')}, ${plural(data.goals.length, 'objetivo', 'objetivos')} y ${plural(data.workouts.length, 'entrenamiento', 'entrenamientos')}.</p><p><strong>Combinar</strong> conserva lo que tienes y añade lo que falta; si un registro existe en ambos, gana el más reciente. <strong>Reemplazar</strong> sustituye todo. Antes se guarda una copia automática.</p><footer class="wrap">${btn('closeDialog', 'Cancelar')}${btn('importAll', 'Reemplazar', { cls: 'btn danger' })}${btn('importMerge', 'Combinar', { cls: 'btn primary' })}</footer>`);
}
async function applyData(data, msg) {
  try {
    // Lo restaurado es la decisión más reciente: se marca así para que la sincronización la respete.
    const kept = new Map(), gone = new Map(S.deleted.map(t => [t.id, t]));
    Logic.STORES.forEach(s => { kept.set(s, new Set(data[s].map(r => r.id))); });
    Logic.STORES.filter(s => s !== 'deleted').forEach(s => S[s].forEach(r => { if (!kept.get(s).has(r.id)) gone.set(s + '|' + r.id, { id: s + '|' + r.id, at: stamp() }); }));
    data.deleted = [...gone.values()];
    await snapshot('antes-' + Date.now()); await DB.replaceAll(data); await reload(); Sync.touched(); if (typeof Avisos !== 'undefined') Avisos.soon(); closeDialog(); render(true); toast(msg); if (chan) chan.postMessage(DB.name); }
  catch (e) { console.error(e); toast('No se pudo importar. Tus datos anteriores siguen intactos.', null, true); }
}
async function reload() {
  S = await DB.load();
  if (!S.settings.length) {
    const ops = [['settings', 'put', { id: 'main', theme: 'auto', gamify: true, dayEndsAt: 0 }]];
    if (!S.categories.length) CATEGORIES.forEach(c => ops.push(['categories', 'put', c]));
    if (!S.exercises.length) EXERCISES.forEach(e => ops.push(['exercises', 'put', e]));
    await DB.write(ops); S = await DB.load();
  }
  TODAY = D.today(Number(settings().dayEndsAt));
  const water = Logic.waterOps(S, stamp()); if (water.length) { await snapshot('antes-' + Date.now()); await DB.write(water); S = await DB.load(); }
  reindex(); theme();
}

/* ---------- Temporizador de descanso ---------- */
let audio = null;
function tickTimer() {
  const el = $('#timer'), t = ui.timer; if (!t) { el.hidden = true; return; }
  const s = Math.ceil((t - Date.now()) / 1000);
  if (s <= 0) { ui.timer = null; el.hidden = true; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); beep(); toast('Descanso terminado.'); return; }
  if (el.hidden) { el.innerHTML = `<b></b>${btn('rest', '−15', { cls: '', aria: 'Quitar 15 segundos', d: { n: -15 } })}${btn('rest', '+15', { cls: '', aria: 'Añadir 15 segundos', d: { n: 15 } })}${btn('restStop', 'Saltar', { cls: '' })}`; el.hidden = false; }
  $('b', el).textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function beep() { try { const o = audio.createOscillator(), g = audio.createGain(); g.gain.setValueAtTime(.2, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .6); o.frequency.value = 660; o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .6); } catch (e) { /* sin sonido */ } }
const liveSave = async f => { const w = structuredClone(activeWorkout()); f(w); return put('workouts', w); };
const blankSet = (kind, last) => last ? { ...last, done: false, rpe: null } : kind === 'strength' ? { weight: null, reps: null, rpe: null, done: false } : kind === 'time' ? { seconds: null, rpe: null, done: false } : { minutes: null, km: null, rpe: null, done: false };
function workoutItem(exerciseId, sets) {
  const h = Logic.exerciseHistory(exerciseId, S.workouts), last = h.length ? h[h.length - 1].sets : [], kind = exOf(exerciseId).kind;
  return { exerciseId, pain: false, note: '', sets: Array.from({ length: sets }, (_, i) => blankSet(kind, last[Math.min(i, last.length - 1)])) };
}
async function startWorkout(name, routineId, items, extra) {
  if (activeWorkout()) { toast('Ya tienes un entrenamiento en curso.'); return; }
  if (await put('workouts', { id: uid(), date: TODAY, name, routineId, status: 'active', startedAt: Date.now(), minutes: 0, energy: null, note: '', items, ...extra })) { closeDialog(); ui.gymTab = 'entrenar'; if (route() === 'gimnasio') render(true); else location.hash = 'gimnasio'; }
}
const newHabit = () => ({ id: uid(), icon: '⭐', name: '', type: 'check', unit: '', step: 1, categoryId: (S.categories[0] || {}).id, moment: '', items: [], reminder: '', startDate: TODAY, archivedAt: null, pauses: [], order: S.habits.length, config: [{ from: TODAY, freq: { kind: 'daily' }, goals: { min: null, target: 1, ideal: null } }] });
const newGoal = () => ({ id: uid(), title: '', why: '', horizon: 'quarter', startDate: TODAY, dueDate: D.add(TODAY, 90), priority: 2, difficulty: 2, status: 'active', mode: 'milestones', milestones: [], habitIds: [], initial: 0, current: 0, target: '', unit: '', sumHabitId: '' });
const moveMonth = (k, n) => D.addMonths(k, n);

/* ---------- Acciones ---------- */
const A = {
  closeDialog, reload: () => location.reload(),
  goToday() { ui.date = null; render(true); },
  day(d) { const k = D.add(ui.date || TODAY, Number(d.n)); ui.date = k >= TODAY ? null : k; render(); },
  openDay(d) { ui.date = d.date === TODAY ? null : d.date; location.hash = 'hoy'; if (route() === 'hoy') render(true); },
  async toggle(d) { const h = habit(d.id), date = ui.date || TODAY, e = IDX.get(Logic.entryId(h.id, date)); if (e && e.auto) return toast('Se cumple por el entrenamiento registrado ese día.'); await setEntry(h, date, Logic.isDone(h, date, IDX) ? { value: 0, rest: false } : { value: Logic.configAt(h, date).goals.target, rest: false }); },
  async step(d) { const h = habit(d.id), date = ui.date || TODAY, e = S.entries.find(x => x.id === Logic.entryId(h.id, date)), v = Math.round(((e && e.value || 0) + Number(d.n) * (h.step || 1)) * 100) / 100; await setEntry(h, date, { value: Math.max(0, h.type === 'percent' ? Math.min(100, v) : v), rest: false }, true); },
  async rate(d) { const h = habit(d.id), date = ui.date || TODAY, e = S.entries.find(x => x.id === Logic.entryId(h.id, date)), v = Number(d.v); await setEntry(h, date, { value: e && e.value === v ? 0 : v, rest: false }, true); },
  bump(d) { const f = $('#dlg form'), i = f.elements[d.name], by = Number(d.by) * (d.name === 'target' && f.elements.type.value !== 'rating' && f.elements.type.value !== 'list' ? (num(f.elements.step.value) || 1) / Math.abs(Number(d.by)) : 1); i.value = String(Math.max(0, Math.round(((num(i.value) || 0) + by) * 100) / 100)).replace('.', ','); syncHabitForm(f); },
  habTab(d) { ui.habTab = d.v; render(); }, cat(d) { ui.cat = d.v; render(); }, order() { closeDialog(); ui.order = !ui.order; render(); }, archived() { closeDialog(); ui.hState = ui.hState === 'archived' ? 'active' : 'archived'; ui.order = false; render(); },
  design: d => habitForm(habitFromTemplate(TEMPLATES[d.i], uid(), TODAY, S.habits.length)),
  async item(d) { const h = habit(d.id), date = ui.date || TODAY, e = S.entries.find(x => x.id === Logic.entryId(h.id, date)), cur = e && e.items || [], items = cur.includes(d.item) ? cur.filter(i => i !== d.item) : cur.concat(d.item); await setEntry(h, date, { items, value: items.length, rest: false }, true); },
  entry(d) { const date = d.date || ui.date || TODAY; entryDialog(habit(d.id), date); },
  async mood(d) { const j = S.journal.find(x => x.id === d.date) || { id: d.date, date: d.date, text: '' }, v = Number(d.v); await put('journal', { ...j, [d.k]: j[d.k] === v ? null : v }); render(); },
  writeDay: d => dayDialog(d.date), review: d => reviewDialog(d.type, d.date),

  newHabit: () => habitForm(newHabit()), editHabit: d => habitForm(habit(d.id)), habitInfo: d => habitInfo(habit(d.id)),
  async move(d) { const l = sorted(S.habits).filter(h => (ui.hState === 'archived') === !!h.archivedAt), i = l.findIndex(h => h.id === d.id), j = i + Number(d.n); if (i < 0 || j < 0 || j >= l.length) return; l.splice(j, 0, l.splice(i, 1)[0]); await save(...l.map((h, n) => ['habits', 'put', { ...h, order: n }])); render(); },
  async pause(d) { const h = habit(d.id), open = h.pauses.some(p => !p.to); await put('habits', { ...h, pauses: open ? h.pauses.map(p => p.to ? p : { ...p, to: TODAY }).filter(p => p.to > p.from) : h.pauses.concat({ from: TODAY, to: null }) }); closeDialog(); render(); toast(open ? 'Hábito reanudado.' : 'En pausa: no contará hasta que lo reanudes.'); },
  async archive(d) { const h = habit(d.id); await put('habits', { ...h, archivedAt: TODAY }); closeDialog(); render(); toast('Archivado. Su historial se conserva.', async () => { await put('habits', h); render(); }); },
  async unarchive(d) { const h = habit(d.id), pauses = h.archivedAt < TODAY ? h.pauses.map(p => p.to ? p : { ...p, to: h.archivedAt }).concat({ from: h.archivedAt, to: TODAY }) : h.pauses; await put('habits', { ...h, archivedAt: null, pauses }); closeDialog(); render(); },
  async deleteHabit(d) {
    const h = habit(d.id), es = S.entries.filter(e => e.habitId === h.id);
    if (!await confirmBox('Eliminar «' + esc(h.name) + '»', `Se borrará el hábito y ${es.length === 1 ? 'su único registro' : 'sus ' + es.length + ' registros'}. No se puede deshacer. Si solo quieres dejar de verlo, archívalo.`, 'Eliminar')) return;
    await save(['habits', 'del', h.id], ...es.map(e => ['entries', 'del', e.id]), ...S.challenges.filter(c => c.habitId === h.id).map(c => ['challenges', 'del', c.id]), ...S.goals.filter(g => g.habitIds.includes(h.id)).map(g => ['goals', 'put', { ...g, habitIds: g.habitIds.filter(x => x !== h.id) }])); render(); toast('Hábito eliminado.');
  },
  categories() { dialog('Categorías', `<form data-form="categories" class="form">${S.categories.map(c => `<div class="row"><i class="dot" style="background:var(--s${Number(c.color) || 0})"></i><input name="c-${esc(c.id)}" value="${esc(c.name)}" maxlength="40" aria-label="Nombre de categoría" style="flex:1">${S.habits.some(h => h.categoryId === c.id) ? '<small>En uso</small>' : ib('deleteCategory', 'close', 'Eliminar ' + c.name, { id: c.id })}</div>`).join('')}${field('Nueva categoría', input('new', '', 'maxlength="40"'))}<footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`); },
  async deleteCategory(d) { await del('categories', d.id); A.categories(); render(); },

  newGoal: () => goalForm(newGoal()), editGoal: d => goalForm(S.goals.find(g => g.id === d.id)),
  async goalDone(d) { const g = S.goals.find(x => x.id === d.id); await put('goals', { ...g, status: 'done', doneAt: TODAY }); render(); toast('Objetivo logrado.', async () => { await put('goals', g); render(); }); },
  async goalOpen(d) { await put('goals', { ...S.goals.find(x => x.id === d.id), status: 'active' }); render(); },
  async deleteGoal(d) { if (await confirmBox('Eliminar objetivo', 'Se borrarán el objetivo y sus hitos. Los hábitos no cambian.', 'Eliminar')) { await del('goals', d.id); render(); } },
  goalValue(d) { const g = S.goals.find(x => x.id === d.id); dialog(esc(g.title), `<form data-form="goalValue" data-id="${esc(g.id)}" class="form">${field('Valor actual' + (g.unit ? ' en ' + esc(g.unit) : ''), input('current', g.current, 'inputmode="decimal" autocomplete="off"'))}<p class="err" role="alert"></p><footer><button class="btn primary">Guardar</button></footer></form>`); },

  startAny() { if (activeWorkout()) { ui.gymTab = 'entrenar'; location.hash = 'gimnasio'; return; } const r = S.routines.find(x => x.days.includes(D.dow(TODAY))); ui.gymTab = 'entrenar'; location.hash = 'gimnasio'; if (r) toast('Hoy toca ' + r.name + '.'); },
  startRoutine(d) { const r = S.routines.find(x => x.id === d.id); return startWorkout(r.name, r.id, r.items.map(i => workoutItem(i.exerciseId, i.sets))); },
  newRoutine: () => routineForm({ id: uid(), name: '', days: [], rest: 90, items: [] }), editRoutine: d => routineForm(S.routines.find(r => r.id === d.id)),
  rtAdd() { $('#rts').insertAdjacentHTML('beforeend', routineRow()); syncPick(); $('#rts .rt:last-child [name=ex]').focus(); }, rtDel(d) { $('#rt-' + d.k).remove(); syncPick(); },
  rtMus(d) { const b = $('#pick'); b.dataset.g = b.dataset.g === d.v ? '' : d.v; syncPick(); $(`#pick [data-act=rtMus][data-v="${d.v}"]`).focus({ preventScroll: true }); },
  rtPick(d) { const row = rowOf(d.n), top = $('.picks').scrollTop; if (row) row.remove(); else $('#rts').insertAdjacentHTML('beforeend', routineRow(null, d.n)); syncPick(); $('.picks').scrollTop = top; $(`#pick [data-n="${CSS.escape(d.n)}"]`).focus({ preventScroll: true }); },
  asRoutine(d) { const w = S.workouts.find(x => x.id === d.id), seen = new Set(); routineForm({ id: uid(), name: w.routineId ? '' : w.name === 'Entrenamiento libre' ? '' : w.name, days: [], rest: 90, items: w.items.filter(i => !seen.has(i.exerciseId) && seen.add(i.exerciseId)).map(i => ({ exerciseId: i.exerciseId, sets: i.sets.length || 1 })) }); },
  logPast() { if (activeWorkout()) return toast('Termina antes el entrenamiento en curso.'); pastForm(); },
  async deleteRoutine(d) { if (await confirmBox('Eliminar rutina', 'Los entrenamientos ya hechos se conservan.', 'Eliminar')) { await del('routines', d.id); render(); } },
  newExercise: () => exerciseForm({ id: uid(), name: '', kind: 'strength' }), editExercise: d => exerciseForm(exOf(d.id)), exerciseInfo: d => exerciseInfo(exOf(d.id)),
  async deleteExercise(d) { await del('exercises', d.id); closeDialog(); render(); },
  workoutInfo: d => workoutInfo(S.workouts.find(w => w.id === d.id)),
  async deleteWorkout(d) { if (await confirmBox('Eliminar entrenamiento', 'Se borrarán sus series y dejará de contar en récords y hábitos. No se puede deshacer.', 'Eliminar')) { await del('workouts', d.id); render(); } },
  async reopenWorkout(d) { if (activeWorkout()) return toast('Termina antes el entrenamiento en curso.'); const old = S.workouts.find(w => w.id === d.id); await put('workouts', { ...old, status: 'active', ...(old.minutes ? {} : { past: true }) }); closeDialog(); ui.gymTab = 'entrenar'; if (route() === 'gimnasio') render(true); else location.hash = 'gimnasio'; },
  async discardWorkout() { if (await confirmBox('Descartar entrenamiento', 'Se perderá lo registrado en esta sesión.', 'Descartar')) { ui.timer = null; await del('workouts', activeWorkout().id); render(true); } },
  finishWorkout() {
    const w = activeWorkout(), n = w.items.reduce((t, i) => t + i.sets.filter(s => s.done).length, 0); if (!n) return toast('Toca ✓ en al menos una serie antes de terminar.');
    const miss = w.items.reduce((t, i) => t + i.sets.filter(s => !s.done).length, 0);
    dialog('Terminar entrenamiento', `<form data-form="finish" class="form"><p>${plural(n, 'serie hecha', 'series hechas')}, ${fmt(Logic.workoutVolume(w), 0)} kg en total.</p>${miss ? `<p class="diag warn">${plural(miss, 'serie está', 'series están')} sin ✓ y no se ${miss === 1 ? 'guardará' : 'guardarán'}. Si la${miss === 1 ? '' : 's'} hiciste, vuelve y márcala${miss === 1 ? '' : 's'}.</p>` : ''}<div class="two">${field('Fecha', `<input type="date" name="date" value="${w.date}" max="${TODAY}" required>`)}${field('Duración en minutos', input('minutes', w.minutes || (w.past ? '' : Math.min(240, Math.max(1, Math.round((Date.now() - w.startedAt) / 60000)))), 'inputmode="numeric"'))}</div>${field('Energía', `<select name="energy">${opts([['', 'Sin anotar'], ...MOODS.map((m, i) => [i + 1, m])], w.energy)}</select>`)}${field('Nota', `<textarea name="note" rows="2" maxlength="500">${esc(w.note)}</textarea>`)}<p class="err" role="alert"></p><footer>${btn('closeDialog', 'Seguir entrenando')}<button class="btn primary">Guardar entrenamiento</button></footer></form>`);
  },
  async exAdd() { const n = $('#addEx').value; if (!n) return; let e = findEx(n); if (!e) { e = fromCatalog(findCat(n)); if (!await put('exercises', e)) return; } await liveSave(w => w.items.push(workoutItem(e.id, e.kind === 'cardio' ? 1 : 3))); render(); },
  exNew() { exerciseForm({ id: uid(), name: '', kind: 'strength' }); $('#dlg form').live = true; },
  async exRemove(d) { const it = activeWorkout().items[d.i]; if (it.sets.some(s => s.done) && !await confirmBox('Quitar ejercicio', 'Se perderán las series ya marcadas.', 'Quitar')) return; await liveSave(w => w.items.splice(d.i, 1)); render(); },
  async setAdd(d) { await liveSave(w => { const it = w.items[d.i]; it.sets.push(blankSet(exOf(it.exerciseId).kind, it.sets[it.sets.length - 1])); }); render(); },
  async setRemove(d) { const old = structuredClone(activeWorkout()); await liveSave(w => w.items[d.i].sets.splice(d.j, 1)); render(); toast('Serie eliminada.', async () => { await put('workouts', old); render(); }); },
  async setDone(d) {
    const w = activeWorkout(), it = w.items[d.i], s = it.sets[d.j], k = exOf(it.exerciseId).kind;
    if (!s.done && !(k === 'strength' ? s.reps > 0 : k === 'time' ? s.seconds > 0 : s.minutes > 0 || s.km > 0)) return toast(k === 'strength' ? 'Escribe las repeticiones primero.' : 'Escribe cuánto hiciste primero.');
    if (!s.done && !w.past) { try { audio = audio || new AudioContext(); audio.resume(); } catch (e) { /* sin sonido */ } const r = S.routines.find(x => x.id === w.routineId); ui.timer = Date.now() + ((r && r.rest) || 90) * 1000; tickTimer(); }
    await liveSave(x => { const q = x.items[d.i].sets[d.j]; q.done = !q.done; }); render();
  },
  rest(d) { if (ui.timer) { ui.timer += Number(d.n) * 1000; tickTimer(); } }, restStop() { ui.timer = null; tickTimer(); },
  gymTab(d) { ui.gymTab = d.v; render(d.v === 'entrenar'); }, mus(d) { const x = $('.slide').scrollLeft; ui.mus = d.v; ui.musQ = ''; render(); $('.slide').scrollLeft = x; }, progTab(d) { ui.progTab = d.v; render(); }, pMus(d) { ui.pMus = d.v; render(); },
  goMus(d) { ui.mus = d.v; ui.musQ = ''; ui.gymTab = 'ejercicios'; render(true); if (!d.v) $('#mus-q').focus(); else { const c = $('.slide [aria-pressed=true]'); $('.slide').scrollLeft = c.offsetLeft - $('.slide').offsetLeft - 60; } },
  goExercises() { ui.gymTab = 'entrenar'; location.hash = 'gimnasio'; }, gymProgress() { ui.progTab = 'ejercicio'; ui.pMus = ''; location.hash = 'progreso'; },
  exProgress(d) { closeDialog(); ui.exId = d.id; ui.pMus = ui.progTab === 'ejercicio' && route() === 'progreso' ? ui.pMus : ''; ui.progTab = 'ejercicio'; const go = () => { render(); const t = $('#ex-sel'); if (t) t.scrollIntoView({ block: 'start' }); }; if (route() === 'progreso') go(); else { location.hash = 'progreso'; setTimeout(go, 60); } },
  exLog: d => logForm(d.n), logAdd() { const f = $('#dlg form'); $('.logs', f).insertAdjacentHTML('beforeend', logRow(f.draft.kind)); $('.lr:last-child input', f).focus(); },
  logRepeat() { const f = $('#dlg form'); f.last.sets.forEach((s, i) => { const row = f.querySelectorAll('.lr:not(.lh)')[i]; if (row) row.querySelectorAll('input').forEach(x => { x.value = s[x.name] ? String(s[x.name]).replace('.', ',') : ''; }); }); },
  foodAdd: d => foodDialog(d.date, d.m || mealNow()), foodEdit: d => { const f = foodOf(d.date).find(x => x.id === d.id); if (f) foodDialog(d.date, f.m, f); }, foodToday() { ui.foodDate = null; render(); },
  meal(d) { ui.meal = d.v; ui.ideaN = 0; ui.ideaAll = false; render(); }, foodAll() { ui.foodAll = !ui.foodAll; render(); }, ideaMore() { ui.ideaN++; render(); }, ideaAll() { ui.ideaAll = !ui.ideaAll; render(); }, ideaF(d) { ui.ideaF = d.v; ui.ideaN = 0; ui.ideaAll = false; render(); }, foodAvoid: () => avoidDialog(),
  // Tocar otra vez lo quita: no hace falta abrir nada para corregir.
  async foodTap(d) { const date = ui.foodDate || TODAY, m = ui.meal || mealNow(), l = foodOf(date), x = l.find(f => f.m === m && plain(f.t) === plain(d.t)); if (await putFood(date, x ? l.filter(f => f !== x) : [...l, { id: uid(), m, t: d.t }])) render(); },
  async foodQuick(d) { const date = ui.foodDate || TODAY, m = ui.meal || mealNow(), l = foodOf(date); if (!await putFood(date, [...l, { id: uid(), m, t: d.t }])) return; render(); toast(`Anotado en ${mealName(m).toLowerCase()}.`, async () => { await putFood(date, l); render(); }); },
  recoMore() { ui.recoN++; render(); }, recoOpen() { ui.recoOpen = true; render(); },
  async recoStart() { if (activeWorkout()) return startWorkout(); const r = recoGym(), l = recoItems(r.groups), add = l.filter(i => !S.exercises.some(e => e.id === i.ex.id)); if (add.length && !await save(...add.map(i => ['exercises', 'put', i.ex]))) return; await startWorkout(muscles(r.groups.slice(0, 4)), null, l.map(i => workoutItem(i.ex.id, i.sets))); },
  fillGoal(d) { $('#dlg form').elements.value.value = String(d.v).replace('.', ','); }, organize: () => organizeDialog(),
  async quickAdd(d) { const on = activeHabits(), first = on.map(h => h.startDate).sort()[0], h = habitFromTemplate(TEMPLATES[d.i], uid(), first && first > TODAY ? first : TODAY, S.habits.length); if (!await put('habits', h)) return; render(); toast(`«${h.name}» añadido.`, async () => { await save(['habits', 'del', h.id]); render(); }); },
  foodDay(d) { ui.foodDate = d.date === TODAY ? null : d.date; render(true); },
  foodMove(d) { const k = D.add(ui.foodDate || TODAY, Number(d.n)); ui.foodDate = k >= TODAY ? null : k; render(); },
  async foodDel(d) { const old = foodOf(d.date); if (!await putFood(d.date, old.filter(x => x.id !== d.id))) return; closeDialog(); render(); toast('Quitado.', async () => { await putFood(d.date, old); render(); }); },
  gymDay: d => gymDayDialog(Number(d.i)), async gymSample() { if (await put('settings', { id: 'gym', days: EJEMPLO })) { render(); toast('Listo. Toca un día para cambiarlo.'); } }, bodyGo() { ui.progTab = 'cuerpo'; location.hash = 'progreso'; },
  weekOpen(d) { ui.progTab = 'semana'; ui.week = d.a; setSettings({ weekSeen: d.a }); location.hash = 'progreso'; }, weekMove(d) { const k = D.add(ui.week || D.weekStart(TODAY), 7 * Number(d.n)); ui.week = k >= D.weekStart(TODAY) ? null : k; render(); },
  moneyGoal: d => moneyGoalDialog(habit(d.id), d.y), body(d) { ui.body = d.v; render(); }, bodyForm: d => bodyDialog(d.date),
  reminders: () => remindersDialog(), moments: () => momentsDialog(), sect(d) { ui.sect[d.id] = !d.open; render(); },
  calMode(d) { if (d.v === 'day') { ui.date = !ui.calDate || ui.calDate >= TODAY ? null : ui.calDate; location.hash = 'hoy'; } else { ui.calMode = d.v; render(); } },
  calMove(d) { const c = ui.calDate || TODAY, n = Number(d.n), k = ui.calMode === 'week' ? D.add(c, 7 * n) : moveMonth(c, ui.calMode === 'year' ? 12 * n : n); ui.calDate = k > TODAY ? TODAY : k; render(); },

  async tipApply(d) {
    const i = Logic.insights(S, IDX, TODAY).find(x => x.id === d.id); if (!i) return; const h = habit(i.habitId);
    habitForm(h, i.change || null); $('#dlg form').tip = i.id;
  },
  async tipDismiss(d) { await put('decisions', { id: d.id, date: TODAY, choice: 'rechazada' }); render(); toast('No volverá a aparecer en 30 días.'); },
  newReward() { dialog('Nueva recompensa', `<form data-form="reward" class="form">${field('Qué te vas a dar', input('title', '', 'maxlength="80"'))}${field('Puntos que cuesta', input('cost', 300, 'inputmode="numeric"'), 'Cumplir una meta da 10 puntos.')}<p class="err" role="alert"></p><footer><button class="btn primary">Guardar</button></footer></form>`); },
  async claim(d) { const r = S.rewards.find(x => x.id === d.id); await put('rewards', { ...r, claimed: r.claimed.concat(TODAY) }); render(); toast('Disfrútalo: ' + r.title, async () => { await put('rewards', r); render(); }); },
  async deleteReward(d) { const r = S.rewards.find(x => x.id === d.id); await del('rewards', d.id); render(); toast('Recompensa eliminada.', async () => { await put('rewards', r); render(); }); },
  newChallenge() { dialog('Nuevo desafío', `<form data-form="challenge" class="form">${field('Hábito', `<select name="habitId">${opts(activeHabits().map(h => [h.id, h.name]))}</select>`)}<div class="two">${field('Veces', input('times', 10, 'inputmode="numeric"'))}${field('Hasta', `<input type="date" name="dueDate" value="${D.add(TODAY, 14)}" min="${TODAY}">`)}</div><p class="err" role="alert"></p><footer><button class="btn primary">Guardar</button></footer></form>`); },
  async deleteChallenge(d) { const c = S.challenges.find(x => x.id === d.id); await del('challenges', d.id); render(); toast('Desafío eliminado.', async () => { await put('challenges', c); render(); }); },

  async askNotify() { await Notification.requestPermission(); render(); },
  ics: () => download(fileName('.ics'), Logic.ics(S.habits, TODAY, RITMO_URL), 'text/calendar'),
  async export() { download(fileName('.json'), backup(), 'application/json'); await setSettings({ lastBackup: TODAY }); render(); toast('Copia descargada. Contiene todo sin cifrar: guárdala en un lugar privado.'); },
  exportLock() { if (!window.crypto || !crypto.subtle) return toast('El cifrado necesita abrir la app en localhost o con HTTPS.', null, true); dialog('Copia cifrada', `<form data-form="lock" class="form"><p>Elige una frase larga. Si la olvidas, nadie podrá abrir la copia.</p>${field('Frase', '<input type="password" name="p1" autocomplete="new-password">')}${field('Repítela', '<input type="password" name="p2" autocomplete="new-password">')}<p class="err" role="alert"></p><footer><button class="btn primary">Cifrar y descargar</button></footer></form>`); },
  import() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      try {
        const f = i.files[0]; if (!f) return; if (f.size > 5e7) throw new Error('El archivo es demasiado grande.');
        let o; try { o = JSON.parse(await f.text()); } catch (e) { throw new Error('El archivo no es una copia de Ritmo.'); }
        if (o && o.encrypted) { dialog('Copia cifrada', `<form data-form="unlock" class="form">${field('Frase', '<input type="password" name="p" autocomplete="off">')}<p class="err" role="alert"></p><footer><button class="btn primary">Abrir</button></footer></form>`); $('#dlg form').draft = o; } else importPreview(Logic.validateBackup(o));
      } catch (e) { toast(e.message, null, true); }
    }; i.click();
  },
  importAll() { const d = $('#dlg').draft; Logic.STORES.forEach(s => { d[s] = d[s].map(r => ({ ...r, updatedAt: stamp() })); }); return applyData(d, 'Datos reemplazados.'); },
  importMerge() {
    const d = $('#dlg').draft, out = {};
    Logic.STORES.forEach(s => { const m = new Map(S[s].map(x => [x.id, x])); d[s].forEach(x => { const c = m.get(x.id); if (!c) m.set(x.id, { ...x, updatedAt: stamp() }); else if ((x.updatedAt || 0) > (c.updatedAt || 0)) m.set(x.id, x); }); out[s] = [...m.values()]; });
    return applyData(out, 'Datos combinados.');
  },
  async copyData() {
    const t = backup(), ok = () => dialog('Datos copiados', '<p>Ahora abre el otro Ritmo desde su icono y toca <strong>Ya tengo un registro</strong> → <strong>Pegar mis datos</strong>.</p><p class="muted">Hazlo antes de copiar otra cosa. Llevan tus notas sin cifrar: no los pegues en otro sitio.</p>');
    try { await navigator.clipboard.writeText(t); return ok(); } catch (e) { /* algunos visores no lo permiten: se prueba a la antigua */ }
    dialog('Copiar mis datos', `<p>Mantén el dedo sobre el texto, toca <strong>Seleccionar todo</strong> y luego <strong>Copiar</strong>.</p><textarea class="copia" rows="5" readonly aria-label="Tus datos">${esc(t)}</textarea>`);
    const x = $('#dlg .copia'); x.focus(); x.select(); x.setSelectionRange(0, t.length); let hecho = false; try { hecho = document.execCommand('copy'); } catch (e) { /* queda copiar a mano */ } if (hecho) ok();
  },
  async pasteData() {
    dialog('Pegar mis datos', `<form data-form="paste" class="form"><p>Mantén el dedo en el recuadro y toca <strong>Pegar</strong>.</p>${field('Tus datos', '<textarea name="t" rows="5" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>')}<p class="err" role="alert"></p><footer><button class="btn primary">Cargar mis datos</button></footer></form>`);
    try { const t = await navigator.clipboard.readText(), x = $('#dlg [name=t]'); if (x && !x.value && /"app":\s*"ritmo"/.test(t)) { x.value = t; x.form.requestSubmit(); } } catch (e) { /* se pega a mano */ }
  },
  csv: () => download(fileName('.csv'), Logic.csv(S), 'text/csv'),
  async snaps() { const l = (await DB.snapshots()).sort((a, b) => b.at - a.at); dialog('Copias automáticas', `<p class="muted">Una al día, en este mismo navegador. Protegen de un error, no de perder el dispositivo.</p>${l.length ? `<ul class="list">${l.map(s => `<li><span class="hname">${new Date(s.at).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}</span>${btn('restoreSnap', 'Revisar', { cls: 'btn small', d: { id: s.id } })}</li>`).join('')}</ul>` : '<p>Todavía no hay ninguna.</p>'}`); },
  async restoreSnap(d) { try { importPreview(Logic.validateBackup(JSON.parse((await DB.snapshots()).find(s => s.id === d.id).json))); } catch (e) { toast(e.message, null, true); } },
  syncForm() { dialog('Conectar sincronización', `<form data-form="sync" class="form"><ol class="plain"><li><a href="https://github.com/new?name=ritmo-datos&visibility=private" target="_blank" rel="noopener">Crea un repositorio privado</a> llamado «ritmo-datos».</li><li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Crea una clave de acceso</a>: en «Repository access» elige solo ese repositorio y en «Permissions» añade «Contents» con «Read and write».</li><li>Pega aquí la clave. En tu otro dispositivo repite solo este paso, con la misma frase.</li></ol>
    ${field('Repositorio', input('repo', '', 'placeholder="tu-usuario/ritmo-datos" autocapitalize="none" autocomplete="off" spellcheck="false"'))}${field('Clave de acceso', '<input type="password" name="token" autocomplete="off">')}${field('Frase de cifrado', '<input type="password" name="p1" autocomplete="off">', 'Al menos 12 caracteres. Guárdala bien: sin ella, lo guardado en GitHub no se puede abrir.')}${field('Repite la frase', '<input type="password" name="p2" autocomplete="off">', 'Solo hace falta en el primer dispositivo.')}
    <p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Conectar</button></footer></form>`, true); },
  async syncNow() { await Sync.now(); render(); toast(Sync.error ? Sync.error.msg : 'Sincronizado.', null, !!Sync.error); },
  async syncOff() { if (await confirmBox('Desconectar este dispositivo', 'Tus datos se quedan aquí y también en GitHub. Dejarán de actualizarse entre sí.', 'Desconectar')) { await Sync.disconnect(); render(); } },
  async demoOn() { await DB.open('ritmo-demo'); await DB.replaceAll(demoData(TODAY)); await reload(); ui.timer = null; ui.date = null; if (route() === 'hoy') render(true); else location.hash = 'hoy'; },
  async demoOff() { localStorage.removeItem('ritmo-demo'); await DB.destroy('ritmo-demo'); await DB.open('ritmo'); await reload(); Sync.now(); ui.timer = null; ui.date = null; ui.fHabit = ui.fGoal = ui.fCat = ''; if (route() === 'hoy') render(true); else location.hash = 'hoy'; },
  async wipe() {
    if (self.EN_CLAUDE && !await confirmBox('Eliminar todos los datos', 'Se borrarán de tu cuenta y de este navegador hábitos, registros, entrenamientos y notas. No se puede deshacer. Cierra antes Ritmo en tus otros dispositivos.', 'Eliminar todo')) return;
    if (!self.EN_CLAUDE && !await confirmBox('Eliminar todos los datos', 'Se borrarán hábitos, registros, objetivos, entrenamientos, notas y copias automáticas de este navegador. No se puede deshacer.' + (Sync.on ? ' Este dispositivo se desconectará; para borrar también lo sincronizado, elimina el repositorio en GitHub y repite esto en tus otros dispositivos.' : '') + ' Descarga antes una copia si dudas.', 'Eliminar todo')) return;
    if (typeof Avisos !== 'undefined' && Avisos.activos) { try { await Avisos.apagar(); } catch (e) { return toast('No pude apagar los avisos: ' + e.message + ' Inténtalo otra vez con conexión.', null, true); } }
    await Sync.disconnect(); await DB.destroy('ritmo'); localStorage.clear(); location.hash = 'hoy'; location.reload();
  }
};

/* ---------- Formularios: devuelven un texto de error o nada ---------- */
const F = {
  async onboard(f) { const c = [...f.querySelectorAll('[name=t]:checked')]; if (!c.length) { toast('Elige al menos uno o crea el tuyo.'); return; } await save(...c.map((x, i) => ['habits', 'put', habitFromTemplate(TEMPLATES[x.value], uid(), TODAY, i)])); if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); render(true); },
  async habit(f) {
    const E = f.elements, blank = k => !E[k].closest('[hidden]') && E[k].value.trim() && num(E[k].value) === null; if (['target', 'min', 'ideal', 'step', 'times', 'every'].some(blank)) return 'Las cantidades deben ser números, por ejemplo 7,5.';
    const { h: raw, freq, goals, isNew } = readHabit(f); let h = raw;
    if (E.unit && !E.unit.hidden && !E.unit.closest('[hidden]') && !h.unit) return 'Escribe qué vas a contar: páginas, km, vasos…';
    h = isNew || h.startDate > TODAY ? { ...h, config: [{ from: h.startDate, freq, goals }] } : Logic.withConfig(h, TODAY, freq, goals);
    const err = Logic.validateHabit(h); if (err.length) return err.join('\n');
    if (!isNew && S.entries.some(e => e.habitId === h.id && e.date < h.startDate)) return 'Hay registros anteriores a esa fecha de inicio.';
    const first = h.config.reduce((a, b) => a.from < b.from ? a : b); if (h.startDate < first.from) h.config = h.config.map(c => c === first ? { ...c, from: h.startDate } : c);
    const ops = [['habits', 'put', h]]; if (f.tip) ops.push(['decisions', 'put', { id: f.tip, date: TODAY, choice: 'aceptada' }]);
    if (await save(...ops)) { if (isNew) ui.habTab = 'mios'; closeDialog(); render(); toast(isNew ? `«${h.name}» añadido.` : 'Cambios guardados.'); }
  },
  async entry(f, v) {
    const h = habit(f.dataset.id), date = f.dataset.date, p = { note: (v.note || '').trim(), rest: !!v.rest };
    if (h.type === 'check' || (h.type === 'workout' && !f.elements.done.disabled)) p.value = v.done ? 1 : 0;
    else if (f.elements.value) { if ((v.value || '').trim() && num(v.value) === null) return 'Escribe un número, por ejemplo 7,5.'; p.value = num(v.value) || 0; if (h.type === 'rating' && (p.value > h.scale || p.value % 1)) return `La nota va de 1 a ${h.scale}, sin decimales.`; if (h.type === 'percent' && p.value > 100) return 'Un porcentaje no puede pasar de 100.'; }
    if (await setEntry(h, date, p, true)) closeDialog();
  },
  async journal(f, v) { const d = f.dataset.date, j = S.journal.find(x => x.id === d) || { id: d, date: d }; if (await put('journal', { ...j, text: v.text.trim() })) { closeDialog(); render(); } },
  async review(f, v) { const { type, date } = f.dataset; if (![v.good, v.hard, v.change].some(x => x.trim())) { closeDialog(); return; } if (await put('reviews', { id: type + '|' + date, type, date, good: v.good.trim(), hard: v.hard.trim(), change: v.change.trim() })) { closeDialog(); render(); toast('Revisión guardada.'); } },
  async goal(f, v) {
    const b = f.draft, mode = v.mode, target = num(v.target);
    if (!v.title.trim()) return 'Escribe qué quieres conseguir.'; if (!D.isKey(v.startDate) || !D.isKey(v.dueDate) || v.dueDate <= v.startDate) return 'La fecha límite debe ser posterior al inicio.';
    if (mode !== 'milestones' && target === null) return 'Indica el valor final.'; if (mode === 'metric' && num(v.initial) === target) return 'El valor final debe ser distinto del inicial.'; if (mode === 'habit' && !(target > 0)) return 'El total debe ser mayor que cero.';
    const milestones = v.milestones.split('\n').map(x => x.trim()).filter(Boolean).map(title => b.milestones.find(m => m.title === title) || { id: uid(), title, done: false }), habitIds = [...f.querySelectorAll('[name=habit]:checked')].map(x => x.value), isNew = !S.goals.some(g => g.id === b.id), initial = num(v.initial) || 0;
    if (mode === 'habit' && !habitIds.includes(v.sumHabitId)) habitIds.push(v.sumHabitId);
    if (await put('goals', { ...b, title: v.title.trim(), why: v.why.trim(), horizon: v.horizon, priority: Number(v.priority), difficulty: Number(v.difficulty), startDate: v.startDate, dueDate: v.dueDate, mode, milestones, habitIds, target, initial, current: isNew || b.mode !== 'metric' ? initial : b.current, unit: v.unit.trim(), sumHabitId: v.sumHabitId || '' })) { closeDialog(); render(); }
  },
  async goalValue(f, v) { const n = num(v.current); if (n === null) return 'Escribe un número.'; await put('goals', { ...S.goals.find(g => g.id === f.dataset.id), current: n }); closeDialog(); render(); },
  async routine(f, v) {
    if (!v.name.trim()) return 'Ponle un nombre a la rutina.';
    const id = f.dataset.id, old = (S.routines.find(r => r.id === id) || { items: [] }).items, items = [], ops = [];
    for (const row of f.querySelectorAll('.rt')) {
      const g = n => $(`[name=${n}]`, row).value.trim(), name = g('ex'); if (!name) continue;
      const kind = g('kind'), sets = Math.round(num(g('sets')) || 0), m = g('reps').match(/^(\d+)\s*(?:[-–a]+\s*(\d+))?$/), lo = m && Number(m[1]), hi = m && Number(m[2] || m[1]);
      if (sets < 1 || sets > 20) return `Revisa las series de ${name}: entre 1 y 20.`; if (g('reps') && (!m || lo < 1 || hi < lo)) return `Revisa ${kind === 'strength' ? 'las repeticiones' : 'los ' + MEDIDA[kind][0].toLowerCase()} de ${name}. Por ejemplo, ${MEDIDA[kind][1]}.`;
      let ex = findEx(name) || (ops.find(o => plain(o[2].name) === plain(name)) || [])[2];
      const c = findCat(name); if (!ex && c) ex = ops.map(o => o[2]).find(x => x.name === c.name); if (!ex && c && c.kind === kind) { ex = fromCatalog(c); if (lo && kind === 'strength') Object.assign(ex, { repMin: lo, repMax: hi }); ops.push(['exercises', 'put', ex]); }
      if (!ex) { const st = kind === 'strength'; ex = { id: uid(), name, kind, repMin: st ? lo || 8 : null, repMax: st ? hi || 12 : null, increment: st ? 2.5 : null }; ops.push(['exercises', 'put', ex]); }
      if (items.some(i => i.exerciseId === ex.id)) return name + ' está dos veces. Deja solo una.';
      items.push({ ...old.find(i => i.exerciseId === ex.id), exerciseId: ex.id, sets, reps: m ? (lo === hi ? lo : lo + '-' + hi) + MEDIDA[ex.kind][2] : '' });
    }
    if (!items.length) return 'Añade al menos un ejercicio.';
    if (!await save(...ops, ['routines', 'put', { id, name: v.name.trim(), days: [...f.querySelectorAll('[name=day]:checked')].map(x => Number(x.value)), rest: Math.min(900, Math.max(10, num(v.rest) || 90)), items }])) return;
    ui.gymTab = 'rutinas'; closeDialog(); render(); toast('Rutina guardada.');
  },
  // Anota series sueltas. Las del mismo día se juntan en un solo entrenamiento.
  async log(f, v) {
    if (!D.isKey(v.date) || v.date > TODAY) return 'Elige una fecha que no sea futura.'; const e = f.draft, sets = [];
    for (const row of f.querySelectorAll('.lr:not(.lh)')) {
      const s = { rpe: null, done: true }; let any = false; for (const x of row.querySelectorAll('input')) { const t = x.value.trim(), n = num(t); if (t && (n === null || n < 0 || n > 5000)) return 'Escribe solo números, por ejemplo 22,5.'; s[x.name] = t ? n : null; if (n > 0) any = true; }
      if (!any) continue; if (e.kind === 'strength' && !(s.reps > 0 && s.reps % 1 === 0)) return 'Escribe cuántas repeticiones hiciste en cada serie.'; sets.push(s);
    }
    if (!sets.length) return 'Escribe al menos una serie.';
    const k = e.kind === 'strength' ? (sets.some(s => s.weight > 0) ? 'weight' : 'reps') : e.kind === 'time' ? 'seconds' : sets.some(s => s.km > 0) ? 'km' : 'minutes', top = l => Math.max(0, ...l.map(s => Number(s[k]) || 0)), before = top(Logic.exerciseHistory(e.id, S.workouts).flatMap(h => h.sets));
    const act = activeWorkout(), w = structuredClone(act && act.date === v.date ? act : doneWorkouts().find(x => x.date === v.date) || { id: uid(), date: v.date, name: '', quick: true, routineId: null, status: 'done', startedAt: Date.now(), minutes: 0, energy: null, note: '', items: [] });
    const it = w.items.find(i => i.exerciseId === e.id); if (it) it.sets = it.sets.filter(s => s.done || w.status === 'active').concat(sets); else w.items.push({ exerciseId: e.id, pain: false, note: '', sets });
    if (w.quick) { const gs = [...new Set(w.items.map(i => groupName(groupOf(i.exerciseId === e.id ? e : exOf(i.exerciseId)))))]; w.name = gs.length > 3 ? 'Entrenamiento variado' : gs.map((g, i) => i ? g.toLowerCase() : g).join(', ').replace(/, ([^,]*)$/, ' y $1'); }
    if (!await save(...(S.exercises.some(x => x.id === e.id) ? [] : [['exercises', 'put', e]]), ['workouts', 'put', w])) return;
    closeDialog(); render(); toast(before && top(sets) > before ? `¡Nuevo récord en ${e.name}! ${fmt(top(sets), 2)}${UNIT[k]}, antes ${fmt(before, 2)}.` : `${e.name} guardado. Lo verás en Progreso.`);
  },
  async food(f, v) { const t = v.t.trim(), l = foodOf(f.dataset.date), id = f.dataset.id; if (!t) return 'Escribe qué comiste.'; if (!await putFood(f.dataset.date, id ? l.map(x => x.id === id ? { ...x, m: v.m, t } : x) : [...l, { id: uid(), m: v.m, t }])) return; closeDialog(); render(); },
  async foodAvoid(f) { if (!await put('settings', { id: 'comida', no: [...f.querySelectorAll('[name=no]:checked')].map(x => x.value) })) return; closeDialog(); render(); },
  async gymDay(f) { const days = { ...gymPlan(), [f.dataset.i]: [...f.querySelectorAll('[name=g]:checked')].map(x => x.value) }; if (!await put('settings', { id: 'gym', days })) return; closeDialog(); render(); },
  async moneyGoal(f, v) { const n = num(v.goal); if (v.goal.trim() && !n) return 'Escribe una cantidad mayor que cero.'; if (!await put('habits', { ...habit(f.dataset.id), yearGoal: n || null })) return; closeDialog(); render(); toast('Meta guardada.'); },
  async body(f, v) {
    if (!D.isKey(v.date) || v.date > TODAY) return 'Elige una fecha que no sea futura.';
    const j = S.journal.find(x => x.id === v.date) || { id: v.date, date: v.date, text: '' }, body = {};
    for (const [k, name, u, lo, hi] of BODY) { if (!v[k].trim()) continue; const n = num(v[k]); if (!n || n < lo || n > hi) return `Revisa ${name.toLowerCase()}: escribe un número entre ${lo} y ${hi} ${u}.`; body[k] = Math.round(n * 10) / 10; }
    if (!Object.keys(body).length && !j.body) return 'Llena al menos una medida.';
    if (!await put('journal', { ...j, body })) return; closeDialog(); render(); toast('Guardado.');
  },
  async moments(f, v) {
    const ops = activeHabits().filter(h => ('m-' + h.id) in v && (h.moment || '') !== v['m-' + h.id]).map(h => ['habits', 'put', { ...h, moment: v['m-' + h.id] }]); if (ops.length && !await save(...ops)) return;
    closeDialog(); render(); toast('Guardado.');
  },
  async reminders(f, v) {
    const ops = activeHabits().filter(h => ('r-' + h.id) in v && (h.reminder || '') !== v['r-' + h.id]).map(h => ['habits', 'put', { ...h, reminder: v['r-' + h.id], avisos: [] }]); if (ops.length && !await save(...ops)) return;
    render(); if (typeof Avisos !== 'undefined' && Avisos.activos) { closeDialog(); toast('Horas guardadas.'); } else if (typeof Avisos !== 'undefined' && Avisos.hay) { closeDialog(); location.hash = 'ajustes'; toast('Horas guardadas. Activa los avisos para que suenen.'); } else if (S.habits.some(h => Logic.remindable(h, TODAY))) calendarDialog(); else { closeDialog(); toast('Guardado, sin avisos.'); }
  },
  async past(f, v) {
    if (!D.isKey(v.date) || v.date > TODAY) return 'Elige una fecha que no sea futura.'; const r = S.routines.find(x => x.id === v.routine);
    await startWorkout(r ? r.name : 'Entrenamiento libre', r ? r.id : null, r ? r.items.map(i => workoutItem(i.exerciseId, i.sets)) : [], { date: v.date, past: true });
  },
  async exercise(f, v) { const lo = Math.round(num(v.repMin) || 0), hi = Math.round(num(v.repMax) || 0); if (!v.name.trim()) return 'Ponle un nombre.'; if (lo < 1 || hi < lo) return 'Revisa el rango de repeticiones.'; const same = findEx(v.name); if (same && same.id !== f.dataset.id) return 'Ya existe «' + same.name + '».'; await put('exercises', { id: f.dataset.id, name: v.name.trim(), kind: f.elements.kind.value, group: v.group, repMin: lo, repMax: hi, increment: num(v.increment) || 2.5 }); if (f.live && activeWorkout()) await liveSave(w => w.items.push(workoutItem(f.dataset.id, 3))); closeDialog(); render(); },
  async finish(f, v) { if (!D.isKey(v.date) || v.date > TODAY) return 'Elige una fecha que no sea futura.'; const m = num(v.minutes); if (!m || m > 1440) return 'Revisa la duración.'; const ok = await liveSave(w => { delete w.past; Object.assign(w, { status: 'done', date: v.date, minutes: Math.round(m), energy: Number(v.energy) || null, note: v.note.trim() }); w.items.forEach(i => { i.sets = i.sets.filter(s => s.done); }); w.items = w.items.filter(i => i.sets.length); });
    if (!ok) return; ui.timer = null; const last = doneWorkouts().find(w => w.date === v.date); const pr = last ? last.items.filter(i => { const e = exOf(i.exerciseId), k = Logic.recordFields[e.kind][0], h = Logic.exerciseHistory(e.id, S.workouts), me = h.find(x => x.workoutId === last.id); return h.length > 1 && me && me[k] > 0 && h.every(x => x === me || x[k] < me[k]); }).map(i => exName(i.exerciseId)) : [];
    closeDialog(); ui.gymTab = v.date === TODAY ? 'entrenar' : 'historial'; render(true); toast(pr.length ? 'Récord personal en ' + pr.join(', ') + '.' : 'Entrenamiento guardado.'); },
  async categories(f, v) { const ops = S.categories.filter(c => (v['c-' + c.id] || '').trim() && v['c-' + c.id].trim() !== c.name).map(c => ['categories', 'put', { ...c, name: v['c-' + c.id].trim() }]); if (v.new.trim()) ops.push(['categories', 'put', { id: uid(), name: v.new.trim(), color: S.categories.length < 8 ? [1, 2, 3, 4, 5, 6, 7, 8].find(n => !S.categories.some(c => c.color === n)) || 0 : 0 }]); if (ops.length) await save(...ops); closeDialog(); render(); },
  async reward(f, v) { const cost = Math.round(num(v.cost) || 0); if (!v.title.trim()) return 'Escribe la recompensa.'; if (cost < 1) return 'El coste debe ser mayor que cero.'; await put('rewards', { id: uid(), title: v.title.trim(), cost, claimed: [] }); closeDialog(); render(); },
  async challenge(f, v) { const times = Math.round(num(v.times) || 0); if (!D.isKey(v.dueDate) || v.dueDate < TODAY) return 'Elige una fecha futura.'; const max = D.diff(TODAY, v.dueDate) + 1; if (times < 1 || times > max) return `En ese plazo caben entre 1 y ${max} veces.`; await put('challenges', { id: uid(), habitId: v.habitId, times, startDate: TODAY, dueDate: v.dueDate }); closeDialog(); render(); },
  async sync(f, v) {
    const m = v.repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, ''); if (!/^[\w.-]+\/[\w.-]+$/.test(m)) return 'El repositorio se escribe así: tu-usuario/ritmo-datos.';
    if (!v.token.trim()) return 'Pega la clave de acceso.'; if (v.p1.length < 12) return 'La frase necesita al menos 12 caracteres.';
    $('.err', f).textContent = 'Conectando…'; let e; try { e = await Sync.connect(m, v.token.trim(), v.p1, v.p2); } catch (x) { if (!x.kind) throw x; return x.message; }
    closeDialog(); ui.stale = false; render(); toast(e ? e.msg : 'Conectado. Todo está sincronizado.', null, !!e);
  },
  async lock(f, v) { if (v.p1.length < 10) return 'Usa al menos 10 caracteres.'; if (v.p1 !== v.p2) return 'Las frases no coinciden.'; const t = await Vault.lock(backup(), v.p1); download(fileName('-cifrada.json'), t, 'application/json'); await setSettings({ lastBackup: TODAY }); closeDialog(); render(); toast('Copia cifrada descargada.'); },
  async paste(f, v) {
    let o; try { o = JSON.parse(v.t.trim()); } catch (e) { return v.t.trim() ? 'Eso no son los datos de Ritmo. Vuelve al otro Ritmo y toca «Copiar mis datos» otra vez.' : 'El recuadro está vacío. Pega ahí tus datos.'; }
    try { importPreview(Logic.validateBackup(o)); } catch (e) { return e.message; }
  },
  async unlock(f, v) { try { importPreview(Logic.validateBackup(JSON.parse(await Vault.unlock(f.draft, v.p)))); } catch (e) { return e.message; } }
};

/* ---------- Eventos ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  try { await A[b.dataset.act](b.dataset); } catch (x) { console.error(x); toast('Algo falló y no se completó la acción.', null, true); }
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); if (f.busy) return; f.busy = true;
  try { const msg = await F[f.dataset.form](f, Object.fromEntries(new FormData(f)), e.submitter && e.submitter.value); const el = $('.err', f); if (el) { el.textContent = msg || ''; if (msg) el.scrollIntoView({ block: 'nearest' }); } }
  catch (x) { console.error(x); toast('Algo falló y no se guardó.', null, true); } finally { f.busy = false; }
});
document.addEventListener('input', e => { if (e.target.id === 'mus-q') { ui.musQ = e.target.value; return syncMus(); } const f = e.target.form, k = f && f.dataset.form; if (k === 'habit') syncHabitForm(f, e.target.name); else if (k === 'routine') syncRoutine(e.target.closest('.rt'), e.target.name); });
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset, f = t.closest('form');
  if (f && f.dataset.form === 'habit') return; // ya se atiende en «input»
  if (f && f.dataset.form === 'goal') { if (t.name === 'horizon') f.elements.dueDate.value = D.add(f.elements.startDate.value || TODAY, { week: 7, month: 30, quarter: 90, year: 365 }[t.value]); return syncGoalForm(f); }
  if (d.filter) { ui[d.filter] = t.value; return render(); }
  if (d.setting) { await setSettings({ [d.setting]: t.type === 'checkbox' ? t.checked : d.setting === 'dayEndsAt' ? Number(t.value) : t.value }); TODAY = D.today(Number(settings().dayEndsAt)); theme(); return render(); }
  if (d.set) { const [i, j, k] = d.set.split(','), v = num(t.value); if (t.value.trim() && v === null) { t.value = ''; toast('Escribe solo números.'); } return liveSave(w => { w.items[i].sets[j][k] = k === 'rpe' && v ? Math.min(10, v) : v; }); }
  if (d.exnote) return liveSave(w => { w.items[d.exnote].note = t.value.trim(); });
  if (d.change === 'bodyDate') { if (D.isKey(t.value) && t.value <= TODAY) bodyDialog(t.value); return; }
  if (d.change === 'pain') { await liveSave(w => { w.items[d.i].pain = t.checked; }); return render(); }
  if (d.change === 'milestone') { const g = S.goals.find(x => x.id === d.id); await put('goals', { ...g, milestones: g.milestones.map(m => m.id === d.m ? { ...m, done: t.checked, doneAt: t.checked ? TODAY : null } : m) }); return render(); }
});
document.addEventListener('pointerover', e => showTip(e.target.closest && e.target.closest('[data-tip]')));
document.addEventListener('focusin', e => showTip(e.target.closest('[data-tip]')));
document.addEventListener('scroll', () => showTip(null), { passive: true });
addEventListener('hashchange', () => { closeDialog(); render(true); });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawCharts, 120); });
if (chan) chan.onmessage = async e => { if (e.data === DB.name && !$('#dlg').open) { await reload(); render(); } };

/* ---------- Cambio de día y recordatorios (solo con la app abierta) ---------- */
function minute() {
  const t = D.today(Number(settings().dayEndsAt)); if (t !== TODAY) { TODAY = t; reindex(); if (typeof Avisos !== 'undefined') Avisos.soon(); if (!$('#dlg').open) render(); }
  const n = new Date(), now = n.getHours() * 60 + n.getMinutes();
  Logic.pending(S.habits, IDX, TODAY).forEach(({ habit: h, at }) => {
    const [a, b] = at.split(':').map(Number), late = now - a * 60 - b, k = 'ritmo-aviso-' + h.id + '-' + at;
    if (late < 0 || late > 5 || localStorage.getItem(k) === TODAY) return;
    localStorage.setItem(k, TODAY);
    if (typeof Avisos !== 'undefined' && Avisos.activos) return; // ya lo manda el servicio
    if ('Notification' in window && Notification.permission === 'granted') { try { new Notification(h.name, { body: 'Es la hora que elegiste.', icon: 'icons/icon-192.png', tag: h.id }); return; } catch (e) { /* algunos móviles solo admiten avisos del service worker */ } }
    toast('Recordatorio: ' + h.name);
  });
}

document.addEventListener('DOMContentLoaded', async function boot() {
  if (self.EN_CLAUDE) await Nube.start().catch(console.error);
  else if (self.indexedDB) indexedDB.deleteDatabase('ritmo-ia'); // aquí se guardaba la clave del antiguo ayudante
  try {
    localStorage.removeItem('ritmo-demo'); await DB.open('ritmo'); // el ejemplo no sobrevive a una recarga: siempre se empieza por lo tuyo
    await reload(); render();
    setInterval(() => { tickTimer(); refreshIfStale(); }, 250); Sync.start().catch(console.error); if (typeof Avisos !== 'undefined') Avisos.start().catch(console.error); setInterval(() => { if (!document.hidden) Sync.now(); }, 300000); addEventListener('online', () => Sync.now()); setInterval(minute, 30000); minute(); document.addEventListener('visibilitychange', () => { if (!document.hidden) minute(); Sync.now(); });
    snapshot(TODAY).catch(console.error);
  } catch (e) {
    // Si el navegador mezcla archivos de dos versiones, los pide de nuevo una sola vez.
    if (e instanceof ReferenceError && !sessionStorage.getItem('ritmo-renovado')) { sessionStorage.setItem('ritmo-renovado', '1'); await Promise.all([location.pathname + location.search, ...[...document.scripts].map(x => x.src)].map(u => fetch(u, { cache: 'reload' }).catch(() => 0))); return location.reload(); }
    console.error(e); $('#main').innerHTML = empty('No se pudo abrir el almacenamiento', 'Ritmo guarda los datos en el navegador. Sal de la navegación privada, cierra otras pestañas de Ritmo y recarga.', btn('reload', 'Recargar')); }
  if (!self.EN_CLAUDE && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(console.error);
});
