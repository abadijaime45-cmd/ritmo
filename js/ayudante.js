/* Pantalla y acciones del ayudante de IA. Lo que propone queda aparte hasta que lo guardas tú. */
const profile = () => S.settings.find(s => s.id === 'perfil') || { id: 'perfil', meta: 'salud', nivel: 'nuevo', dias: 3, minutos: 45, comidas: 3 };
const KIND = { entreno: ['Plan para entrenar', '🏋️', 'Rutinas según tu meta, tus días y tu material', 2], comidas: ['Menú de la semana', '🥗', 'Comidas y lista de la compra a tu gusto', 6], pregunta: ['Una pregunta', '💬', 'Sobre entrenar, comer, descansar o tus hábitos', 1] };
function iaContext() {
  const a = D.add(TODAY, -27), ws = doneWorkouts();
  return {
    goals: S.goals.filter(g => g.status === 'active').slice(0, 6).map(g => g.title + (g.why ? ' (' + g.why + ')' : '')),
    habits: activeHabits().slice(0, 15).map(h => { const c = Logic.compliance([h], IDX, a, TODAY, TODAY); return h.name + ': ' + planText(h) + (c.expected ? ', cumplido ' + c.done + ' de ' + c.expected : ''); }),
    workouts: ws.filter(w => w.date >= a).length, exercises: S.exercises.map(e => e.name),
    lifts: S.exercises.map(e => { const h = Logic.exerciseHistory(e.id, S.workouts), l = h[h.length - 1]; return l && { d: l.date, t: e.name + ', ' + l.date + ': ' + l.sets.map(s => setText(s, e.kind)).join(' / ') + (l.pain ? ' (anotó dolor)' : '') }; }).filter(Boolean).sort((x, y) => x.d < y.d ? 1 : -1).slice(0, 8).map(x => x.t)
  };
}
const NO_CTX = { goals: [], habits: [], workouts: '', exercises: [], lifts: [] };

