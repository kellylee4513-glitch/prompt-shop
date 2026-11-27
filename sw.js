// 화면을 바꿔 올릴 때마다 CACHE 번호를 올려요
const CACHE = 'kok-v13';
const FILES = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/data.js', 'js/legal.js', 'js/kok.js', 'js/app.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'css/Pretendard-Regular.otf', 'css/Pretendard-Bold.otf', 'css/Pretendard-ExtraBold.otf'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
// 새 판을 먼저 받고, 안 되면(오프라인) 저장해 둔 걸 보여 줌
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return; // 결제창(토스)·서버 요청은 저장하지 않음
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
