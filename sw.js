const CACHE_NAME = 'currency-liquid-v8';
const APP_SHELL = [
    './',
    './index.html',
    './manifest.json',
    './icon.svg'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
    );
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Cache-First + עדכון שקט ברקע כדי למנוע המתנה לרשת והבזק לבן בפתיחה
    if (req.mode === 'navigate') {
        event.respondWith(
            caches.open(CACHE_NAME).then(cache =>
                cache.match('./index.html').then(cached => {
                    const networkUpdate = fetch(req).then(res => {
                        if (res && res.ok) cache.put('./index.html', res.clone());
                        return res;
                    }).catch(() => cached);

                    event.waitUntil(networkUpdate);
                    return cached || networkUpdate;
                })
            )
        );
        return;
    }

    event.respondWith(
        caches.match(req).then(cached => {
            const networkUpdate = fetch(req).then(res => {
                if (res && res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
                }
                return res;
            }).catch(() => cached);

            event.waitUntil(networkUpdate);
            return cached || networkUpdate;
        })
    );
});