// Solo lo abre quien tiene acceso a ese artefacto privado.
const CASA = '<a class="btn primary" href="https://claude.ai/artifact/3jGyaVwGaFWPqNNb3GM5PQ" target="_blank" rel="noopener">Abrir Ritmo con Claude</a>';
V.ayudante = () => {
  const by = st => S.plans.filter(p => p.status === st).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)), news = by('nueva'), menu = by('guardada').find(p => p.kind === 'comidas'), rest = by('guardada').filter(p => p !== menu), today = menu && menu.data.dias.find(d => d.day === D.dow(TODAY));
  return `${head('Ayudante', 'Te propone; tú decides qué cambiar y qué guardar.')}
  ${ui.ia ? `<section class="card wait" role="status"><h2>Preparando: ${KIND[ui.ia.kind][0].toLowerCase()}</h2><p id="ia-wait">Claude está pensando. Puede tardar un par de minutos; no cierres la app.</p><div class="bar run"><i></i></div>${btn('iaCancel', 'Cancelar')}</section>`
    : `<div class="ask">${Object.entries(KIND).map(([k, v]) => btn('iaAsk', `<span class="em" aria-hidden="true">${v[1]}</span><strong>${v[0]}</strong><small>${v[2]}</small>`, { cls: 'askb', d: { k } }).replace('<button', `<button style="--c:var(--s${v[3]})"`)).join('')}</div>`}
  ${news.map(proposal).join('')}
  ${menu ? `<section class="card"><div class="row between"><h2>${today ? 'Hoy para comer' : 'Tu menú'}</h2>${btn('iaDel', 'Quitar menú', { cls: 'link', d: { id: menu.id } })}</div>${today ? `<ul class="meals">${today.meals.map(mealRow).join('')}</ul>` : '<p class="muted">El menú no trae nada para hoy.</p>'}
    <details><summary>Ver toda la semana</summary>${menu.data.dias.map(d => `<h3>${cap(DIAS[d.day])}</h3><ul class="meals">${d.meals.map(mealRow).join('')}</ul>`).join('')}</details>
    ${menu.data.compra.length ? `<details><summary>Lista de la compra (${menu.data.compra.length})</summary><div class="mil">${menu.data.compra.map((c, i) => `<label class="chk"><input type="checkbox" data-change="bought" data-id="${esc(menu.id)}" data-i="${i}" ${(menu.bought || []).includes(i) ? 'checked' : ''}> ${esc(c)}</label>`).join('')}</div></details>` : ''}${notes(menu)}</section>` : ''}
  ${rest.length ? `<h2 class="gh">Guardado antes</h2>${rest.slice(0, 30).map(p => `<details class="card"><summary><strong>${esc(p.kind === 'pregunta' ? p.ask : KIND[p.kind][0])}</strong>, ${short(p.date)}</summary>${p.kind === 'pregunta' ? `<p class="pre">${esc(p.data.respuesta)}</p>` : p.kind === 'entreno' ? `<p>${p.data.rutinas.map(r => esc(r.name)).join(', ')}. <a href="#gimnasio">Ver en Entrenar</a></p>` : p.data.dias.map(d => `<h3>${cap(DIAS[d.day])}</h3><ul class="meals">${d.meals.map(mealRow).join('')}</ul>`).join('')}${notes(p)}${btn('iaDel', 'Borrar', { cls: 'link', d: { id: p.id } })}</details>`).join('')}` : ''}
  <section class="card quiet"><p>${self.EN_CLAUDE ? (Llave.on ? '<strong>Claude está dentro de esta página.</strong> Usa tu cuenta: cada petición cuenta en tu límite de uso, como un mensaje normal.' : 'Claude no está disponible ahora mismo. Recarga la página dentro de claude.ai.') : Llave.on ? `Conectado con <strong>${MODELOS.find(m => m[0] === Llave.model)[1].split(',')[0]}</strong>. Cada petición se paga en tu cuenta de la API.` : '<strong>Para preguntarle a Claude directamente, usa el nuevo Ritmo.</strong> Entras con tu cuenta de Claude, sin clave. Para llevarte lo que tienes aquí, descarga una copia y ábrela allí.'}</p>${self.EN_CLAUDE || Llave.on ? '' : `<div class="row">${CASA}${btn('export', 'Descargar copia')}</div>`}${self.EN_CLAUDE ? '' : btn('iaKey', Llave.on ? 'Cambiar conexión' : 'Tengo una clave de la API', { cls: Llave.on ? 'btn small' : 'link' })}</section>
  <p class="muted">La IA puede equivocarse. No sustituye a un médico, un fisioterapeuta ni un dietista-nutricionista. Si algo te duele o te sienta mal, para y consulta.</p>`;
};
const mealRow = m => `<li><b>${esc(m.name)}</b><span>${esc(m.food)}${m.min ? ` <small>${m.min}&nbsp;min</small>` : ''}</span></li>`;
const ul = l => `<ul class="plain">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const notes = p => `${p.data.ojo.length ? `<div class="diag warn"><strong>Ten en cuenta</strong>${ul(p.data.ojo)}</div>` : ''}${p.data.porque.length || p.data.datos.length ? `<details><summary>¿Por qué lo propone?</summary>${p.data.datos.length ? `<p class="tag">Datos tuyos que ha usado</p>${ul(p.data.datos)}` : ''}${p.data.porque.length ? `<p class="tag">Sus motivos</p>${ul(p.data.porque)}` : ''}</details>` : ''}`;
function proposal(p) {
  const x = p.data, txt = (n, v, l, o = '') => `<input name="${n}" value="${esc(v)}" aria-label="${esc(l)}" ${o}>`, isGym = S.habits.some(h => h.type === 'workout' && !h.archivedAt), hits = p.kind === 'comidas' ? Ia.allergyHits(x, profile().alergias) : [];
  const body = p.kind === 'pregunta' ? `<p class="pre">${esc(x.respuesta)}</p>` : p.kind === 'entreno' ? x.rutinas.map((r, i) => `<fieldset><legend>${esc(r.name)}</legend>${field('Nombre de la rutina', txt(`r${i}`, r.name, 'Nombre', 'maxlength="60"'))}<div class="chips dow">${DIAS.map((d, n) => `<label class="chip"><input type="checkbox" name="d${i}" value="${n}" ${r.days.includes(n) ? 'checked' : ''}>${d.slice(0, 3)}</label>`).join('')}</div>
      <div class="exs">${r.items.map((e, j) => `<div><label class="chk"><input type="checkbox" name="u${i}-${j}" checked aria-label="Incluir ${esc(e.name)}"></label>${txt(`n${i}-${j}`, e.name, 'Ejercicio', 'maxlength="60"')}<span class="srep">${txt(`s${i}-${j}`, e.sets, 'Series de ' + e.name, 'inputmode="numeric"')}×${txt(`p${i}-${j}`, e.lo === e.hi ? e.lo : e.lo + '-' + e.hi, 'Repeticiones de ' + e.name)}<small>${{ strength: 'reps', time: 'seg', cardio: 'min' }[e.kind]}</small></span>${e.note ? `<small class="nt">${esc(e.note)}</small>` : ''}</div>`).join('')}</div></fieldset>`).join('')
    : `${x.kcal || x.prot ? `<p>Unas <strong>${x.kcal ? fmt(x.kcal, 0) + ' kcal' : ''}${x.kcal && x.prot ? '</strong> y <strong>' : ''}${x.prot ? fmt(x.prot, 0) + ' g de proteína' : ''}</strong> al día. Es una estimación.</p>` : ''}${hits.length ? `<div class="diag warn"><strong>Revisa esto por tus alergias:</strong>${ul(hits.slice(0, 8))}</div>` : ''}${x.dias.map((d, i) => `<details ${i ? '' : 'open'}><summary>${cap(DIAS[d.day])}</summary><div class="form">${d.meals.map((m, j) => field(esc(m.name), txt(`m${i}-${j}`, m.food, m.name, 'maxlength="300"'))).join('')}</div></details>`).join('')}${x.compra.length ? `<details><summary>Lista de la compra</summary>${ul(x.compra)}</details>` : ''}`;
  return `<section class="card prop"><p class="tag">Propuesta de la IA · sin guardar</p><h2>${esc(p.kind === 'pregunta' ? p.ask : KIND[p.kind][0])}</h2>${x.resumen && p.kind !== 'pregunta' ? `<p>${esc(x.resumen)}</p>` : ''}${notes(p)}
  <form data-form="iaSave" data-id="${esc(p.id)}" class="form">${p.kind === 'pregunta' ? '' : '<p class="muted">Cambia lo que quieras antes de guardar.</p>'}${body}
  ${p.kind === 'entreno' && !isGym ? '<label class="chk"><input type="checkbox" name="habit"> Crear también un hábito para entrenar esos días</label>' : ''}${p.kind === 'comidas' ? '<label class="chk"><input type="checkbox" name="habit"> Crear también el hábito «Seguir mi menú»</label>' : ''}
  <p class="err" role="alert"></p><div class="row"><button class="btn primary">${p.kind === 'entreno' ? 'Guardar rutinas' : p.kind === 'comidas' ? 'Guardar menú' : 'Guardar respuesta'}</button>${btn('iaChange', p.kind === 'pregunta' ? 'Seguir preguntando' : 'Pedir cambios', { d: { id: p.id } })}${btn('iaDel', 'Descartar', { cls: 'btn danger', d: { id: p.id } })}</div>${p.cost ? `<p class="muted">Coste aproximado: ${p.cost < .01 ? 'menos de 0,01' : fmt(p.cost, 2)} $.</p>` : ''}</form></section>`;
}

function askForm(kind, prev) {
  const p = profile(), n = (k, l, o = '', hint = '') => field(l, input(k, p[k] == null ? '' : p[k], 'inputmode="numeric" autocomplete="off" ' + o), hint), t = (k, l, ph = '', hint = '') => field(l, input(k, p[k] || '', `maxlength="200" placeholder="${ph}"`), hint);
  const meta = field('¿Qué quieres conseguir?', `<select name="meta">${opts(Object.entries(Ia.META).map(([k, v]) => [k, cap(v)]), p.meta)}</select>`), body = `<div class="three">${n('edad', 'Edad')}${n('altura', 'Altura (cm)')}${n('peso', 'Peso (kg)', '', 'Opcional')}</div>`;
  dialog(prev && kind !== 'pregunta' ? 'Pedir cambios' : KIND[kind][0], `<form data-form="iaAsk" data-kind="${kind}" class="form" novalidate>
  ${kind === 'pregunta' ? field(prev ? '¿Qué más quieres saber?' : 'Tu pregunta', '<textarea name="ask" rows="3" maxlength="600" placeholder="¿Qué ceno si entreno tarde?"></textarea>') : prev ? field('¿Qué cambiarías?', '<textarea name="ask" rows="3" maxlength="600" placeholder="Menos días, sin pescado, más corto…"></textarea>') : ''}
  <${prev || kind === 'pregunta' ? 'details><summary>Mis datos</summary><div class="form"' : 'div class="form"'}>${meta}${body}
  ${kind === 'comidas' ? '' : `<div class="two">${n('dias', 'Días por semana')}${n('minutos', 'Minutos por día')}</div>${field('Experiencia', `<select name="nivel">${opts([['nuevo', 'Empiezo ahora'], ['medio', 'Unos meses'], ['alto', 'Años']], p.nivel)}</select>`)}${t('material', '¿Con qué entrenas?', 'Gimnasio completo, mancuernas, nada…')}${t('molestias', '¿Alguna molestia?', 'Rodilla derecha al bajar…', 'Opcional')}`}
  ${kind === 'entreno' ? '' : `<div class="two">${t('come', '¿Cómo comes?', 'De todo, vegetariano…')}${n('comidas', 'Comidas al día')}</div>${t('alergias', 'Alergias o intolerancias', 'Frutos secos, lactosa…', 'Si no tienes, déjalo vacío.')}${t('noGusta', 'No me gusta', 'Pescado, coliflor…', 'Opcional')}`}
  ${kind === 'pregunta' ? '' : `<label class="chk"><input type="checkbox" name="salud" ${p.salud ? 'checked' : ''}> ${kind === 'comidas' ? 'Tengo una enfermedad, un embarazo o una mala relación con la comida' : 'Tengo una enfermedad, un embarazo o una lesión seria'}</label>`}
  <label class="chk"><input type="checkbox" name="ctx" checked> Tener en cuenta mis objetivos, hábitos y marcas</label></${prev || kind === 'pregunta' ? 'div></details' : 'div'}>
  ${kind === 'pregunta' || prev ? '' : field('¿Algo más?', '<textarea name="ask" rows="2" maxlength="600"></textarea>', 'Opcional')}
  <details><summary>Ver lo que se envía</summary><pre id="ia-prev"></pre></details>
  <p class="muted">${Llave.on ? self.EN_CLAUDE ? 'Claude recibe ese texto cuando pulsas el botón. La primera vez te pedirá permiso.' : 'Al pulsar «Pedir a Claude» se envía ese texto a Anthropic, la empresa de Claude.' : 'Esta página no puede hablar con Claude por sí sola. En el nuevo Ritmo sí responde dentro. Si prefieres seguir aquí, copia la petición, pégala en una IA y trae la respuesta; esa IA verá estos datos.'}</p>
  <p class="err" role="alert"></p><footer>${Llave.on ? (self.EN_CLAUDE ? '' : '<button class="btn" value="copy">Copiar y pegar yo</button>') + '<button class="btn primary" value="send">Pedir a Claude</button>' : (self.EN_CLAUDE ? '' : CASA) + '<button class="btn" value="copy">Copiar la petición</button>'}</footer></form>`, true);
  const f = $('#dlg form'); f.prev = prev || null; syncAsk(f);
}
function readAsk(f) {
  const kind = f.dataset.kind, E = f.elements, p = { ...profile() }, nums = ['edad', 'altura', 'peso', 'dias', 'minutos', 'comidas'];
  ['meta', 'nivel', 'material', 'molestias', 'come', 'alergias', 'noGusta'].forEach(k => { if (E[k]) p[k] = E[k].value.trim(); }); nums.forEach(k => { if (E[k]) p[k] = num(E[k].value); });
  if (E.salud) p.salud = E.salud.checked; const ask = E.ask ? E.ask.value.trim() : '';
  return { kind, p, ask, text: Ia.message(kind, p, E.ctx.checked ? iaContext() : NO_CTX, ask, !f.prev ? null : kind === 'pregunta' ? { pregunta: f.prev.ask, respuesta: f.prev.data.respuesta, antes: f.prev.antes || [] } : f.prev.data) };
}
const syncAsk = f => { $('#ia-prev').textContent = readAsk(f).text; };
async function keepProposal(kind, data, ask, source, cost, prev) {
  const talk = kind === 'pregunta' && prev, prevId = prev && !talk && prev.id; // en una charla se conserva lo anterior
  const ops = [['plans', 'put', { id: uid(), ...(talk ? { antes: [...(prev.antes || []), { pregunta: prev.ask, respuesta: prev.data.respuesta }].slice(-6) } : {}), kind, status: 'nueva', source, date: TODAY, ask, data, cost: cost || null, bought: [] }]]; if (prevId && S.plans.some(x => x.id === prevId && x.status === 'nueva')) ops.push(['plans', 'del', prevId]);
  return save(...ops);
}
async function runIA(kind, text, p, ask, prev) {
  const ctl = new AbortController(), dbn = DB.name; ui.ia = { kind, ctl }; if (route() === 'ayudante') render(true); else location.hash = 'ayudante';
  try {
    const r = await llamarIA(Ia.body(kind, text, Llave.model), ctl.signal, n => { const el = $('#ia-wait'); if (el) el.textContent = `Escribiendo la propuesta… (${fmt(n, 0)} letras)`; });
    const data = Ia.parse(kind, r.text, p); ui.ia = null;
    if (DB.name !== dbn) return; await keepProposal(kind, data, ask, 'claude', r.cost, prev); toast('Tu propuesta está lista. Revísala antes de guardarla.');
  } catch (e) { ui.ia = null; if (e.name !== 'AbortError') { console.warn(e.message); dialog('No ha podido ser', `<p>${esc(e.message)}</p><footer>${btn('closeDialog', 'Entendido', { cls: 'btn primary' })}</footer>`); } }
  if (route() === 'ayudante') render();
}

Object.assign(A, {
  iaAsk: d => askForm(d.k), iaChange: d => { const p = S.plans.find(x => x.id === d.id); askForm(p.kind, p); },
  iaCancel() { if (ui.ia) ui.ia.ctl.abort(); },
  async iaDel(d) { const p = S.plans.find(x => x.id === d.id); await del('plans', d.id); render(); toast(p.status === 'nueva' ? 'Propuesta descartada.' : 'Borrado. Las rutinas y hábitos que creaste siguen ahí.', async () => { await put('plans', p); render(); }); },
  iaKey() {
    dialog('Conectar Claude', `<form data-form="iaKey" class="form"><p>Así las propuestas llegan solas, sin copiar y pegar.</p><ol class="plain"><li><a href="https://platform.claude.com/keys/api-keys" target="_blank" rel="noopener">Crea una clave en la consola de Claude</a> (botón «Create key»). Es una cuenta distinta de la app de Claude y se paga según lo que uses.</li><li>Pon allí un límite de gasto mensual bajo.</li><li>Pega la clave aquí.</li></ol>
    ${field('Clave', '<input type="password" name="key" autocomplete="off" placeholder="sk-ant-…">')}${field('Modelo', `<select name="model">${opts(MODELOS, Llave.model)}</select>`, 'Precio por millón de palabras-trozo («tokens»), entrada y salida: Opus 4 $ y 20 $; Sonnet 2 $ y 10 $. Un plan son unos pocos miles.')}
    <p class="muted">Anthropic puede conservar lo que envías unos 30 días. La clave se queda en este navegador: no va en las copias ni en la sincronización. Quien use tu dispositivo podría gastar con ella. Si lo pierdes, bórrala en la consola.</p><p class="err" role="alert"></p><footer>${btn('closeDialog', 'Cancelar')}<button class="btn primary">Conectar</button></footer></form>`, true);
  },
  async iaOff() { await Llave.clear(); render(); toast('Clave borrada de este navegador. Para anularla del todo, bórrala también en la consola de Claude.'); },
  async iaCopy() { const t = $('#ia-req'); try { await navigator.clipboard.writeText(t.value); toast('Petición copiada.'); } catch (e) { t.select(); toast('Cópiala con Cmd+C o Ctrl+C.'); } }
});
Object.assign(F, {
  async iaAsk(f, v, how) {
    const { kind, p, ask, text } = readAsk(f); if ((kind === 'pregunta' || f.prev) && !ask) return kind === 'pregunta' ? 'Escribe tu pregunta.' : 'Escribe qué cambiarías.';
    const stop = Ia.block(kind, p); if (stop) return stop;
    if (kind === 'entreno' && !(p.dias >= 1 && p.dias <= 7)) return 'Los días por semana van de 1 a 7.'; if (kind === 'entreno' && !(p.minutos >= 10 && p.minutos <= 240)) return 'Los minutos por día van de 10 a 240.'; if (kind === 'comidas' && !(p.comidas >= 2 && p.comidas <= 7)) return 'Las comidas al día van de 2 a 7.';
    if (JSON.stringify(p) !== JSON.stringify(profile())) await put('settings', p);
    if (how === 'send' && Llave.on) { if (ui.ia) return 'Ya hay una petición en marcha.'; const prev = f.prev; closeDialog(); runIA(kind, text, p, ask, prev); return; }
    const prev = f.prev;
    dialog('Copia, pega y vuelve', `<form data-form="iaPaste" class="form"><p><strong>1.</strong> Copia la petición y pégala en la IA que uses.</p><textarea id="ia-req" rows="5" readonly aria-label="Petición">${esc(Ia.manual(kind, text))}</textarea>${btn('iaCopy', 'Copiar petición', { cls: 'btn primary' })}<p><strong>2.</strong> Copia toda su respuesta y pégala aquí.</p><textarea name="r" rows="5" aria-label="Respuesta de la IA" placeholder="{ … }"></textarea><p class="err" role="alert"></p><footer><button class="btn primary">Ver la propuesta</button></footer></form>`, true);
    Object.assign($('#dlg form'), { ctx: { kind, p, ask, prev } });
  },
  async iaPaste(f, v) { const { kind, p, ask, prev } = f.ctx; if (!v.r.trim()) return 'Pega aquí la respuesta de la IA.'; let data; try { data = Ia.parse(kind, v.r, p); } catch (e) { return e.message; } if (await keepProposal(kind, data, ask, 'pegado', null, prev)) { closeDialog(); render(true); toast('Revísala antes de guardarla.'); } },
  async iaKey(f, v) {
    const key = v.key.trim(); if (!/^sk-ant-/.test(key)) return 'La clave empieza por «sk-ant-».'; $('.err', f).textContent = 'Comprobando…'; let r;
    try { r = await fetch('https://api.anthropic.com/v1/models/' + v.model, { cache: 'no-store', headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' } }); } catch (e) { return 'No hay conexión con Claude. Inténtalo otra vez.'; }
    if (r.status === 401 || r.status === 403) return 'Claude no acepta esa clave. Comprueba que la copiaste entera.'; if (r.status === 404) return 'Esa clave no puede usar este modelo. Prueba con el otro.'; if (!r.ok) return 'Claude no responde bien ahora mismo. Inténtalo en un rato.';
    await Llave.set(key, v.model); closeDialog(); render(); toast('Conectado con Claude.');
  },
  async iaSave(f, v) {
    const p = S.plans.find(x => x.id === f.dataset.id), x = structuredClone(p.data), ops = [], habitT = (name, freq) => { const t = TEMPLATES.find(q => q.name === name); return ['habits', 'put', { ...habitFromTemplate(t, uid(), TODAY, S.habits.length), config: [{ from: TODAY, freq, goals: { ...t.goals } }] }]; };
    if (p.kind === 'entreno') {
      const pool = S.exercises.slice(), err = [];
      x.rutinas = x.rutinas.map((r, i) => ({ ...r, name: v['r' + i].trim() || r.name, days: [...f.querySelectorAll(`[name=d${i}]:checked`)].map(c => Number(c.value)), items: r.items.map((e, j) => {
        if (!v[`u${i}-${j}`]) return null; const m = v[`p${i}-${j}`].trim().match(/^(\d+)\s*(?:[-–a]+\s*(\d+))?$/), sets = Math.round(num(v[`s${i}-${j}`]) || 0), name = v[`n${i}-${j}`].trim(), lo = m && Number(m[1]), hi = m && Number(m[2] || m[1]);
        if (!name || !m || lo < 1 || hi < lo || sets < 1 || sets > 20) { err.push(name || e.name); return null; } return { ...e, name, sets, lo, hi };
      }).filter(Boolean) })).filter(r => r.items.length);
      if (err.length) return 'Revisa series y repeticiones de: ' + err.join(', ') + '. Por ejemplo, 3 y 8-12.'; if (!x.rutinas.length) return 'Deja marcado al menos un ejercicio.';
      x.rutinas.forEach(r => { const items = []; r.items.forEach(e => {
        let ex = pool.find(q => Ia.plain(q.name) === Ia.plain(e.name)); if (!ex) { const st = e.kind === 'strength'; ex = { id: uid(), name: e.name, kind: e.kind, repMin: st ? e.lo : null, repMax: st ? e.hi : null, increment: st ? 2.5 : null }; pool.push(ex); ops.push(['exercises', 'put', ex]); }
        if (!items.some(q => q.exerciseId === ex.id)) items.push({ exerciseId: ex.id, sets: e.sets, reps: (e.lo === e.hi ? e.lo : e.lo + '-' + e.hi) + { strength: '', time: ' s', cardio: ' min' }[e.kind], note: e.note });
      }); ops.push(['routines', 'put', { id: uid(), name: r.name, days: r.days, rest: r.rest, items }]); });
      if (v.habit) ops.push(habitT('Ir al gimnasio', { kind: 'perWeek', times: Math.min(7, Math.max(1, new Set(x.rutinas.flatMap(r => r.days)).size || x.rutinas.length)) }));
    } else if (p.kind === 'comidas') {
      x.dias.forEach((d, i) => { d.meals.forEach((m, j) => { m.food = v[`m${i}-${j}`].trim(); }); d.meals = d.meals.filter(m => m.food); }); x.dias = x.dias.filter(d => d.meals.length); if (!x.dias.length) return 'El menú está vacío.';
      if (v.habit) ops.push(['habits', 'put', { ...newHabit(), icon: '🥗', name: 'Seguir mi menú', categoryId: S.categories.some(c => c.id === 'nutricion') ? 'nutricion' : newHabit().categoryId }]);
    }
    if (!await save(['plans', 'put', { ...p, data: x, status: 'guardada', date: TODAY }], ...ops)) return;
    if (p.kind === 'entreno') { ui.gymTab = 'entrenar'; location.hash = 'gimnasio'; toast('Rutinas guardadas. Ya puedes empezar.'); } else { render(true); toast(p.kind === 'comidas' ? 'Menú guardado.' : 'Respuesta guardada.'); }
  }
});
document.addEventListener('change', async e => { const d = e.target.dataset; if (d.change !== 'bought') return; const p = S.plans.find(x => x.id === d.id), i = Number(d.i); await put('plans', { ...p, bought: e.target.checked ? (p.bought || []).concat(i) : (p.bought || []).filter(x => x !== i) }); });
