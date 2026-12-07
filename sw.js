
/* Kids Tracing Slate PWA service worker */

const CACHE_NAME = "1.7.1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./fonts/Lohit-Kannada.ttf",
  "./fonts/Navilu.ttf",
  "./fonts/Gari.ttf",
  "./data/lohit-strokes.json"
];

self.addEventListener("install", (event) => {
  // Do not activate immediately. Let the user choose when to refresh.
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => caches.keys())
      .then((keys) => {
        // One-time bootstrap: existing 1.6.4 clients do not yet contain
        // the in-app update prompt, so activate this release automatically.
        if (keys.includes("1.6.4")) {
          return self.skipWaiting();
        }
      })
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const requestUrl = new URL(event.request.url);

  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request)
        .then((networkResponse) => {
          // Cache successful same-origin GET responses for offline use.
          if (networkResponse && networkResponse.ok) {
            const responseCopy = networkResponse.clone();

            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseCopy);
            });
          }

          return networkResponse;
        })
        .catch(() => {
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }

          throw new Error(
            "Network unavailable and resource is not cached"
          );
        });
    })
  );
});
