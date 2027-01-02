const Kern = (() => {
// Ski-Kern: rechnet aus Overland-Dateien Tempo, Abfahrten, Lifte und Pisten. Kein Zugriff auf iPhone-Funktionen.
const zwei = n => String(n).padStart(2, "0");

function mitternacht(jetzt, tzMin) {
  const tag = 86400000, versatz = tzMin * 60000;
  return Math.floor((jetzt + versatz) / tag) * tag - versatz;
}

// Overland legt je UTC-Tag eine Datei an. Ein hiesiger Tag kann in zwei Dateien liegen.
function benoetigteTage(jetzt, tzMin) {
  const pfad = t => {
    const d = new Date(t), j = d.getUTCFullYear(), m = zwei(d.getUTCMonth() + 1);
    return j + "/" + m + "/" + j + "-" + m + "-" + zwei(d.getUTCDate()) + ".geojson";
  };
  return [...new Set([pfad(mitternacht(jetzt, tzMin)), pfad(jetzt)])];
}

// Zeile für Zeile, damit eine große Tagesdatei wenig Speicher braucht und ein kaputtes Ende nicht stört.
function lesePunkte(texte, ab, bis) {
  const nachZeit = new Map();
  const nimm = f => {
    const p = f && f.properties, g = f && f.geometry;
    if (!p || p.type === "trip" || !g || g.type !== "Point") return;
    const t = Date.parse(p.timestamp);
    if (!(t >= ab && t <= bis)) return;
    const z = (x, min) => typeof x === "number" && x >= min ? x : null;
    nachZeit.set(t, {
      t, lon: g.coordinates[0], lat: g.coordinates[1], alt: z(p.altitude, -500),
      v: z(p.speed, 0), genau: z(p.horizontal_accuracy, 0), vGenau: z(p.speed_accuracy, 0), kurs: z(p.course, 0),
      baro: z(p.absolute_altitude, -500)
    });
  };
  for (const text of texte) {
    let i = 0, treffer = 0;
    while (i < text.length) {
      let e = text.indexOf("\n", i); if (e < 0) e = text.length;
      let zeile = text.slice(i, e).trim(); i = e + 1;
      if (zeile.endsWith(",")) zeile = zeile.slice(0, -1);
      if (!zeile.startsWith('{"') || zeile.endsWith("[")) continue;
      try { const o = JSON.parse(zeile); if (o.type === "Feature") { nimm(o); treffer++; } else if (o.features) { o.features.forEach(nimm); treffer++; } } catch (e) {}
    }
    if (!treffer) try { JSON.parse(text).features.forEach(nimm); } catch (e) {}
  }
  return [...nachZeit.values()].sort((a, b) => a.t - b.t);
}

// ---------- Karte im Speicher: Raster aus 200-m-Kacheln, damit die Suche schnell bleibt ----------
const GRAD = Math.PI / 180 * 6371008, KACHEL = 200, LON0 = 11.9, COS0 = Math.cos(47.2 * Math.PI / 180);
const xy = (lon, lat) => [(lon - LON0) * GRAD * COS0, lat * GRAD];

function baueKarte(daten) {
  const raster = new Map();
  for (const f of daten.features) {
    if (f.geometry.type !== "LineString") continue;
    const c = f.geometry.coordinates.map(k => xy(k[0], k[1]));
    for (let i = 1; i < c.length; i++) {
      const s = { f: f.properties, a: c[i - 1], b: c[i] };
      const x0 = Math.floor(Math.min(s.a[0], s.b[0]) / KACHEL), x1 = Math.floor(Math.max(s.a[0], s.b[0]) / KACHEL);
      const y0 = Math.floor(Math.min(s.a[1], s.b[1]) / KACHEL), y1 = Math.floor(Math.max(s.a[1], s.b[1]) / KACHEL);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const k = x + ":" + y; if (!raster.has(k)) raster.set(k, []); raster.get(k).push(s);
      }
    }
  }
  return raster;
}

// Landesstraße durchs Gerlostal als eigenes Raster, damit Auto und Bus nicht als Abfahrt oder Lift gelten
function baueStrasse(wege) {
  return baueKarte({ features: Object.values(wege || {}).map(w => ({ geometry: { type: "LineString", coordinates: w.map(q => [q[0] / 1e5, q[1] / 1e5]) }, properties: { typ: "strasse" } })) });
}
function abstand(x, y, s) {
  const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], q = dx * dx + dy * dy;
  const u = q ? Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / q)) : 0;
  return Math.hypot(x - s.a[0] - u * dx, y - s.a[1] - u * dy);
}

// Nächster Abstand je Objekt im Umkreis (höchstens 200 m).
function umkreis(karte, x, y, radius, typ) {
  const kx = Math.floor(x / KACHEL), ky = Math.floor(y / KACHEL), gefunden = new Map();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
    for (const s of karte.get((kx + i) + ":" + (ky + j)) || []) {
      if (typ && s.f.typ !== typ) continue;
      const d = abstand(x, y, s), alt = gefunden.get(s.f);
      if (d <= radius && (!alt || d < alt.d)) gefunden.set(s.f, { d, s });
    }
  return gefunden;
}

// ---------- Aufbereiten ----------
const MAX_MS = 45, LUECKE = 120;

function entferneSpruenge(roh) {
  const gut = []; let verdacht = [];
  const passt = (a, b) => Math.hypot(b.x - a.x, b.y - a.y) <= MAX_MS * Math.max(1, (b.t - a.t) / 1000) + 30;
  for (const p of roh) {
    if (p.genau === null || p.genau > 60) continue;
    [p.x, p.y] = xy(p.lon, p.lat);
    if (!gut.length || passt(gut[gut.length - 1], p)) { gut.push(p); verdacht = []; continue; }
    if (verdacht.length && !passt(verdacht[verdacht.length - 1], p)) verdacht = [];
    verdacht.push(p);
    if (verdacht.length >= 5) { gut.push(...verdacht); verdacht = []; }
  }
  return gut;
}

