/* Se ejecuta con tests/probar.sh (Mac) o abriendo tests/index.html en el navegador. */
(function () {
  const L = Logic, D = L.D, T = '2026-12-21'; // lunes
  const out = []; let fail = 0;
  const test = (name, fn) => { try { fn(); out.push('ok    ' + name); } catch (e) { fail++; out.push('FALLO ' + name + ' → ' + e.message); } };
  const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error('esperaba ' + JSON.stringify(b) + ', obtuve ' + JSON.stringify(a)); };
  const throws = fn => { let t = false; try { fn(); } catch (e) { t = true; } if (!t) throw new Error('debía fallar'); };
  const H = (freq, start, goals, type) => ({ id: 'h', name: 'Leer', type: type || 'number', unit: 'páginas', startDate: start, config: [{ from: start, freq, goals: goals || { min: 3, target: 10, ideal: 20 } }] });
  const E = (o, h) => L.buildIndex(Object.entries(o).map(([date, v]) => ({ id: 'h|' + date, habitId: 'h', date, ...(v === 'R' ? { rest: true } : { value: v }) })), [], [h]);
  const daily = { kind: 'daily' };

  test('fechas: cambio de hora, bisiestos y fin de mes', () => {
    eq(D.add('2026-03-28', 2), '2026-03-30'); eq(D.add('2028-02-28', 1), '2028-02-29'); eq(D.monthEnd('2026-02-10'), '2026-02-28');
    eq(D.addMonths('2026-12-15', 1), '2027-01-01'); eq(D.dow(T), 0); eq(D.isKey('2026-02-30'), false);
  });
  test('el día puede terminar de madrugada', () => { const n = new Date(2026, 11, 21, 1, 30); eq(D.today(3, n), '2026-12-20'); eq(D.today(0, n), T); });
  test('niveles mínimo / meta / ideal', () => { const h = H(daily, '2026-12-01'); eq([0, 1, 3, 10, 20].map(v => L.levelOf(h, T, { value: v })), ['none', 'partial', 'min', 'target', 'ideal']); });
  test('racha: hoy pendiente no la rompe', () => { const h = H(daily, '2026-12-18'); eq(L.streak(h, E({ '2026-12-18': 10, '2026-12-19': 3, '2026-12-20': 10 }, h), T), { current: 3, best: 3, unit: 'day' }); });
  test('racha: el descanso no suma ni rompe; el fallo sí', () => {
    const h = H(daily, '2026-12-16'); eq(L.streak(h, E({ '2026-12-16': 10, '2026-12-17': 10, '2026-12-18': 'R', '2026-12-19': 10 }, h), T), { current: 0, best: 3, unit: 'day' });
  });
  test('días concretos: los no programados no cuentan', () => {
    const h = H({ kind: 'weekdays', days: [0, 2] }, '2026-12-07'), i = E({ '2026-12-07': 10, '2026-12-09': 10, '2026-12-14': 10 }, h);
    eq(L.compliance([h], i, '2026-12-07', T, T), { expected: 4, done: 3, rate: 0.75 });
  });
  test('intervalo cada 3 días', () => { const h = H({ kind: 'interval', every: 3, anchor: '2026-12-01' }, '2026-12-01'); eq(['2026-12-01', '2026-12-02', '2026-12-04'].map(d => L.isScheduled(h, d)), [true, false, true]); });
  test('3 veces por semana: semana completa, fallida y en curso', () => {
    const h = H({ kind: 'perWeek', times: 3 }, '2026-12-07');
    const i = E({ '2026-12-07': 10, '2026-12-08': 10, '2026-12-09': 10, '2026-12-10': 10, '2026-12-14': 10, '2026-12-21': 10 }, h);
    eq(L.units(h, i, T).map(u => [u.state, u.expected, u.done]), [['done', 3, 3], ['missed', 3, 1], ['pending', 1, 1]]);
    eq(L.streak(h, i, T), { current: 0, best: 1, unit: 'week' });
  });
  test('cuota semanal prorrateada al empezar en domingo', () => { const h = H({ kind: 'perWeek', times: 3 }, '2026-12-20'); eq(L.units(h, E({}, h), T)[0].state, 'neutral'); });
  test('cuota mensual', () => { const h = H({ kind: 'perMonth', times: 2 }, '2026-11-01'); eq(L.streak(h, E({ '2026-11-03': 10, '2026-11-20': 10, '2026-12-01': 10, '2026-12-02': 10 }, h), T), { current: 2, best: 2, unit: 'month' }); });
  test('cambiar la meta no reescribe el pasado', () => {
    let h = H(daily, '2026-12-19', { target: 10 }); h = L.withConfig(h, T, daily, { target: 50 });
    eq(L.isDone(h, '2026-12-19', E({ '2026-12-19': 10 }, h)), true); eq(L.isDone(h, T, E({ [T]: 10 }, h)), false);
    eq(L.withConfig(h, T, daily, { target: 60 }).config.length, 2);
  });
  test('la pausa no genera fallos', () => { const h = H(daily, '2026-12-15'); h.pauses = [{ from: '2026-12-16', to: '2026-12-20' }]; const i = E({ '2026-12-15': 10, '2026-12-20': 10 }, h); eq(L.streak(h, i, T).current, 2); eq(L.compliance([h], i, '2026-12-15', T, T).rate, 1); });
  test('un registro por hábito y día', () => { const h = H(daily, T); eq(L.buildIndex([{ habitId: 'h', date: T, value: 1 }, { habitId: 'h', date: T, value: 5 }], [], [h]).size, 1); });
  test('el entrenamiento terminado cumple el hábito; el activo no', () => {
    const h = H(daily, '2026-12-20', { target: 1 }, 'workout'), w = [{ id: 'a', date: T, status: 'done', items: [] }, { id: 'b', date: '2026-12-20', status: 'active', items: [] }], i = L.buildIndex([], w, [h]);
    eq([L.isDone(h, T, i), L.isDone(h, '2026-12-20', i)], [true, false]);
  });
  test('validación de hábitos', () => { const h = H(daily, T, { min: 20, target: 10, ideal: 5 }); h.name = ' '; eq(L.validateHabit(h).length, 3); eq(L.validateHabit(H(daily, T)), []); });
  test('progreso de objetivos: hitos, número descendente y suma', () => {
    const h = H(daily, '2026-12-01'), i = E({ '2026-12-02': 30, '2026-12-03': 20 }, h), b = { startDate: '2026-12-01', dueDate: '2026-12-31', habitIds: [], milestones: [] };
    eq(L.goalProgress({ ...b, mode: 'milestones', milestones: [{ done: true }, {}] }, i, [h], T), 0.5);
    eq(L.goalProgress({ ...b, mode: 'metric', initial: 80, current: 77, target: 74 }, i, [h], T), 0.5);
    eq(L.goalProgress({ ...b, mode: 'habit', sumHabitId: 'h', target: 100 }, i, [h], T), 0.5);
  });
  const ex = { id: 'x', name: 'Press', kind: 'strength', repMin: 8, repMax: 12, increment: 2.5 };
  const W = (date, sets, pain) => ({ id: date, date, status: 'done', items: [{ exerciseId: 'x', pain, sets: sets.map(([weight, reps, rpe]) => ({ weight, reps, rpe, done: true })) }] });
  test('volumen ignora series sin completar', () => { const w = W(T, [[50, 10], [50, 8]]); w.items[0].sets.push({ weight: 100, reps: 10, done: false }); eq(L.workoutVolume(w), 900); });
  test('progresión: sube, suma repeticiones, frena', () => {
    const s = (...a) => { const r = L.suggest(ex, a, T); return [r.kind, r.weight]; };
    eq(s(W('2026-12-18', [[50, 12, 8], [50, 12, 8]])), ['up', 52.5]);
    eq(s(W('2026-12-18', [[50, 12], [50, 9]])), ['reps', 50]);
    eq(s(W('2026-12-18', [[10, 12], [10, 12]])), ['reps', 10]);
    eq(s(W('2026-12-18', [[50, 12, 10]])), ['hold', 50]);
    eq(s(W('2026-12-18', [[50, 12]], true)), ['stop', undefined]);
    eq(s(W('2026-11-01', [[50, 12]])), ['hold', 45]);
  });
  test('récords con su fecha', () => eq(L.records(ex, [W('2026-12-01', [[60, 5]]), W('2026-12-08', [[50, 12]])]).weight, { value: 60, date: '2026-12-01' }));
  test('niveles de experiencia', () => { eq(L.levelInfo(0).level, 1); eq(L.levelInfo(99).level, 1); eq(L.levelInfo(100).level, 2); eq(L.levelInfo(300).level, 3); });
  const S = (habits, o) => ({ habits, journal: [], goals: [], workouts: [], reviews: [], decisions: [], ...o });
  test('sugerencia al fallar mucho, y se calla si la rechazas', () => {
    const h = H(daily, '2026-11-20'), i = E({ '2026-12-10': 10 }, h), r = L.insights(S([h]), i, T);
    eq([r[0].id, r[0].change], ['easy|h', { min: 2 }]);
    eq(L.insights(S([h], { decisions: [{ id: 'easy|h', date: T }] }), i, T).length, 0);
  });
  test('sin datos suficientes no hay sugerencias', () => { const h = H(daily, '2026-12-15'); eq(L.insights(S([h]), E({}, h), T), []); });
  test('ánimo: exige muestra mínima', () => {
    const h = H(daily, '2026-11-01'), days = D.range('2026-11-21', '2026-12-20'), i = E(Object.fromEntries(days.filter((_, n) => n % 2).map(d => [d, 10])), h);
    const j = days.map((date, n) => ({ id: date, date, mood: n % 2 ? 4 + (n % 3 ? 0 : 1) : 2 }));
    eq(L.moodLinks(S([h], { journal: j }), i, T).length, 1); eq(L.moodLinks(S([h], { journal: j.slice(0, 12) }), i, T).length, 0);
  });
  test('copia: acepta válida, rechaza dañada, elimina huérfanos', () => {
    const d = { app: 'ritmo', version: 1, data: { habits: [H(daily, T)], entries: [{ id: 'h|' + T, habitId: 'h', date: T, value: 1 }, { id: 'z|' + T, habitId: 'z', date: T }] } };
    eq(L.validateBackup(d).entries.length, 1); throws(() => L.validateBackup({ hola: 1 })); throws(() => L.validateBackup({ app: 'ritmo', version: 1, data: { entries: {} } }));
    throws(() => L.validateBackup({ app: 'ritmo', version: 1, data: { habits: [{ id: 'q', name: 'x' }] } }));
  });
  const apply = (a, ops) => { const o = Object.fromEntries(L.STORES.map(s => [s, new Map((a[s] || []).map(r => [r.id, r]))])); ops.forEach(([s, x, v]) => x === 'del' ? o[s].delete(v) : o[s].set(v.id, v)); return Object.fromEntries(L.STORES.map(s => [s, [...o[s].values()].sort((p, q) => p.id < q.id ? -1 : 1)])); };
  test('fusión: gana lo reciente, lo borrado no resucita y ambos lados convergen', () => {
    const A = { goals: [{ id: '1', t: 'viejo', updatedAt: 1 }, { id: '3', updatedAt: 1 }], deleted: [{ id: 'goals|2', at: 5 }, { id: 'goals|4', at: 5 }] };
    const B = { goals: [{ id: '1', t: 'nuevo', updatedAt: 2 }, { id: '2', updatedAt: 3 }, { id: '4', updatedAt: 9 }, { id: '5' }], deleted: [] };
    const x = apply(A, L.mergeOps(A, B)), y = apply(B, L.mergeOps(B, A)); eq(x, y); eq(x.goals.map(g => g.id), ['1', '3', '4', '5']); eq(x.goals[0].t, 'nuevo');
    eq(L.mergeOps(x, y).length, 0); eq(L.mergeOps(x, A).length, 0);
  });
  test('CSV neutraliza fórmulas', () => { const h = H(daily, T); if (!L.csv(S([h], { entries: [{ habitId: 'h', date: T, value: 1, note: '=1+1' }] })).includes("'=1+1")) throw new Error('fórmula sin neutralizar'); });
  test('calendario .ics', () => { const h = H({ kind: 'weekdays', days: [1, 3] }, '2026-12-01'); h.reminder = '21:30'; const t = L.ics([h], T); if (!t.includes('BYDAY=TU,TH') || !t.includes('DTSTART:20261222T213000')) throw new Error(t); });

  globalThis.testReport = out.join('\n') + '\n\n' + (out.length - fail) + ' de ' + out.length + ' pruebas correctas';
  globalThis.testFailed = fail;
})();
