// Was sonst Scriptable und Overland tun: Standort mitschreiben, speichern, Taschenmodus.
(() => {
const w = window.RECHNER, sichere = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let letzte = null, letzterPunkt = 0, gemalt = 0, rechnet = false, rechenzeit = 300, naechste = 0, fehler = "", seit = null, sperre = null, dunkelSeit = 0, wegSeit = 0, pause = 0, uhr = null;
// Safari meldet keine Genauigkeit des Tempos. Bei gutem Standort gilt es als brauchbar, sonst zählt es nicht.
const zeile = p => { const c = p.coords, z = v => typeof v === "number" && isFinite(v) ? v : -1; return JSON.stringify({ type: "Feature", geometry: { type: "Point", coordinates: [c.longitude, c.latitude] }, properties: { timestamp: new Date(p.timestamp).toISOString(), altitude: typeof c.altitude === "number" ? c.altitude : null, speed: z(c.speed), course: z(c.heading), horizontal_accuracy: c.accuracy, speed_accuracy: c.accuracy <= 20 ? 1 : 4 } }); };
function punkt(p) {
  const t = Math.min(p.timestamp, Date.now()); fehler = ""; if (t - letzterPunkt < 700) return; letzterPunkt = t; letzte = p; if (!seit) seit = t; w.postMessage({ art: "punkt", t, zeile: zeile({ timestamp: t, coords: p.coords }) });
  if (!dunkel && p.coords.accuracy <= 25 && t - gemalt > 2000) { gemalt = t; position(p.coords.longitude, p.coords.latitude, p.coords.accuracy); } melde();
}
let beob = null; const beobachte = () => { if (!("geolocation" in navigator)) { fehler = "Dieses Gerät hat keinen Standort."; return melde(); } if (beob !== null) navigator.geolocation.clearWatch(beob); beob = navigator.geolocation.watchPosition(punkt, e => { fehler = e.code === 1 ? "nein" : letzterPunkt ? "" : "GPS wird gesucht …"; melde(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 }); };
function melde() { const t = $("warn"); if (fehler === "nein") t.textContent = "Standort ist nicht erlaubt. iPhone: Einstellungen › Datenschutz & Sicherheit › Ortungsdienste › Safari-Websites › Beim Verwenden, mit Genauer Standort. Dann die App neu öffnen."; else if (!r.punkte && !letzte) t.textContent = fehler || "GPS wird gesucht …"; else if (/GPS wird gesucht|nicht erlaubt/.test(t.textContent)) t.textContent = ""; karte(); }
w.onmessage = e => { const m = e.data; if (m.art === "voll") { $("quelle").before(el("p", "hinweis", "Der Speicher ist voll. Die Aufzeichnung wird gerade nicht gesichert.")); return; } if (m.art !== "stand") return; rechnet = false; rechenzeit = m.ms; naechste = Date.now() + Math.max(dunkel ? 60000 : 12000, m.ms * 25); neu(m.r); if (letzte && Date.now() - letzterPunkt < 30000 && letzte.coords.accuracy <= 25 && !dunkel) position(letzte.coords.longitude, letzte.coords.latitude, letzte.coords.accuracy); melde(); if (dunkel) schwarz(); };
setInterval(() => { if (!rechnet && letzterPunkt && Date.now() >= naechste && !document.hidden) { rechnet = true; w.postMessage({ art: "rechne" }); } const s = routeStand(); if (typeof s === "string") { const n = JSON.parse(s); sichere("ski-route", { tag: new Date().toDateString(), route: n || null }); if (n && n.verlauf) sichere("ski-verlauf", n.verlauf); } const a = wunsch(); if (a) for (const x of JSON.parse(a)) if (x.merke) sichere("ski-freunde", x.merke); }, 500);
// ---------- Taschenmodus: offen bleiben, schwarz, unempfindlich gegen Berührung ----------
const box = $("dunkel"), halte = $("halten");
async function wach() { try { sperre = await navigator.wakeLock.request("screen"); sperre.addEventListener("release", () => { sperre = null; if (dunkel && !document.hidden) setTimeout(wach, 500); }); } catch (e) { sperre = null; } schwarz(); }
function schwarz() {
  const d = new Date(), z = n => String(n).padStart(2, "0"), alt = letzterPunkt ? Date.now() - letzterPunkt : 1e9; $("dzeit").textContent = z(d.getHours()) + ":" + z(d.getMinutes()); $("dwerte").textContent = r.abfahrten + (r.abfahrten === 1 ? " Abfahrt" : " Abfahrten") + " · " + komma(r.km || 0, 1) + " km";
  $("dstand").textContent = fehler === "nein" ? "Standort ist nicht erlaubt" : alt > 60000 ? "Kein GPS. Hier fehlen gerade Werte." : "Zeichnet auf"; $("dwarn").textContent = [!sperre && "Der Bildschirm könnte ausgehen. Schalte den Stromsparmodus aus und stell „Automatische Sperre“ auf „Nie“.", pause > 60000 && "Das Handy war etwa " + Math.round(pause / 60000) + " min gesperrt. Dort fehlen Werte."].filter(Boolean).join(" ");
  const m = Math.floor(Date.now() / 60000) % 8; $("dtext").style.transform = "translate(" + (m % 4 * 6 - 9) + "px," + (m * 7 - 24) + "px)"; // gegen Einbrennen
}
function inDieTasche() { dunkel = true; pause = 0; dunkelSeit = Date.now(); box.hidden = false; if (document.activeElement) document.activeElement.blur(); wach(); schwarz(); uhr = setInterval(schwarz, 5000); }
function heraus() { dunkel = false; box.hidden = true; clearInterval(uhr); if (sperre) sperre.release().catch(() => {}); sperre = null; naechste = 0; zeichne(); melde(); }
let haltT = 0, finger = 0, ab = null; const los = () => { clearTimeout(haltT); haltT = 0; halte.classList.remove("an"); };
box.addEventListener("pointerdown", e => { finger++; if (finger > 1 || e.target.closest("#halten") !== halte) return los(); ab = [e.clientX, e.clientY]; halte.classList.add("an"); haltT = setTimeout(() => { los(); heraus(); }, 2000); });
box.addEventListener("pointermove", e => { if (haltT && Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 25) los(); }); for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, () => { finger = Math.max(0, finger - 1); los(); });
for (const n of ["touchstart", "touchmove", "contextmenu"]) box.addEventListener(n, e => e.preventDefault(), { passive: false });
$("tasche").onclick = inDieTasche;
document.addEventListener("visibilitychange", () => { if (document.hidden) { wegSeit = Date.now(); w.postMessage({ art: "sichere" }); finger = 0; los(); } else { if (dunkel && wegSeit) pause += Date.now() - wegSeit; naechste = 0; beobachte(); if (dunkel) wach(); } }); addEventListener("pagehide", () => w.postMessage({ art: "sichere" })); setInterval(() => w.postMessage({ art: "sichere" }), 15000);
// ---------- Karte unter „Heute“ ----------
const info = el("div", "aufnahme"), punktAn = el("i"), it = el("div"), titel = el("b"), sub = el("small"); it.append(titel, sub); info.append(punktAn, it, knopf("", "In die Tasche", inDieTasche)); $("heute").prepend(info);
function karte() { const an = letzterPunkt && Date.now() - letzterPunkt < 60000; info.classList.toggle("an", !!an); titel.textContent = an ? "Zeichnet auf" : fehler === "nein" ? "Standort nicht erlaubt" : "GPS wird gesucht …"; sub.textContent = "Zeichnet nur auf, solange die App offen ist. Vor der Fahrt „In die Tasche“ tippen und das Handy nicht sperren."; }
setInterval(() => { if (!dunkel) karte(); }, 10000); karte();
// Einladung aus dem Link: nur noch den Namen eintragen
{ const c = Liga.lies(decodeURIComponent(location.hash.slice(1))); if (c && c.gruppe && !kreis.liga) { zeigeReiter("liga"); ligaNeu = true; maleplan(); $("lcode").value = Liga.code(c); } }
beobachte();
})();
