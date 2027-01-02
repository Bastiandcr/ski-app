// Hält die App im Speicher, damit sie am Berg ohne Netz läuft.
const STAND = "0599195541", CACHE = "ski-" + STAND, LISTE = ["./", "start.65f146ba8c.js", "app.236536b8f4.js", "huelle.90966301d3.js", "rechner.17cd70ba03.js", "netz.e85cedf812.json", "pisten.7483f97e49.json", "berg.6683bf53cf.json", "app.webmanifest", "symbol-180.png", "symbol-192.png"];
self.addEventListener("install", e => e.waitUntil((async () => { const c = await caches.open(CACHE); for (const n of LISTE) if (!(await c.match(n))) { const alt = n !== "./" && await caches.match(n); if (alt) await c.put(n, alt); else await c.add(new Request(n, { cache: "reload" })); } await self.skipWaiting(); })()));
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("ski-") && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") return e.respondWith((async () => { const c = await caches.open(CACHE); try { const s = new AbortController(), t = setTimeout(() => s.abort(), 2500), a = await fetch(e.request.url, { signal: s.signal, cache: "no-cache" }); clearTimeout(t); if (a.ok) return a; } catch (x) {} return (await c.match("./")) || Response.error(); })());
  e.respondWith((async () => (await caches.match(e.request, { ignoreSearch: true })) || fetch(e.request))());
});
