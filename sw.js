// 탑정호 둘레길 런 서비스 워커
// 게임 파일은 항상 인터넷에서 새로 받고(새 버전이 바로 보이게), 연결이 없을 때만 저장해 둔 것을 쓴다.
// three.js, PeerJS, 글꼴처럼 주소에 버전이 박힌 외부 파일은 한 번 받으면 저장해 둔 것을 쓴다.
const CACHE = 'tj-run-v2';
const CDN = ['cdnjs.cloudflare.com', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './manifest.webmanifest', './icons/icon-192.png'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // GitHub Pages는 10분 캐시를 허락하므로, 매번 서버에 바뀌었는지 확인하게 한다(no-cache).
    e.respondWith(fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? './' : req, copy)); }
      return res;
    }).catch(() => caches.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true })));
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
  // 그 밖의 요청(TURN 접속 정보, PeerJS 서버)은 건드리지 않는다.
});
