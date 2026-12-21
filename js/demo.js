/* Listas iniciales, plantillas y datos de demostración (en una base de datos aparte). */
const CATEGORIES = [['salud', 'Salud', 3], ['ejercicio', 'Ejercicio', 2], ['espiritualidad', 'Espiritualidad', 7], ['estudio', 'Estudio', 1], ['descanso', 'Descanso', 5], ['nutricion', 'Nutrición', 6], ['crecimiento', 'Crecimiento personal', 4]]
  .map(([id, name, color]) => ({ id, name, color }));
const EXERCISES = [['Sentadilla', 'strength', 6, 10, 2.5], ['Press de banca', 'strength', 6, 10, 2.5], ['Peso muerto', 'strength', 5, 8, 5], ['Remo con barra', 'strength', 8, 12, 2.5], ['Press militar', 'strength', 6, 10, 1.25], ['Dominadas', 'strength', 5, 12, 1.25], ['Curl de bíceps', 'strength', 8, 12, 1], ['Plancha', 'time'], ['Carrera', 'cardio']]
  .map(([name, kind, repMin, repMax, increment], i) => ({ id: 'ex-' + i, name, kind, repMin: repMin || null, repMax: repMax || null, increment: increment || null }));
const DAILY = { kind: 'daily' };
const TEMPLATES = [
  { icon: '📖', name: 'Leer', type: 'number', unit: 'páginas', step: 5, categoryId: 'estudio', moment: 'noche', freq: DAILY, goals: { min: 2, target: 10, ideal: 20 } },
  { icon: '🏋️', name: 'Ir al gimnasio', type: 'workout', unit: '', step: 1, categoryId: 'ejercicio', moment: 'tarde', freq: { kind: 'perWeek', times: 3 }, goals: { min: null, target: 1, ideal: null } },
  { icon: '🧘', name: 'Meditar', type: 'duration', unit: 'min', step: 5, categoryId: 'crecimiento', moment: 'mañana', freq: DAILY, goals: { min: 3, target: 10, ideal: null } },
  { icon: '🙏', name: 'Rezar', type: 'check', unit: '', step: 1, categoryId: 'espiritualidad', moment: 'noche', freq: DAILY, goals: { min: null, target: 1, ideal: null } },
  { icon: '💊', name: 'Tomar vitaminas', type: 'check', unit: '', step: 1, categoryId: 'salud', moment: 'mañana', freq: DAILY, goals: { min: null, target: 1, ideal: null } },
  { icon: '🌿', name: 'Grounding', type: 'duration', unit: 'min', step: 5, categoryId: 'salud', moment: 'mañana', freq: { kind: 'perWeek', times: 3 }, goals: { min: 5, target: 15, ideal: null } },
  { icon: '💧', name: 'Beber agua', type: 'counter', unit: 'vasos', step: 1, categoryId: 'nutricion', moment: '', freq: DAILY, goals: { min: 5, target: 8, ideal: null } },
  { icon: '😴', name: 'Dormir', type: 'number', unit: 'horas', step: 0.5, categoryId: 'descanso', moment: 'mañana', freq: DAILY, goals: { min: 6.5, target: 7.5, ideal: null } },
  { icon: '🚶', name: 'Caminar', type: 'number', unit: 'pasos', step: 1000, categoryId: 'ejercicio', moment: '', freq: DAILY, goals: { min: 4000, target: 8000, ideal: 10000 } },
  { icon: '💻', name: 'Mi proyecto', type: 'duration', unit: 'min', step: 15, categoryId: 'estudio', moment: 'tarde', freq: { kind: 'weekdays', days: [0, 1, 2, 3, 4] }, goals: { min: 15, target: 45, ideal: 90 } }
];
function habitFromTemplate(t, id, date, order) {
  const { freq, goals, ...rest } = t;
  return { id, ...rest, items: [], reminder: '', startDate: date, archivedAt: null, pauses: [], order, config: [{ from: date, freq: { ...freq }, goals: { ...goals } }] };
}
function demoData(today) {
  const D = Logic.D; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const start = D.add(today, -130), days = D.range(start, D.add(today, -1));
  const habits = TEMPLATES.filter(t => t.name !== 'Grounding').map((t, i) => habitFromTemplate(t, 'demo-' + i, start, i));
  const by = n => habits.find(h => h.name === n), entries = [], journal = [], workouts = [];
  const add = (h, date, value) => entries.push({ id: Logic.entryId(h.id, date), habitId: h.id, date, value, updatedAt: 0 });
  const base = { 'Leer': .82, 'Meditar': .4, 'Rezar': .9, 'Tomar vitaminas': .85, 'Beber agua': .7, 'Dormir': .72, 'Caminar': .75, 'Mi proyecto': .68 };
  days.forEach((d, n) => {
    let good = 0;
    habits.forEach(h => {
      if (h.type === 'workout' || !Logic.isScheduled(h, d)) return;
      let p = base[h.name] + (n / days.length - .5) * .12; if (h.name === 'Mi proyecto' && D.dow(d) === 4) p = .2;
      const g = h.config[0].goals, hit = rnd() < p, r = rnd();
      let v = h.type === 'check' ? (hit ? 1 : 0) : hit ? (r < .25 && g.min ? g.min : r > .75 && g.ideal ? g.ideal : g.target) : r < .3 ? (g.min || 1) * .5 : 0;
      if (h.unit === 'horas') v = hit ? 7.5 + Math.round(r * 2) / 2 : 5.5; else v = Math.round(v);
      if (v) add(h, d, v); if (hit && h.name === 'Dormir') good = 1;
    });
    if (rnd() < .8) journal.push({ id: d, date: d, mood: Math.min(5, Math.max(1, Math.round(2.7 + good * .9 + rnd()))), energy: Math.min(5, Math.max(1, Math.round(2.5 + good + rnd()))), text: '' });
    if ([0, 2, 4].includes(D.dow(d)) && rnd() < .85) {
      const k = Math.floor(n / 14), A = D.dow(d) !== 2, set = (w, r) => ({ weight: w, reps: r, rpe: 8, done: true }), reps = 6 + Math.floor((n % 14) / 4);
      const ex = A ? [['ex-0', 60 + k * 2.5], ['ex-1', 45 + k * 2.5]] : [['ex-2', 70 + k * 5], ['ex-3', 40 + k * 2.5]];
      workouts.push({ id: 'demo-w' + n, date: d, name: A ? 'Día A' : 'Día B', routineId: A ? 'demo-ra' : 'demo-rb', status: 'done', startedAt: 0, minutes: 45 + Math.round(rnd() * 20), energy: 3, note: '', items: ex.map(([exerciseId, w]) => ({ exerciseId, pain: false, note: '', sets: [set(w, reps + 1), set(w, reps), set(w, reps)] })) });
    }
  });
  const ri = l => l.map(exerciseId => ({ exerciseId, sets: 3 }));
  return {
    habits, entries, journal, workouts, categories: CATEGORIES, exercises: EXERCISES,
    routines: [{ id: 'demo-ra', name: 'Día A', days: [0, 4], rest: 120, items: ri(['ex-0', 'ex-1']) }, { id: 'demo-rb', name: 'Día B', days: [2], rest: 120, items: ri(['ex-2', 'ex-3']) }],
    goals: [
      { id: 'demo-g1', title: 'Leer 1.500 páginas', why: 'Recuperar el gusto por la lectura', horizon: 'quarter', startDate: start, dueDate: D.add(today, 30), priority: 2, difficulty: 2, status: 'active', mode: 'habit', sumHabitId: by('Leer').id, target: 1500, habitIds: [by('Leer').id], milestones: [] },
      { id: 'demo-g2', title: 'Lanzar la primera versión del proyecto', why: '', horizon: 'quarter', startDate: D.add(today, -60), dueDate: D.add(today, 30), priority: 3, difficulty: 3, status: 'active', mode: 'milestones', habitIds: [by('Mi proyecto').id], milestones: ['Definir el alcance', 'Prototipo', 'Probar con 3 personas', 'Publicar'].map((title, i) => ({ id: 'm' + i, title, done: i < 1 })) }],
    reviews: [], rewards: [{ id: 'demo-r', title: 'Un libro nuevo', cost: 500, claimed: [] }], challenges: [], decisions: [], settings: [{ id: 'main', theme: 'auto', gamify: true, dayEndsAt: 0 }]
  };
}
