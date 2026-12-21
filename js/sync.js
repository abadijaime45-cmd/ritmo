/* Sincronización opcional: un archivo cifrado en un repositorio privado de GitHub del usuario.
   GitHub solo ve texto cifrado. La clave de acceso y la de cifrado viven en una base de datos aparte
   y nunca entran en las copias de seguridad. */
const Sync = (() => {
  const API = 'https://api.github.com/repos/', FILE = 'ritmo.sync.json', NAME = 'ritmo-sync';
  let db = null, cfg = null, running = null, again = false, timer = null, error = null;
  const p = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const store = m => db.transaction('cfg', m).objectStore('cfg');
  const keep = async o => { cfg = { ...cfg, ...o }; await p(store('readwrite').put(cfg)); };
  const fail = (kind, msg) => Object.assign(new Error(msg), { kind });

  async function api(path, o = {}, c = cfg, raw) {
    let r;
    try { r = await fetch(API + c.repo + path, { ...o, cache: 'no-store', headers: { Authorization: 'Bearer ' + c.token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } }); }
    catch (e) { throw fail('offline', 'Sin conexión con GitHub. Se reintentará solo.'); }
    if (r.status === 401) throw fail('auth', 'GitHub rechaza la clave de acceso: puede haber caducado.');
    if (r.status === 403 || r.status === 429) throw fail(r.headers.get('x-ratelimit-remaining') === '0' || r.status === 429 ? 'offline' : 'auth', 'GitHub no permite la operación. Revisa que la clave tenga permiso «Contents: Read and write».');
    if (r.status === 404) throw fail('missing', 'No encuentro ese repositorio, o la clave no tiene acceso a él.');
    if (r.status === 409 || r.status === 422) throw fail('conflict', 'Otro dispositivo guardó a la vez.');
    if (!r.ok) throw fail('offline', 'GitHub no responde bien ahora mismo. Se reintentará solo.');
    return raw ? r.text() : r.json();
  }
  async function find(c) {
    try { const l = await api('/contents/', {}, c); return l.find(f => f.name === FILE) || null; }
    catch (e) { if (e.kind === 'missing') return null; throw e; } // repositorio recién creado, sin archivos
  }
  const read = async (c, sha) => JSON.parse(await api('/git/blobs/' + sha, {}, c, true));
  async function open(box, key) {
    let text; try { text = await Vault.open(box, key); } catch (e) { throw fail('phrase', 'La frase no abre los datos guardados en GitHub.'); }
    return Logic.validateBackup(JSON.parse(text));
  }
  const payload = () => Logic.validateBackup({ app: 'ritmo', version: 1, data: S });
  const dirty = v => v === undefined ? localStorage.getItem('ritmo-dirty') === '1' : v ? localStorage.setItem('ritmo-dirty', '1') : localStorage.removeItem('ritmo-dirty');

  async function pass() {
    const f = await find(cfg); let need = dirty() || !f;
    if (f && f.sha !== cfg.sha) {
      const remote = await open(await read(cfg, f.sha), cfg.key);
      await applyRemote(remote); need = Logic.mergeOps(remote, payload()).length > 0;
      await keep({ sha: f.sha });
    }
    if (need) {
      dirty(false);
      try {
        const box = await Vault.seal(JSON.stringify({ app: 'ritmo', version: 1, data: payload() }), cfg.key);
        const r = await api('/contents/' + FILE, { method: 'PUT', body: JSON.stringify({ message: 'Ritmo', content: btoa(JSON.stringify({ ...box, salt: cfg.salt })), ...(f ? { sha: f.sha } : {}) }) });
        await keep({ sha: r.content.sha });
      } catch (e) { dirty(true); throw e; }
      await compact().catch(console.warn);
    }
    await keep({ at: Date.now() });
  }
  // Una vez al mes se descarta el historial de versiones para que el repositorio no crezca sin fin.
  async function compact() {
    const month = TODAY.slice(0, 7); if (cfg.month === month) return;
    const branch = (await api('')).default_branch, ref = await api('/git/ref/heads/' + branch), tree = (await api('/git/commits/' + ref.object.sha)).tree.sha;
    const c = await api('/git/commits', { method: 'POST', body: JSON.stringify({ message: 'Ritmo', tree, parents: [] }) });
    await api('/git/refs/heads/' + branch, { method: 'PATCH', body: JSON.stringify({ sha: c.sha, force: true }) });
    await keep({ month });
  }
  async function cycle() {
    for (let i = 0; ; i++) { try { return await pass(); } catch (e) { if (e.kind !== 'conflict' || i >= 4) throw e; await new Promise(r => setTimeout(r, 300 + Math.random() * 900)); } }
  }
  const me = {
    get on() { return !!cfg; }, get info() { return cfg && { repo: cfg.repo, at: cfg.at }; }, get error() { return error; }, get busy() { return !!running; },
    async start() { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('cfg', { keyPath: 'id' }); db = await p(r); db.onversionchange = () => db.close(); cfg = await p(store('readonly').get('main')) || null; me.now(); },
    now() {
      if (!cfg || isDemo()) return Promise.resolve();
      if (running) { again = true; return running; }
      clearTimeout(timer);
      running = cycle().then(() => { error = null; }, e => { console.warn(e.message); error = { kind: e.kind || 'data', msg: e.kind ? e.message : 'Los datos recibidos no son válidos. No se ha cambiado nada.' }; })
        .finally(() => { running = null; if (again) { again = false; me.soon(); } syncChanged(); });
      return running;
    },
    soon() { if (!cfg || isDemo()) return; clearTimeout(timer); timer = setTimeout(me.now, 6000); },
    touched() { if (!isDemo()) { dirty(true); me.soon(); } },
    async connect(repo, token, phrase, repeat) {
      const c = { id: 'main', repo, token }, info = await api('', {}, c);
      if (!info.private) throw fail('public', 'Ese repositorio es público. Usa uno privado.');
      const f = await find(c); let salt, key;
      if (f) { const box = await read(c, f.sha); salt = box.salt; key = await Vault.derive(phrase, salt); await open(box, key); }
      else { if (phrase !== repeat) throw fail('phrase', 'Es el primer dispositivo: escribe la misma frase en los dos campos.'); salt = Vault.salt(); key = await Vault.derive(phrase, salt); }
      cfg = null; await keep({ ...c, key, salt, sha: null, at: null, month: TODAY.slice(0, 7) }); dirty(true); error = null;
      await me.now(); return error;
    },
    async disconnect() { clearTimeout(timer); if (running) await running; cfg = null; error = null; localStorage.removeItem('ritmo-dirty'); await p(store('readwrite').delete('main')); }
  };
  return me;
})();