// Der Luftdrucksensor misst Höhenänderungen viel feiner als GPS. Fehlt er kurz, füllt GPS mit gleichem Versatz auf.
function nutzeBarometer(p) {
  if (p.filter(q => q.baro !== null).length < p.length * 0.5) return;
  let versatz = null;
  for (const q of p) if (q.baro !== null && q.alt !== null) { versatz = q.alt - q.baro; break; }
  for (const q of p) {
    if (q.baro === null) { if (q.alt !== null && versatz !== null) q.alt -= versatz; continue; }
    if (q.alt !== null) versatz += ((q.alt - q.baro) - versatz) * 0.02;
    q.alt = q.baro;
  }
}

// Tempo entlang des Hangs. GPS misst nur waagerecht, die Höhenänderung kommt dazu.
// 1. Einzelne Ausreißer weg  2. über wenige Sekunden ausgleichen, ohne Spitzen zu kappen  3. Gefälle einrechnen
// iOS meldet manchmal für ein paar Sekunden einen Ort 20 bis 60 m daneben. Tempo und Kurs verraten das.
function haltePosition(p) {
  let weg = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], q = p[i], dt = (q.t - a.t) / 1000;
    if (dt > 3 || a.v === null || q.v === null || q.genau <= 10) { weg = 0; continue; }
    const k = (q.kurs !== null ? q.kurs : a.kurs) * Math.PI / 180, v = (a.v + q.v) / 2, x = a.x + Math.sin(k) * v * dt, y = a.y + Math.cos(k) * v * dt;
    if ((q.kurs === null && a.kurs === null && v > 1) || Math.hypot(q.x - x, q.y - y) < 12 || weg >= 5) { weg = 0; continue; }
    q.x = x; q.y = y; q.lon = LON0 + x / GRAD / COS0; q.lat = y / GRAD; weg++;
  }
}
const FENSTER = 2500, SPRUNG = 2.8, SPRUNG_RAND = 4;
function rechneTempo(p) {
  const roh = p.map(q => q.v === null || q.v > MAX_MS || q.vGenau === null || q.vGenau > 3 ? null : q.v);
  // Ausreißer: ein Wert springt weg und der nächste ist wieder da. Hartes Bremsen hält dagegen an.
  const gut = roh.map((v, i) => {
    if (v === null || !i || roh[i - 1] === null || p[i].t - p[i - 1].t > 2000) return v;
    const vor = roh[i - 1];
    if (i === p.length - 1 || roh[i + 1] === null || p[i + 1].t - p[i].t > 2000) return v - vor > SPRUNG_RAND ? null : v;
    const ab = Math.abs(v - (vor + roh[i + 1]) / 2);
    return ab > SPRUNG && Math.abs(vor - roh[i + 1]) < ab ? null : v;
  });
  for (let i = 0; i < p.length; i++) {
    const q = p[i]; let n = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, y0 = 0, y1 = 0, y2 = 0, vor = 0, nach = 0, hoechst = 0;
    for (let j = i; j >= 0 && q.t - p[j].t <= FENSTER; j--) nimm(j);
    for (let j = i + 1; j < p.length && p[j].t - q.t <= FENSTER; j++) nimm(j);
    function nimm(j) {
      if (gut[j] === null) return;
      const x = (p[j].t - q.t) / 1000, g = 1; n++; if (gut[j] > hoechst) hoechst = gut[j]; s1 += x; s2 += x * x; s3 += x * x * x; s4 += x * x * x * x; y0 += gut[j]; y1 += gut[j] * x; y2 += gut[j] * x * x; if (x < 0) vor++; if (x > 0) nach++;
    }
    let v = null;
    if (n >= 5 && vor >= 2 && nach >= 2) { // Parabel: folgt echten Spitzen
      const det = n * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2);
      v = (y0 * (s2 * s4 - s3 * s3) - s1 * (y1 * s4 - s3 * y2) + s2 * (y1 * s3 - s2 * y2)) / det;
    } else if (gut[i] !== null) v = gut[i]; // am Rand, also „jetzt": die frische Messung ist besser als jeder Ausgleich
    else if (n >= 3) { const det = n * s2 - s1 * s1; v = (y0 * s2 - s1 * y1) / det; }
    else if (n) v = y0 / n;
    if (v !== null) {
      v = Math.max(0, Math.min(v, hoechst)); // nie schneller als wirklich gemessen
      // Sinkrate als Ausgleichsgerade durch die Höhen davor und danach; GPS-Höhen rauschen stärker und brauchen mehr Zeit
      const zurueck = q.baro !== null ? 6000 : 12000, voraus = q.baro !== null ? 4000 : 10000;
      let k = 0, x1 = 0, x2 = 0, h1 = 0, xh = 0;
      for (let j = i; j >= 0 && q.t - p[j].t <= zurueck; j--) dazu(j);
      for (let j = i + 1; j < p.length && p[j].t - q.t <= voraus; j++) dazu(j);
      function dazu(j) { const x = (p[j].t - q.t) / 1000, h = (p[j].alt === null ? p[j].h : p[j].alt) - q.h; k++; x1 += x; x2 += x * x; h1 += h; xh += x * h; }
      const nenner = k * x2 - x1 * x1, vz = k >= 4 && nenner > 0 ? (k * xh - x1 * h1) / nenner : 0;
      if (v > 1) v = Math.hypot(v, Math.max(-v, Math.min(v, vz)));
    }
    q.vh = v;
  }
}

