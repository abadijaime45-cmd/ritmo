/* Solo para la versión que vive en la cuenta de Claude (claude.ai). Se carga la última y cambia tres piezas:
   la IA responde con la cuenta de quien mira, los datos se guardan en su espacio privado y las descargas pasan por el visor. */
self.EN_CLAUDE = true;
const Nube = (() => {
  const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]), clone = x => JSON.parse(JSON.stringify(x));
  let uid = null, db = null, sample = null, saves = null, col = null, docs = null, listo = false, slow = false, error = null, at = null, running = null, again = false, timer = null;

  // Los registros se agrupan por mes para que ningún documento crezca sin fin.
  const MONTHLY = ['entries', 'journal', 'reviews', 'workouts', 'plans'];
  const bucket = (s, r) => s === 'deleted' ? s + '~' + new Date(r.at).toISOString().slice(0, 7) : MONTHLY.includes(s) ? s + '~' + String(r.date || 'x').slice(0, 7) : s;
  function joined() {
    const out = {}; Logic.STORES.forEach(s => { out[s] = new Map(); });
    docs.forEach((rows, id) => { const m = out[id.split('~')[0]]; if (m) rows.forEach(r => { const c = m.get(r.id), t = x => x.updatedAt || x.at || 0; if (!c || t(r) > t(c)) m.set(r.id, r); }); });
    return Object.fromEntries(Object.entries(out).map(([s, m]) => [s, [...m.values()]]));
  }
  const check = data => Logic.validateBackup({ app: 'ritmo', version: 1, data });
  const fail = e => { console.warn(e.code || '', e.message); error = { unavailable: { kind: 'offline', msg: 'Sin conexión con tu cuenta. Se reintentará solo.' }, resource_exhausted: { kind: 'offline', msg: 'Demasiados cambios seguidos. Se reintentará solo.' }, quota_exceeded: { kind: 'data', msg: 'El espacio de tu cuenta para Ritmo está lleno.' } }[e.code] || { kind: 'data', msg: e.code ? 'Se ha perdido el acceso a los datos de tu cuenta. Recarga la página.' : 'Los datos de tu cuenta no son válidos. No se ha cambiado nada.' }; };

  async function push() {
    if (!listo || isDemo()) return;
    const mine = check(S), theirs = joined(), dirty = new Set();
    Logic.mergeOps(theirs, mine).forEach(([s, act, v]) => { const r = act === 'del' ? theirs[s].find(x => x.id === v) : v; if (r) dirty.add(bucket(s, r)); });
    for (const id of dirty) {
      const s = id.split('~')[0], rows = clone(mine[s].filter(r => bucket(s, r) === id));
      await db.doc(col + '/' + id).set({ rows }); docs.set(id, rows);
    }
    at = Date.now();
  }
  function now() {
    if (!listo || isDemo()) return Promise.resolve();
    if (running) { again = true; return running; }
    clearTimeout(timer);
    running = push().then(() => { error = null; }, e => { fail(e); if (error.kind === 'offline') setTimeout(now, 8000); }).finally(() => { running = null; if (again) { again = false; now(); } syncChanged(); });
    return running;
  }
  let chain = Promise.resolve();
  function received(snap) {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return; // solo cuenta lo que confirma la cuenta
    const rows = snap.docs.map(d => [d.id, clone((d.data() || {}).rows || [])]);
    chain = chain.then(async () => {
      if (isDemo()) { docs = new Map(rows); return; }
      docs = new Map(rows); await applyRemote(check(joined())); at = Date.now(); error = null;
      if (!listo) { listo = true; ui.stale = false; if (!$('#dlg').open) render(); } else refreshIfStale();
      now();
    }).catch(e => { fail(e); render(); });
  }
  function listen() {
    if (!db || !uid) { error = { kind: 'data', msg: 'No puedo abrir los datos de tu cuenta. Entra en claude.ai con tu sesión iniciada y recarga.' }; render(); return; }
    setTimeout(() => { if (!listo) { slow = true; render(); } }, 10000);
    db.collection(col).onSnapshot(received, e => { fail(e); render(); });
  }

  /* ---- Conexión ---- */
  async function start() {
    const use = n => self.claude && self.claude.use ? self.claude.use(n).catch(() => null) : Promise.resolve(null);
    const s = use('sample').then(x => { sample = x; if (S && S.habits && route() === 'ayudante' && !$('#dlg').open) render(); });
    use('downloads').then(x => { saves = x; });
    const [u, d] = await wait(Promise.all([use('user'), use('db')]), 20000) || [];
    db = d || null; uid = u ? await wait(u.id(), 10000) : null; col = 'data/users/' + uid; await wait(s, 3000);
  }
  Object.defineProperties(Llave, { on: { get: () => !!sample }, model: { get: () => MODELOS[0][0] }, key: { get: () => null }, start: { value: start }, clear: { value: async () => {} } });
  Object.defineProperties(Sync, { on: { get: () => !!(db && uid) }, info: { get: () => ({ at }) }, error: { get: () => error }, busy: { get: () => !!running },
    start: { value: async () => listen() }, now: { value: now }, soon: { value: () => {} }, touched: { value: () => { clearTimeout(timer); timer = setTimeout(now, 700); } },
    disconnect: { value: async () => { clearTimeout(timer); if (running) await running; const ids = docs ? [...docs.keys()] : []; listo = false; for (const id of ids) await db.doc(col + '/' + id).delete(); } } });
  addEventListener('pagehide', () => { if (timer) now(); });

  /* ---- Copia local por persona; si el navegador no la permite, basta con la memoria ---- */
  try { localStorage.getItem('x'); } catch (e) { const m = new Map(); Object.defineProperty(self, 'localStorage', { configurable: true, value: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => m.clear() } }); }
  const own = n => n === 'ritmo' && uid ? 'ritmo-' + uid : n, disk = { open: DB.open, destroy: DB.destroy }, RAM = new Map(); let ram = null, ramName = '';
  Object.defineProperty(DB, 'name', { get: ((g) => () => ram ? ramName : g.call(DB))(Object.getOwnPropertyDescriptor(DB, 'name').get) });
  DB.open = async n => {
    try { if (!ram) return await disk.open(own(n)); } catch (e) { console.warn('Sin copia local:', e && e.message); }
    ramName = own(n); if (!RAM.has(ramName)) RAM.set(ramName, new Map()); ram = RAM.get(ramName);
    const t = s => { if (!ram.has(s)) ram.set(s, new Map()); return ram.get(s); };
    DB.load = async () => Object.fromEntries(Logic.STORES.map(s => [s, clone([...t(s).values()])]));
    DB.write = async ops => ops.forEach(([s, act, v]) => act === 'del' ? t(s).delete(v) : t(s).set(v.id, clone(v)));
    DB.replaceAll = async data => Logic.STORES.forEach(s => { t(s).clear(); (data[s] || []).forEach(r => t(s).set(r.id, clone(r))); });
    DB.snapshots = async () => [...t('snapshots').values()];
  };
  DB.destroy = async n => ram ? void RAM.delete(own(n)) : disk.destroy(own(n));

  /* ---- Claude ---- */
  const MSG = { not_granted: 'No has permitido que Ritmo use Claude. Recarga la página, vuelve a pedirlo y pulsa permitir.', rate_limited: 'Has llegado al límite de uso de Claude por ahora. Inténtalo más tarde.', session_expired: 'Tu sesión de Claude ha caducado. Inicia sesión otra vez.', refused: 'Claude ha preferido no responder a esto. Prueba a explicarlo de otra forma.', sampling_disabled: 'Claude no está disponible en tu cuenta para esta página.', prompt_too_large: 'Has escrito demasiado texto. Acórtalo un poco.' };
  llamarIA = async (body, signal, onText) => {
    const kind = Object.keys(Ia.SCHEMAS).find(k => Ia.SCHEMAS[k] === body.output_config.format.schema);
    try {
      const r = await sample(Ia.manual(kind, body.messages[0].content), { signal, cache: false, onText: ({ text }) => onText(text.length) });
      if (r.truncated) throw { code: 'largo' }; return { text: r.text, cost: null };
    } catch (e) {
      if (e.code === 'cancelled') throw new DOMException('Cancelado', 'AbortError');
      console.warn(e.code, e.message); throw new Error(e.code === 'largo' ? 'La respuesta salió demasiado larga y se cortó. Pide algo más sencillo.' : MSG[e.code] || 'Claude no pudo terminar. Inténtalo otra vez.');
    }
  };
  download = async (filename, data) => {
    if (!saves) return toast('Aquí no se pueden descargar archivos.', null, true);
    try { await saves.save({ filename, data }); } catch (e) { console.warn(e.code, e.message); toast('El archivo no se ha descargado.', null, true); }
  };
  Object.assign(A, { reload: () => location.reload(), iaKey: () => {}, syncForm: () => {} });

  return {
    get listo() { return listo; },
    espera: () => `<div class="welcome"><h1>${error ? 'No puedo abrir tus datos' : 'Abriendo tu registro…'}</h1><p>${esc(error ? error.msg : slow ? 'Tarda más de lo normal. Sigo intentándolo; comprueba tu conexión.' : 'Busco tus datos en tu cuenta de Claude.')}</p>${error ? btn('reload', 'Recargar', { cls: 'btn primary' }) : '<div class="bar run"><i></i></div>'}</div>`
  };
})();
