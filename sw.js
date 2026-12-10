const CACHE_NAME = 'lantern-pier-v0.3.1-r1';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './data/balance.json',
  './data/fish.json',
  './data/spots.json',
  './data/weather.json',
  './data/shop.json',
  './data/decor.json',
  './data/badges.json',
  './src/main.js',
  './src/adapters/StorageAdapter.js',
  './src/adapters/AdsAdapter.js',
  './src/adapters/BillingAdapter.js',
  './src/adapters/ShareAdapter.js',
  './src/adapters/WakeLockAdapter.js',
  './src/adapters/AnonymousRetentionAdapter.js',
  './src/platform/PortalConfig.js',
  './src/i18n/i18n.js',
  './src/audio/SoundEngine.js',
  './src/core/Economy.js',
  './src/core/FishingEngine.js',
  './src/core/DailySystem.js',
  './src/core/VillageStats.js',
  './src/core/WeatherSystem.js',
  './src/core/BadgeSystem.js',
  './src/core/FocusTimer.js',
  './src/core/FestivalSystem.js',
  './src/render/FishArt.js',
  './src/render/PierRenderer.js',
  './assets/icons/favicon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    }),
  );
});