// Auf Skiern kommt Tempo nur aus Höhe. Wer schneller wird, als der Höhenverlust hergibt, hat einen GPS-Sprung, etwa beim Sitzen in der Hütte.
const SPIELRAUM = 25; // Meter Reserve für ungenaue Höhen, Anschieben und Gegenhänge
function pruefePhysik(p) {
  const e = []; let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[i]; while (p[a].t < q.t - 30000) a++;
    let m = -Infinity; for (let j = a; j < i; j++) if (e[j] > m) m = e[j];
    const en = q.h + (q.vh || 0) ** 2 / 19.62;
    if (m > -Infinity && q.vh > 8 && en > m + SPIELRAUM) { q.falsch = true; q.vh = null; e.push(q.h); } else e.push(m === -Infinity ? en : Math.max(q.h, Math.min(en, m)));
  }
  // Anlauf und Auslauf eines Sprungs gehören dazu
  const mit = (i, s) => { const t0 = p[i].t; let v = Infinity; for (let j = i + s; j >= 0 && j < p.length && !p[j].falsch && Math.abs(p[j].t - t0) <= 10000 && p[j].vh > 1 && p[j].vh <= v + .5; j += s) { v = p[j].vh; rand.push(p[j]); } }, rand = [];
  for (let i = 0; i < p.length; i++) if (p[i].falsch) { if (i && !p[i - 1].falsch) mit(i, -1); if (i < p.length - 1 && !p[i + 1].falsch) mit(i, 1); }
  for (const q of rand) { q.falsch = true; q.vh = null; }
}
function glaetteHoehe(p) {
  let letzte = (p.find(q => q.alt !== null) || { alt: 0 }).alt;
  const h = p.map(q => (letzte = q.alt === null ? letzte : q.alt));
  let a = 0, b = 0, summe = 0;
  for (let i = 0; i < p.length; i++) {
    while (b < p.length && p[b].t <= p[i].t + 4000) summe += h[b++];
    while (p[a].t < p[i].t - 4000) summe -= h[a++];
    p[i].h = summe / (b - a);
  }
}

// Teilt den Tag an Hoch- und Tiefpunkten, die mindestens SCHWELLE Meter auseinanderliegen.
const SCHWELLE = 25;
function hoehenabschnitte(p) {
  const ecken = [0]; let hoch = 0, tief = 0, richtung = 0;
  for (let i = 1; i < p.length; i++) {
    if (p[i].h > p[hoch].h) hoch = i;
    if (p[i].h <= p[tief].h) tief = i;
    if (richtung >= 0 && p[hoch].h - p[i].h >= SCHWELLE) { ecken.push(hoch); richtung = -1; tief = i; }
    else if (richtung <= 0 && p[i].h - p[tief].h >= SCHWELLE) { ecken.push(tief); richtung = 1; hoch = i; }
  }
  ecken.push(richtung > 0 ? hoch : richtung < 0 ? tief : p.length - 1);
  const teile = [];
  for (let i = 1; i < ecken.length; i++) {
    const a = ecken[i - 1], b = ecken[i], dh = p[b].h - p[a].h;
    if (b > a && Math.abs(dh) >= SCHWELLE * 0.8) teile.push({ a, b, dh });
  }
  return teile;
}

function strecke(p, a, b) {
  const w = { m: 0, sek: 0, fall: 0, luecken: 0, luftlinie: Math.hypot(p[b].x - p[a].x, p[b].y - p[a].y), weg: 0 };
  let ax = p[a].x, ay = p[a].y, von = a;
  // Höhe am Rand als Median von drei Punkten: kein Ausreißer und kaum Verlust durch Glättung.
  const rand = (i, u, o) => { const h = [i - 1, i, i + 1].filter(j => j >= u && j <= o).map(j => p[j].alt === null ? p[j].h : p[j].alt).sort((x, y) => x - y); return h[Math.floor(h.length / 2)]; };
  for (let i = a + 1; i <= b; i++) {
    const o = p[i - 1], n = p[i], dt = (n.t - o.t) / 1000, d = Math.hypot(n.x - o.x, n.y - o.y);
    const anker = Math.hypot(n.x - ax, n.y - ay); if (anker > 40) { w.weg += anker; ax = n.x; ay = n.y; }
    if (dt > LUECKE) { if (d > 200) w.luecken++; w.fall += rand(von, von, i - 1) - rand(i - 1, von, i - 1); von = i; continue; }
    if (o.falsch || n.falsch) continue;
    const v = dt <= 3 && o.vh !== null && n.vh !== null ? (o.vh + n.vh) / 2 : Math.hypot(d, n.h - o.h) / dt;
    if (v >= 1) { w.m += v * dt; w.sek += dt; }
  }
  w.fall += rand(von, von, b) - rand(b, von, b);
  return w;
}

function hoechsttempo(p, a, b) {
  let max = null;
  // Nur mit gemessenen Nachbarn auf beiden Seiten, damit kein Einzelwert den Tag bestimmt.
  for (let i = a + 1; i < b; i++) if (p[i].vh !== null && p[i].t - p[i - 1].t <= 3000 && p[i + 1].t - p[i].t <= 3000 && (max === null || p[i].vh > max)) max = p[i].vh;
  return max;
}

