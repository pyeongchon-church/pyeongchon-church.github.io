// 갈피(새벽이슬 청년부 신약 QT) — 앱 껍데기용 서비스 워커
// 껍데기 파일(첫 화면, 아이콘)만 저장해 두고, QT 내용은 항상 구글 웹앱에서 새로 받아옵니다.
// 저장 이름은 'galpi-shell-'로 시작해요. 같은 사이트의 통독 앱(tongdok-shell-) 저장본은 건드리지 않아요.
const CACHE = 'galpi-shell-v4';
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

// 이 폴더(/qt/)의 껍데기 파일만: 인터넷 먼저, 안 되면 저장본
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(new URL('./', self.registration.scope).pathname) !== 0) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then((r) => r || caches.match('./index.html')))
  );
});
