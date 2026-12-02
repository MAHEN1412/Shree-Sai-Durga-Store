// Minimal service worker: lets Android install the site as an app and shows an
// offline message instead of the browser's error page. Data is always fetched live.
const OFFLINE_HTML = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<body style="font-family:sans-serif;text-align:center;padding:48px 16px;color:#1c1917">
<h2>You are offline</h2><p>Please check your internet connection and try again.</p>
<button onclick="location.reload()" style="padding:10px 20px;border:0;border-radius:8px;background:#15803d;color:#fff;font-weight:600">Retry</button></body>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () => new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } }),
    ),
  );
});