// ---------- Lift oder Abfahrt? ----------
function naehe(p, a, b, karte) {
  const lifte = new Map(); let n = 0, amBerg = 0, letzte = -1e15;
  for (let i = a; i <= b; i++) {
    if (p[i].t - letzte < 5000 || (p[i].v !== null && p[i].v < 0.7)) continue;
    letzte = p[i].t; n++;
    const u = umkreis(karte, p[i].x, p[i].y, 120);
    if (u.size) amBerg++;
    for (const [f, e] of u) if (f.typ === "lift" && e.d <= 35) lifte.set(f, (lifte.get(f) || 0) + 1);
  }
  let bester = null, zahl = 0;
  for (const [f, z] of lifte) if (z > zahl) { bester = f; zahl = z; }
  return { lift: bester, liftAnteil: n ? zahl / n : 0, bergAnteil: n ? amBerg / n : 0 };
}

// Nach den Skiern kommt oft das Auto, ebenfalls bergab. Schnitt am ersten Halt (2 min auf 40 m), nach dem es
// abseits der Pisten so flach weitergeht wie auf einer Straße.
function endeAmParkplatz(p, a, b, karte) {
  for (let i = a, j = a; i < b; i++) {
    while (j < b && p[j].t - p[i].t < 120000) j++;
    if (p[j].t - p[i].t < 120000) break;
    if (Math.hypot(p[j].x - p[i].x, p[j].y - p[i].y) > 40) continue;
    let k = j; while (k < b && Math.hypot(p[k].x - p[i].x, p[k].y - p[i].y) <= 40) k++;
    if (k < b && naehe(p, k, b, karte).bergAnteil < 0.3) {
      const rest = strecke(p, k, b);
      if (rest.fall < rest.m * 0.09) return i; // Straßen sind flacher als Hänge
    }
    i = k - 1; j = k;
  }
  return b;
}

// Auch ohne Halt: Schnitt dort, wo es auf der Landesstraße weitergeht oder weit weg von allen Pisten so flach wie auf einer Straße.
function endeAnStrasse(p, a, b, karte) {
  const flach = (i, j, max) => { const w = strecke(p, i, j); return w.fall < w.m * max; };
  if (karte.strasse) { let von = -1, x = 0, y = 0, m = 0, fern = 0; for (let i = a; i <= b; i++) {
    if (von >= 0 && Math.hypot(p[i].x - x, p[i].y - y) < 10) continue; const auf = umkreis(karte.strasse, p[i].x, p[i].y, 30).size > 0;
    if (auf) { if (von < 0) { von = i; m = 0; } else m += Math.hypot(p[i].x - x, p[i].y - y); x = p[i].x; y = p[i].y; fern = 0; if (m >= 400 && flach(von, i, .11)) { let k = von; while (k > a && Math.hypot(p[k].x - p[von].x, p[k].y - p[von].y) < 300 && !umkreis(karte, p[k].x, p[k].y, 35).size) k--; if (!umkreis(karte, p[k].x, p[k].y, 35).size) return von; let q = k; while (q > a && Math.hypot(p[q].x - p[k].x, p[q].y - p[k].y) < 80 && !(p[q].v !== null && p[q].v < 0.7)) q--; return p[q].v !== null && p[q].v < 0.7 ? q : k; } } // zurück bis zum Ende der Piste oder zur Station
    else if (von >= 0 && ++fern > 3) von = -1; } }
  let k = b; while (k > a && !umkreis(karte, p[k].x, p[k].y, 120).size) k--;
  if (k < b && strecke(p, k, b).m >= 500 && flach(k, b, .07)) return k; return b;
}

// Höchster Punkt und Liftausstieg sind nicht dasselbe. Die Grenze gehört dorthin, wo man die Trasse verlässt oder betritt.
function grenzenAmLift(p, fahrten, karte) {
  const amLift = (i, f) => { const e = umkreis(karte, p[i].x, p[i].y, 60, "lift").get(f); return !!e && e.d <= 25; };
  fahrten.forEach((f, n) => {
    if (f.art !== "lift" || !f.lift) return;
    const davor = fahrten[n - 1], danach = fahrten[n + 1];
    if (danach && danach.art === "abfahrt" && danach.a === f.b) { let i = f.b; while (i > f.a && p[f.b].t - p[i].t < 240000 && !amLift(i, f.lift)) i--; if (amLift(i, f.lift)) danach.a = f.b = i; }
    if (davor && davor.art === "abfahrt" && davor.b === f.a) { let i = f.a; while (i < f.b && p[i].t - p[f.a].t < 240000 && !amLift(i, f.lift)) i++; if (amLift(i, f.lift)) davor.b = f.a = i; }
  });
  for (const f of fahrten) if (f.art === "abfahrt") { const w = strecke(p, f.a, f.b); Object.assign(f, { m: w.m, sek: w.sek, fall: w.fall, luecken: w.luecken, max: hoechsttempo(p, f.a, f.b) }); }
  return fahrten;
}

