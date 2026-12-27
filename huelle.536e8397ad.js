// Overland schickt den Weg auch bei gesperrtem Handy an die Datenbank der Gruppe. Nur wer den Schlüssel dieser Person hat, kann ihn lesen.
const Weg = (() => {
const w = window.RECHNER, ZWEI = 2 * 864e5, ABC = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz";
let schluessel = window.WEGSCHLUESSEL || "", laeuft = false, geputzt = false, fehler = "", zuletzt = 0, offen = false;
const ziel = (rest = "") => "https://" + kreis.weg.host + "/wege/" + kreis.weg.k + rest + ".json", wann = k => { let t = 0; for (const c of k.slice(0, 8)) t = t * 64 + ABC.indexOf(c); return t; };
async function ruf(url, o) { const s = new AbortController(), z = setTimeout(() => s.abort(), 20000); try { const a = await fetch(url, { cache: "no-store", ...o, signal: s.signal }); if (!a.ok) throw new Error(a.status === 401 || a.status === 403 ? "regeln" : "netz"); return await a.json(); } finally { clearTimeout(z); } }
async function hole() { // gibt true, wenn etwas Neues kam
  if (!kreis.weg || laeuft) return false; laeuft = true; let neu = false;
  try {
    for (;;) { const d = await ruf(ziel() + '?orderBy="$key"&limitToFirst=16' + (schluessel ? "&startAt=" + encodeURIComponent('"' + schluessel + '"') : "")), k = Object.keys(d || {}).filter(x => x > schluessel).sort();
      for (const x of k) { const l = d[x] && d[x].locations, p = Array.isArray(l) ? l : Object.values(l || {}); w.postMessage({ art: "weg", key: x, punkte: p }); schluessel = x; neu = neu || p.length > 0; for (const f of p) { const t = f && f.properties && Date.parse(f.properties.timestamp); if (t > zuletzt && t < Date.now() + 60000) zuletzt = t; } } if (k.length < 15) break; }
    if (zuletzt > (kreis.weg.zuletzt || 0)) { kreis.weg.zuletzt = zuletzt; merkeKreis(); } fehler = "";
    if (!geputzt) { const s = await ruf(ziel() + "?shallow=true"); for (const x of Object.keys(s || {})) if (Date.now() - wann(x) > ZWEI) await ruf(ziel("/" + x), { method: "DELETE" }); geputzt = true; }
  } catch (e) { fehler = e.message === "regeln" ? "Die Datenbank lehnt ab. Der Besitzer muss dort die neuen Regeln eintragen." : "Gerade keine Verbindung. Die Punkte kommen später nach."; }
  laeuft = false; male(); return neu;
}
const alter = () => kreis.weg && kreis.weg.zuletzt ? Date.now() - kreis.weg.zuletzt : 1 / 0, aktiv = () => alter() < 30 * 60000;
const box = el("div"); box.id = "wegbox";
const schritt = (t, u, k) => { const l = el("li"), d = el("div"); d.append(el("b", "", t), el("small", "", u)); l.append(d); if (k) l.append(k); return l; }, link = (t, u) => { const a = el("a", "", t); a.href = u; return a; };
let bild = "";
function male() {
  const a = alter(), min = Math.round(a / 60000), stand = !kreis.weg ? "" : fehler || (a === 1 / 0 ? "Noch kein Punkt angekommen." : min < 2 ? "Overland zeichnet auf." : "Letzter Punkt von Overland vor " + (min < 120 ? min + " Minuten." : Math.round(min / 60) + " Stunden.")), n = [offen, !!kreis.weg, !!kreis.liga, stand, kreis.trenn].join("|"); if (n === bild) return; bild = n;
  if (!offen) { const b = knopf("gross zwei", kreis.weg ? "Overland: " + stand : "Auch gesperrt aufzeichnen", () => { offen = true; male(); if (kreis.weg) hole(); }); return box.replaceChildren(b); }
  const k = el("div", "wegkarte"), zu = knopf("", "Fertig", () => { offen = false; male(); }), kopf = el("div", "wegkopf"); kopf.append(el("h3", "", "Auch gesperrt aufzeichnen"), zu); k.append(kopf);
  if (!kreis.liga) k.append(el("p", "hinweis", "Tritt zuerst eurer Gruppe in der Bestenliste bei. Dann geht es hier weiter."), knopf("gross", "Zur Bestenliste", () => zeigeReiter("liga")));
  else if (!kreis.weg) k.append(el("p", "hinweis", "Dafür brauchst du die kostenlose App Overland. Sie schickt deinen Weg an die Datenbank eurer Gruppe. Der Besitzer der Datenbank kann ihn sehen, die anderen nicht. Diese App löscht ihn dort nach 2 Tagen, sobald du sie öffnest."), knopf("gross", "Einverstanden, einrichten", () => { kreis.weg = { host: kreis.liga.host, k: Liga.schluessel(32) }; schluessel = ""; merkeKreis(); male(); }));
  else { const l = el("ol"), p = "overland://profile?kind=tracking&name=Ski&tracking_mode=standard&desired_accuracy=best&activity_type=other&pause_automatically=false&discard_stationary=false&background_indicator=true";
    l.append(schritt("Overland laden", "Einmal öffnen, dann hierher zurück.", link("App Store", "https://apps.apple.com/de/app/id1292426766")), schritt("Overland verbinden", "Trägt eure Adresse ein.", link("Verbinden", "overland://setup?url=" + encodeURIComponent(ziel()))), schritt("Ski-Profil hinzufügen", "Bestätigen. In Overland unter Settings „Ski“ nach rechts wischen und „Use“ tippen.", link("Profil", p)), schritt("iPhone-Einstellungen › Apps › Overland", "Standort „Immer“ und „Genauer Standort“ an. „Consider HTTP 2XX Successful“ an."), schritt("Tracking einschalten", "In Overland unter Settings „Tracking Enabled“ an, dann unter Tracker auf „Send Now“."));
    const s = el("p", "hinweis", stand); s.id = "wegstand"; k.append(l, s, knopf("gross", "Prüfen", async () => { fehler = ""; s.textContent = "Wird geprüft …"; bild = ""; if (await hole()) w.postMessage({ art: "rechne" }); male(); }), knopf("gross rot", kreis.trenn ? "Wirklich trennen und Weg löschen?" : "Verbindung trennen", async () => {
      if (!kreis.trenn) { kreis.trenn = true; return male(); } delete kreis.trenn; try { await ruf(ziel(), { method: "DELETE" }); delete kreis.weg; merkeKreis(); fehler = "Getrennt. Schalte in Overland jetzt „Tracking Enabled“ aus."; box.replaceChildren(el("p", "hinweis", fehler)); fehler = ""; offen = false; bild = "getrennt"; } catch (e) { fehler = "Zum Trennen brauchst du Netz, damit dein Weg gelöscht wird."; male(); } })); }
  box.replaceChildren(k);
}
delete kreis.trenn; if (kreis.weg) zuletzt = kreis.weg.zuletzt || 0; male();
return { hole, aktiv, box, male };
})();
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
// Tageswerte bleiben hier liegen, bis die Rangliste sie bestätigt hat. So geht ohne Netz kein Kilometer verloren.
const merkeTag = (tag, r) => { if (!r.punkte) return; const n = Liga.tageswert(r), f = kreis.fertig = kreis.fertig || {}, v = kreis.nach = kreis.nach || {}, alt = v[tag] || f[tag], heute = tag === Liga.tagName(Date.now()); if (!heute && alt && (alt.km > n.km || JSON.stringify(alt) === JSON.stringify(n) && !v[tag])) return; v[tag] = n; for (const o of [f, v]) for (const t of Object.keys(o).sort().slice(0, -14)) delete o[t]; merkeKreis(); if (!heute) ligaAbgleich(true); };
w.onmessage = e => { const m = e.data; if (m.art === "voll") { $("quelle").before(el("p", "hinweis", "Der Speicher ist voll. Die Aufzeichnung wird gerade nicht gesichert.")); return; } if (m.art === "frueher") return merkeTag(m.tag, m.r); if (m.art !== "stand") return; rechnet = false; merkeTag(m.tag, m.r); rechenzeit = m.ms; naechste = Date.now() + Math.max(dunkel ? 60000 : 12000, m.ms * 25); neu(m.r); if (letzte && Date.now() - letzterPunkt < 30000 && letzte.coords.accuracy <= 25 && !dunkel) position(letzte.coords.longitude, letzte.coords.latitude, letzte.coords.accuracy); melde(); if (dunkel) schwarz(); };
setInterval(() => { if (!rechnet && (letzterPunkt || wegNeu) && Date.now() >= naechste && !document.hidden) { rechnet = true; wegNeu = false; w.postMessage({ art: "rechne" }); } const s = routeStand(); if (typeof s === "string") { const n = JSON.parse(s); sichere("ski-route", { tag: new Date().toDateString(), route: n || null }); if (n && n.verlauf) sichere("ski-verlauf", n.verlauf); } const a = wunsch(); if (a) for (const x of JSON.parse(a)) if (x.merke) sichere("ski-freunde", x.merke); }, 500);
// ---------- Taschenmodus: offen bleiben, schwarz, unempfindlich gegen Berührung ----------
let wegNeu = false, wegZeit = 0; setInterval(async () => { if (document.hidden || !kreis.weg || Date.now() - wegZeit < 60000) return; wegZeit = Date.now(); if (await Weg.hole()) { wegNeu = true; naechste = 0; } Weg.male(); }, 2000);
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
document.addEventListener("visibilitychange", () => { if (document.hidden) { wegSeit = Date.now(); w.postMessage({ art: "sichere" }); finger = 0; los(); } else { if (dunkel && wegSeit) pause += Date.now() - wegSeit; naechste = wegZeit = 0; beobachte(); if (dunkel) wach(); } }); addEventListener("pagehide", () => w.postMessage({ art: "sichere" })); setInterval(() => w.postMessage({ art: "sichere" }), 15000);
// ---------- Karte unter „Heute“ ----------
const info = el("div", "aufnahme"), punktAn = el("i"), it = el("div"), titel = el("b"), sub = el("small"); it.append(titel, sub); info.append(punktAn, it, knopf("", "In die Tasche", inDieTasche)); $("heute").prepend(info, Weg.box); w.postMessage({ art: "rechne" }); rechnet = true;
function karte() { const an = letzterPunkt && Date.now() - letzterPunkt < 60000; info.classList.toggle("an", !!an); titel.textContent = an ? "Zeichnet auf" : fehler === "nein" ? "Standort nicht erlaubt" : "GPS wird gesucht …"; const o = Weg.aktiv(); info.lastChild.hidden = o; if (o) titel.textContent = "Overland zeichnet auf"; sub.textContent = o ? "Läuft auch bei gesperrtem Handy. Wische Overland nicht nach oben weg." : "Zeichnet nur auf, solange die App offen ist. Vor der Fahrt „In die Tasche“ tippen und das Handy nicht sperren."; }
setInterval(() => { if (!dunkel) karte(); }, 10000); karte();
// Einladung aus dem Link: nur noch den Namen eintragen
{ const c = Liga.lies(decodeURIComponent(location.hash.slice(1))); if (c && c.gruppe && !kreis.liga) { zeigeReiter("liga"); ligaNeu = true; maleplan(); $("lcode").value = Liga.code(c); } }
beobachte();
})();
