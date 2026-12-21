// L'app si apre subito, anche senza rete, dalla copia salvata; intanto controlla se c'è una versione nuova.
// I dati del foglio non passano da qui.
const NOME = 'radioweb-3';
const FILE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'logo-192.png', 'logo-512.png', 'logo-pieno.png', 'logo-apple.png', 'logo-testa.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(NOME).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('radioweb-') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

async function rinnova(chiave) {
  const c = await caches.open(NOME), nuova = await fetch(chiave, { cache: 'no-cache' });
  if (!nuova.ok) return nuova;
  const prima = await c.match(chiave), copia = nuova.clone();
  if (prima && /html|javascript/.test(nuova.headers.get('content-type') || '')) {
    const [a, b] = await Promise.all([prima.text(), nuova.clone().text()]);
    if (a !== b) { await c.put(chiave, copia); (await self.clients.matchAll()).forEach(t => t.postMessage('nuova')); return nuova; }
  }
  await c.put(chiave, copia);
  return nuova;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const chiave = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).href : u.origin + u.pathname;
  const rete = rinnova(chiave);
  e.waitUntil(rete.catch(() => {}));
  e.respondWith(caches.open(NOME).then(c => c.match(chiave)).then(r => r || rete));
});