function aufStrasse(p, a, b, karte) {
  let n = 0, z = 0, letzte = -1e15; for (let i = a; i <= b; i++) { if (p[i].t - letzte < 5000) continue; letzte = p[i].t; n++; if (umkreis(karte.strasse, p[i].x, p[i].y, 30).size) z++; } return n ? z / n : 0;
}
// Lifte direkt hintereinander sind ein einziger Anstieg. Zerlegt ihn in die einzelnen Fahrten, je Trasse eine.
function liftkette(p, a, b, karte) {
  const je = new Map(); let letzte = -1e15;
  for (let i = a; i <= b; i++) {
    if (p[i].t - letzte < 5000 || (p[i].v !== null && p[i].v < 0.7)) continue; letzte = p[i].t;
    for (const [f, e] of umkreis(karte, p[i].x, p[i].y, 35, "lift")) if (e.d <= 35) { if (!je.has(f)) je.set(f, []); je.get(f).push(i); }
  }
  for (const [f, l] of [...je].sort((x, y) => y[1].length - x[1].length)) {
    const von = l[0], bis = l[l.length - 1]; if (l.length < 4 || p[bis].h - p[von].h < SCHWELLE || Math.hypot(p[bis].x - p[von].x, p[bis].y - p[von].y) < 100) continue;
    const k = naehe(p, von, bis, karte); if (k.lift !== f || k.liftAnteil < 0.6) continue;
    return [...(von > a ? liftkette(p, a, von, karte) : []), { a: von, b: bis, lift: f }, ...(bis < b ? liftkette(p, bis, b, karte) : [])];
  }
  return [];
}
const SEILBAHN = ["gondola", "cable_car", "chair_lift", "mixed_lift", "funicular"];
function einordnen(p, karte) {
  const fahrten = []; let nachLift = false;
  for (const s of hoehenabschnitte(p)) {
    if (s.dh < 0) { s.b = endeAnStrasse(p, s.a, endeAmParkplatz(p, s.a, s.b, karte), karte); if (s.b <= s.a) continue; }
    const w = strecke(p, s.a, s.b), k = naehe(p, s.a, s.b, karte), dauer = (p[s.b].t - p[s.a].t) / 1000;
    const strasse = karte.strasse && aufStrasse(p, s.a, s.b, karte) >= 0.5;
    const gerade = w.luftlinie > 100 && w.weg <= w.luftlinie * 1.06 + 40;
    if (s.dh > 0) {
      const lift = k.liftAnteil >= 0.6 || (!strasse && gerade && k.bergAnteil < 0.2 && s.dh / dauer >= 0.4);
      if (lift) { fahrten.push({ art: "lift", a: s.a, b: s.b, lift: k.lift }); nachLift = true; }
      else {
        const kette = liftkette(p, s.a, s.b, karte);
        if (kette.length) { kette[0].a = s.a; kette[kette.length - 1].b = s.b; for (const q of kette) fahrten.push({ art: "lift", a: q.a, b: q.b, lift: q.lift }); nachLift = true; }
        else fahrten.push({ art: "aufstieg", a: s.a, b: s.b, dh: s.dh });
      }
      continue;
    }
    // Talwärts im Lift: genau auf der Trasse und nie schneller als ein Lift. Sonst ist es jemand auf Skiern daneben.
    const spitze = hoechsttempo(p, s.a, s.b), liftTempo = k.lift && k.lift.art === "cable_car" ? 10 : 7.5;
    const talfahrt = k.lift && SEILBAHN.includes(k.lift.art) && k.liftAnteil >= 0.9 && gerade && spitze !== null && spitze <= liftTempo;
    const amBerg = k.bergAnteil >= 0.6;
    // Neben den Pisten zählt nur die erste Fahrt nach einem Lift. So bleibt die Heimfahrt im Auto draußen.
    if (talfahrt) fahrten.push({ art: "lift", a: s.a, b: s.b, lift: k.lift }), nachLift = false;
    else if ((amBerg || nachLift) && w.fall >= SCHWELLE && w.m >= 150) {
      nachLift = false;
      const vor = fahrten[fahrten.length - 1], vorvor = fahrten[fahrten.length - 2];
      const f = { art: "abfahrt", a: s.a, b: s.b, m: w.m, sek: w.sek, fall: w.fall, luecken: w.luecken, max: spitze };
      // Kurzer Gegenanstieg ohne Lift trennt die Abfahrt nicht.
      if (vor && vor.art === "aufstieg" && vor.dh < 60 && vorvor && vorvor.art === "abfahrt" && p[vor.b].t - p[vor.a].t < 900000) {
        fahrten.pop(); vorvor.b = f.b; for (const x of ["m", "sek", "fall", "luecken"]) vorvor[x] += f[x];
        vorvor.max = Math.max(vorvor.max || 0, f.max || 0) || null;
      } else fahrten.push(f);
    } else fahrten.push({ art: "sonstiges", a: s.a, b: s.b });
  }
  return fahrten;
}

// ---------- Wo bin ich? ----------
function pistenname(f) {
  const roh = (f.nummer || f.name || "").trim(), t = /^(?:Red |Blue )?(\d+[a-z]?)\b\s*(.*)$/i.exec(roh);
  const farbe = { blau: "blau", rot: "rot", schwarz: "schwarz", skiroute: "Skiroute" }[f.farbe];
  let name;
  if (t) {
    const zusatz = f.nummer && f.name && f.name !== f.nummer ? f.name.replace(/^\d+[a-z]?\s*/i, "") : t[2];
    name = "Piste " + t[1] + (zusatz ? ", " + zusatz : "");
  } else name = f.name || "Piste ohne Namen";
  return name + (farbe && !(farbe === "Skiroute" && /skiroute/i.test(name)) ? ", " + farbe : "");
}

function gebietsname(f, lon) {
  if (f.gebiet !== "Zillertal Arena") return f.gebiet;
  return f.gebiet + ", " + (lon < 11.972 ? "Zell" : lon < 12.06 ? "Gerlos" : "Königsleiten");
}

// Wer seit mindestens einer Minute an einer Hütte steht oder sitzt, ist bei der Hütte und nicht auf der Piste daneben.
function anHuette(p, huetten) {
  const l = p[p.length - 1], spur = p.filter(q => l.t - q.t <= 120000); if (!huetten || !huetten.length || l.t - spur[0].t < 60000 && !(p.length > spur.length && Math.hypot(p[p.length - spur.length - 1].x - l.x, p[p.length - spur.length - 1].y - l.y) < 40)) return null;
  const m = a => a.sort((x, y) => x - y)[a.length >> 1], x = m(spur.map(q => q.x)), y = m(spur.map(q => q.y)), da = q => Math.hypot(q.x - x, q.y - y) < 40;
  if (!da(l) || spur.filter(da).length < spur.length * .8) return null;
  let b = null; for (const [n, lon, lat] of huetten) { const [hx, hy] = xy(lon / 1e5, lat / 1e5), d = Math.hypot(hx - x, hy - y); if (d <= 80 && (!b || d < b.d)) b = { n, d }; } return b && b.n;
}

