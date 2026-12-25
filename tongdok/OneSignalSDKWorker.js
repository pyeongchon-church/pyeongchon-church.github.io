// 평촌감리교회 온집 — 서비스 워커 (알림 + 첫 화면 저장)
// ① 알림: OneSignal 알림 기능을 불러옵니다. (알림을 켠 휴대폰에만 알림이 옵니다)
importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');

// ② 첫 화면 저장: 껍데기 파일(첫 화면, 아이콘)만 저장. 통독 내용은 항상 구글 시트에서 새로 받아옵니다.
const CACHE = 'tongdok-shell-v11', FONTS = 'tongdok-font-v1';   // 글꼴 파일 내용을 바꾸면 FONTS 번호도 올려 주세요
const WAIT = 2500;   // 첫 화면을 인터넷에서 기다리는 시간(0.001초)
const FILES = ['./', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => /^tongdok-(shell|font)-/.test(k) && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 같은 주소의 껍데기 파일만 다뤄요. (통독 내용은 구글에서 늘 새로 받아요. 여기서는 만지지도 저장하지도 않아요)
//   첫 화면   인터넷 먼저. 2.5초 안에 답이 없거나 끊겨 있으면 저장본을 먼저 보여 주고, 새 것은 뒤에서 받아 다음에 써요
//   글꼴 조각  내용이 바뀌지 않으니 저장본 먼저
//   그 밖     저장본이 있으면 바로 쓰고, 뒤에서 새 것을 받아 둬요
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('OneSignal') >= 0) return;
  const font = /\.woff2$/.test(url.pathname), page = e.request.mode === 'navigate';
  const net = () => fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(font ? FONTS : CACHE).then((c) => c.put(e.request, copy)).catch(() => {})); }
    return res;
  });
  const saved = () => caches.match(e.request, { ignoreSearch: page }).then((r) => r || (page ? caches.match('./index.html') : undefined));
  e.respondWith((async () => {
    if (!page) {
      const r = await saved();
      if (r) { if (!font) e.waitUntil(net().catch(() => {})); return r; }
      return net().catch(() => caches.match(e.request, { ignoreSearch: true }).then((x) => x || Response.error()));
    }
    const job = net(); e.waitUntil(job.catch(() => {}));
    const slow = new Promise((ok) => setTimeout(() => saved().then(ok, () => ok(undefined)), WAIT));
    try { const r = await Promise.race([job, slow]); return r || await job; }
    catch (x) { return (await saved()) || Response.error(); }
  })());
});
