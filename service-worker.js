/* Keep static page shells ready for quick navigation; private and live data is not cached. */
const CACHE_NAME = "classpulse-shell-v2";
const ROUTES = [
  "index.html",
  "student/home.html",
  "student/course.html",
  "student/attendance.html",
  "student/homework.html",
  "student/questions.html",
  "student/scan.html",
  "lecturer/courses.html",
  "lecturer/course.html",
  "lecturer/attendance.html",
  "lecturer/homework.html",
  "lecturer/inbox.html",
  "lecturer/live.html",
  "lecturer/questions.html",
  "lecturer/requests.html",
  "lecturer/roster.html",
  "lecturer/summaries.html",
];

const scoped = (path) => new URL(path, self.registration.scope);
const cacheKey = (request, ignoreSearch = false) => {
  const url = new URL(request.url);
  if (ignoreSearch) url.search = "";
  url.hash = "";
  return new Request(url.href, { method: "GET" });
};

self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) =>
              name.startsWith("classpulse-shell-") && name !== CACHE_NAME,
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "WARM_ROUTES") return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Two requests at a time keep this background work gentle on 3G connections.
      for (let i = 0; i < ROUTES.length; i += 2) {
        await Promise.all(
          ROUTES.slice(i, i + 2).map(async (route) => {
            const key = cacheKey({ url: scoped(route).href }, true);
            if (await cache.match(key)) return;
            try {
              const response = await fetch(key);
              if (response.ok && response.type === "basic")
                await cache.put(key, response.clone());
            } catch (error) {
              // A later visit or idle warm-up can fill this route when online.
            }
          }),
        );
      }
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(new URL(self.registration.scope).pathname)
  )
    return;
  const navigation =
    request.mode === "navigate" || request.destination === "document";
  const staticAsset = ["style", "script", "image", "font"].includes(
    request.destination,
  );
  if (!navigation && !staticAsset) return;

  // Stale-while-revalidate: render a cached shell immediately, then refresh it quietly.
  const key = cacheKey(request, navigation);
  if (staticAsset) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(key);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) await cache.put(key, response.clone());
          return response;
        } catch (error) {
          return Response.error();
        }
      })(),
    );
    return;
  }

  const refresh = fetch(request)
    .then(async (response) => {
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(key, response.clone());
      }
      return response;
    })
    .catch(() => null);
  event.waitUntil(refresh.then(() => undefined));
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(key)) || (await refresh) || Response.error();
    })(),
  );
});