function ort(p, karte, fahrten) {
  const l = p[p.length - 1], r = { text: "keine bekannte Piste", gebiet: null };
  let nah = null;
  for (const [f, e] of umkreis(karte, l.x, l.y, 200)) if (!nah || e.d < nah.d) nah = { f, d: e.d };
  if (nah) r.gebiet = gebietsname(nah.f, l.lon);

  // Im Lift: bergauf entlang einer Lifttrasse, auch wenn er gerade steht.
  const lf = fahrten[fahrten.length - 1];
  if (lf && lf.art === "lift" && lf.lift) {
    const e = umkreis(karte, l.x, l.y, 35, "lift").get(lf.lift);
    const rest = Math.hypot(l.x - p[lf.b].x, l.y - p[lf.b].y);
    if (e && rest < 40) { r.text = "im Lift" + (lf.lift.name ? " " + lf.lift.name : "");
      const s = e.s, dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], u = Math.max(0, Math.min(1, ((l.x - s.a[0]) * dx + (l.y - s.a[1]) * dy) / (dx * dx + dy * dy)));
      r.trasse = [LON0 + (s.a[0] + u * dx) / GRAD / COS0, (s.a[1] + u * dy) / GRAD]; // im Lift ist der Ort genau bekannt: am Seil
      return r; }
  }

  const huette = anHuette(p, karte.huetten); if (huette) { r.text = "bei " + huette; r.huette = huette; return r; }

  // Die letzten 20 Sekunden stimmen ab: Abstand plus Strafe, wenn die Richtung nicht passt.
  const spur = p.filter(q => l.t - q.t <= 20000), punkte = new Map();
  spur.forEach((q, i) => {
    const vor = spur[Math.max(0, i - 3)], dx = q.x - vor.x, dy = q.y - vor.y, weg = Math.hypot(dx, dy);
    for (const [f, e] of umkreis(karte, q.x, q.y, 90, "piste")) {
      const sx = e.s.b[0] - e.s.a[0], sy = e.s.b[1] - e.s.a[1], sl = Math.hypot(sx, sy);
      const quer = weg > 8 && sl ? Math.abs(dx * sy - dy * sx) / weg / sl : 0;
      const n = pistenname(f), k = punkte.get(n) || { n, je: new Map() }, w = e.d + quer * 25;
      if (!k.je.has(i) || w < k.je.get(i)) k.je.set(i, w);
      punkte.set(n, k);
    }
  });
  const rang = [...punkte.values()].map(k => {
    let s = 0; spur.forEach((q, i) => { s += k.je.has(i) ? k.je.get(i) : 115; });
    return { n: k.n, w: s / spur.length };
  }).sort((a, b) => a.w - b.w);
  if (rang.length) {
    const unklar = rang[0].w > 40 || (rang[1] && rang[1].w - rang[0].w < 12);
    r.text = (unklar ? "vermutlich " : "") + rang[0].n;
  } else if (nah) r.text = "abseits der Pisten";
  return r;
}

// ---------- Gesprochener Satz ----------
function statusText(r) {
  if (!r.punkte) return "Heute noch keine GPS-Daten. Öffne Overland, die App, die deinen Weg aufzeichnet.";
  const s = [], o = r.ort;
  if (r.veraltet) {
    const m = Math.round(r.alter / 60);
    s.push("Achtung, die letzte Position ist " + (m < 120 ? m + " Minuten" : Math.round(m / 60) + " Stunden") + " alt");
  }
  s.push(r.tempo === null ? "Aktuelles Tempo unbekannt" : "Gerade " + r.tempo + " Kilometer pro Stunde");
  const la = r.letzte;
  if (la && la.max !== null) s.push("Letzte Abfahrt" + (la.pisten.length ? " auf Piste " + la.pisten.join(", ").replace(/, ([^,]*)$/, " und $1") : "") + ": Höchsttempo " + la.max + ", Durchschnitt " + la.schnitt + " Kilometer pro Stunde");
  if (o) s.push((r.veraltet ? "Zuletzt: " : "") + (o.gebiet || "Kein bekanntes Skigebiet") + ", " + o.text);
  if (r.hoehe !== null) s.push("Höhe " + r.hoehe + " Meter");
  if (!r.abfahrten) s.push("Heute noch keine Abfahrt erkannt");
  else s.push("Heute: " + (r.max === null ? "Höchsttempo unbekannt" : "Höchsttempo " + r.max) + ", Durchschnitt " + r.schnitt + " Kilometer pro Stunde, " +
    r.abfahrten + (r.abfahrten === 1 ? " Abfahrt, " : " Abfahrten, ") + r.km.toFixed(1).replace(".", ",") + " Pistenkilometer, " + r.hoehenmeter + " Höhenmeter bergab");
  if (r.luecken) s.push("Die Aufzeichnung hat Lücken, die Tageswerte sind eher zu niedrig");
  return s.join(". ") + ".";
}

const FRISCH = 120;

