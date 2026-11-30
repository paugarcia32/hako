const shareCache = "hako-share";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== "POST" ||
    url.origin !== self.location.origin ||
    url.pathname !== "/share"
  ) {
    return;
  }
  event.respondWith(stashShare(request));
});

async function stashShare(request) {
  const key = crypto.randomUUID();
  const form = await request.formData();
  const cache = await caches.open(shareCache);
  await cache.put(new URL(`/share/pending/${key}`, self.location.origin), new Response(form));
  return Response.redirect(new URL(`/share?pending=${key}`, self.location.origin), 303);
}
