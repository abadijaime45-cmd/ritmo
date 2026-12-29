/* Estado en memoria, utilidades de interfaz y gráficas. */
const { D, DIAS } = Logic;
let S = {}, IDX = new Map(), TODAY = D.today();
const ui = { date: null, calMode: 'month', calDate: null, gymTab: 'entrenar', range: 28, fCat: '', fHabit: '', fGoal: '', habTab: 'mios', cat: '', hState: 'active', order: false, sect: {}, timer: null, exId: '', mus: 'pecho', musQ: '', progTab: 'habitos', week: null, foodDate: null, meal: '', foodAll: false, ideaF: '', ideaN: 0, recoN: 0, recoOpen: false, body: 'weight', pMus: '' };
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
const num = v => { const n = parseFloat(String(v == null ? '' : v).trim().replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
const fmt = (n, dec = n >= 100 ? 0 : 1) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: dec, useGrouping: 'always' }).format(n || 0);
const pct = r => r == null ? '—' : Math.round(r * 100) + ' %';
const dt = (k, o) => new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', ...o }).format(new Date(k + 'T00:00:00Z'));
const long = k => dt(k, { weekday: 'long', day: 'numeric', month: 'long' });
const short = k => dt(k, { day: 'numeric', month: 'short' });
const mins = m => m >= 60 ? fmt(m / 60) + ' h' : fmt(m, 0) + ' min';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, a, b) => fmt(n, 0) + ' ' + (n === 1 ? a : b);
const settings = () => S.settings.find(s => s.id === 'main') || { id: 'main', theme: 'auto', gamify: true, dayEndsAt: 0 };
const habit = id => S.habits.find(h => h.id === id), cfg = Logic.currentConfig;
const sorted = l => l.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
const activeHabits = () => sorted(S.habits.filter(h => !h.archivedAt));
const category = id => S.categories.find(c => c.id === id) || { name: 'Sin categoría', color: 0 };
const catDot = id => `<i class="dot" style="background:var(--s${Number(category(id).color) || 0})"></i>`;
const isDemo = () => DB.name === 'ritmo-demo';

const PATHS = {
  hoy: 'M4 12.5l5 5L20 6.5', calendario: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5v4M15.5 3.5v4', habitos: 'M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5', objetivos: 'M12 3v18M12 4h8l-2.5 3.5L20 11h-8',
  gimnasio: 'M3 9.5v5M6.5 7v10M17.5 7v10M21 9.5v5M6.5 12h11', progreso: 'M4 20V11M10 20V4M16 20v-6M21 20H3', reflexion: 'M5 4h14v16H5zM9 9h6M9 13h6', logros: 'M7 4h10v5a5 5 0 01-10 0zM12 14v6M8.5 20h7', ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', mas: 'M5 12h.5M12 12h.5M19 12h.5',
  comida: 'M7 3v6a2.5 2.5 0 005 0V3M9.5 3v18M17 21V3c-2.6 1.6-3.6 4.4-3.6 9H17',
  prev: 'M14.5 5l-7 7 7 7', next: 'M9.5 5l7 7-7 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', dots: 'M5 12h.5M12 12h.5M19 12h.5', check: 'M4 12.5l5 5L20 6.5', close: 'M6 6l12 12M18 6L6 18', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;
const btn = (act, label, o = {}) => `<button type="button" class="${o.cls || 'btn'}" data-act="${act}"${Object.entries(o.d || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${o.aria ? ` aria-label="${esc(o.aria)}"` : ''}${o.pressed != null ? ` aria-pressed="${!!o.pressed}"` : ''}${o.dis ? ' disabled' : ''}>${label}</button>`;
const ib = (act, ic, aria, d, cls = '') => btn(act, icon(ic), { cls: 'ib ' + cls, aria, d });
const empty = (title, text, action = '') => `<div class="empty"><h3>${title}</h3><p>${text}</p>${action}</div>`;
const opts = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(sel == null ? '' : sel) ? ' selected' : ''}>${esc(t)}</option>`).join('');
const field = (label, control, hint = '') => `<label class="f"><span>${label}</span>${control}${hint ? `<small>${hint}</small>` : ''}</label>`;
const input = (name, v, o = '') => `<input name="${name}" value="${esc(v)}" ${o}>`;
const seg = (act, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([v, t]) => btn(act, t, { cls: '', d: { v }, pressed: v === cur })).join('')}</div>`;
const bar = (r, label) => `<div class="bar" role="img" aria-label="${esc(label)}"><i style="width:${Math.max(0, Math.min(100, (r || 0) * 100))}%"></i></div>`;

