const CACHE = 'belarus-town-v9';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'music/OldForest.mp3'];
const OPTIONAL = ["portraits/p01.jpg","portraits/p02.jpg","portraits/p03.jpg","portraits/p04.jpg","portraits/p05.jpg","portraits/p06.jpg","portraits/p07.jpg","portraits/p08.jpg","portraits/p09.jpg","portraits/p10.jpg","portraits/p11.jpg","portraits/p12.jpg","portraits/p13.jpg"];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    await Promise.all(OPTIONAL.map((u) => c.add(u).catch(() => {})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(handle(e.request)); });
async function handle(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (!hit) {
    try {
      const res = await fetch(req);
      if (res.ok && res.status === 200 && new URL(req.url).origin === location.origin) cache.put(req, res.clone());
      return res;
    } catch (err) { return (await cache.match('index.html')) || Response.error(); }
  }
  const range = req.headers.get('range');   // iOS Safari просит аудио кусками (Range)
  if (range) {
    const buf = await hit.arrayBuffer();
    const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
    const s = m[1] ? parseInt(m[1], 10) : 0;
    const en = Math.min(m[2] ? parseInt(m[2], 10) : buf.byteLength - 1, buf.byteLength - 1);
    return new Response(buf.slice(s, en + 1), { status: 206, statusText: 'Partial Content', headers: {
      'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': 'bytes ' + s + '-' + en + '/' + buf.byteLength,
      'Content-Length': String(en - s + 1) } });
  }
  return hit;
}
