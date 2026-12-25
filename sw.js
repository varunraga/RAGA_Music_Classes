const CACHE_NAME = 'raga-v20261225h';
// the tala hand pictures (img/hand/): clap, finger, wave and palm frames
const HAND_FRAMES = [];
(function(){
  const pad = n => String(n).padStart(2,'0');
  for(let i=0;i<12;i++) HAND_FRAMES.push('./img/hand3/h_'+pad(i)+'.webp');
  ['little','ring','middle','index','thumb'].forEach(f=>{ for(let i=0;i<12;i++) HAND_FRAMES.push('./img/hand3/g_'+f+'_'+pad(i)+'.webp'); for(let i=0;i<3;i++) HAND_FRAMES.push('./img/hand3/s_'+f+'_'+pad(i)+'.webp'); });
  for(let i=0;i<24;i++){ const v = [5,6,13,14,17,18,20,21,22].includes(i) ? '-v2' : ''; HAND_FRAMES.push('./img/hand3/wu_'+pad(i)+v+'.webp'); HAND_FRAMES.push('./img/hand3/wd_'+pad(i)+v+'.webp'); }
  for(let i=0;i<8;i++) HAND_FRAMES.push('./img/hand3/pb_'+pad(i)+'.webp');
  ['little','ring','middle','index','thumb'].forEach(f=>{ for(let i=0;i<12;i++) HAND_FRAMES.push('./img/hand3/m_'+f+'_'+pad(i)+'.png'); });   // finger shapes for the colour change on the tick
  // the illustrated hand (img/hand4/)
  for(let i=0;i<12;i++) HAND_FRAMES.push('./img/hand4/h_'+pad(i)+'.webp');
  ['little','ring','middle','index','thumb'].forEach(f=>{ for(let i=0;i<12;i++) HAND_FRAMES.push('./img/hand4/g_'+f+'_'+pad(i)+'.webp'); for(let i=0;i<3;i++) HAND_FRAMES.push('./img/hand4/s_'+f+'_'+pad(i)+'.webp'); });
  for(let i=0;i<24;i++){ HAND_FRAMES.push('./img/hand4/wu_'+pad(i)+'.webp'); HAND_FRAMES.push('./img/hand4/wd_'+pad(i)+'.webp'); }
  for(let i=0;i<8;i++) HAND_FRAMES.push('./img/hand4/pb_'+pad(i)+'.webp');
  for(let i=0;i<6;i++) HAND_FRAMES.push('./img/hand4/pr_'+pad(i)+'.webp');
  ['little','ring','middle','index','thumb'].forEach(f=>{ for(let i=0;i<12;i++) HAND_FRAMES.push('./img/hand4/m_'+f+'_'+pad(i)+'.png'); });
})();
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './raga-app-192.png',
  './raga-app-512.png',
  './raga-app-192-maskable.png',
  './raga-app-512-maskable.png',
  './raga-app-180.png',
  './raga-app-64.png',
  './img/snd-classic-v1.webp',
  './img/tp-icon-v2.webp',
  './img/tp-art-192-v2.webp',
  './img/tp-art-512-v2.webp',
  './img/ic-mic-v1.webp',
  './img/mt-art-192-v1.webp',
  './img/vsw-hand-v2.webp',
  './img/vsw-circle-v1.webp',
  './img/snd-manjira-v2.webp',
  './img/snd-mridangam-v1.webp',
  ...HAND_FRAMES,
  './audio/manjira-closed-v2.mp3',
  './audio/manjira-open-v2.mp3',
  './audio/mridangam-b-v1.mp3',
  './audio/mridangam-c-v1.mp3',
  './audio/mridangam-csh-v1.mp3',
  './audio/mridangam-d-v1.mp3',
  './audio/mridangam-dsh-v1.mp3',
  './audio/mridangam-e-v1.mp3',
  // Libraries kept in this repo (vendor folder) — cached so the app works offline from the very first load
  './vendor/exceljs.min.js',
  './vendor/pdf-lib.min.js',
  './vendor/pdf.min.js',
  './vendor/pdf.worker.min.js',
  './vendor/fontkit.umd.min.js',
  './vendor/lame.min.js',
  './vendor/DejaVuSansMono.ttf',
  './vendor/DejaVuSansMono-Bold.ttf',
  // Original online copies (used only if a vendor file is missing) — cached so the app works offline after the first load
  'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.0/lame.min.js',
  'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js',
  'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSansMono.ttf',
  'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSansMono-Bold.ttf'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      // Cache each resource independently instead of cache.addAll(), which fails the ENTIRE
      // install if even one URL fails — a real risk here since several of these are third-party
      // CDN resources (network hiccup, temporary CDN outage, etc.). Promise.allSettled means one
      // failing resource just means that one resource isn't cached yet; everything else still is,
      // and the app still installs and works.
      const results = await Promise.allSettled(PRECACHE_URLS.map(url => cache.add(url)));
      const failed = results.filter(r => r.status === 'rejected');
      if (failed.length) {
        console.warn('Service worker: ' + failed.length + ' of ' + PRECACHE_URLS.length + ' precache resource(s) failed — continuing anyway, they\'ll be cached on first successful fetch instead');
      }
    })
  );   // a new version waits until you tap "Update now" in the app: it never takes over (and restarts the app) by itself
});

self.addEventListener('message', event => { if(event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      // Only RAGA's own old app copies. Other apps on varunraga.github.io (e.g. Svara Raga Laya)
      // share this storage, RAGA's prepared tanpura loops (raga-tanpura-loops-*) and the safety copy of its data (raga-data-*) are kept too.
      keys.filter(k => k !== CACHE_NAME && k.startsWith('raga-') && !k.startsWith('raga-tanpura-loops-') && !k.startsWith('raga-data-')).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Google APIs (Drive, OAuth) — always network, never cache
  if (url.hostname.includes('googleapis.com') || url.hostname.includes('google.com')) return;

  // App shell (index.html, manifest, icons) — network-first, fall back to cache
  if (url.origin === location.origin) {
    event.respondWith(
      fetch(event.request).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return resp;
      }).catch(() => caches.match(event.request))
    );
    return;
  }

  // CDN resources — cache-first (they're versioned URLs, content never changes)
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return resp;
      });
    })
  );
});
