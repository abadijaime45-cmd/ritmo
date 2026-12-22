/* Bienvenida y registro de una persona nueva. Va antes del panel y se guarda como un ajuste más. */
const yo = () => S.settings.find(s => s.id === 'yo');
const needsReg = () => !isDemo() && !yo();
const REG = { step: 0, name: '', meta: '', picks: [] };
const METAS = [['musculo', '💪', 'Ganar músculo'], ['grasa', '🔥', 'Perder grasa poco a poco'], ['fuerza', '🏋️', 'Ganar fuerza'], ['resistencia', '🏃', 'Tener más resistencia'], ['salud', '🌿', 'Sentirme mejor'], ['orden', '🗓️', 'Organizar mis hábitos']];
function regView() {
  if (self.EN_CLAUDE && !Nube.listo) return Nube.espera();
  const n = S.habits.filter(h => !h.archivedAt).length, step = REG.step;
  if (!step) return `<div class="welcome"><img src="icons/icon-192.png" alt="" width="84" height="84"><h1>Te damos la bienvenida a Ritmo</h1><p>Tus hábitos, tus entrenamientos y tus comidas en un solo sitio.</p>
    ${n ? `<p class="diag ok">Hemos encontrado ${plural(n, 'hábito tuyo', 'hábitos tuyos')} en este dispositivo. No se borra nada: solo falta crear tu registro.</p>` : ''}
    ${btn('regGo', 'Crear mi registro', { cls: 'btn primary', d: { n: 1 } })}${btn('regHave', 'Ya tengo un registro')}${btn('demoOn', 'Ver un ejemplo con datos inventados', { cls: 'link' })}</div>`;
  const body = step === 1 ? `<h1>¿Cómo te llamas?</h1><p>Así te saludará Ritmo.</p>${field('Tu nombre', input('name', REG.name, 'maxlength="40" autocomplete="given-name"'))}<p class="muted">${self.EN_CLAUDE ? 'Entras con tu cuenta de Claude. Tu registro se guarda en ella y te sigue en el móvil y el ordenador.' : 'No hace falta correo ni contraseña: tu registro se guarda en este dispositivo y cualquiera que lo use puede abrirlo.'}</p>`
    : step === 2 ? `<h1>¿Qué quieres conseguir, ${esc(REG.name)}?</h1><p>Elige lo más importante ahora. Podrás cambiarlo.</p><div class="meas">${METAS.map(m => `<label><input type="radio" name="meta" value="${m[0]}" ${REG.meta === m[0] ? 'checked' : ''}><b aria-hidden="true">${m[1]}</b><strong>${m[2]}</strong></label>`).join('')}</div>`
    : `<h1>${n ? '¿Quieres añadir hábitos?' : 'Elige tus primeros hábitos'}</h1><p>${n ? `Ya tienes ${plural(n, 'hábito', 'hábitos')}. Añade más o entra directamente.` : 'Con dos o tres basta. Después podrás cambiar la cantidad, los días y cómo calificarlos.'}</p><div class="pick">${TEMPLATES.map((t, i) => t.pop && !S.habits.some(h => h.name === t.name) ? `<label><input type="checkbox" name="t" value="${i}" ${REG.picks.includes(String(i)) ? 'checked' : ''}>${bubble(t)}<span><strong>${t.name}</strong><small>${planHtml(t, t)}</small></span></label>` : '').join('')}</div>`;
  return `<form data-form="reg" class="welcome steps" novalidate><p class="muted">Paso ${step} de 3</p><div class="bar" aria-hidden="true"><i style="width:${step / 3 * 100}%"></i></div>${body}<p class="err" role="alert"></p><div class="row between">${btn('regGo', 'Atrás', { d: { n: step - 1 } })}<button class="btn primary">${step < 3 ? 'Continuar' : 'Terminar y entrar'}</button></div></form>`;
}
function readReg(f) {
  const E = f.elements;
  if (E.name instanceof HTMLInputElement) REG.name = E.name.value.trim(); if (E.meta) REG.meta = E.meta.value;
  if (REG.step === 3) REG.picks = [...f.querySelectorAll('[name=t]:checked')].map(x => x.value);
}
const goReg = n => { REG.step = n; render(true); const i = $('#main input[name=name]'); if (i) i.focus(); };
Object.assign(A, {
  regGo(d) { const f = $('#main form[data-form=reg]'); if (f) readReg(f); goReg(Number(d.n)); },
  regHave() { if (self.EN_CLAUDE) return dialog('Recuperar mi registro', `<p>Si ya te registraste aquí, comprueba que has entrado con la misma cuenta de Claude: Ritmo lo encuentra solo.</p><p>Si vienes de la otra página de Ritmo, descarga allí una copia (Ajustes → Copias de seguridad) y ábrela aquí.</p><footer>${btn('import', 'Abrir una copia de seguridad', { cls: 'btn primary' })}</footer>`); dialog('Recuperar mi registro', `<p>Tus datos están en el dispositivo donde empezaste. Puedes traerlos de dos formas:</p><div class="form">${btn('syncForm', 'Conectar la sincronización', { cls: 'btn primary' })}${btn('import', 'Abrir una copia de seguridad')}</div><p class="muted">Si te registraste en este mismo navegador, Ritmo entra solo.</p>`); }
});
Object.assign(F, {
  async reg(f) {
    readReg(f);
    if (REG.step === 1) { if (!REG.name) return 'Escribe tu nombre.'; return void goReg(2); }
    if (REG.step === 2) { if (!REG.meta) return 'Elige una meta.'; return void goReg(3); }
    const ops = [['settings', 'put', { id: 'yo', name: REG.name, since: TODAY }]];
    if (Ia.META[REG.meta]) ops.push(['settings', 'put', { ...profile(), meta: REG.meta }]);
    REG.picks.forEach((i, n) => ops.push(['habits', 'put', habitFromTemplate(TEMPLATES[i], uid(), TODAY, S.habits.length + n)]));
    if (!await save(...ops)) return 'No se pudo guardar tu registro.';
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    const name = REG.name; Object.assign(REG, { step: 0, name: '', meta: '', picks: [] });
    if (route() !== 'hoy') location.hash = 'hoy'; render(true); toast('Listo, ' + name + '. Tu registro está creado.');
  },
  async yo(f, v) { const name = v.name.trim(); if (!name) return 'Escribe tu nombre.'; await put('settings', { ...yo(), name }); render(); toast('Nombre guardado.'); }
});
document.addEventListener('change', e => { const f = e.target.form; if (f && f.dataset.form === 'reg') { readReg(f); $('.err', f).textContent = ''; } });
