const CACHE_NAME = "pixel-dream-shell-v28";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./script.js",
  "./home-shortcut.js",
  "./image-editor.js",
  "./brand-kit.js",
  "./studio.js",
  "./marketplace.js",
  "./video.js",
  "./pixel-art.js",
  "./exchange.js",
  "./ideas.js",
  "./turnstile.js",
  "./assistant.js",
  "./pwa.js",
  "./workspace.html",
  "./workspace.css",
  "./workspace.js",
  "./manifest.webmanifest",
  "./icons/pixel-dream-app.svg?v=3"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith("pixel-dream-shell-") && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Keep API requests and third-party resources out of the offline cache.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // Prefer the exact cached page (including workspace.html) when offline;
    // ignore query strings so links with tracking or UI parameters still work.
    const cachedPage = caches.match(request, { ignoreSearch: true });
    event.respondWith(
      fetch(request).catch(() =>
        cachedPage.then((cached) => cached || caches.match("./index.html"))
      )
    );
    return;
  }

  const cachedResponse = caches.match(request);
  const updateResponse = fetch(request)
    .then(async (response) => {
      if (response.ok && response.type === "basic") {
        const copy = response.clone();
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, copy);
      }
      return response;
    })
    .catch(async () => (await cachedResponse) || Response.error());

  // Keep the background cache write alive even when a cached response is
  // returned immediately to the page.
  event.waitUntil(updateResponse.then(() => undefined));
  event.respondWith(cachedResponse.then((cached) => cached || updateResponse));
});
