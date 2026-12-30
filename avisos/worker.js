/* Servicio de avisos de Ritmo para Cloudflare Workers.
   Guarda, por dispositivo, solo la hora y el nombre de lo que falta marcar, y manda la notificación a su hora.
   Necesita un almacén KV enlazado como RITMO y un disparador cada minuto (* * * * *). Las claves se crean solas. */
const ORIGEN = 'https://abadijaime45-cmd.github.io', APP = ORIGEN + '/ritmo/';
const DESTINOS = /^https:\/\/([\w-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
const te = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...l) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; l.forEach(x => { o.set(x, i); i += x.length; }); return o; };
const EC = { name: 'ECDH', namedCurve: 'P-256' }, FIRMA = { name: 'ECDSA', namedCurve: 'P-256' };

/* ---- Cifrado del mensaje (RFC 8291): solo el celular puede leerlo ---- */
async function hkdf(salt, ikm, info, n) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}
async function cifrar(texto, sub, par, salt = crypto.getRandomValues(new Uint8Array(16))) {
  par = par || await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const ua = un64(sub.keys.p256dh), mia = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) }, par.privateKey, 256));
  const ikm = await hkdf(un64(sub.keys.auth), comun, join(te.encode('WebPush: info\0'), ua, mia), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), join(te.encode(texto), new Uint8Array([2])));
  return join(salt, new Uint8Array([0, 0, 16, 0, mia.length]), mia, new Uint8Array(c));
}

/* ---- Identidad del servicio ante Apple y Google ---- */
async function claves(env, crear) {
  let v = await env.RITMO.get('vapid', 'json');
  if (!v && crear) {
    const p = await crypto.subtle.generateKey(FIRMA, true, ['sign', 'verify']);
    v = { pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)), priv: await crypto.subtle.exportKey('jwk', p.privateKey) };
    await env.RITMO.put('vapid', JSON.stringify(v));
  }
  return v;
}
async function enviar(sub, msg, v) {
  const k = await crypto.subtle.importKey('jwk', v.priv, FIRMA, false, ['sign']);
  const t = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(te.encode(JSON.stringify({ aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: APP })));
  const f = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(t)));
  const r = await fetch(sub.endpoint, { method: 'POST', body: await cifrar(JSON.stringify(msg), sub), headers: { Authorization: `vapid t=${t}.${f}, k=${v.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high' } });
  return r.status;
}

/* ---- Qué toca ahora ---- */
function ahora(ms, zona) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map(x => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}
function mensaje(u, ms) {
  const { dia, hora } = ahora(ms, u.zona), l = [...new Set((u.dias[dia] || []).filter(x => x.h === hora).map(x => x.n))];
  if (!l.length) return null;
  return l.length === 1 ? { title: 'Te falta: ' + l[0], body: 'Si ya lo hiciste, márcalo en Ritmo.' } : { title: `Te faltan ${l.length} hábitos`, body: l.join(', ').replace(/, ([^,]*)$/, ' y $1') + '. Si ya los hiciste, márcalos.' };
}

/* ---- Lo que se acepta de la app ---- */
function revisar(b) {
  const s = b && b.sub, ok = b && /^[\w-]{20,64}$/.test(b.id) && s && typeof s.endpoint === 'string' && s.endpoint.length < 1000 && DESTINOS.test(s.endpoint) && s.keys && /^[\w-]{87}$/.test(s.keys.p256dh) && /^[\w-]{22}$/.test(s.keys.auth) && b.dias && typeof b.dias === 'object';
  if (!ok) return null;
  try { ahora(0, b.zona); } catch (e) { return null; }
  const dias = {};
  Object.entries(b.dias).slice(0, 40).forEach(([d, l]) => { if (/^\d{4}-\d\d-\d\d$/.test(d) && Array.isArray(l)) dias[d] = l.slice(0, 80).filter(x => x && /^\d\d:\d\d$/.test(x.h) && typeof x.n === 'string').map(x => ({ h: x.h, n: x.n.slice(0, 80) })); });
  return { sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, zona: String(b.zona), dias };
}
const lista = async env => await env.RITMO.get('ids', 'json') || [];
async function quitar(env, id) { const l = await lista(env); if (l.includes(id)) await env.RITMO.put('ids', JSON.stringify(l.filter(x => x !== id))); await env.RITMO.delete('u:' + id); }

export default {
  async fetch(req, env) {
    const cab = { 'Access-Control-Allow-Origin': env.ORIGEN || ORIGEN, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store', Vary: 'Origin' };
    const di = (o, status = 200) => Response.json(o, { status, headers: cab });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });
    const ruta = new URL(req.url).pathname;
    try {
      if (req.method === 'GET' && ruta === '/') return di({ clave: (await claves(env, true)).pub });
      if (req.method !== 'POST') return di({ error: 'No existe.' }, 404);
      const txt = await req.text(); if (txt.length > 90000) return di({ error: 'Demasiado grande.' }, 413);
      const b = JSON.parse(txt), id = String(b.id || ''); if (!/^[\w-]{20,64}$/.test(id)) return di({ error: 'Datos no válidos.' }, 400);
      if (ruta === '/guardar') {
        const u = revisar(b); if (!u) return di({ error: 'Datos no válidos.' }, 400);
        const l = await lista(env);
        if (!l.includes(id)) { if (l.length >= 10) return di({ error: 'Ya hay demasiados dispositivos.' }, 403); await env.RITMO.put('ids', JSON.stringify([...l, id])); }
        await env.RITMO.put('u:' + id, JSON.stringify(u)); return di({ ok: true });
      }
      if (ruta === '/quitar') { await quitar(env, id); return di({ ok: true }); }
      if (ruta === '/prueba') {
        const u = revisar(b); if (!u || !(await lista(env)).includes(id)) return di({ error: 'Este dispositivo no está registrado.' }, 404);
        const s = await enviar(u.sub, { title: 'Los avisos ya funcionan', body: 'Así te voy a recordar lo que te falte marcar.' }, await claves(env)); return di({ ok: s < 300, estado: s });
      }
      return di({ error: 'No existe.' }, 404);
    } catch (e) { console.error(e); return di({ error: 'No se pudo.' }, 500); }
  },
  async scheduled(ev, env) {
    const v = await claves(env); if (!v) return;
    for (const id of await lista(env)) {
      try {
        const u = await env.RITMO.get('u:' + id, 'json'), m = u && mensaje(u, Math.round(ev.scheduledTime / 60000) * 60000); if (!m) continue;
        const s = await enviar(u.sub, m, v); if (s === 404 || s === 410) await quitar(env, id); else if (s >= 300) console.error('Aviso rechazado', s);
      } catch (e) { console.error(e); }
    }
  }
};
