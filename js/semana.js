/* Entrenar: tu semana de gimnasio. Qué ya hiciste y qué te toca, por músculo. */
const gymPlan = () => (S.settings.find(s => s.id === 'gym') || { days: {} }).days || {};
const EJEMPLO = { 0: ['pecho', 'triceps'], 1: ['espalda', 'biceps'], 3: ['cuadriceps', 'femoral', 'gluteo'], 4: ['hombros', 'abdomen'] };
const muscles = l => { const t = l.map(groupName).map((x, i) => i ? x.toLowerCase() : x); return t.length > 1 ? t.slice(0, -1).join(', ') + ' y ' + t[t.length - 1] : t[0] || ''; };
const groupsOf = items => [...new Set(items.map(i => groupOf(exOf(i.exerciseId))))];
function gymWeek() {
  const a = D.weekStart(TODAY), p = gymPlan(), done = doneWorkouts();
  return Logic.gymWeek(DIAS.map((_, i) => { const date = D.add(a, i), ws = done.filter(w => w.date === date), rs = S.routines.filter(r => r.days.includes(i)); return { date, ws, rs, plan: [...new Set([...(p[i] || []), ...rs.flatMap(r => groupsOf(r.items))])], done: groupsOf(ws.flatMap(w => w.items)) }; }), TODAY);
}
function weekGym() {
  const w = gymWeek(), any = w.days.some(d => d.plan.length), h = activeHabits().find(x => x.type === 'workout' && cfg(x).freq.kind === 'perWeek'), n = w.days.filter(d => d.ws.length).length, did = w.days.filter(d => d.ws.length);
  const when = d => d.date === TODAY ? 'Hoy' : d.date < TODAY ? 'Quedó del ' + DIAS[D.dow(d.date)] : cap(DIAS[D.dow(d.date)]);
  return `<section class="card gymw"><header><h2>Tu semana</h2><strong>${h ? `${n} de ${cfg(h).freq.times} días` : plural(n, 'día', 'días')}</strong></header>
  <div class="wk">${w.days.map((d, i) => `<button type="button" data-act="gymDay" data-i="${i}" class="${d.ws.length ? 'did' : d.plan.length ? 'plan' : ''}${d.date === TODAY ? ' hoy' : ''}" aria-label="${cap(DIAS[i])}: ${d.ws.length ? 'entrenaste ' + muscles(d.done) : d.plan.length ? 'toca ' + muscles(d.plan) : 'sin plan'}"><span>${DIAS[i][0].toUpperCase()}</span><i>${d.ws.length ? icon('check') : Number(d.date.slice(8))}</i></button>`).join('')}</div>
  <div class="two gymc"><div><h3>Ya hiciste</h3>${did.length ? `<ul>${did.map(d => `<li><button type="button" data-act="workoutInfo" data-id="${esc(d.ws[0].id)}">${fotoMus(d.done[0], 'th')}<span><strong>${muscles(d.done) || esc(d.ws[0].name)}</strong><small>${d.date === TODAY ? 'Hoy' : cap(DIAS[D.dow(d.date)])} · ${plural(d.ws.reduce((t, x) => t + x.items.length, 0), 'ejercicio', 'ejercicios')}</small></span></button></li>`).join('')}</ul>` : '<p class="muted">Todavía nada esta semana.</p>'}</div>
  <div><h3>Te toca</h3>${w.next.length ? `<ul>${w.next.map(d => `<li><button type="button" data-act="${d.date <= TODAY ? 'goMus' : 'gymDay'}" data-v="${d.left[0]}" data-i="${D.dow(d.date)}">${fotoMus(d.left[0], 'th')}<span><strong>${muscles(d.left)}</strong><small class="${d.date === TODAY ? 'now-t' : ''}">${when(d)}</small></span></button></li>`).join('')}</ul>` : `<p class="muted">${any ? 'Ya hiciste todo lo de esta semana.' : 'Toca un día de arriba y elige qué músculos entrenas.'}</p>${any ? '' : btn('gymSample', 'Usar un plan de 4 días', { cls: 'btn small' })}`}</div></div></section>`;
}
function gymDayDialog(i) {
  const p = gymPlan()[i] || [], rs = S.routines.filter(r => r.days.includes(i));
  dialog(`Los ${DIAS[i]}${/s$/.test(DIAS[i]) ? '' : 's'}`, `<form data-form="gymDay" data-i="${i}" class="form"><p>¿Qué entrenas ese día? Se repite cada semana.</p><div class="chips">${GRUPOS.filter(g => g[0] !== 'otros').map(g => `<label class="chip"><input type="checkbox" name="g" value="${g[0]}" ${p.includes(g[0]) ? 'checked' : ''}>${g[1]}</label>`).join('')}</div>${rs.length ? `<p class="muted">Ese día también te toca tu rutina ${rs.map(r => '«' + esc(r.name) + '»').join(' y ')}.</p>` : '<p class="muted">Si descansas, déjalo vacío.</p>'}<footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Guardar</button></footer></form>`);
}
