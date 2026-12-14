// 평촌감리교회 평촌 사랑방 — 서비스 워커 (알림 + 첫 화면 저장)
// ① 알림: OneSignal 알림 기능을 불러옵니다. (알림을 켠 휴대폰에만 알림이 옵니다)
importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');

// ② 첫 화면 저장: 껍데기 파일(첫 화면, 아이콘)만 저장. 통독 내용은 항상 구글 시트에서 새로 받아옵니다.
const CACHE = 'tongdok-shell-v6';
const FILES = ['./', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.indexOf('tongdok-shell-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 같은 주소의 껍데기 파일만: 인터넷 먼저, 안 되면 저장본
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('OneSignal') >= 0) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then((r) => r || caches.match('./index.html')))
  );
});
