// 갈피(새벽이슬 청년부 신약 QT) — 앱 껍데기용 서비스 워커
// 껍데기 파일(첫 화면, 아이콘)만 저장해 두고, QT 내용은 항상 구글 웹앱에서 새로 받아옵니다.
// 저장 이름은 'galpi-shell-'로 시작해요. 같은 사이트의 통독 앱(tongdok-shell-) 저장본은 건드리지 않아요.
const CACHE = 'galpi-shell-v5';
const FILES = ['./', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.indexOf('galpi-shell-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 이 폴더(/qt/)의 껍데기 파일만: 인터넷 먼저, 안 되면 저장본.
// 신호가 약한 곳(지하철 등)에서 답이 4초 넘게 없으면 저장본을 먼저 보여 주고, 새 파일은 뒤에서 받아 다음에 써요.
const SLOW_MS = 4000;
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(new URL('./', self.registration.scope).pathname) !== 0) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true })
    .then((r) => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined));
  const net = fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); }
    return res;
  });
  e.respondWith(new Promise((give) => {
    net.then(give, () => saved().then((r) => give(r || Response.error())));
    setTimeout(() => saved().then((r) => { if (r) give(r); }).catch(() => {}), SLOW_MS);
  }));
  e.waitUntil(net.then(() => {}, () => {}));
});