// ---------- Für die Karte ----------
function spurteile(p, fahrten) {
  const teile = []; let j = 0, akt = null;
  for (let i = 0; i < p.length; i++) {
    while (j < fahrten.length && i > fahrten[j].b) j++;
    const f = fahrten[j], art = f && i >= f.a && (f.art === "lift" || f.art === "abfahrt") ? f.art : "sonst";
    const q = p[i], v = i ? p[i - 1] : null;
    const bruch = v && q.t - v.t > LUECKE * 1000 && Math.hypot(q.x - v.x, q.y - v.y) > 200;
    if (!akt || bruch || art !== akt.art) {
      const an = akt && !bruch ? [[v.lon, v.lat]] : [];
      akt = { art, k: an, x: 1e15, y: 0 }; teile.push(akt);
    }
    if (Math.hypot(q.x - akt.x, q.y - akt.y) >= 8 || i === p.length - 1) { akt.k.push([q.lon, q.lat]); akt.x = q.x; akt.y = q.y; }
  }
  return teile.filter(t => t.k.length > 1).map(t => ({ art: t.art, k: t.k }));
}

// Welche Pisten gehörten zu einer Abfahrt? Alle, auf denen mindestens 15 % der Zeit verging, in Fahrtrichtung.
function gefahrenePisten(p, f, karte) {
  const zahl = new Map(); let n = 0, letzte = -1e15;
  for (let i = f.a; i <= f.b; i++) {
    if (p[i].t - letzte < 5000 || (p[i].v !== null && p[i].v < 1)) continue;
    letzte = p[i].t; n++;
    let nah = null;
    for (const [q, e] of umkreis(karte, p[i].x, p[i].y, 60, "piste")) if (!nah || e.d < nah.d) nah = { q, d: e.d };
    if (nah) { const t = pistenname(nah.q), z = zahl.get(t) || { text: t, farbe: nah.q.farbe, z: 0 }; z.z++; zahl.set(t, z); }
  }
  return [...zahl.values()].filter(z => z.z >= n * 0.15).slice(0, 4).map(z => {
    const nr = /^Piste (\d+[a-z]?)/i.exec(z.text);
    return { nr: nr ? nr[1] : "", text: z.text, farbe: z.farbe };
  });
}

function fahrtenliste(p, fahrten, karte) {
  return fahrten.filter(f => f.art === "lift" || f.art === "abfahrt").map(f => {
    const e = { art: f.art, von: p[f.a].t, bis: p[f.b].t };
    if (f.art === "lift") e.name = (f.lift && f.lift.name) || "Lift";
    else { e.km = f.m / 1000; e.hm = Math.round(f.fall); e.max = f.max ? Math.round(f.max * 3.6) : null; e.pisten = gefahrenePisten(p, f, karte); }
    return e;
  });
}

function kartendaten(daten) {
  return daten.features.map(f => {
    const p = f.properties, nr = /^(?:Red |Blue )?(\d+[a-z]?)\b/i.exec((p.nummer || p.name || "").trim());
    const c = f.geometry.type === "Polygon" ? f.geometry.coordinates[0] : f.geometry.coordinates;
    return { a: f.geometry.type === "Polygon" ? "flaeche" : p.typ, f: p.farbe || "", g: p.gebiet, n: p.typ === "lift" ? p.name || "" : nr ? nr[1] : "",
      k: c.map(q => [Math.round(q[0] * 1e5), Math.round(q[1] * 1e5)]).flat() };
  });
}

function auswerten(texte, daten, jetzt, tzMin, mitKarte) {
  const roh = lesePunkte(texte, mitternacht(jetzt, tzMin), jetzt + 60000);
  const r = { punkte: roh.length, tempo: null, alter: null, veraltet: true, hoehe: null,
    abfahrten: 0, lifte: 0, km: 0, hoehenmeter: 0, max: null, schnitt: null, luecken: 0, ort: null, genau: null, letzte: null };
  if (!roh.length) return r;
  const p = entferneSpruenge(roh), l = p[p.length - 1] || roh[roh.length - 1];
  r.alter = Math.max(0, Math.round((jetzt - l.t) / 1000));
  r.veraltet = r.alter > FRISCH;
  r.hoehe = l.alt;
  if (!r.veraltet && l.v !== null) r.tempo = Math.round(l.v * 3.6);
  if (!p.length) return r;
  haltePosition(p); nutzeBarometer(p); glaetteHoehe(p); rechneTempo(p); pruefePhysik(p);
  if (l.alt !== null) r.hoehe = Math.round(l.alt);
  if (!r.veraltet) r.tempo = l.v === null || l.vh === null ? null : Math.round(l.vh * 3.6);
  const karte = baueKarte(daten); karte.huetten = daten.huetten; if (daten.strasse) karte.strasse = baueStrasse(daten.strasse); const fahrten = grenzenAmLift(p, einordnen(p, karte), karte);
  r.ort = ort(p, karte, fahrten);
  r.position = r.ort.trasse || [l.lon, l.lat];
  if (mitKarte) { r.spur = spurteile(p, fahrten); r.zeit = l.t; r.liste = fahrtenliste(p, fahrten, karte); }
  const ab = fahrten.filter(f => f.art === "abfahrt"), summe = k => ab.reduce((s, f) => s + f[k], 0);
  r.abfahrten = ab.length;
  r.lifte = fahrten.filter(f => f.art === "lift").length;
  r.km = summe("m") / 1000;
  r.hoehenmeter = Math.round(summe("fall"));
  r.luecken = summe("luecken");
  r.genau = l.genau;
  r.fahrten = fahrten.filter(f => f.art === "abfahrt" || f.art === "lift").map(f => ({ ab: f.art === "abfahrt", von: p[f.a].t, bis: p[f.b].t, m: f.m || 0, sek: f.sek || 0, fall: f.fall || 0, max: f.max || 0, luecken: f.luecken || 0 }));
  if (ab.length) {
    const u = ab[ab.length - 1];
    r.letzte = { max: u.max ? Math.round(u.max * 3.6) : null, schnitt: u.sek ? Math.round(u.m / u.sek * 3.6) : 0, pisten: gefahrenePisten(p, u, karte).map(z => z.nr).filter(Boolean) };
    const m = Math.max(...ab.map(f => f.max || 0)); r.max = m ? Math.round(m * 3.6) : null;
    r.schnitt = Math.round(summe("m") / summe("sek") * 3.6);
  }
  return r;
}



