/* Avisos con el nombre de Ritmo aunque la app esté cerrada. Solo en la página propia, no en la versión de Claude.
   Al servicio (avisos/worker.js) viajan la hora y el nombre de lo que falta marcar, nada más. */
const Avisos = (() => {
  const URL_AVISOS = 'https://ritmo-avisos.abadijaime45.workers.dev', K = 'ritmo-avisos';
  const leer = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }, guardar = o => localStorage.setItem(K, JSON.stringify(o));
  const iOS = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const puede = () => 'serviceWorker' in navigator && 'PushManager' in self && 'Notification' in self;
  const bin = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const datos = () => ({ zona: Intl.DateTimeFormat().resolvedOptions().timeZone, dias: Logic.alerts(S.habits, IDX, TODAY, 30) });
  let timer = null, error = '';
  async function pide(ruta, cuerpo) {
    let r; try { r = await fetch(URL_AVISOS + ruta, cuerpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) } : { cache: 'no-store' }); } catch (e) { throw new Error('Sin conexión con el servicio de avisos.'); }
    const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.error || 'El servicio de avisos no responde.'); return o;
  }
  async function mandar(forzar) {
    const c = leer(); if (!URL_AVISOS || !c.id || !c.sub || isDemo()) return;
    const d = datos(), txt = JSON.stringify(d); if (!forzar && c.visto === txt) return;
    await pide('/guardar', { id: c.id, sub: c.sub, ...d }); guardar({ ...leer(), visto: txt });
  }
  const ahora = () => mandar().then(() => { error = ''; }, e => { error = e.message; clearTimeout(timer); timer = setTimeout(ahora, 60000); });
  return {
    get hay() { return !!URL_AVISOS; }, get activos() { return !!leer().sub && self.Notification && Notification.permission === 'granted'; }, get error() { return error; },
    get falta() { return iOS() && !instalada() ? 'instalar' : !puede() ? 'navegador' : Notification.permission === 'denied' ? 'bloqueado' : ''; },
    soon() { clearTimeout(timer); timer = setTimeout(ahora, 900); },
    async start() {
      const c = leer(); if (!URL_AVISOS || !c.sub || !puede()) return;
      const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); // el sistema puede renovarla
      if (s && Notification.permission === 'granted') { const j = JSON.parse(JSON.stringify(s)); if (j.endpoint !== c.sub.endpoint) { guardar({ ...c, sub: j, visto: '' }); } this.soon(); } else { guardar({ id: c.id }); render(); }
    },
    async activar() {
      if (await Notification.requestPermission() !== 'granted') throw new Error('No diste permiso. Puedes cambiarlo en los ajustes de tu celular, en Notificaciones → Ritmo.');
      const { clave } = await pide('/'), pm = (await navigator.serviceWorker.ready).pushManager, old = await pm.getSubscription(); if (old) await old.unsubscribe();
      const s = JSON.parse(JSON.stringify(await pm.subscribe({ userVisibleOnly: true, applicationServerKey: bin(clave) })));
      guardar({ id: leer().id || b64id(), sub: { endpoint: s.endpoint, keys: s.keys } }); await mandar(true); error = '';
    },
    async probar() { const c = leer(), r = await pide('/prueba', { id: c.id, sub: c.sub, ...datos() }); if (!r.ok) throw new Error('El aviso no salió (' + r.estado + ').'); },
    async apagar() { const c = leer(); await pide('/quitar', { id: c.id }); const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) await s.unsubscribe(); guardar({}); }
  };
  function b64id() { return [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join(''); }
})();
// Al volver a la app se repasa todo: si cambió la zona horaria del celular, los avisos pasan a la nueva.
document.addEventListener('visibilitychange', () => { if (!document.hidden && Avisos.activos) { Avisos.soon(); if (route() === 'ajustes') { ui.stale = true; refreshIfStale(); } } });
Object.assign(A, {
  async avOn() { try { await Avisos.activar(); render(); toast('Avisos activados.'); } catch (e) { render(); toast(e.message, null, true); } },
  async avTest() { try { await Avisos.probar(); toast('Enviado. Debe llegarte en unos segundos.'); } catch (e) { toast(e.message, null, true); } },
  async avOff() { try { await Avisos.apagar(); render(); toast('Avisos apagados.'); } catch (e) { toast(e.message, null, true); } }
});
const zonaAvisos = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return z === 'America/Mexico_City' ? 'Ciudad de México' : z.split('/').pop().replace(/_/g, ' '); };
const avisosCard = () => {
  const n = S.habits.filter(h => Logic.remindable(h, TODAY)).length, f = Avisos.falta;
  return `<section class="card"><h2>Avisos de Ritmo</h2>${isDemo() ? '<p>No disponible en la demostración.</p>' : Avisos.activos ? `<p>Activados. Te aviso a la hora de cada hábito, solo si no lo has marcado. ${n ? plural(n, 'hábito tiene', 'hábitos tienen') + ' hora.' : 'Todavía ningún hábito tiene hora.'}</p><p class="muted">Hora de ${esc(zonaAvisos())}. Si viajas, abre Ritmo al llegar y se ajusta solo.</p>${Avisos.error ? `<p class="diag warn">${esc(Avisos.error)} Lo reintento solo.</p>` : ''}<div class="row">${btn('avTest', 'Mandar una prueba', { cls: 'btn primary' })}${btn('reminders', 'Cambiar horas')}${btn('avOff', 'Apagar', { cls: 'link' })}</div>`
    : f === 'instalar' ? '<p>Primero agrega Ritmo a tu pantalla de inicio: en Safari toca Compartir → «Agregar a inicio». Luego ábrelo desde ese icono y vuelve aquí.</p>' : f === 'navegador' ? '<p>Este navegador no admite avisos.</p>' : f === 'bloqueado' ? '<p>Los avisos están bloqueados. Actívalos en los ajustes de tu celular, en Notificaciones → Ritmo.</p>'
    : `<p>Te aviso a la hora de cada hábito, aunque Ritmo esté cerrado, y solo si no lo has marcado.</p><div class="row">${btn('avOn', 'Activar avisos', { cls: 'btn primary' })}${btn('reminders', 'Poner mis horas')}</div><p class="muted">Para avisarte, un servicio guarda la hora y el nombre de lo que te falta. Nada más sale de aquí.</p>`}</section>`;
};