function freqText(f) {
  if (f.kind === 'daily') return 'Cada día';
  if (f.kind === 'weekdays') return f.days.length === 7 ? 'Cada día' : f.days.slice().sort().join() === '0,1,2,3,4' ? 'De lunes a viernes' : cap(f.days.slice().sort().map(d => DIAS[d].slice(0, 3)).join(', '));
  if (f.kind === 'weekTotal') return 'Total de la semana';
  if (f.kind === 'monthTotal') return 'Total del mes';
  if (f.kind === 'biweekly') return (f.times === 1 ? 'Una vez' : f.times + ' veces') + ' cada dos semanas';
  if (f.kind === 'interval') return 'Cada ' + f.every + ' días';
  return plural(f.times, 'vez', 'veces') + (f.kind === 'perWeek' ? ' por semana' : ' al mes');
}
const isNum = h => ['number', 'counter', 'duration', 'percent'].includes(h.type);
// El plan de un hábito en una frase: «10 páginas al día», «50 páginas a la semana», «3 días por semana, 15 min cada vez».
function planText(h, c = cfg(h)) {
  const f = c.freq, amt = isNum(h) ? fmt(c.goals.target) + ' ' + (h.unit || '') : h.type === 'list' ? plural(c.goals.target, 'paso', 'pasos') : h.type === 'rating' ? 'nota del 1 al ' + (h.scale || 10) : '';
  if (f.kind === 'weekTotal') return amt.trim() + ' a la semana';
  if (f.kind === 'monthTotal') return amt.trim() + ' al mes';
  if (f.kind === 'perWeek') return plural(f.times, 'día', 'días') + ' por semana' + (amt ? ', ' + amt.trim() + (isNum(h) ? ' cada vez' : '') : '');
  if (!amt) return freqText(f);
  return f.kind === 'daily' || (f.kind === 'weekdays' && f.days.length === 7) ? cap(amt.trim()) + (isNum(h) ? ' al día' : ', todos los días') : cap(amt.trim()) + ', ' + freqText(f).toLowerCase();
}
const planHtml = (h, c) => esc(planText(h, c));
const colorOf = id => `--c:var(--s${Number(category(id).color) || 0})`;
const bubble = (h, cls = '') => `<span class="em ${cls}" style="${colorOf(h.categoryId)}" aria-hidden="true">${esc(h.icon || '•')}</span>`;
const streakText = (n, unit) => plural(n, ...({ day: ['día', 'días'], week: ['semana', 'semanas'], biweek: ['quincena', 'quincenas'], month: ['mes', 'meses'] })[unit]);
const THIS = { week: 'esta semana', biweek: 'en estas dos semanas', month: 'este mes' };
const LEVELS = { none: 'Sin registrar', partial: 'Empezado', min: 'Mínimo cumplido', target: 'Meta cumplida', ideal: 'Ideal alcanzado', rest: 'Descanso' };

function toast(text, undo, bad) {
  const el = document.createElement('div'); el.className = 'toast' + (bad ? ' bad' : ''); el.innerHTML = `<span>${esc(text)}</span>`;
  if (undo) { const b = document.createElement('button'); b.textContent = 'Deshacer'; b.onclick = () => { el.remove(); undo(); }; el.append(b); }
  $('#toasts').replaceChildren(el); setTimeout(() => el.remove(), undo ? 6000 : 4000);
}
function dialog(title, body, wide) {
  const d = $('#dlg'); d.className = wide ? 'wide' : '';
  d.innerHTML = `<header><h2 id="dlg-title">${title}</h2>${ib('closeDialog', 'close', 'Cerrar')}</header>${body}`;
  if (!d.open) d.showModal(); d.scrollTop = 0;
}
const closeDialog = () => { if ($('#dlg').open) $('#dlg').close(); };
function confirmBox(title, text, yes) {
  return new Promise(ok => {
    dialog(title, `<p>${text}</p><footer><button class="btn" value="0">Cancelar</button><button class="btn danger" value="1">${yes}</button></footer>`);
    const d = $('#dlg'); let r = false;
    d.querySelectorAll('footer button').forEach(b => b.onclick = () => { r = b.value === '1'; d.close(); });
    d.addEventListener('close', () => ok(r), { once: true });
  });
}

