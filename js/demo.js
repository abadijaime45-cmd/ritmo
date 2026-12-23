/* Listas iniciales, plantillas y datos de demostración (en una base de datos aparte). */
const CATEGORIES = [['salud', 'Salud', 3], ['ejercicio', 'Ejercicio', 2], ['espiritualidad', 'Espiritualidad', 7], ['estudio', 'Estudio', 1], ['descanso', 'Descanso', 5], ['nutricion', 'Nutrición', 6], ['crecimiento', 'Crecimiento personal', 4]]
  .map(([id, name, color]) => ({ id, name, color }));
const EXERCISES = [['Sentadilla', 'strength', 6, 10, 2.5], ['Press de banca', 'strength', 6, 10, 2.5], ['Peso muerto', 'strength', 5, 8, 5], ['Remo con barra', 'strength', 8, 12, 2.5], ['Press militar', 'strength', 6, 10, 1.25], ['Dominadas', 'strength', 5, 12, 1.25], ['Curl de bíceps', 'strength', 8, 12, 1], ['Plancha', 'time'], ['Carrera', 'cardio']]
  .map(([name, kind, repMin, repMax, increment], i) => ({ id: 'ex-' + i, name, kind, repMin: repMin || null, repMax: repMax || null, increment: increment || null }));
// Nombres que se ofrecen al escribir un ejercicio; solo se guardan los que se usan.
const MAS_EJERCICIOS = { strength: ['Aperturas con mancuernas', 'Abdominales', 'Curl femoral', 'Elevación de gemelos', 'Elevaciones laterales', 'Extensión de cuádriceps', 'Extensión de tríceps en polea', 'Face pull', 'Flexiones', 'Fondos', 'Hip thrust', 'Jalón al pecho', 'Peso muerto rumano', 'Prensa de piernas', 'Press inclinado con mancuernas', 'Press de hombros con mancuernas', 'Remo con mancuerna', 'Remo en polea', 'Sentadilla búlgara', 'Sentadilla goblet', 'Zancadas'], time: ['Plancha lateral', 'Sentadilla isométrica'], cardio: ['Bicicleta', 'Caminar en cinta', 'Elíptica', 'Máquina de remo', 'Natación', 'Saltar la cuerda'] };
const DAILY = { kind: 'daily' }, WEEK = times => ({ kind: 'perWeek', times }), TOTAL = { kind: 'weekTotal' }, MONTH = { kind: 'monthTotal' }, TWO = { kind: 'biweekly', times: 1 };
// Catálogo de hábitos: [icono, nombre, tipo, unidad, salto, categoría, momento, frecuencia, mínimo, meta, ideal, popular]
const TEMPLATES = [
  ['📖', 'Leer', 'number', 'páginas', 5, 'estudio', 'noche', DAILY, 2, 10, 20, 1],
  ['🏋️', 'Ir al gimnasio', 'workout', '', 1, 'ejercicio', 'tarde', WEEK(3), null, 1, null, 1],
  ['🧘', 'Meditar', 'duration', 'min', 5, 'crecimiento', 'mañana', DAILY, 3, 10, null, 1],
  ['🙏', 'Rezar', 'check', '', 1, 'espiritualidad', 'noche', DAILY, null, 1, null, 1],
  ['💊', 'Tomar vitaminas', 'check', '', 1, 'salud', 'mañana', DAILY, null, 1, null],
  ['🌿', 'Grounding', 'duration', 'min', 5, 'salud', 'mañana', WEEK(3), 5, 15, null],
  ['💧', 'Beber agua', 'counter', 'L', 0.5, 'nutricion', '', DAILY, 1.5, 2.5, null, 1],
  ['😴', 'Dormir', 'number', 'horas', 0.5, 'descanso', 'mañana', DAILY, 6.5, 7.5, null, 1],
  ['🚶', 'Caminar', 'number', 'pasos', 1000, 'ejercicio', '', DAILY, 4000, 8000, 10000, 1],
  ['💻', 'Mi proyecto', 'duration', 'min', 15, 'estudio', 'tarde', { kind: 'weekdays', days: [0, 1, 2, 3, 4] }, 15, 45, 90],
  ['🧊', 'Cold plunge', 'check', '', 1, 'salud', '', WEEK(3), null, 1, null, 1],
  ['✨', 'Skin care', 'check', '', 1, 'salud', 'noche', DAILY, null, 1, null, 1],
  ['🏃', 'Correr', 'number', 'km', 1, 'ejercicio', '', TOTAL, null, 10, null],
  ['🚴', 'Bicicleta', 'duration', 'min', 10, 'ejercicio', '', TOTAL, null, 90, null],
  ['🤸', 'Estirar', 'duration', 'min', 5, 'ejercicio', 'noche', DAILY, null, 10, null],
  ['⚽', 'Hacer deporte', 'check', '', 1, 'ejercicio', '', WEEK(2), null, 1, null],
  ['🥗', 'Comer verdura', 'counter', 'raciones', 1, 'nutricion', '', DAILY, 1, 3, null],
  ['🍎', 'Comer fruta', 'counter', 'piezas', 1, 'nutricion', '', DAILY, 1, 2, null],
  ['🍽️', 'Qué tal he comido', 'rating', '', 1, 'nutricion', 'noche', DAILY, null, 3, null, 1],
  ['🍳', 'Cocinar en casa', 'check', '', 1, 'nutricion', '', WEEK(4), null, 1, null],
  ['🚫', 'Día sin refrescos', 'check', '', 1, 'nutricion', 'noche', DAILY, null, 1, null],
  ['🌙', 'Acostarme a mi hora', 'check', '', 1, 'descanso', 'noche', DAILY, null, 1, null],
  ['⭐', 'Qué tal he dormido', 'rating', '', 1, 'descanso', 'mañana', DAILY, null, 3, null],
  ['📵', 'Sin móvil antes de dormir', 'duration', 'min', 10, 'descanso', 'noche', DAILY, null, 30, null],
  ['☀️', 'Salir al aire libre', 'duration', 'min', 10, 'salud', '', DAILY, 10, 20, null],
  ['🦷', 'Usar hilo dental', 'check', '', 1, 'salud', 'noche', DAILY, null, 1, null],
  ['🧴', 'Ponerme crema solar', 'check', '', 1, 'salud', 'mañana', DAILY, null, 1, null],
  ['📚', 'Estudiar', 'duration', 'min', 15, 'estudio', 'tarde', TOTAL, null, 300, null, 1],
  ['🗣️', 'Practicar un idioma', 'duration', 'min', 5, 'estudio', '', DAILY, 5, 15, null],
  ['🎸', 'Tocar un instrumento', 'duration', 'min', 10, 'estudio', '', TOTAL, null, 60, null],
  ['✝️', 'Leer un texto espiritual', 'duration', 'min', 5, 'espiritualidad', '', DAILY, null, 10, null],
  ['🕊️', 'Dar las gracias', 'check', '', 1, 'espiritualidad', 'noche', DAILY, null, 1, null],
  ['✍️', 'Escribir un diario', 'check', '', 1, 'crecimiento', 'noche', DAILY, null, 1, null],
  ['💬', 'Hablar con alguien querido', 'check', '', 1, 'crecimiento', '', WEEK(3), null, 1, null],
  ['🧹', 'Ordenar la casa', 'duration', 'min', 5, 'crecimiento', '', DAILY, null, 10, null],
  ['💶', 'Apuntar mis gastos', 'check', '', 1, 'crecimiento', 'noche', DAILY, null, 1, null],
  ['🧖', 'Sauna', 'duration', 'min', 5, 'salud', '', WEEK(2), null, 10, null],
  ['🪑', 'Cuidar la postura', 'check', '', 1, 'salud', '', DAILY, null, 1, null],
  ['🤸‍♂️', 'Movilidad', 'duration', 'min', 5, 'ejercicio', '', DAILY, 5, 10, null],
  ['🪜', 'Subir escaleras', 'check', '', 1, 'ejercicio', '', DAILY, null, 1, null],
  ['💪', 'Abdominales en casa', 'duration', 'min', 5, 'ejercicio', '', WEEK(3), null, 10, null],
  ['🌀', 'Foam roller', 'duration', 'min', 5, 'ejercicio', '', WEEK(3), null, 10, null],
  ['🥩', 'Proteína del día', 'number', 'g', 10, 'nutricion', '', DAILY, null, 100, null],
  ['🍱', 'Preparar comidas de la semana', 'check', '', 1, 'nutricion', '', WEEK(1), null, 1, null],
  ['🕗', 'No cenar tarde', 'check', '', 1, 'nutricion', 'noche', DAILY, null, 1, null],
  ['🍷', 'Día sin alcohol', 'check', '', 1, 'nutricion', 'noche', DAILY, null, 1, null],
  ['☕', 'Café solo por la mañana', 'check', '', 1, 'nutricion', 'tarde', DAILY, null, 1, null],
  ['🛋️', 'Siesta corta', 'check', '', 1, 'descanso', 'tarde', WEEK(3), null, 1, null],
  ['🌅', 'Despertarme a mi hora', 'check', '', 1, 'descanso', 'mañana', DAILY, null, 1, null],
  ['⏰', 'No posponer la alarma', 'check', '', 1, 'descanso', 'mañana', DAILY, null, 1, null],
  ['🎧', 'Escuchar un podcast', 'check', '', 1, 'estudio', '', WEEK(3), null, 1, null],
  ['💡', 'Aprender algo nuevo', 'check', '', 1, 'estudio', '', WEEK(3), null, 1, null],
  ['🔕', 'Una hora sin distracciones', 'duration', 'min', 15, 'estudio', '', { kind: 'weekdays', days: [0, 1, 2, 3, 4] }, null, 60, null],
  ['📥', 'Correo al día', 'check', '', 1, 'estudio', '', { kind: 'weekdays', days: [0, 1, 2, 3, 4] }, null, 1, null],
  ['🤫', 'Rato en silencio', 'duration', 'min', 5, 'espiritualidad', '', DAILY, null, 10, null],
  ['🌬️', 'Respiración', 'duration', 'min', 1, 'crecimiento', '', DAILY, null, 5, null],
  ['📱', 'Poco tiempo en redes', 'check', '', 1, 'crecimiento', 'noche', DAILY, null, 1, null],
  ['📝', 'Planear el día siguiente', 'check', '', 1, 'crecimiento', 'noche', DAILY, null, 1, null],
  ['📈', 'Invertir', 'number', 'pesos', 500, 'crecimiento', '', MONTH, null, 1000, null],
  ['🐖', 'Ahorrar', 'number', 'pesos', 100, 'crecimiento', '', TOTAL, null, 500, null],
  ['🎁', 'Dar un regalo', 'check', '', 1, 'crecimiento', '', TWO, null, 1, null],
  ['🛏️', 'Tender la cama', 'check', '', 1, 'crecimiento', 'mañana', DAILY, null, 1, null],
  ['📞', 'Llamar a la familia', 'check', '', 1, 'crecimiento', '', WEEK(1), null, 1, null],
  ['🍻', 'Plan con amigos', 'check', '', 1, 'crecimiento', '', WEEK(1), null, 1, null],
  ['❤️', 'Tiempo con mi pareja', 'check', '', 1, 'crecimiento', '', WEEK(2), null, 1, null],
  ['🎯', 'Cómo ha ido el día', 'rating', '', 1, 'crecimiento', 'noche', DAILY, null, 6, null]
].map(([icon, name, type, unit, step, categoryId, moment, freq, min, target, ideal, pop]) => ({ icon, name, type, unit, step, categoryId, moment, freq, goals: { min, target, ideal }, ...(type === 'rating' ? { scale: name === 'Cómo ha ido el día' ? 10 : 5 } : {}), pop: !!pop }));
function habitFromTemplate(t, id, date, order) {
  const { freq, goals, pop, ...rest } = t;
  return { id, ...rest, items: [], reminder: '', startDate: date, archivedAt: null, pauses: [], order, config: [{ from: date, freq: { ...freq }, goals: { ...goals } }] };
}
function demoData(today) {
  const D = Logic.D; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const start = D.add(today, -130), days = D.range(start, D.add(today, -1));
  const habits = TEMPLATES.slice(0, 10).filter(t => t.name !== 'Grounding').concat(TEMPLATES.filter(t => ['Estudiar', 'Qué tal he comido'].includes(t.name))).map((t, i) => habitFromTemplate(t, 'demo-' + i, start, i));
  const by = n => habits.find(h => h.name === n), entries = [], journal = [], workouts = [];
  const add = (h, date, value) => entries.push({ id: Logic.entryId(h.id, date), habitId: h.id, date, value, updatedAt: 0 });
  const base = { 'Leer': .82, 'Meditar': .4, 'Rezar': .9, 'Tomar vitaminas': .85, 'Beber agua': .7, 'Dormir': .72, 'Caminar': .75, 'Mi proyecto': .68, 'Estudiar': .5, 'Qué tal he comido': .75 };
  days.forEach((d, n) => {
    let good = 0;
    habits.forEach(h => {
      if (h.type === 'workout' || !Logic.isScheduled(h, d)) return;
      let p = base[h.name] + (n / days.length - .5) * .12; if (h.name === 'Mi proyecto' && D.dow(d) === 4) p = .2;
      const g = h.config[0].goals, hit = rnd() < p, r = rnd();
      let v = h.type === 'check' ? (hit ? 1 : 0) : hit ? (r < .25 && g.min ? g.min : r > .75 && g.ideal ? g.ideal : g.target) : r < .3 ? (g.min || 1) * .5 : 0;
      if (h.name === 'Estudiar') v = hit ? 45 + Math.round(r * 4) * 15 : 0; else if (h.type === 'rating') v = hit ? 3 + Math.round(r * 2) : 2; else if (h.unit === 'horas') v = hit ? 7.5 + Math.round(r * 2) / 2 : 5.5; else v = h.unit === 'L' ? Math.round(v * 2) / 2 : Math.round(v);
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
    reviews: [], rewards: [{ id: 'demo-r', title: 'Un libro nuevo', cost: 500, claimed: [] }], challenges: [], decisions: [], plans: [demoMenu(today)], settings: [{ id: 'main', theme: 'auto', gamify: true, dayEndsAt: 0 }]
  };
}
function demoMenu(today) {
  const cenas = ['Tortilla de calabacín con pan', 'Merluza al horno con patata', 'Crema de verduras y huevo', 'Ensalada de garbanzos', 'Pollo a la plancha con arroz', 'Pizza casera con ensalada', 'Sopa de fideos y yogur'];
  const comidas = ['Lentejas con verduras', 'Pasta con atún y tomate', 'Arroz con pollo', 'Alubias con verduras', 'Salmón con patata', 'Paella de verduras', 'Pollo asado con ensalada'];
  return { id: 'demo-menu', kind: 'comidas', status: 'guardada', source: 'demo', date: today, ask: '', bought: [], data: { resumen: 'Menú de ejemplo, inventado para la demostración.', datos: ['Tres comidas al día'], porque: ['Repite ingredientes para cocinar menos.'], ojo: [], kcal: null, prot: null, dias: cenas.map((c, day) => ({ day, meals: [{ name: 'Desayuno', food: day % 2 ? 'Tostada con tomate y queso' : 'Yogur con avena y fruta', min: 5 }, { name: 'Comida', food: comidas[day], min: 30 }, { name: 'Cena', food: c, min: 20 }] })), compra: ['Fruta variada, 2 kg', 'Verdura de temporada, 2 kg', 'Pollo, 800 g', 'Lentejas y garbanzos', 'Yogur natural, 7 unidades'] } };
}
