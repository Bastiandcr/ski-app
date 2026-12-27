const DATEIEN = {"app": "app.26ce026e02.js", "huelle": "huelle.90966301d3.js", "rechner": "rechner.62e32294f3.js", "berg": "berg.6683bf53cf.json", "pisten": "pisten.f3372925e5.json", "netz": "netz.3f3d27d28f.json", "stand": "9687a25ef2", "groesse": {"berg.6683bf53cf.json": 12416328, "pisten.f3372925e5.json": 743096, "netz.3f3d27d28f.json": 92121}};
// Startseite: erst installieren, dann Karte und Pisten einmal laden, danach läuft alles ohne Netz.
(() => {
const NATIV = !!window.NATIV, $ = i => document.getElementById(i), alsApp = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches, apfel = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
let einbau = null; addEventListener("beforeinstallprompt", e => { e.preventDefault(); einbau = e; $("einbau").hidden = false; });
const CACHE = "ski-" + DATEIEN.stand;
async function hole(name, anteil) { // aus dem Speicher, sonst aus dem Netz mit Fortschritt
  const c = NATIV || !window.caches ? null : await caches.open(CACHE).catch(() => null), da = c && (await c.match(name) || await caches.match(name)); if (da) { anteil(1); if (!(await c.match(name))) await c.put(name, da.clone()).catch(() => {}); return da.json(); }
  const a = await fetch(name); if (!a.ok) throw new Error("netz"); const l = a.body.getReader(), teile = []; let n = 0;
  for (;;) { const { done, value } = await l.read(); if (done) break; teile.push(value); n += value.length; anteil(Math.min(.99, n / DATEIEN.groesse[name])); }
  const b = new Blob(teile, { type: "application/json" }); if (c) await c.put(name, new Response(b, { headers: { "content-type": "application/json" } })).catch(() => {}); anteil(1); return JSON.parse(await b.text());
}
async function los() {
  document.body.classList.remove("einladung"); const l = $("laedt"), p = {}, zeige = () => { const g = Object.values(DATEIEN.groesse).reduce((a, b) => a + b), s = Object.entries(p).reduce((a, [k, v]) => a + v * DATEIEN.groesse[k], 0) / g; l.textContent = NATIV ? "Berg wird aufgebaut …" : s < 1 ? "Karte wird geladen, nur beim ersten Mal … " + Math.round(s * 100) + " %" : "Berg wird aufgebaut …"; };
  const h = n => hole(n, x => { p[n] = x; zeige(); });
  try {
    const [daten, netz, berg] = await Promise.all([h(DATEIEN.pisten), h(DATEIEN.netz), h(DATEIEN.berg)]), w = new Worker(DATEIEN.rechner), b = await new Promise((ja, nein) => { w.onmessage = e => ja(e.data); w.onerror = nein; w.postMessage({ art: "start", daten, nativ: NATIV }); });
    const lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, r = lies("ski-route");
    window.DATEN = { r: b.r, k: b.k, n: netz, t: berg, z: r && r.tag === new Date().toDateString() ? r.route : null, v: lies("ski-verlauf") || [], f: lies("ski-freunde") || {} }; window.RECHNER = w; window.WEGSCHLUESSEL = b.schluessel;
    for (const s of [DATEIEN.app, DATEIEN.huelle]) await new Promise((ja, nein) => { const e = document.createElement("script"); e.src = s; e.onload = ja; e.onerror = nein; document.body.append(e); });
    if (!NATIV && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {}); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch (e) { l.textContent = navigator.onLine ? "Das Laden hat nicht geklappt. Schließ die App und öffne sie noch einmal." : "Beim ersten Mal brauchst du Internet. Verbinde dich und öffne die App noch einmal."; }
}
if (NATIV || alsApp || /[?&]ansehen\b/.test(location.search)) return los();
document.body.classList.add("einladung", apfel ? "apfel" : "sonst"); $("ansehen").onclick = los; $("einbau").onclick = async () => { einbau.prompt(); };
})();
