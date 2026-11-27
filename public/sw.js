// 정적 파일만 캐시. /api, /.netlify 응답(개인 질문·공공데이터)은 절대 캐시하지 않음.
const V = "v1", STATIC = ["/", "/app.css", "/app.js", "/offline.html", "/icon.svg"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(STATIC))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/.netlify")) return;
  if (e.request.mode === "navigate") { e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html"))); return; }
  e.respondWith(caches.match(e.request).then((c) => c || fetch(e.request)));
});
