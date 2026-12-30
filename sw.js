const CACHE_NAME = 'ferme-idle-v11';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './src/main.js',
  './src/state.js',
  './src/input.js',
  './src/data/items.js',
  './src/data/islands.js',
  './src/data/extraIslands.js',
  './src/data/upgrades.js',
  './src/systems/audio.js',
  './src/systems/movement.js',
  './src/systems/stack.js',
  './src/systems/production.js',
  './src/systems/sales.js',
  './src/systems/globalStaff.js',
  './src/systems/workers.js',
  './src/systems/pads.js',
  './src/render/camera.js',
  './src/render/effects.js',
  './src/render/spritePrimitives.js',
  './src/render/spritesWorld.js',
  './src/render/spritesActors.js',
  './src/render/sprites.js',
  './src/render/world.js',
  './src/render/entities.js',
  './src/render/ui.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => (res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Network-First (avec revalidation) + repli cache hors-ligne pour éviter les versions désynchronisées
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
