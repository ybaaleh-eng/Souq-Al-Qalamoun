
const CACHE_NAME = "souq-al-qalamoun-online-v2";

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys.map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, {cache: "no-store"})
        .catch(() => new Response(
          `<!DOCTYPE html>
          <html lang="ar" dir="rtl">
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <body style="font-family:Arial;text-align:center;padding:40px">
          <h2>📡 سوق القلمون</h2>
          <p>يرجى الاتصال بالإنترنت لاستخدام التطبيق.</p>
          <button onclick="location.reload()">إعادة المحاولة</button>
          </body></html>`,
          {
            status: 503,
            headers: {"Content-Type":"text/html; charset=utf-8"}
          }
        ))
    );
    return;
  }

  event.respondWith(fetch(request));
});
