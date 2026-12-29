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

  test('total semanal: suma, semana en curso y prorrateo', () => {
    const h = H({ kind: 'weekTotal' }, '2026-12-07', { min: null, target: 70, ideal: null }), i = E({ '2026-12-07': 30, '2026-12-12': 40, '2026-12-15': 69, '2026-12-21': 10 }, h);
    eq(L.units(h, i, T).map(u => [u.state, u.count]), [['done', 70], ['missed', 69], ['pending', 10]]);
    eq(L.periodProgress(h, i, T, T), { done: 10, quota: 70, unit: 'week', sum: true }); eq(L.streak(h, i, T), { current: 0, best: 1, unit: 'week' }); eq(L.compliance([h], i, '2026-12-07', T, T).expected, 2);
    const d = H({ kind: 'weekTotal' }, '2026-12-19', { target: 70 }); eq(L.units(d, E({ '2026-12-20': 20 }, d), T)[0].state, 'done'); eq(L.validateHabit(h), []); eq(L.validateHabit({ ...h, type: 'check' }).length, 1);
  });
  test('total mensual: suma, mes en curso y prorrateo', () => {
    const h = H({ kind: 'monthTotal' }, '2026-10-01', { min: null, target: 5000, ideal: null }), i = E({ '2026-10-03': 2500, '2026-10-30': 2500, '2026-11-30': 4999, '2026-12-01': 100 }, h);
    eq(L.units(h, i, T).map(u => [u.unit, u.state, u.count]), [['month', 'done', 5000], ['month', 'missed', 4999], ['month', 'pending', 100]]);
    eq(L.periodProgress(h, i, T, T), { done: 100, quota: 5000, unit: 'month', sum: true }); eq(L.validateHabit(h), []); eq(L.validateHabit({ ...h, type: 'check' }).length, 1);
    const d = H({ kind: 'monthTotal' }, '2026-11-16', { target: 3000 }); eq(L.units(d, E({ '2026-11-20': 1500 }, d), T)[0].state, 'done');
  });
  test('cada dos semanas: cualquier día de la quincena vale', () => {
    const h = H({ kind: 'biweekly', times: 1 }, '2026-11-09', { target: 1 }), i = E({ '2026-11-22': 1, '2026-12-10': 1 }, h);
    eq(L.units(h, i, '2026-12-20').map(u => u.state), ['done', 'missed', 'done']); eq(L.units(h, i, '2026-12-23').map(u => u.state), ['done', 'missed', 'done', 'pending']);
    eq(L.streak(h, i, '2026-12-20'), { current: 1, best: 1, unit: 'biweek' }); eq(L.periodProgress(h, i, '2026-12-18', '2026-12-20'), { done: 1, quota: 1, unit: 'biweek' }); eq(L.validateHabit(h), []);
  });
  test('progreso por semanas: mejor serie y cambio', () => {
    const w = (date, ...sets) => ({ id: date, date, status: 'done', items: [{ exerciseId: 'x', sets: sets.map(([weight, reps]) => ({ weight, reps, done: true })) }] });
    const r = L.exerciseWeeks({ id: 'x', kind: 'strength' }, [w('2026-12-01', [60, 8], [60, 10]), w('2026-12-03', [50, 12]), w('2026-12-08', [62.5, 6]), w('2026-12-22', [62.5, 8]), w('2026-12-29', [62.5, 8])]);
    eq(r.map(x => [x.week, x.sets, x.best.weight, x.best.reps]), [['2026-11-30', 3, 60, 10], ['2026-12-07', 1, 62.5, 6], ['2026-12-21', 1, 62.5, 8], ['2026-12-28', 1, 62.5, 8]]);
    eq(r.map(x => x.change), [null, { field: 'weight', by: 2.5 }, { field: 'reps', by: 2 }, { field: 'weight', by: 0 }]);
  });
  test('calendario: hábitos que aún no empiezan y repetición', () => {
    const h = { ...H(daily, '2027-01-03'), reminder: '07:30' }, t = L.ics([h, { ...H({ kind: 'biweekly', times: 1 }, '2027-01-03'), id: 'g', reminder: '10:00' }, { ...H({ kind: 'monthTotal' }, T), id: 'm', reminder: '09:00' }, { ...h, id: 'z', archivedAt: T }], T, 'https://x.y');
    eq([t.includes('DTSTART:20270103T073000'), t.includes('RRULE:FREQ=WEEKLY;INTERVAL=2'), t.includes('RRULE:FREQ=MONTHLY'), t.split('BEGIN:VEVENT').length, t.includes('URL:https://x.y')], [true, true, true, 4, true]);
  });
  test('nota: límite de la escala y nota mínima', () => {
    const h = { ...H(daily, T, { target: 3 }, 'rating'), scale: 5 }; eq(L.validateHabit(h), []); eq([2, 3, 5].map(v => L.isDone(h, T, E({ [T]: v }, h))), [false, true, true]);
    eq(L.validateHabit({ ...h, scale: 7 }).length, 1); eq(L.validateHabit({ ...H(daily, T, { target: 6 }, 'rating'), scale: 5 }).length, 1);
  });
  test('una copia antigua, sin planes, sigue valiendo', () => { eq(L.validateBackup({ app: 'ritmo', version: 1, data: { habits: [H(daily, T)] } }).plans, []); throws(() => L.validateBackup({ app: 'ritmo', version: 1, data: { plans: [{ id: 'x' }] } })); });

  test('ejercicios: se encuentran en español o en inglés', () => { eq([findCat('BENCH press').name, findCat('jalon al pecho').name, findCat('nada')], ['Press de banca', 'Jalón al pecho', undefined]); eq(new Set(CATALOGO.map(c => fromCatalog(c).id)).size, CATALOGO.length); });
  test('momento del día según la hora', () => eq([2, 4, 12, 13, 18, 19, 23].map(Logic.momentAt), ['noche', 'mañana', 'mañana', 'tarde', 'tarde', 'noche', 'noche']));
  test('dinero: meta del año según el plan', () => { const m = (kind, start, target, x) => L.yearGoal({ ...H({ kind, ...x }, start, { min: null, target, ideal: null }), unit: 'pesos' }, '2027'); eq([m('monthTotal', '2027-01-03', 5000), m('weekTotal', '2027-01-03', 500), m('monthTotal', '2026-05-01', 1000), m('monthTotal', '2027-11-10', 1000), m('monthTotal', '2028-01-01', 1000), m('daily', '2027-12-30', 10)], [60000, 26000, 12000, 2000, 0, 20]); });
  test('dinero: reconoce la moneda y respeta la meta elegida', () => { eq(['pesos', '$', 'MXN', 'páginas', 'L', ''].map(unit => L.isMoney({ type: 'number', unit })), [true, true, true, false, false, false]); eq(L.yearGoal({ ...H(daily, '2027-01-01'), yearGoal: 7 }, '2027'), 7); });
  test('medidas: ordenadas y sin huecos', () => eq(L.bodyRows([{ date: '2027-02-02', body: { weight: 79.5 } }, { date: '2027-01-03', body: { weight: 80 } }, { date: '2027-01-10', body: { waist: 90 } }, { date: '2027-01-11' }], 'weight'), [{ date: '2027-01-03', value: 80 }, { date: '2027-02-02', value: 79.5 }]));
  test('semana de gimnasio: hecho, hoy, lo que viene y lo que quedó', () => { const d = (date, plan, done) => ({ date, plan, done }); const w = L.gymWeek([d('2026-12-21', ['pecho', 'triceps'], ['pecho']), d('2026-12-22', ['espalda'], []), d('2026-12-23', ['cuadriceps'], []), d('2026-12-24', ['hombros', 'pecho'], [])], '2026-12-23'); eq(w.next.map(x => [x.date.slice(8), x.left]), [['23', ['cuadriceps']], ['24', ['hombros', 'pecho']], ['21', ['triceps']], ['22', ['espalda']]]); });
  test('avisos: solo lo que sigue sin marcar', () => {
    const b = { type: 'check', step: 1, items: [], archivedAt: null, pauses: [], order: 0, icon: 'x', startDate: '2027-01-03' }, k = f => [{ from: '2027-01-03', freq: f, goals: { min: null, target: 1, ideal: null } }];
    const hs = [{ ...b, id: 'm', name: 'Meditar', reminder: '09:00', config: k({ kind: 'daily' }) }, { ...b, id: 'n', name: 'Leer', reminder: '', config: k({ kind: 'daily' }) }, { ...b, id: 's', name: 'Sauna', reminder: '09:00', config: k({ kind: 'perWeek', times: 1 }) }, { ...b, id: 'a', name: 'No apostar', reminder: '21:00', config: k({ kind: 'daily' }) }];
    const e = (h, d) => ({ id: h + '|' + d, habitId: h, date: d, value: 1 }), n = es => { const a = L.alerts(hs, L.buildIndex(es, [], hs), "2027-01-02", 5); return Object.keys(a).map(d => d.slice(8) + ':' + a[d].map(x => x.n).join(',')); };
    eq(n([]), ['03:Meditar,Sauna,tu hábito x', '04:Meditar,Sauna,tu hábito x', '05:Meditar,Sauna,tu hábito x', '06:Meditar,Sauna,tu hábito x']);
    eq(n([e('m', '2027-01-04'), e('s', '2027-01-04')])[1], '04:tu hábito x'); eq(n([e('s', '2027-01-04')])[2], '05:Meditar,tu hábito x');
  });
  test('avisos por día, mes y semana del mes', () => {
    const b = { type: 'check', step: 1, items: [], archivedAt: null, pauses: [], order: 0, icon: 'x', startDate: '2027-01-03' }, k = (f, t = 1) => [{ from: '2027-01-03', freq: f, goals: { min: null, target: t, ideal: null } }];
    const gym = { ...b, id: 'g', name: 'Gym', reminder: '06:00', avisos: [{ h: '06:00', d: [0, 2] }, { h: '08:00', d: [1, 3] }], config: k({ kind: 'perWeek', times: 4 }) }, inv = { ...b, id: 'i', type: 'number', name: 'Invertir', reminder: '10:00', avisos: [{ h: '10:00', m: [1] }, { h: '10:00', f: '2027-01-03' }], config: k({ kind: 'monthTotal' }, 5000) }, reg = { ...b, id: 'r', name: 'Regalo', reminder: '10:00', avisos: [{ h: '10:00', d: [0], n: [1, 3] }], config: k({ kind: 'biweekly', times: 1 }) };
    const run = (h, es = [], n = 40) => Object.entries(L.alerts([h], L.buildIndex(es, [], [h]), '2026-12-29', n)).map(([d, l]) => d.slice(5) + ' ' + l.map(x => x.h).join('+'));
    eq(run(gym).slice(0, 5), ['01-04 06:00', '01-05 08:00', '01-06 06:00', '01-07 08:00', '01-11 06:00']); eq(run(inv), ['01-03 10:00', '02-01 10:00']); eq(run(reg), ['01-04 10:00', '01-18 10:00', '02-01 10:00']);
    eq(run(inv, [{ id: 'i|2027-02-01', habitId: 'i', date: '2027-02-01', value: 5000 }]), ['01-03 10:00']);
    const t = L.ics([gym, inv, reg], '2026-12-29'); ['BYDAY=MO,WE', 'BYDAY=TU,TH', 'BYMONTHDAY=1', 'BYDAY=1MO,3MO', 'DTSTART:20270103T100000', 'DTSTART:20270105T080000'].forEach(x => { if (!t.includes(x)) throw new Error(x); }); eq(t.split('BEGIN:VEVENT').length - 1, 5);
  });
  test('ideas de comida: primero lo que falta, al final lo reciente', () => { const l = [{ name: 'a', tags: 'p' }, { name: 'b', tags: 'pvh' }, { name: 'c', tags: 'f' }], r = c => L.rankIdeas(l, { have: '', any: false, gym: false, recent: [], seed: 0, ...c });
    eq(r({ any: true, have: 'p' }).map(x => x.name), ['b', 'c', 'a']); eq(r({ any: true, have: 'p' })[0].why, 'Hoy no has anotado verdura'); eq(r({ gym: true })[0].name, 'b'); eq(r({ recent: ['a'] }).map(x => x.name), ['b', 'c', 'a']); eq(r({})[1].why, 'Lleva proteína, verdura y carbohidrato'); });
  test('qué entrenar: lo que lleva más tiempo sin hacerse', () => eq([L.oldestGroup([{ groups: 1, last: '2026-12-02' }, { groups: 2, last: '' }]).groups, L.oldestGroup([{ groups: 1, last: '' }, { groups: 2, last: '' }]).groups, L.oldestGroup([{ groups: 1, last: '2026-12-02' }, { groups: 2, last: '2026-12-01' }]).groups], [2, 1, 2]));
  test('ideas: los ejercicios recomendados existen en el catálogo', () => eq(Object.entries(BASE).flatMap(([g, l]) => l.filter(n => !findCat(n) || findCat(n).group !== g)), []));
  test('fotos: cada ejercicio recomendado y cada músculo tiene la suya', () => eq([...Object.values(BASE).flat(), ...Object.values(PORTADA)].filter(n => !CON_FOTO.has(slugFoto(n))), []));
  test('fotos: cada foto de comida es de un plato que existe', () => eq([Object.keys(COMIDA_FOTO).filter(n => !PLATOS.some(p => p.name === n)), PLATOS.filter((p, i) => PLATOS.findIndex(q => q.name === p.name) !== i || !/^[dces]+$/.test(p.meals) || /[^pvfh]/.test(p.tags) || !p.how || p.no.some(k => !EVITAR.some(e => e[0] === k)))], [[], []]));
  test('Agua: de 8 vasos a 2,5 litros sin cambiar el nivel de ningún día', () => {
    const h = { id: 'a', name: 'Beber agua', type: 'counter', unit: 'vasos', step: 1, config: [{ from: '2026-01-01', freq: { kind: 'daily' }, goals: { min: 5, target: 8, ideal: null } }] };
    const entries = [1, 4, 5, 7, 8, 10].map(v => ({ id: 'a|' + v, habitId: 'a', date: '2026-01-02', value: v })), ops = Logic.waterOps({ habits: [h, { ...h, id: 'b', config: [{ ...h.config[0], goals: { min: null, target: 6, ideal: null } }] }], entries }, 9);
    const n = ops[0][2]; eq([ops.length, n.unit, n.config[0].goals.target, ops[5][2].value], [7, 'L', 2.5, 2.5]);
    eq(ops.slice(1).map(o => Logic.levelOf(n, '2026-01-02', o[2])), entries.map(x => Logic.levelOf(h, '2026-01-02', x)));
    eq(Logic.waterOps({ habits: [n], entries }, 9), []);
  });

  globalThis.testReport = out.join('\n') + '\n\n' + (out.length - fail) + ' de ' + out.length + ' pruebas correctas';
  globalThis.testFailed = fail;
})();
