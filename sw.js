// Keeps the app files on the phone so it opens without internet. Records are kept by Firestore, not here.
const C = 'le-1.13.0', FILES = ['./', 'index.html', 'app.css', 'js/app.js', 'js/ui.js', 'js/scenes.js', 'js/staff.js', 'js/calc.js', 'js/store.js', 'js/files.js', 'js/gcal.js', 'js/config.js', 'js/demo.js', 'lib/firebase.js', 'lib/jspdf.umd.min.js', 'lib/html2canvas.min.js', 'icons/logo.png', 'icons/icon-192.png', 'manifest.webmanifest', ...['Light', 'Regular', 'Medium', 'Bold'].map(x => `fonts/Ubuntu-${x}.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('le-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
// The app moved from /lalitha/ to /lalithaapp/. When the old address is gone, open the new one.
const NEW = location.origin + '/lalithaapp/', moved = () => !registration.scope.startsWith(NEW) && fetch(NEW + 'version.json', { cache: 'no-store' }).then(r => r.ok, () => false);
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope) || u.pathname.endsWith('version.json')) return;
  // Newest file when online, saved copy when the internet is slow or off.
  e.respondWith((async () => { const c = await caches.open(C), hit = await c.match(e.request, { ignoreSearch: true }); const net = fetch(e.request, e.request.cache === 'reload' ? {} : { cache: 'no-cache' }).then(async r => { if (r.ok) c.put(e.request, r.clone()); else if (r.status === 404 && e.request.mode === 'navigate' && await moved()) return Response.redirect(NEW, 302); return r; }); if (!hit) return net; net.catch(() => {}); return Promise.race([net.catch(() => hit), new Promise(r => setTimeout(() => r(hit), 2500))]); })());
});
