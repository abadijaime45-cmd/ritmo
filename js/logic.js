/* Ritmo · lógica pura (sin interfaz ni almacenamiento). Se prueba en tests/tests.js */
(function (root) {
  'use strict';
  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const ms = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const fromMs = t => { const d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };

  // Fechas como texto AAAA-MM-DD: ni zonas horarias ni cambios de hora pueden mover un registro de día.
  const D = {
    isKey: k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && fromMs(ms(k)) === k,
    today(dayEndsAt = 0, now = new Date()) {
      const d = new Date(now.getTime()); d.setHours(d.getHours() - dayEndsAt);
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    },
    add: (k, n) => fromMs(ms(k) + n * DAY),
    diff: (a, b) => Math.round((ms(b) - ms(a)) / DAY),
    dow: k => (new Date(ms(k)).getUTCDay() + 6) % 7, // 0 = lunes
    weekStart: k => D.add(k, -D.dow(k)),
    weekEnd: k => D.add(k, 6 - D.dow(k)),
    monthStart: k => k.slice(0, 8) + '01',
    monthEnd(k) { const [y, m] = k.split('-').map(Number); return fromMs(Date.UTC(y, m, 0)); },
    addMonths(k, n) { const [y, m] = k.split('-').map(Number); return fromMs(Date.UTC(y, m - 1 + n, 1)); },
    range(a, b) { const out = []; for (let t = ms(a), e = ms(b); t <= e; t += DAY) out.push(fromMs(t)); return out; }
  };
  const minK = (a, b) => a < b ? a : b, maxK = (a, b) => a > b ? a : b;

  /* ---------- Hábitos ---------- */
  const TYPES = ['check', 'number', 'counter', 'duration', 'percent', 'list', 'workout', 'rating'];
  const FREQS = ['daily', 'weekdays', 'perWeek', 'perMonth', 'interval', 'weekTotal', 'monthTotal', 'biweekly'];
  // weekTotal y monthTotal: la meta se compara con la suma de la semana o del mes, repartida como se quiera.
  const isTotal = f => f.kind === 'weekTotal' || f.kind === 'monthTotal';
  const PERIOD = { perWeek: 'week', weekTotal: 'week', biweekly: 'biweek', perMonth: 'month', monthTotal: 'month' };
  const isQuota = f => !!PERIOD[f.kind];
  // Semana, quincena o mes que contiene la fecha. Las quincenas se cuentan desde la semana en que empezó el hábito.
  function span(h, f, date) {
    const unit = PERIOD[f.kind]; if (unit === 'month') return { unit, a: D.monthStart(date), b: D.monthEnd(date) };
    let a = D.weekStart(date); if (unit === 'week') return { unit, a, b: D.weekEnd(date) };
    if (Math.abs(D.diff(D.weekStart(h.startDate), a) / 7) % 2 === 1) a = D.add(a, -7);
    return { unit, a, b: D.add(a, 13) };
  }
  const MAX_REST = 3; // descansos por hábito y mes
  const entryId = (habitId, date) => habitId + '|' + date;

  // Cada cambio de meta o frecuencia abre un tramo nuevo: el pasado se evalúa con las reglas de entonces.
  function segments(h) {
    const s = h.config.slice().sort((a, b) => a.from < b.from ? -1 : 1);
    return s.map((c, i) => ({ from: i ? c.from : h.startDate, to: s[i + 1] ? D.add(s[i + 1].from, -1) : null, freq: c.freq, goals: c.goals }));
  }
  function configAt(h, date) {
    let best = null;
    for (const c of h.config) if (c.from <= date && (!best || c.from > best.from)) best = c;
    return best || h.config.reduce((a, b) => a.from < b.from ? a : b);
  }
  const currentConfig = h => h.config.reduce((a, b) => a.from > b.from ? a : b);
  function withConfig(h, date, freq, goals) {
    const cur = currentConfig(h);
    if (JSON.stringify([cur.freq, cur.goals]) === JSON.stringify([freq, goals])) return h;
    const from = maxK(date, cur.from);
    return Object.assign({}, h, { config: h.config.filter(c => c.from !== from).concat({ from, freq, goals }) });
  }
  function isActive(h, date) {
    if (date < h.startDate || (h.archivedAt && date >= h.archivedAt)) return false;
    return !(h.pauses || []).some(p => p.from <= date && (!p.to || date < p.to));
  }
  function isScheduled(h, date) {
    if (!isActive(h, date)) return false;
    const f = configAt(h, date).freq;
    if (f.kind === 'weekdays') return f.days.includes(D.dow(date));
    if (f.kind === 'interval') { const n = D.diff(f.anchor || h.startDate, date); return ((n % f.every) + f.every) % f.every === 0; }
    return true;
  }

  // Índice hábito+día. Un entrenamiento terminado cumple los hábitos de tipo «entrenamiento» sin duplicar registros.
  function buildIndex(entries, workouts, habits) {
    const idx = new Map();
    entries.forEach(e => idx.set(entryId(e.habitId, e.date), e));
    const gym = habits.filter(h => h.type === 'workout');
    workouts.filter(w => w.status === 'done').forEach(w => gym.forEach(h => {
      const id = entryId(h.id, w.date), e = idx.get(id);
      if (!e || e.rest || !(e.value > 0)) idx.set(id, Object.assign({ id, habitId: h.id, date: w.date }, e, { value: 1, rest: false, auto: true }));
    }));
    idx.cache = new Map();
    return idx;
  }
  function levelOf(h, date, e) {
    if (!e) return 'none';
    if (e.rest) return 'rest';
    const v = Number(e.value) || 0, c = configAt(h, date), g = c.goals;
    if (v <= 0) return 'none';
    if (isTotal(c.freq)) return 'min'; // sumar algo ya cuenta; la meta se mira por semana
    if (g.ideal && g.ideal > g.target && v >= g.ideal) return 'ideal';
    if (v >= g.target) return 'target';
    return v >= (g.min || g.target) ? 'min' : 'partial';
  }
  const DONE = { min: 1, target: 1, ideal: 1 };
  const level = (h, date, idx) => levelOf(h, date, idx.get(entryId(h.id, date)));
  const isDone = (h, date, idx) => !!DONE[level(h, date, idx)];

  /* Unidades evaluables: un día (frecuencias fijas) o una semana/mes (cuotas).
     Lo que aún se puede cumplir es «pending» y nunca cuenta como fallo. */
  function units(h, idx, today) {
    const ck = h.id + today;
    if (idx.cache && idx.cache.has(ck)) return idx.cache.get(ck);
    const out = [];
    for (const s of segments(h)) {
      if (s.from > today) continue;
      if (s.to && s.to < s.from) continue;
      if (!isQuota(s.freq)) {
        for (const d of D.range(s.from, s.to ? minK(s.to, today) : today)) {
          if (!isScheduled(h, d)) continue;
          const l = level(h, d, idx);
          const state = DONE[l] ? 'done' : l === 'rest' ? 'neutral' : d === today ? 'pending' : 'missed';
          out.push({ unit: 'day', key: d, state, expected: state === 'done' || state === 'missed' ? 1 : 0, done: state === 'done' ? 1 : 0 });
        }
        continue;
      }
      let p = span(h, s.freq, s.from).a;
      const last = s.to ? minK(s.to, today) : today;
      while (p <= last) {
        const { unit, b: pEnd } = span(h, s.freq, p), all = D.range(p, pEnd);
        const act = all.filter(d => d >= s.from && (!s.to || d <= s.to) && isActive(h, d));
        if (isTotal(s.freq)) {
          const need = (s.goals.min || s.goals.target) * act.length / all.length, open = act.some(d => d >= today);
          const sum = act.reduce((t, d) => { const e = d <= today && idx.get(entryId(h.id, d)); return t + (e && !e.rest ? Number(e.value) || 0 : 0); }, 0);
          const state = !act.length ? 'neutral' : sum + 1e-9 >= need ? 'done' : open ? 'pending' : 'missed';
          out.push({ unit, key: minK(act.length ? act[act.length - 1] : pEnd, today), state, expected: state === 'done' || state === 'missed' ? 1 : 0, done: state === 'done' ? 1 : 0, count: sum, quota: need });
          p = D.add(pEnd, 1); continue;
        }
        const n = act.filter(d => d <= today && isDone(h, d, idx)).length;
        const quota = Math.min(act.length, act.length === all.length ? s.freq.times : Math.round(s.freq.times * act.length / all.length));
        const left = act.filter(d => d > today || (d === today && !isDone(h, d, idx))).length;
        const done = Math.min(n, quota), expected = Math.max(done, quota - left);
        const state = !quota ? 'neutral' : done >= quota ? 'done' : expected > done ? 'missed' : 'pending';
        out.push({ unit, key: minK(act.length ? act[act.length - 1] : pEnd, today), state, expected, done, count: n, quota });
        p = D.add(pEnd, 1);
      }
    }
    if (idx.cache) idx.cache.set(ck, out);
    return out;
  }
  function compliance(habits, idx, from, to, today) {
    let expected = 0, done = 0;
    habits.forEach(h => units(h, idx, today).forEach(u => { if (u.key >= from && u.key <= to) { expected += u.expected; done += u.done; } }));
    return { expected, done, rate: expected ? done / expected : null };
  }
  function streak(h, idx, today) {
    const us = units(h, idx, today), unit = us.length ? us[us.length - 1].unit : PERIOD[currentConfig(h).freq.kind] || 'day';
    let cur = 0, best = 0;
    us.filter(u => u.unit === unit).forEach(u => {
      if (u.state === 'done') best = Math.max(best, ++cur); else if (u.state === 'missed') cur = 0;
    });
    return { current: cur, best, unit };
  }
  function periodProgress(h, idx, date, today) {
    const c = configAt(h, date), f = c.freq; if (!isQuota(f)) return null;
    const { unit, a, b } = span(h, f, date);
    if (isTotal(f)) return { done: total(h, idx, a, minK(b, today)), quota: c.goals.target, unit, sum: true };
    return { done: D.range(a, minK(b, today)).filter(d => isDone(h, d, idx)).length, quota: f.times, unit };
  }
  // Las cuotas flexibles suman si se hacen, pero no restan el día en que no se hacen.
  function dayStats(habits, idx, date) {
    let due = 0, done = 0;
    habits.forEach(h => {
      if (!isScheduled(h, date)) return;
      const l = level(h, date, idx); if (l === 'rest') return;
      const ok = !!DONE[l];
      if (isQuota(configAt(h, date).freq) && !ok) return;
      due++; if (ok) done++;
    });
    return { due, done, rate: due ? done / due : null };
  }
  function weekdayStats(habits, idx, from, to, today) {
    const r = Array.from({ length: 7 }, () => ({ expected: 0, done: 0 }));
    habits.forEach(h => units(h, idx, today).forEach(u => {
      if (u.unit !== 'day' || u.key < from || u.key > to) return;
      const x = r[D.dow(u.key)]; x.expected += u.expected; x.done += u.done;
    }));
    return r.map(x => Object.assign(x, { rate: x.expected ? x.done / x.expected : null }));
  }
  const restsUsed = (h, idx, date) => D.range(D.monthStart(date), D.monthEnd(date)).filter(d => { const e = idx.get(entryId(h.id, d)); return e && e.rest; }).length;
  const total = (h, idx, from, to) => { let t = 0; idx.forEach(e => { if (e.habitId === h.id && !e.rest && e.date >= from && e.date <= to) t += Number(e.value) || 0; }); return t; };

  function validateHabit(h) {
    const err = [], c = currentConfig(h), g = c.goals, f = c.freq;
    if (!h.name || !h.name.trim()) err.push('Ponle un nombre al hábito.');
    if (!TYPES.includes(h.type)) err.push('Elige un tipo de seguimiento.');
    if (!D.isKey(h.startDate)) err.push('La fecha de inicio no es válida.');
    if (!(g.target > 0)) err.push('La meta debe ser mayor que cero.');
    if (g.min && g.min > g.target) err.push('El mínimo no puede superar la meta.');
    if (g.ideal && g.ideal < g.target) err.push('El ideal no puede ser menor que la meta.');
    if (h.type === 'rating' && ![5, 10].includes(h.scale)) err.push('Elige si puntúas de 1 a 5 o de 1 a 10.');
    if (h.type === 'rating' && Math.max(g.target, g.ideal || 0) > (h.scale || 10)) err.push('La nota no puede pasar de ' + (h.scale || 10) + '.');
    if (isTotal(f) && !['number', 'counter', 'duration'].includes(h.type)) err.push('El total de la semana o del mes solo sirve para cantidades y minutos.');
    if (h.type === 'percent' && Math.max(g.target, g.ideal || 0) > 100) err.push('Un porcentaje no puede pasar de 100.');
    if (h.type === 'list' && !(h.items || []).length) err.push('Añade al menos una actividad a la lista.');
    if (h.type === 'list' && g.target > (h.items || []).length) err.push('La meta supera el número de actividades de la lista.');
    if (!FREQS.includes(f.kind)) err.push('Elige una frecuencia.');
    if (f.kind === 'weekdays' && !(f.days || []).length) err.push('Elige al menos un día de la semana.');
    if (f.kind === 'perWeek' && !(f.times >= 1 && f.times <= 7)) err.push('Las veces por semana van de 1 a 7.');
    if (f.kind === 'perMonth' && !(f.times >= 1 && f.times <= 28)) err.push('Las veces al mes van de 1 a 28.');
    if (f.kind === 'biweekly' && !(f.times >= 1 && f.times <= 14)) err.push('Las veces cada dos semanas van de 1 a 14.');
    if (f.kind === 'interval' && !(f.every >= 2 && f.every <= 365)) err.push('El intervalo va de 2 a 365 días.');
    return err;
  }

  /* ---------- Objetivos ---------- */
  function goalProgress(g, idx, habits, today) {
    if (g.mode === 'metric') {
      const span = g.target - (g.initial || 0);
      return span ? Math.max(0, Math.min(1, ((g.current == null ? g.initial || 0 : g.current) - (g.initial || 0)) / span)) : 0;
    }
    if (g.mode === 'habit') {
      const h = habits.find(x => x.id === g.sumHabitId);
      return h && g.target ? Math.min(1, total(h, idx, g.startDate, minK(g.dueDate, today)) / g.target) : 0;
    }
    return g.milestones.length ? g.milestones.filter(m => m.done).length / g.milestones.length : 0;
  }
  function goalDiagnosis(g, idx, habits, today) {
    const progress = goalProgress(g, idx, habits, today);
    const span = Math.max(1, D.diff(g.startDate, g.dueDate)), elapsed = Math.max(0, Math.min(1, D.diff(g.startDate, today) / span));
    const linked = habits.filter(h => g.habitIds.includes(h.id));
    const rate = linked.length ? compliance(linked, idx, maxK(g.startDate, D.add(today, -27)), today, today).rate : null;
    const behind = elapsed - progress > 0.15;
    let status, text;
    if (g.status === 'done' || progress >= 1) { status = 'ok'; text = 'Objetivo alcanzado.'; }
    else if (today > g.dueDate) { status = 'warn'; text = 'La fecha límite ya pasó. Amplíala, redúcelo o ciérralo sin drama.'; }
    else if (!linked.length) { status = 'warn'; text = 'Ningún hábito lo sostiene: vincula uno para que avance cada semana.'; }
    else if (elapsed < 0.1 || rate === null) { status = 'info'; text = 'Aún hay pocos datos para saber si tus hábitos ayudan.'; }
    else if (behind && rate >= 0.7) { status = 'warn'; text = 'Cumples los hábitos, pero el avance va por detrás del tiempo: quizá no sean los hábitos adecuados.'; }
    else if (behind) { status = 'warn'; text = 'El avance va por detrás y los hábitos se cumplen poco: hazlos más fáciles antes de añadir otros.'; }
    else if (rate >= 0.6) { status = 'ok'; text = 'Buen ritmo: los hábitos se cumplen y el avance acompaña al calendario.'; }
    else { status = 'info'; text = 'El avance va bien aunque los hábitos vinculados se cumplen poco: puede que no dependan entre sí.'; }
    return { progress, elapsed, rate, status, text };
  }

  /* ---------- Entrenamiento ---------- */
  const doneSets = it => it.sets.filter(s => s.done);
  const itemVolume = it => doneSets(it).reduce((t, s) => t + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);
  const workoutVolume = w => w.items.reduce((t, it) => t + itemVolume(it), 0);
  const e1rm = s => s.reps > 0 && s.reps <= 12 && s.weight > 0 ? (s.reps === 1 ? s.weight : s.weight * (1 + s.reps / 30)) : 0;
  function exerciseHistory(exId, workouts) {
    return workouts.filter(w => w.status === 'done').flatMap(w => w.items.filter(it => it.exerciseId === exId && doneSets(it).length).map(it => ({ w, it })))
      .sort((a, b) => a.w.date === b.w.date ? (a.w.startedAt || 0) - (b.w.startedAt || 0) : a.w.date < b.w.date ? -1 : 1)
      .map(({ w, it }) => {
        const s = doneSets(it), max = f => Math.max(0, ...s.map(x => Number(x[f]) || 0));
        return { workoutId: w.id, date: w.date, sets: s, pain: !!it.pain, note: it.note || '', volume: itemVolume(it), weight: max('weight'), reps: max('reps'), seconds: max('seconds'), minutes: s.reduce((t, x) => t + (Number(x.minutes) || 0), 0), km: s.reduce((t, x) => t + (Number(x.km) || 0), 0), e1rm: Math.max(0, ...s.map(e1rm)) };
      });
  }
  const recordFields = { strength: ['weight', 'reps', 'volume', 'e1rm'], time: ['seconds'], cardio: ['km', 'minutes'] };
  function records(ex, workouts) {
    const h = exerciseHistory(ex.id, workouts), out = {};
    recordFields[ex.kind].forEach(f => h.forEach(x => { if (x[f] > 0 && (!out[f] || x[f] > out[f].value)) out[f] = { value: x[f], date: x.date }; }));
    return out;
  }
  // Mejor serie de cada semana entrenada y su cambio frente a la semana entrenada anterior.
  const WEEKKEY = { strength: ['weight', 'reps'], time: ['seconds'], cardio: ['km', 'minutes'] };
  function exerciseWeeks(ex, workouts) {
    const keys = WEEKKEY[ex.kind], n = (s, k) => Number(s[k]) || 0, by = new Map();
    const beats = (a, b) => { const k = keys.find(x => n(a, x) !== n(b, x)); return !!k && n(a, k) > n(b, k); };
    exerciseHistory(ex.id, workouts).forEach(h => {
      const week = D.weekStart(h.date), w = by.get(week) || { week, sessions: 0, sets: 0, volume: 0, best: null };
      w.sessions++; w.sets += h.sets.length; w.volume += h.volume; h.sets.forEach(s => { if (!w.best || beats(s, w.best)) w.best = s; }); by.set(week, w);
    });
    const l = [...by.values()].sort((a, b) => a.week < b.week ? -1 : 1);
    return l.map((w, i) => {
      if (!i) return { ...w, change: null };
      const p = l[i - 1].best, k = keys.find(x => n(w.best, x) !== n(p, x));
      return { ...w, change: k ? { field: k, by: Math.round((n(w.best, k) - n(p, k)) * 100) / 100 } : { field: keys[0], by: 0 } };
    });
  }
  // Progresión doble, prudente: primero repeticiones, luego peso, nunca más de un 10 % de golpe.
  function suggest(ex, workouts, today) {
    const h = exerciseHistory(ex.id, workouts);
    if (!h.length) return { kind: 'none', text: 'Primera vez: elige una carga cómoda y deja 2–3 repeticiones en reserva.' };
    const last = h[h.length - 1], gap = D.diff(last.date, today);
    if (last.pain) return { kind: 'stop', text: 'Anotaste dolor la última vez. No sugiero progresión; si persiste, consulta a un profesional sanitario.' };
    if (ex.kind !== 'strength') return { kind: 'hold', text: gap > 21 ? 'Llevas más de tres semanas sin hacerlo: retoma por debajo de tu última marca.' : 'Repite la última marca y sube un poco solo si te resultó cómoda.' };
    const lo = ex.repMin || 8, hi = ex.repMax || 12, w = last.weight, inc = ex.increment || 2.5;
    const work = last.sets.filter(s => (Number(s.weight) || 0) === w), rpe = Math.max(0, ...work.map(s => Number(s.rpe) || 0));
    const range = Math.min(...work.map(s => Number(s.reps) || 0));
    if (gap > 21) return { kind: 'hold', weight: w ? Math.max(0, Math.round(w * 0.9 / inc) * inc) : 0, text: 'Llevas más de tres semanas sin hacerlo: retoma algo más ligero.' };
    if (rpe >= 9.5) return { kind: 'hold', weight: w, text: 'Fue casi al límite. Repite la misma carga hasta que se sienta más fácil.' };
    if (range >= hi) {
      if (w > 0 && inc / w <= 0.1) return { kind: 'up', weight: w + inc, reps: lo, text: 'Completaste ' + hi + ' repeticiones en todas las series: prueba ' + (w + inc) + ' kg desde ' + lo + ' repeticiones.' };
      return { kind: 'reps', weight: w, reps: range + 1, text: w > 0 ? 'Subir ' + inc + ' kg sería más de un 10 %: suma antes una repetición.' : 'Sin peso añadido: suma una repetición por serie.' };
    }
    if (range < lo) return { kind: 'hold', weight: w, text: 'Aún no llegas a ' + lo + ' repeticiones en todas las series: mantén o baja la carga.' };
    return { kind: 'reps', weight: w, reps: range + 1, text: 'Misma carga, intenta una repetición más por serie (hasta ' + hi + ').' };
  }

  /* ---------- Gamificación: siempre se calcula desde los registros, nunca se almacena ---------- */
  const XP = { partial: 3, min: 8, target: 10, ideal: 12, none: 0, rest: 0 };
  function xpTotal(habits, idx) {
    const by = new Map(habits.map(h => [h.id, h])); let t = 0;
    idx.forEach(e => { const h = by.get(e.habitId); if (h) t += XP[levelOf(h, e.date, e)]; });
    return t;
  }
  function levelInfo(xp) {
    const lvl = Math.floor((1 + Math.sqrt(1 + 8 * xp / 100)) / 2), base = 50 * lvl * (lvl - 1), next = 50 * lvl * (lvl + 1);
    return { level: lvl, base, next, progress: (xp - base) / (next - base) };
  }
  function comebacks(habits, idx, today) {
    let n = 0;
    habits.forEach(h => { let miss = false; units(h, idx, today).forEach(u => { if (u.state === 'missed') miss = true; else if (u.state === 'done') { if (miss) n++; miss = false; } }); });
    return n;
  }
  function badges(s, idx, today) {
    let done = 0; const by = new Map(s.habits.map(h => [h.id, h]));
    idx.forEach(e => { const h = by.get(e.habitId); if (h && DONE[levelOf(h, e.date, e)]) done++; });
    const best = Math.max(0, ...s.habits.map(h => { const k = streak(h, idx, today); return k.unit === 'day' ? k.best : k.best * { week: 7, biweek: 14, month: 30 }[k.unit]; }));
    const wk = s.workouts.filter(w => w.status === 'done').length;
    return [
      ['Primer paso', 'Registra un hábito', done, 1], ['Una semana', 'Racha equivalente a 7 días', best, 7],
      ['Un mes', 'Racha equivalente a 30 días', best, 30], ['Centenar', '100 cumplimientos en total', done, 100],
      ['Vuelta', 'Retoma un hábito después de fallar', comebacks(s.habits, idx, today), 1], ['Diez vueltas', 'Retoma un hábito 10 veces', comebacks(s.habits, idx, today), 10],
      ['En forma', '10 entrenamientos registrados', wk, 10], ['Meta cumplida', 'Completa un objetivo', s.goals.filter(g => g.status === 'done').length, 1],
      ['Mirar atrás', 'Haz 4 revisiones', s.reviews.length, 4]
    ].map(([name, desc, v, goal]) => ({ name, desc, value: Math.min(v, goal), goal, earned: v >= goal }));
  }

  /* ---------- Patrones y sugerencias por reglas (no es IA) ---------- */
  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const pct = r => Math.round(r * 100) + ' %';
  function insights(s, idx, today) {
    const out = [], from = D.add(today, -55), recent = D.add(today, -27);
    s.habits.filter(h => isActive(h, today)).forEach(h => {
      const c = currentConfig(h), g = c.goals, r = compliance([h], idx, maxK(recent, c.from), today, today);
      const numeric = ['number', 'counter', 'duration', 'percent'].includes(h.type);
      if (r.expected >= (isQuota(c.freq) ? 6 : 10) && r.rate < 0.5) {
        const lower = numeric && (g.min || g.target) > 1 ? Math.max(1, Math.round((g.min || g.target) / 2)) : null;
        out.push({ id: 'easy|' + h.id, kind: 'sugerencia', habitId: h.id, title: '«' + h.name + '» quizá pide demasiado', why: 'Lo cumpliste ' + r.done + ' de ' + r.expected + ' veces (' + pct(r.rate) + ') en las últimas cuatro semanas.', change: lower ? { min: lower } : null, action: lower ? 'Bajar el mínimo a ' + lower + (h.unit ? ' ' + h.unit : '') : 'Revisar frecuencia' });
      } else if (numeric && r.expected >= 14 && r.rate >= 0.9) {
        const days = D.range(maxK(recent, c.from), today).filter(d => level(h, d, idx) === 'ideal').length;
        if (g.ideal > g.target && days / r.done >= 0.6) out.push({ id: 'up|' + h.id, kind: 'sugerencia', habitId: h.id, title: '«' + h.name + '» se te ha quedado corto', why: 'Llegaste al ideal ' + days + ' de ' + r.done + ' veces en las últimas cuatro semanas.', change: { target: g.ideal, ideal: null }, action: 'Subir la meta a ' + g.ideal + (h.unit ? ' ' + h.unit : '') });
      }
      const wd = weekdayStats([h], idx, from, today, today);
      const ok = wd.map((x, i) => Object.assign({ i }, x)).filter(x => x.expected >= 5);
      if (ok.length >= 3) {
        const low = ok.reduce((a, b) => b.rate < a.rate ? b : a), rest = ok.filter(x => x !== low);
        const avg = rest.reduce((t, x) => t + x.done, 0) / rest.reduce((t, x) => t + x.expected, 0);
        if (avg - low.rate >= 0.3) out.push({ id: 'dow|' + h.id + '|' + low.i, kind: 'patrón', habitId: h.id, title: '«' + h.name + '» se te resiste los ' + (low.i > 4 ? DIAS[low.i] + 's' : DIAS[low.i]), why: pct(low.rate) + ' ese día (' + low.done + ' de ' + low.expected + ') frente a ' + pct(avg) + ' el resto, en ocho semanas.', action: 'Ajustar días' });
      }
    });
    moodLinks(s, idx, today).forEach(m => out.push({ id: 'mood|' + m.habit.id, kind: 'patrón', habitId: m.habit.id, title: (m.diff > 0 ? 'Mejor' : 'Peor') + ' ánimo los días con «' + m.habit.name + '»', why: 'Media ' + m.withH.toFixed(1) + ' de 5 (' + m.n1 + ' días) frente a ' + m.without.toFixed(1) + ' (' + m.n0 + ' días). Es una coincidencia estadística: no demuestra que una cosa cause la otra.' }));
    return out.filter(i => !(s.decisions || []).some(d => d.id === i.id && D.diff(d.date, today) < 30));
  }
  function moodLinks(s, idx, today) {
    const js = s.journal.filter(j => j.mood && j.date <= today && D.diff(j.date, today) <= 120), out = [];
    s.habits.forEach(h => {
      const a = [], b = [];
      js.forEach(j => { if (isScheduled(h, j.date)) (isDone(h, j.date, idx) ? a : b).push(j.mood); });
      if (a.length < 10 || b.length < 10) return;
      const mean = x => x.reduce((t, v) => t + v, 0) / x.length, vr = x => { const m = mean(x); return x.reduce((t, v) => t + (v - m) ** 2, 0) / (x.length - 1); };
      const diff = mean(a) - mean(b), se = Math.sqrt(vr(a) / a.length + vr(b) / b.length);
      if (Math.abs(diff) >= 0.4 && (se === 0 || Math.abs(diff) / se >= 2.6)) out.push({ habit: h, withH: mean(a), without: mean(b), n1: a.length, n0: b.length, diff });
    });
    return out.sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff)).slice(0, 3);
  }

  /* ---------- Copias, CSV y calendario ---------- */
  const STORES = ['habits', 'categories', 'entries', 'goals', 'exercises', 'routines', 'workouts', 'journal', 'reviews', 'rewards', 'challenges', 'decisions', 'settings', 'plans', 'deleted'];
  function validateBackup(d) {
    if (!d || d.app !== 'ritmo' || typeof d.data !== 'object' || !d.data) throw new Error('El archivo no es una copia de Ritmo.');
    if (d.version > 1) throw new Error('La copia viene de una versión más nueva de Ritmo.');
    const out = {};
    STORES.forEach(st => {
      const rows = d.data[st] || []; if (!Array.isArray(rows)) throw new Error('La sección «' + st + '» está dañada.');
      const m = new Map(); rows.forEach(r => { if (!r || typeof r.id !== 'string') throw new Error('Hay un elemento sin identificador en «' + st + '».'); m.set(r.id, r); });
      out[st] = [...m.values()];
    });
    out.habits.forEach(h => { if (!Array.isArray(h.config) || !h.config.length || h.config.some(c => !c.freq || !c.goals || !D.isKey(c.from)) || validateHabit(h).length) throw new Error('El hábito «' + (h.name || h.id) + '» está dañado.'); });
    const ids = new Set(out.habits.map(h => h.id));
    out.entries = out.entries.filter(e => ids.has(e.habitId));
    out.entries.forEach(e => { if (!D.isKey(e.date) || e.id !== entryId(e.habitId, e.date)) throw new Error('Hay registros con fecha dañada.'); });
    out.workouts.forEach(w => { if (!D.isKey(w.date) || !Array.isArray(w.items) || w.items.some(i => !Array.isArray(i.sets))) throw new Error('Hay entrenamientos dañados.'); });
    out.goals.forEach(g => { if (!D.isKey(g.startDate) || !D.isKey(g.dueDate) || !Array.isArray(g.milestones) || !Array.isArray(g.habitIds)) throw new Error('Hay objetivos dañados.'); });
    out.routines.forEach(r => { if (!Array.isArray(r.items) || !Array.isArray(r.days)) throw new Error('Hay rutinas dañadas.'); });
    out.plans.forEach(x => { if (!['entreno', 'comidas', 'pregunta'].includes(x.kind) || !x.data || typeof x.data !== 'object') throw new Error('Hay planes del ayudante dañados.'); });
    out.exercises.forEach(x => { if (!recordFields[x.kind]) throw new Error('Hay ejercicios dañados.'); });
    [out.journal, out.reviews].forEach(l => l.forEach(j => { if (!D.isKey(j.date)) throw new Error('Hay reflexiones con fecha dañada.'); }));
    return out;
  }
  /* Fusión entre dispositivos: gana el cambio más reciente de cada elemento y las eliminaciones dejan marca,
     para que otro dispositivo no resucite lo borrado. Devuelve lo que hay que aplicar en `a` para incorporar `b`. */
  function mergeOps(a, b) {
    const ops = [], tomb = new Map(), own = new Map((a.deleted || []).map(t => [t.id, t.at])), at = r => r.updatedAt || 0;
    [a, b].forEach(x => (x.deleted || []).forEach(t => tomb.set(t.id, Math.max(t.at, tomb.get(t.id) || 0))));
    (b.deleted || []).forEach(t => { if (!(own.get(t.id) >= t.at)) ops.push(['deleted', 'put', t]); });
    const dead = (st, r) => tomb.has(st + '|' + r.id) && tomb.get(st + '|' + r.id) >= at(r);
    STORES.filter(st => st !== 'deleted').forEach(st => {
      const mine = new Map((a[st] || []).map(r => [r.id, r]));
      (b[st] || []).forEach(r => { const c = mine.get(r.id); if (!dead(st, r) && (!c || at(r) > at(c))) { ops.push([st, 'put', r]); mine.delete(r.id); } });
      mine.forEach(r => { if (dead(st, r)) ops.push([st, 'del', r.id]); });
    });
    return ops;
  }
  // El agua se contaba en 8 vasos y ahora en 2,5 litros. Se convierte también lo registrado, en la misma
  // proporción, para que cada día conserve su nivel. No toca los hábitos con otra meta.
  function waterOps(s, at) {
    const L = v => v == null ? v : v === 5 ? 1.5 : Math.round(v * 31.25) / 100, ops = [];
    s.habits.filter(h => h.name === 'Beber agua' && h.unit === 'vasos' && h.config.every(c => c.goals.target === 8)).forEach(h => {
      ops.push(['habits', 'put', { ...h, unit: 'L', step: 0.5, updatedAt: at, config: h.config.map(c => ({ ...c, goals: { min: L(c.goals.min), target: 2.5, ideal: L(c.goals.ideal) } })) }]);
      s.entries.filter(e => e.habitId === h.id && e.value).forEach(e => ops.push(['entries', 'put', { ...e, value: Math.round(e.value * 31.25) / 100, updatedAt: at }]));
    });
    return ops;
  }
  // Las celdas que empiezan por = + - @ se neutralizan para que una hoja de cálculo no las ejecute.
  const csvCell = v => { let s = String(v == null ? '' : v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function csv(s) {
    const by = new Map(s.habits.map(h => [h.id, h])), rows = [['fecha', 'habito', 'valor', 'unidad', 'nivel', 'nota']];
    s.entries.slice().sort((a, b) => a.date < b.date ? -1 : 1).forEach(e => { const h = by.get(e.habitId); if (h) rows.push([e.date, h.name, e.rest ? '' : e.value || 0, h.unit || '', levelOf(h, e.date, e), e.note || '']); });
    return '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
  }
  // Regla de repetición para el calendario; lo que no tiene día fijo avisa cada día, cada dos semanas o cada mes.
  const rrule = (f, DOW = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']) => f.kind === 'weekdays' ? 'FREQ=WEEKLY;BYDAY=' + f.days.map(x => DOW[x]).join(',') : f.kind === 'interval' ? 'FREQ=DAILY;INTERVAL=' + f.every : f.kind === 'biweekly' ? 'FREQ=WEEKLY;INTERVAL=2' : PERIOD[f.kind] === 'month' ? 'FREQ=MONTHLY' : 'FREQ=DAILY';
  /* Dinero: hábitos que se miden en una moneda y su meta del año, la elegida o la que sale del plan. */
  const isMoney = h => ['number', 'counter'].includes(h.type) && /^(\$|pesos?|mxn|usd|d[oó]lar(es)?|euros?|€)$/i.test(String(h.unit || '').trim());
  function yearGoal(h, year) {
    if (h.yearGoal > 0) return h.yearGoal;
    const { freq: f, goals: g } = currentConfig(h), a = maxK(h.startDate, year + '-01-01'), b = year + '-12-31'; if (a > b) return 0;
    const days = D.diff(a, b) + 1, n = f.times || 1;
    return g.target * (f.kind === 'daily' ? days : f.kind === 'weekdays' ? Math.round(days * f.days.length / 7) : f.kind === 'interval' ? Math.ceil(days / f.every) : f.kind === 'biweekly' ? n * Math.round(days / 14) : PERIOD[f.kind] === 'month' ? n * (13 - Number(a.slice(5, 7))) : n * Math.round(days / 7));
  }
  const bodyRows = (journal, k) => journal.filter(j => j.body && j.body[k] > 0).map(j => ({ date: j.date, value: Number(j.body[k]) })).sort((a, b) => a.date < b.date ? -1 : 1);
  /* Semana de gimnasio. Cada vez que se entrena un músculo, sea el día que sea, descuenta la primera vez prevista.
     Lo pendiente va en orden: hoy, los días que vienen y lo que quedó de días pasados. */
  function gymWeek(days, today) {
    const did = {}; days.forEach(d => d.done.forEach(g => { did[g] = (did[g] || 0) + 1; }));
    const rank = d => d.date === today ? 0 : d.date > today ? 1 : 2;
    const next = days.map(d => ({ ...d, left: d.plan.filter(g => !(did[g]-- > 0)) })).filter(d => d.left.length).sort((a, b) => rank(a) - rank(b) || (a.date < b.date ? -1 : 1));
    return { days, next };
  }
  /* Ideas de comida: sube lo que aún no se ha anotado hoy, baja lo comido hace poco. El motivo dice de dónde sale. */
  function rankIdeas(list, c) {
    const NAME = { p: 'proteína', v: 'verdura', f: 'fruta' };
    return list.map((x, i) => {
      const miss = c.any ? ['v', 'f', 'p'].filter(k => x.tags.includes(k) && !c.have.includes(k)) : [], fuel = c.gym && x.tags.includes('p') && x.tags.includes('h');
      const why = miss.length ? 'Hoy no has anotado ' + NAME[miss[0]] : fuel ? 'Hoy entrenas: lleva proteína y carbohidrato' : !x.tags ? 'Fácil de llevar' : 'Lleva ' + [...x.tags].map(k => NAME[k] || 'carbohidrato').join(', ').replace(/, ([^,]*)$/, ' y $1');
      return { ...x, why, score: miss.length * 2 + (fuel ? 2 : 0) - (c.recent.includes(x.name) ? 9 : 0), i: (i + c.seed) % list.length };
    }).sort((a, b) => b.score - a.score || a.i - b.i);
  }
  const oldestGroup = l => l.reduce((a, b) => b.last < a.last ? b : a);
  const momentAt = hour => hour < 4 || hour >= 19 ? 'noche' : hour < 13 ? 'mañana' : 'tarde';
  const remindable = (h, today) => !!h.reminder && !h.archivedAt && !(h.pauses || []).some(p => !p.to);
  // Un hábito puede tener varios avisos: { h: hora, d: días de la semana, n: semanas del mes (1.ª, 3.ª), m: días del mes, f: fecha suelta }.
  const DOWS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const avisosOf = h => h.avisos && h.avisos.length ? h.avisos : [{ h: h.reminder }];
  const rings = (a, d) => a.f ? a.f === d : (!a.m || a.m.includes(+d.slice(8))) && (!a.d || a.d.includes(D.dow(d))) && (!a.n || a.n.includes(Math.ceil(+d.slice(8) / 7)));
  const avisoRule = (h, a) => a.f ? '' : a.m ? 'FREQ=MONTHLY;BYMONTHDAY=' + a.m.join(',') : a.n ? 'FREQ=MONTHLY;BYDAY=' + a.n.flatMap(n => a.d.map(x => n + DOWS[x])).join(',') : a.d ? 'FREQ=WEEKLY;BYDAY=' + a.d.map(x => DOWS[x]).join(',') : rrule(currentConfig(h).freq);
  // Avisos de ese día que siguen haciendo falta. Los de «veces por semana» se callan al cumplir el cupo.
  const pending = (habits, idx, date) => habits.filter(h => remindable(h, date) && isScheduled(h, date) && !isDone(h, date, idx) && level(h, date, idx) !== 'rest').filter(h => { const p = periodProgress(h, idx, date, date); return !(p && p.done >= p.quota); })
    .flatMap(h => avisosOf(h).filter(a => rings(a, date)).map(a => ({ habit: h, at: a.h }))).sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : a.habit.order - b.habit.order);
  // Lo que faltaría cada día si no se marca nada más: lo lee la tarea que manda los avisos.
  const alerts = (habits, idx, today, days) => Object.fromEntries(Array.from({ length: days }, (_, i) => D.add(today, i)).map(d => [d, pending(habits, idx, d).map(({ habit: h, at }) => ({ h: at, n: /apost/i.test(h.name) ? 'tu hábito ' + h.icon : h.name }))]).filter(x => x[1].length));
  function firstReminder(h, today, a) { let d = maxK(today, h.startDate); for (let i = 0; i < 370 && !(isScheduled(h, d) && (!a || rings(a, d))); i++) d = D.add(d, 1); return d; }
  function ics(habits, today, link) {
    const esc = t => t.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, ' ');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ritmo//ES', 'CALSCALE:GREGORIAN'];
    habits.filter(h => remindable(h, today)).forEach(h => avisosOf(h).filter(a => !a.f || a.f >= today).forEach((a, i) => {
      const d = firstReminder(h, today, a), rr = avisoRule(h, a), ask = '¿Ya lo hiciste? Márcalo en Ritmo.' + (link ? ' ' + link : '');
      const t = d.replace(/-/g, '') + 'T' + a.h.replace(':', '') + '00';
      L.push('BEGIN:VEVENT', 'UID:' + h.id + (i ? '-' + i : '') + '@ritmo.local', 'DTSTAMP:' + today.replace(/-/g, '') + 'T000000Z', 'DTSTART:' + t, 'DURATION:PT10M', ...(rr ? ['RRULE:' + rr] : []), 'SUMMARY:' + esc(h.name), 'DESCRIPTION:' + esc(ask), ...(link ? ['URL:' + link] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'DESCRIPTION:' + esc(h.name), 'END:VALARM', 'END:VEVENT');
    }));
    return L.concat('END:VCALENDAR', '').join('\r\n');
  }

  root.Logic = { D, momentAt, gymWeek, rankIdeas, oldestGroup, isMoney, yearGoal, bodyRows, TYPES, FREQS, MAX_REST, STORES, DIAS, isQuota, isTotal, entryId, segments, configAt, currentConfig, withConfig, isActive, isScheduled, buildIndex, levelOf, level, isDone, units, compliance, streak, periodProgress, dayStats, weekdayStats, restsUsed, total, validateHabit, goalProgress, goalDiagnosis, itemVolume, workoutVolume, e1rm, exerciseHistory, exerciseWeeks, recordFields, records, suggest, xpTotal, levelInfo, badges, insights, moodLinks, validateBackup, mergeOps, waterOps, csv, ics, rrule, pending, alerts, avisosOf, avisoRule, remindable, firstReminder, pct };
})(globalThis);