return { auswerten, kartendaten };
})();
// Rechnet im Hintergrund, damit die Karte flüssig bleibt. Punkte kommen vom Handy selbst oder von Overland und liegen in IndexedDB.
const { auswerten, kartendaten } = Kern;
const TAGE = 7, NAHE = 120000;
let daten = null, tage = {}, offenZuSchreiben = [], db = null, letzterSchluessel = "", geaendert = new Set();
const tagVon = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
let tag = tagVon(Date.now());
const von = t => tage[t] || (tage[t] = { eigen: [], weg: [], zeiten: [], sortiert: true });
const warte = q => new Promise((ja, nein) => { q.onsuccess = () => ja(q.result); q.onerror = () => nein(q.error); });
async function oeffne() { const q = indexedDB.open("ski-tag", 1); q.onupgradeneeded = () => { q.result.createObjectStore("teile", { autoIncrement: true }).createIndex("tag", "tag"); }; return warte(q); }
const merkeWeg = (t, zeilen) => { const d = von(t); for (const z of zeilen) { d.weg.push(z); d.zeiten.push(Date.parse(JSON.parse(z).properties.timestamp)); } d.sortiert = false; };
async function lade() {
  try { db = await oeffne(); const s = db.transaction("teile", "readwrite").objectStore("teile"), alt = tagVon(Date.now() - TAGE * 864e5);
    s.index("tag").openCursor(IDBKeyRange.upperBound(alt)).onsuccess = e => { const c = e.target.result; if (c) { c.delete(); c.continue(); } };
    for (const q of await warte(s.index("tag").getAll(IDBKeyRange.lowerBound(alt, true)))) { if (q.key) { merkeWeg(q.tag, q.zeilen); if (q.key > letzterSchluessel) letzterSchluessel = q.key; } else for (const z of q.zeilen) von(q.tag).eigen.push(z); if (q.tag < tag) geaendert.add(q.tag); }
  } catch (e) { db = null; }
}
const lege = s => { if (!db) return; try { const t = db.transaction("teile", "readwrite"); t.objectStore("teile").add(s); t.onerror = () => postMessage({ art: "voll" }); } catch (e) { postMessage({ art: "voll" }); } };
function schreibe() { if (!offenZuSchreiben.length) return; const z = offenZuSchreiben; offenZuSchreiben = []; lege({ tag, zeilen: z }); }
// Beide Quellen gleichzeitig ergäben Zickzack und zu viele Kilometer. Wo Overland Punkte hat, zählt nur Overland.
function zeilen(t) {
  const d = von(t); if (!d.weg.length) return d.eigen; if (!d.sortiert) { d.zeiten.sort((a, b) => a - b); d.sortiert = true; }
  const frei = z => { const x = Date.parse(JSON.parse(z).properties.timestamp); let a = 0, b = d.zeiten.length; while (a < b) { const m = (a + b) >> 1; if (d.zeiten[m] < x) a = m + 1; else b = m; } return !(d.zeiten[a] - x < NAHE || x - d.zeiten[a - 1] < NAHE); };
  return d.weg.concat(d.eigen.filter(frei));
}
const werte = (t, jetzt, karte) => auswerten([zeilen(t).join("\n")], daten, jetzt, -new Date(jetzt).getTimezoneOffset(), karte);
const rechne = () => { const t0 = performance.now(), r = werte(tag, Date.now(), true); return { r, ms: performance.now() - t0 }; };
// Frühere Tage nachrechnen, damit späte Punkte noch in die Rangliste kommen
function frueher() { for (const t of geaendert) if (t < tag) { const [j, m, d] = t.split("-").map(Number); postMessage({ art: "frueher", tag: t, r: werte(t, new Date(j, m - 1, d, 23, 59, 59).getTime(), false) }); } geaendert.clear(); }
const neuerTag = t => { schreibe(); geaendert.add(tag); tag = t; };
onmessage = async e => {
  const m = e.data;
  if (m.art === "start") { daten = m.daten; if (!m.nativ) await lade(); postMessage({ art: "bereit", k: kartendaten(daten), ...rechne(), gesichert: !!db, schluessel: letzterSchluessel }); }
  if (m.art === "punkt") { const n = tagVon(m.t); if (n !== tag) neuerTag(n); von(tag).eigen.push(m.zeile); offenZuSchreiben.push(m.zeile); if (offenZuSchreiben.length >= 10) schreibe(); }
  if (m.art === "weg") {
    const g = {}, alt = tagVon(Date.now() - TAGE * 864e5); for (const f of m.punkte) { const t = f && f.properties && Date.parse(f.properties.timestamp); if (!t || t > Date.now() + 60000) continue; const k = tagVon(t); if (k > alt) (g[k] = g[k] || []).push(JSON.stringify(f)); }
    for (const [t, z] of Object.entries(g)) { merkeWeg(t, z); lege({ tag: t, key: m.key, zeilen: z }); if (t < tag) geaendert.add(t); } letzterSchluessel = m.key;
  }
  if (m.art === "leer") { tage = {}; tag = tagVon(Date.now()); }
  if (m.art === "punkte") for (const z of m.zeilen) von(tag).eigen.push(z);
  if (m.art === "sichere") schreibe();
  if (m.art === "rechne") { const n = tagVon(Date.now()); if (n !== tag) neuerTag(n); frueher(); postMessage({ art: "stand", tag, ...rechne() }); }
};
