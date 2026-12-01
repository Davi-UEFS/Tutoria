const CACHE_NAME = 'tutoria-app-shell-v1';
const APP_SHELL_URL = '/';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.add(APP_SHELL_URL))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => key.startsWith('tutoria-app-shell-') && key !== CACHE_NAME)
                    .map((key) => caches.delete(key)),
            ))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const requestUrl = new URL(request.url);

    if (
        request.method !== 'GET'
        || requestUrl.origin !== self.location.origin
        || requestUrl.pathname.startsWith('/api/')
    ) {
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).then(async (response) => {
                if (response.ok) {
                    const copy = response.clone();
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(APP_SHELL_URL, copy);
                }
                return response;
            })
                .catch(async () => (await caches.match(APP_SHELL_URL)) ?? Response.error()),
        );
        return;
    }

    if (requestUrl.pathname.startsWith('/assets/')) {
        event.respondWith(
            caches.match(request).then(async (cachedResponse) => {
                if (cachedResponse) return cachedResponse;

                const response = await fetch(request);
                if (response.ok) {
                    const copy = response.clone();
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(request, copy);
                }
                return response;
            }),
        );
    }
});
