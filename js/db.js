/* Almacenamiento: IndexedDB del propio navegador. Nada sale del dispositivo. */
const DB = (() => {
  let db = null, name = '';
  const ALL = Logic.STORES.concat('snapshots');
  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const finish = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error || new Error('Operación cancelada')); });
  return {
    get name() { return name; },
    async open(n) {
      if (db) db.close();
      name = n;
      const r = indexedDB.open(n, 2);
      r.onupgradeneeded = () => ALL.forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); });
      db = await req(r);
      db.onversionchange = () => db.close();
    },
    async load() {
      const tx = db.transaction(Logic.STORES), out = {};
      await Promise.all(Logic.STORES.map(async s => { out[s] = await req(tx.objectStore(s).getAll()); }));
      return out;
    },
    // Todos los cambios de una acción van en una sola transacción: o se guardan todos o ninguno.
    async write(ops) {
      const tx = db.transaction([...new Set(ops.map(o => o[0]))], 'readwrite');
      ops.forEach(([s, act, v]) => act === 'del' ? tx.objectStore(s).delete(v) : tx.objectStore(s).put(v));
      await finish(tx);
    },
    async replaceAll(data) {
      const tx = db.transaction(Logic.STORES, 'readwrite');
      Logic.STORES.forEach(s => { const st = tx.objectStore(s); st.clear(); (data[s] || []).forEach(r => st.put(r)); });
      await finish(tx);
    },
    async snapshots() { return req(db.transaction('snapshots').objectStore('snapshots').getAll()); },
    async destroy(n) { if (db && n === name) { db.close(); db = null; } await req(indexedDB.deleteDatabase(n)); }
  };
})();

/* Cifrado opcional de las copias: AES-GCM con clave derivada de la frase (PBKDF2). */
const Vault = (() => {
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), ROUNDS = 600000;
  const key = async (pass, salt, use) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [use]);
  // Comprimir antes de cifrar reduce mucho lo que se sube en cada sincronización.
  const pipe = async (u8, s) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(s)).arrayBuffer());
  return {
    salt: () => b64(crypto.getRandomValues(new Uint8Array(16))),
    async derive(pass, salt) { return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un(salt), iterations: ROUNDS }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); },
    async seal(text, k) { const iv = crypto.getRandomValues(new Uint8Array(12)), z = await pipe(new TextEncoder().encode(text), new CompressionStream('gzip')); return { app: 'ritmo-sync', v: 1, iv: b64(iv), box: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, z))) }; },
    async open(o, k) { return new TextDecoder().decode(await pipe(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(o.iv) }, k, un(o.box)), new DecompressionStream('gzip'))); },
    async lock(text, pass) {
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pass, salt, 'encrypt'), new TextEncoder().encode(text));
      return JSON.stringify({ app: 'ritmo', encrypted: 1, salt: b64(salt), iv: b64(iv), box: b64(new Uint8Array(box)) });
    },
    async unlock(o, pass) {
      try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(o.iv) }, await key(pass, un(o.salt), 'decrypt'), un(o.box))); }
      catch (e) { throw new Error('La frase no es correcta o el archivo está dañado.'); }
    }
  };
})();
