// Hält die App im Speicher, damit sie am Berg ohne Netz läuft.
const STAND = "152254a868", CACHE = "ski-" + STAND, LISTE = ["./", "start.601d4d5524.js", "app.3eed8bb108.js", "huelle.138c589113.js", "rechner.287aea7102.js", "netz.b2a81f0df5.json", "pisten.f3372925e5.json", "berg.6683bf53cf.json", "app.webmanifest", "symbol-180.png", "symbol-192.png"];
self.addEventListener("install", e => e.waitUntil((async () => { const c = await caches.open(CACHE); for (const n of LISTE) if (!(await c.match(n))) { const alt = n !== "./" && await caches.match(n); if (alt) await c.put(n, alt); else await c.add(new Request(n, { cache: "reload" })); } await self.skipWaiting(); })()));
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("ski-") && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") return e.respondWith((async () => { const c = await caches.open(CACHE); try { const s = new AbortController(), t = setTimeout(() => s.abort(), 2500), a = await fetch(e.request.url, { signal: s.signal, cache: "no-cache" }); clearTimeout(t); if (a.ok) return a; } catch (x) {} return (await c.match("./")) || Response.error(); })());
  e.respondWith((async () => (await caches.match(e.request, { ignoreSearch: true })) || fetch(e.request))());
});