/* ---------- Gráficas: una serie, un eje, con consulta al pasar o enfocar y tabla de datos ---------- */
let CHARTS = [];
function chart(type, title, points, o = {}) {
  const has = points.filter(p => p.value != null);
  if (has.length < (o.min || 2)) return `<figure class="chart"><figcaption>${title}</figcaption><p class="muted">${o.empty || 'Hacen falta más registros para dibujar esta gráfica.'}</p></figure>`;
  const id = 'c' + CHARTS.length; CHARTS.push({ id, type, points, title, f: o.f || (v => fmt(v)), max: o.max, near: o.near, join: o.join });
  return `<figure class="chart"><figcaption>${title}</figcaption>${o.note ? `<p class="muted">${o.note}</p>` : ''}<div class="plot" id="${id}"></div>
  <details><summary>Ver datos</summary><table><tbody>${points.map(p => `<tr><th scope="row">${esc(p.label)}</th><td>${p.value == null ? '—' : esc((o.f || (v => fmt(v)))(p.value))}</td></tr>`).join('')}</tbody></table></details></figure>`;
}
function niceMax(v) { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= v) || v; }
function drawCharts() {
  CHARTS.forEach(c => {
    const el = document.getElementById(c.id); if (!el) return;
    const W = Math.max(220, el.clientWidth), H = 190, vals = c.points.map(p => p.value).filter(v => v != null);
    // «near» acerca la escala a los datos (peso, medidas): desde cero no se vería ningún cambio.
    const gap = c.near ? niceMax(Math.max(2, (Math.max(...vals) - Math.min(...vals)) * 1.2)) : 0, lo = c.near ? Math.max(0, Math.floor(Math.min(...vals) - gap * .1)) : 0, max = c.near ? lo + Math.ceil(gap * 1.2 / 2) * 2 : c.max || niceMax(Math.max(...vals)), ticks = [lo, (lo + max) / 2, max], l = Math.max(...ticks.map(v => c.f(v).length)) * 7 + 8, r = 12, t = 22, b = 24, n = c.points.length;
    const step = (W - l - r) / n, x = i => l + step * (i + .5), y = v => t + (H - t - b) * (1 - (v - lo) / (max - lo));
    let g = ticks.map(v => `<line class="grid" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${esc(c.f(v))}</text>`).join('');
    const every = Math.ceil(n / Math.max(1, Math.floor((W - l) / 58)));
    c.points.forEach((p, i) => { if ((n - 1 - i) % every === 0) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === n - 1 && step < 40 ? 'end' : 'middle'}">${esc(p.label)}</text>`; });
    if (c.type === 'bar') {
      const w = Math.min(24, step - 2);
      c.points.forEach((p, i) => { if (!p.value) return; const top = y(p.value), h = H - b - top, q = Math.min(4, h, w / 2); g += `<path class="mark" d="M${x(i) - w / 2} ${H - b}v${-(h - q)}q0 ${-q} ${q} ${-q}h${w - 2 * q}q${q} 0 ${q} ${q}v${h - q}z"/>`; });
    } else {
      let d = '', pen = false; c.points.forEach((p, i) => { if (p.value == null) { if (!c.join) pen = false; return; } d += (pen ? 'L' : 'M') + x(i) + ' ' + y(p.value); pen = true; });
      g += `<path class="line" d="${d}"/>`; const k = c.points.map(p => p.value != null).lastIndexOf(true);
      c.points.forEach((p, i) => { const alone = p.value != null && (c.join || ((c.points[i - 1] || {}).value == null && (c.points[i + 1] || {}).value == null)); if (i === k || alone) g += `<circle class="mark" cx="${x(i)}" cy="${y(p.value)}" r="4.5"/>`; });
      g += `<text class="end" x="${Math.min(x(k), W - r)}" y="${Math.max(12, y(c.points[k].value) - 10)}" text-anchor="end">${esc(c.f(c.points[k].value))}</text>`;
    }
    c.points.forEach((p, i) => { g += `<rect class="hit" x="${x(i) - step / 2}" y="${t}" width="${step}" height="${H - t - b}" data-tip="${esc(p.label + ': ' + (p.value == null ? 'sin datos' : c.f(p.value)) + (p.extra ? ' · ' + p.extra : ''))}"/>`; });
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(c.title)}">${g}</svg>`;
  });
}
function showTip(el) {
  const tip = $('#tip'), t = el && el.dataset.tip; tip.hidden = !t; if (!t) return;
  tip.textContent = t; const b = el.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, b.left + b.width / 2 - w / 2)) + 'px';
  tip.style.top = (b.top > 50 ? b.top - tip.offsetHeight - 6 : b.bottom + 6) + 'px';
}
const heat = r => r == null ? 'h-' : 'h' + (r === 0 ? 0 : r < .4 ? 1 : r < .7 ? 2 : r < 1 ? 3 : 4);
const heatLegend = '<p class="legend"><span class="sw h0"></span>Nada <span class="sw h1"></span><span class="sw h2"></span><span class="sw h3"></span><span class="sw h4"></span>Todo <span class="sw h-"></span>Nada previsto</p>';
