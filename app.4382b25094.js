
const D = window.DATEN;
let r = D.r; const $ = i => document.getElementById(i), T = D.t || {};
// ---------- Kopf, Tageswerte, Fahrten ----------
const el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
const ruhig = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
{ const w = parseFloat(getComputedStyle(document.documentElement).fontSize), g = Math.max(15, Math.min(21, w)); if (g !== w) document.documentElement.style.fontSize = g + "px"; } // sehr große Schrift würde die Karte verdecken
const uhrzeit = t => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const komma = (z, n) => z.toFixed(n).replace(".", ",");
let nr = null, farbe = null;
const pistenfarbe = f => F[(f || "unbekannt").toLowerCase()] || F.unbekannt;
function kopf() {
  const o = r.ort, alter = r.zeit ? Math.max(0, Math.round((Date.now() - r.zeit) / 1000)) : r.alter, alt = r.punkte && alter > 120;
  nr = o && /Piste (\d+[a-z]?)/i.exec(o.text); farbe = o && (/(blau|rot|schwarz|Skiroute)$/.exec(o.text) || [])[1];
  $("ort").textContent = !o && r.ohne ? (genauer ? "Dein Standort" : "Standort wird gesucht …") : !o ? "Noch keine Position" : o.gebiet ? o.text.charAt(0).toUpperCase() + o.text.slice(1) : "Außerhalb der Skigebiete";
  $("zeile").textContent = [!alt && r.tempo !== null ? r.tempo + " km/h" + (alter > 15 ? " vor " + alter + " s" : "") : "", o && o.gebiet && o.gebiet.split(", ").pop(), r.hoehe !== null && r.hoehe !== undefined ? r.hoehe + " m" : ""].filter(Boolean).join(" · ");
  $("schild").textContent = nr ? nr[1] : ""; $("schild").style.background = pistenfarbe(farbe);
  $("warn").textContent = r.ohne ? "" : !r.punkte ? "GPS wird gesucht …" : alt ? "Stand vor " + (alter < 7200 ? Math.round(alter / 60) + " Minuten" : Math.round(alter / 3600) + " Stunden") : r.luecken ? "Aufzeichnung hat Lücken, Werte eher zu niedrig" : "";
  if (!planung) $("datum").textContent = new Date().toLocaleDateString("de", { weekday: "long", day: "numeric", month: "long" });
}
let loeschAuf = false;
function werte() {
  const w = [[r.max, "km/h", "Höchsttempo"], [komma(r.km, 1), "km", "Piste"], [r.abfahrten, "", r.abfahrten === 1 ? "Abfahrt" : "Abfahrten"], [r.schnitt, "km/h", "Schnitt"], [r.hoehenmeter, "m", "Bergab"], [r.lifte, "", r.lifte === 1 ? "Liftfahrt" : "Liftfahrten"]];
  const bau = ([z, e, t]) => { const d = el("div"), b = el("b", "", z === null ? "–" : z); if (z !== null && e) b.append(el("small", "", e)); d.append(b, el("span", "", t)); return d; };
  $("werte").replaceChildren(...w.map(bau));
  const l = [...(r.liste || [])].reverse();
  $("liste").replaceChildren(...(l.length ? l.map(f => {
    const z = el("div", f.art), m = el("div"), t = el("div", "t"), v = el("div", "v");
    if (f.art === "lift") t.textContent = f.name;
    else {
      for (const p of f.pisten) if (p.nr) { const s = el("i", "", p.nr); s.style.background = pistenfarbe(p.farbe); t.append(s); }
      if (!t.childNodes.length) t.textContent = f.pisten.length ? f.pisten[0].text : "Abseits der Pisten";
      if (f.max !== null) { v.textContent = f.max; v.append(el("small", "", "km/h")); }
    }
    m.append(t, el("div", "d", f.art === "lift" ? "Lift, " + Math.max(1, Math.round((f.bis - f.von) / 60000)) + " min" : komma(f.km, 1) + " km · " + f.hm + " m bergab"));
    z.append(el("time", "", uhrzeit(f.von)), m, loeschAuf ? knopf("weg", "Löschen", () => nachtragen(Zaehl.loesche(kreis.zaehl, Liga.tagName(Date.now()), f))) : v); return z;
  }) : [el("div", "", "")]));
  const ei = r.eigene || []; if (ei.length) { const z = ei.map((f, i) => { const d = el("div", "ab"), m = el("div"), t = el("div", "t"); for (const q of f.pisten) { const s = el("i", "", q.nr); s.style.background = pistenfarbe(q.farbe); t.append(s); } m.append(t, el("div", "d", komma(f.km, 1) + " km · " + f.hm + " m bergab · von Hand")); d.append(el("time", "", ""), m, knopf("weg", "Löschen", () => nachtragen(Zaehl.nimmWeg(kreis.zaehl, Liga.tagName(Date.now()), i)))); return d; }).reverse(); if (l.length) $("liste").append(...z); else $("liste").replaceChildren(...z); }
  if (!l.length && !ei.length) { const e = el("p", "", r.ohne ? "Tempo, Abfahrten und Kilometer gibt es nur mit der App Overland. Karte, Routen, Liftzeiten und Freunde gehen auch so." : "Hier erscheint jede Lift- und Pistenfahrt von heute."); e.id = "leer"; $("liste").replaceChildren(e); }
}

// ---------- Grundlagen: Meter um einen Mittelpunkt, x nach Osten, y nach Norden, z hoch ----------
const F = { blau: "#1767d2", rot: "#d6202f", schwarz: "#16181d", skiroute: "#e8820c", unbekannt: "#6d7682" }, FA = { blau: [.09, .404, .824], rot: [.84, .125, .185], schwarz: [.085, .095, .115], skiroute: [.91, .51, .05], unbekannt: [.43, .46, .51] };
const SCHRIFT = " -apple-system,Inter,system-ui,sans-serif", DUNKEL = "#14243a", ICH = "#007aff", HEIM = "Zillertal Arena", GRAD = 111320, KO = Math.cos(47.24 * Math.PI / 180), UEBER = 1.2;
const M = (lo, la) => [(lo - 12.02) * GRAD * KO, (la - 47.24) * GRAD], klemm = (v, a, b) => Math.max(a, Math.min(b, v)), weich = t => { t = klemm(t, 0, 1); return t * t * (3 - 2 * t); };
const bytes = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < a.length; i++) a[i] = t.charCodeAt(i); return a; };
const entpacke = async s => new Uint8Array(await new Response(new Blob([bytes(s)]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
const netze = []; let wald = null, bereit = false;
async function ladeNetz(n) {
  const a = await entpacke(n.d), N = n.w * n.h, h = new Float32Array(N); let v = 0, zeile = 0;
  for (let j = 0; j < n.h; j++) for (let i = 0; i < n.w; i++) { const k = j * n.w + i, d = (a[k] | a[k + N] << 8) << 16 >> 16; v = i ? v + d : zeile += d; h[k] = v / 4 * UEBER; }
  const [x0, y0] = M(n.b[0], n.b[1]), [x1, y1] = M(n.b[2], n.b[3]); return { w: n.w, h: n.h, z: h, x0, y0, x1, y1 };
}
// Geländehöhe an jeder Stelle, aus dem feinsten Netz
function HO(x, y) {
  for (let k = netze.length - 1; k >= 0; k--) { const n = netze[k]; if (x < n.x0 || x > n.x1 || y < n.y0 || y > n.y1) continue;
    const u = klemm((x - n.x0) / (n.x1 - n.x0) * (n.w - 1), 0, n.w - 1.001), v = klemm((n.y1 - y) / (n.y1 - n.y0) * (n.h - 1), 0, n.h - 1.001), i = u | 0, j = v | 0, a = j * n.w + i, p = u - i, q = v - j, z = n.z;
    return (z[a] * (1 - p) + z[a + 1] * p) * (1 - q) + (z[a + n.w] * (1 - p) + z[a + n.w + 1] * p) * q; }
  return 600;
}
const lang = a => a.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - a[i][0], q[1] - a[i][1]), 0);
const paare = k => { const a = []; for (let i = 0; i < k.length; i += 2) a.push(M(k[i] / 1e5, k[i + 1] / 1e5)); return a; };
const fuelle = (a, m) => { const o = [a[0]]; for (let i = 1; i < a.length; i++) { const p = a[i - 1], q = a[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / m)); for (let j = 1; j <= n; j++) o.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); } return o; };

// ---------- Kamera ----------
const g3 = $("g"), c = $("c"), g = c.getContext("2d"), SICHT = 1 / Math.tan(23 * Math.PI / 180);
let B = 0, H = 0, Q = 1, zx = 0, zy = 0, zz = 1500, dist = 9000, az = 0, neig = .7, offen = false, folgen = false, flug = null, kam = null;
const NAH = 380, FERN = 75000, brenn = () => H / 2 * SICHT;
const sollNeigung = d => (17 + 41 * weich(Math.log(klemm(d, NAH, 30000) / NAH) / Math.log(30000 / NAH))) * Math.PI / 180;
function kamera(sofort) {
  const r = netze[1]; zx = klemm(zx, r.x0 + 2000, r.x1 - 2000); zy = klemm(zy, r.y0 + 2000, r.y1 - 2000);
  const hz = HO(zx, zy); zz = sofort ? hz : zz + (hz - zz) * .18;
  // Kein Hang darf zwischen Kamera und Ziel stehen
  let n = sollNeigung(dist); const sx = Math.sin(az), sy = Math.cos(az);
  for (let i = 1; i <= 24; i++) { const w = dist * i / 24 * .95; n = Math.max(n, Math.atan2(HO(zx - sx * w, zy - sy * w) + 12 + w * .03 - hz, w)); }
  n = Math.min(n, 1.25); neig = sofort ? n : neig + (n - neig) * .16;
  const cn = Math.cos(neig), sn = Math.sin(neig), A = [zx - sx * cn * dist, zy - sy * cn * dist, zz + sn * dist];
  kam = { A, R: [sy, -sx, 0], O: [sx * sn, sy * sn, cn], F: [sx * cn, sy * cn, -sn] };
  return Math.abs(hz - zz) > .4 || Math.abs(n - neig) > .0015;
}
function bild(x, y, z) { const a = x - kam.A[0], b = y - kam.A[1], e = z - kam.A[2], w = a * kam.F[0] + b * kam.F[1] + e * kam.F[2], f = brenn(); return w < 5 ? null : [B / 2 + (a * kam.R[0] + b * kam.R[1]) / w * f, H / 2 - (a * kam.O[0] + b * kam.O[1] + e * kam.O[2]) / w * f, w]; }
function verdeckt(x, y, z) { const A = kam.A; for (let i = 1; i < 48; i++) { const t = 1 - i * i / 2304 * .97; if (HO(A[0] + (x - A[0]) * t, A[1] + (y - A[1]) * t) > A[2] + (z - A[2]) * t + 3) return true; } return false; }

// ---------- Grafikchip ----------
const KOPF = "#version 300 es\nprecision highp float;\n", NEBEL = "vec3 dunst(vec3 k,float e){float f=1.-exp(-pow(max(0.,e-D*1.25-4000.)/(26000.+D*2.),1.5));return mix(k,vec3(.80,.875,.95),f);}\n";
const KAMERA = "uniform vec3 A,R,O,F;uniform vec2 T;uniform float N;vec4 proj(vec3 p){vec3 e=p-A;float z=dot(e,F);return vec4(dot(e,R)*T.x,dot(e,O)*T.y,z*(200000.+N)/(200000.-N)-2.*200000.*N/(200000.-N),z);}\n";
let gl = null, gr = null;
function programm(v, f) {
  const p = gl.createProgram(); for (const [a, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(a); gl.shaderSource(o, KOPF + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); const u = {}; return { p, u: n => n in u ? u[n] : u[n] = gl.getUniformLocation(p, n), a: n => gl.getAttribLocation(p, n) };
}
function textur(b) {
  const t = gl.createTexture(), e = gl.getExtension("EXT_texture_filter_anisotropic"); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
}
const puffer = (d, art = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(art, b); gl.bufferData(art, d, gl.STATIC_DRAW); return b; };
const attr = (ort, n, schritt, ab, teil) => { if (ort < 0) return; gl.enableVertexAttribArray(ort); gl.vertexAttribPointer(ort, n, gl.FLOAT, false, schritt, ab); gl.vertexAttribDivisor(ort, teil || 0); };
const FX = 16, FY = 7; // Felder mit Nahbildern
const felder = {}; let flaechen = [], strassen = [], seile = [];
function band(liste) { // Linien als Bänder, die auf dem Bildschirm immer gleich breit bleiben
  const v = [], ix = []; for (const { p, f } of liste) { const s = v.length / 10; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; const u = f[0].length ? f[i] : f; for (const e of [-1, 1]) v.push(q[0], q[1], q[2], b[0] - a[0], b[1] - a[1], b[2] - a[2], e, u[0], u[1], u[2]); if (i) { const k = s + i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); }
  return { v: new Float32Array(v), ix: new Uint32Array(ix) };
}
function starteGrafik() {
  gl = g3.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" }); if (!gl) throw new Error("Dieses Gerät kann die 3D-Karte nicht zeigen."); gr = { netze: [] };
  gr.boden = programm(KAMERA + "in float z;uniform vec4 K;uniform ivec2 G;out vec2 q;out vec3 w;out float e;void main(){vec2 u=vec2(gl_VertexID%G.x,gl_VertexID/G.x)/vec2(G-1);q=u;w=vec3(mix(K.x,K.z,u.x),mix(K.w,K.y,u.y),z);gl_Position=proj(w);e=gl_Position.w;}",
    "in vec2 q;in vec3 w;in float e;out vec4 aus;uniform sampler2D s,n;uniform vec4 L,X;uniform float D,m;" + NEBEL + "float z2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ra(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(z2(i),z2(i+vec2(1,0)),f.x),mix(z2(i+vec2(0,1)),z2(i+1.),f.x),f.y);}\nvoid main(){if(w.x>X.x&&w.x<X.z&&w.y>X.y&&w.y<X.w)discard;vec3 k=texture(s,q).rgb;if(m>0.)k=mix(k,texture(n,(q-L.xy)*L.zw).rgb,m);float r=clamp(1.-e/1800.,0.,1.);if(r>0.)k*=1.+r*((ra(w.xy*.55)-.5)*.07+(ra(w.xy*.13)-.5)*.05);aus=vec4(dunst(k,e),1.);}");
  gr.linie = programm(KAMERA + "in vec3 p,t;in float r;in vec3 f;uniform vec2 V;uniform float b,D,x;out vec3 k;out float e;void main(){float d=distance(p,A);vec3 o=A+(p-A)*(1.-min(.3,(x+d*.006)/d));vec4 a=proj(o),c=proj(o+normalize(t)*max(1.,d*.004));vec2 h=(c.xy/c.w-a.xy/a.w)*V;float l=length(h);vec2 n=l>0.?vec2(-h.y,h.x)/l:vec2(1,0);float w=b*clamp(D/d,.42,1.7);a.xy+=n*r*w/V*a.w;gl_Position=a;k=f;e=d;}",
    "in vec3 k;in float e;out vec4 aus;uniform vec4 Z;uniform float D;" + NEBEL + "void main(){aus=vec4(dunst(mix(k,Z.rgb,Z.a),e),1.);}");
  gr.baum = programm(KAMERA + "in vec3 p,n;in vec4 i;in float a;uniform vec3 C;uniform float W;out vec3 k;out float e;void main(){float d=distance(i.xy,C.xy),g=W*(1.-smoothstep(C.z*.72,C.z,d));float v=a*6.28;mat2 M=mat2(cos(v),sin(v),-sin(v),cos(v));vec3 q=vec3(M*p.xy*i.w*(.8+a*.4),p.z*i.w)*g,m=vec3(M*n.xy,n.z);gl_Position=proj(i.xyz+q);e=gl_Position.w;float rand=clamp(length(n)*2.-1.,0.,1.),s=clamp(dot(normalize(m),normalize(vec3(-.6,-.52,.6)))*.62+.38,0.,1.);vec3 u=mix(vec3(.06,.105,.09),vec3(.2,.285,.2),s*(.75+.35*a))*(.62+.5*rand)*(.7+.45*p.z);k=mix(u,vec3(.86,.905,.95)*(.55+.5*s),rand*smoothstep(.35,.95,s)*(.12+.38*a));}",
    "in vec3 k;in float e;out vec4 aus;uniform float D;" + NEBEL + "void main(){aus=vec4(dunst(k,e),1.);}");
  gr.himmel = programm("out float y;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);y=p.y;gl_Position=vec4(p,.99999,1.);}", "in float y;out vec4 aus;uniform float h;void main(){float t=clamp((y-h)/1.1,0.,1.);aus=vec4(mix(vec3(.80,.875,.95),vec3(.33,.57,.86),pow(t,.75)),1.);}");
  netze.forEach((n, k) => {
    const o = gl.createVertexArray(); gl.bindVertexArray(o); puffer(n.z); attr(gr.boden.a("z"), 1, 4, 0);
    const kern = k === 2, fx = kern ? FX : 1, fy = kern ? FY : 1, bw = (n.w - 1) / fx, bh = (n.h - 1) / fy, ix = new Uint32Array((n.w - 1) * (n.h - 1) * 6); let i = 0;
    for (let v = 0; v < fy; v++) for (let u = 0; u < fx; u++) for (let y = v * bh; y < (v + 1) * bh; y++) for (let x = u * bw; x < (u + 1) * bw; x++) { const a = y * n.w + x; ix[i++] = a; ix[i++] = a + n.w; ix[i++] = a + 1; ix[i++] = a + 1; ix[i++] = a + n.w; ix[i++] = a + n.w + 1; }
    puffer(ix, gl.ELEMENT_ARRAY_BUFFER); gr.netze.push({ o, n: ix.length, stueck: bw * bh * 6, t: textur(flaechen[k]) });
  });
  const linien = d => { const o = gl.createVertexArray(); gl.bindVertexArray(o); puffer(d.v); const a = gr.linie; attr(a.a("p"), 3, 40, 0); attr(a.a("t"), 3, 40, 12); attr(a.a("r"), 1, 40, 24); attr(a.a("f"), 3, 40, 28); puffer(d.ix, gl.ELEMENT_ARRAY_BUFFER); return { o, n: d.ix.length }; };
  gr.pisten = linien(strassen); gr.seile = linien(seile); gr.linien = linien; gr.route = gr.seil = gr.wahl = gr.rest = gr.mark = null; routenband(); markband();
  // Fichte: vier Kegel übereinander, weich beleuchtet; die Länge der Normalen sagt, ob Astspitze oder Stamm
  const v = []; for (const [u, o, r] of [[.05, .44, .2], [.24, .63, .165], [.44, .82, .12], [.64, 1, .075]]) for (let i = 0; i < 8; i++) { const p = k => { const a = k / 8 * 6.2832, q = r * (k & 1 ? 1.12 : .86), h = u - (k & 1 ? .025 : 0); return [Math.cos(a) * q, Math.sin(a) * q, h, Math.cos(a) * .8, Math.sin(a) * .8, .6]; }, m = (i + .5) / 8 * 6.2832; v.push(...p(i), ...p(i + 1), 0, 0, o, Math.cos(m) * .3, Math.sin(m) * .3, .4); }
  gr.baeume = { o: gl.createVertexArray(), n: v.length / 6, i: gl.createBuffer(), anzahl: 0 }; gl.bindVertexArray(gr.baeume.o); puffer(new Float32Array(v)); attr(gr.baum.a("p"), 3, 24, 0); attr(gr.baum.a("n"), 3, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, gr.baeume.i); attr(gr.baum.a("i"), 4, 20, 0, 1); attr(gr.baum.a("a"), 1, 20, 16, 1); gl.bindVertexArray(null);
  for (const k in felder) delete felder[k]; waldOrt = null;
}
// Bäume nur rund um das Ziel, immer an denselben Stellen
let waldOrt = null; const WEIT = 900;
function pflanze() {
  if (dist > 3400 || waldOrt && Math.hypot(waldOrt[0] - zx, waldOrt[1] - zy) < 130) return; waldOrt = [zx, zy];
  const n = netze[2], S = 7, a = [], z = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let j = Math.floor((zy - WEIT) / S); j <= (zy + WEIT) / S; j++) for (let i = Math.floor((zx - WEIT) / S); i <= (zx + WEIT) / S; i++) {
    const x = (i + z(i, j, 1) * .9) * S, y = (j + z(i, j, 2) * .9) * S; if (Math.hypot(x - zx, y - zy) > WEIT) continue;
    const u = Math.floor((x - n.x0) / (n.x1 - n.x0) * wald.w), v = Math.floor((n.y1 - y) / (n.y1 - n.y0) * wald.h); if (u < 0 || v < 0 || u >= wald.w || v >= wald.h) continue; const k = v * wald.w + u; if (!(wald.b[k >> 3] >> (7 - (k & 7)) & 1)) continue;
    a.push([z(i, j, 5), x, y, HO(x, y) - .8, 12 + z(i, j, 3) * 13, z(i, j, 4)]);
  }
  a.sort((p, q) => p[0] - q[0]); // gemischt, damit bei halber Menge der Wald nur lichter wird
  gl.bindBuffer(gl.ARRAY_BUFFER, gr.baeume.i); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a.flatMap(q => q.slice(1))), gl.DYNAMIC_DRAW); gr.baeume.anzahl = a.length;
}
// Nahbilder erst laden, wenn man nah genug ist
function nahbilder() {
  const n = netze[2], da = []; let weiter = false; if (dist > 16000) return false;
  for (const k in T.fein) { const [i, j] = k.split(",").map(Number), x = n.x0 + (i + .5) / FX * (n.x1 - n.x0), y = n.y1 - (j + .5) / FY * (n.y1 - n.y0), e = Math.hypot(x - zx, y - zy); if (e < dist * 1.5 + 1600) da.push([e, k]); }
  da.sort((a, b) => a[0] - b[0]); const will = new Set(da.slice(0, 26).map(q => q[1])); let laedt = Object.values(felder).filter(q => !q.t && !q.b).length, hoch = false;
  for (const k of will) { const f = felder[k]; if (!f) { if (laedt++ < 3) { const o = felder[k] = { a: 0, zeit: 0 }, i = new Image(); i.onload = async () => { try { await i.decode(); } catch (e) {} o.b = i; zeichne(); }; i.src = "data:image/jpeg;base64," + T.fein[k]; } }
    else if (f.b && !f.t && !hoch) { f.t = textur(f.b); f.b = null; hoch = true; weiter = true; } else if (f.t && f.a < 1) { f.a = Math.min(1, f.a + .09); weiter = true; } else if (f.b) weiter = true; }
  for (const k in felder) if (!will.has(k) && felder[k].t && Object.keys(felder).length > 32) { gl.deleteTexture(felder[k].t); delete felder[k]; }
  return weiter;
}
function setze(p) { gl.useProgram(p.p); const k = kam; gl.uniform3fv(p.u("A"), k.A); gl.uniform3fv(p.u("R"), k.R); gl.uniform3fv(p.u("O"), k.O); gl.uniform3fv(p.u("F"), k.F); gl.uniform2f(p.u("T"), SICHT * H / B, SICHT); gl.uniform1f(p.u("N"), Math.max(4, dist * .04)); gl.uniform1f(p.u("D"), dist); }
// Felder außerhalb des Bildschirms gar nicht erst zeichnen
function imBild(n, u, v) { const x = n.x0 + (u + .5) / FX * (n.x1 - n.x0), y = n.y1 - (v + .5) / FY * (n.y1 - n.y0), a = x - kam.A[0], b = y - kam.A[1], e = HO(x, y) - kam.A[2], w = a * kam.F[0] + b * kam.F[1] + e * kam.F[2], R = 1250; if (w < -R) return false; const f = Math.max(0, w) + R; return Math.abs(a * kam.R[0] + b * kam.R[1]) < f * B / H / SICHT + R && Math.abs(a * kam.O[0] + b * kam.O[1] + e * kam.O[2]) < f / SICHT + R; }
function berg() {
  gl.viewport(0, 0, g3.width, g3.height); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(gr.himmel.p); gl.uniform1f(gr.himmel.u("h"), Math.tan(neig) * SICHT); gl.bindVertexArray(gr.netze[0].o); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  const p = gr.boden; setze(p); gl.uniform1i(p.u("s"), 0); gl.uniform1i(p.u("n"), 1);
  gr.netze.forEach((o, k) => {
    const n = netze[k], i = netze[k + 1], r = k ? 25 : 90; gl.bindVertexArray(o.o); gl.uniform4f(p.u("K"), n.x0, n.y0, n.x1, n.y1); gl.uniform2i(p.u("G"), n.w, n.h); i ? gl.uniform4f(p.u("X"), i.x0 + r, i.y0 + r, i.x1 - r, i.y1 - r) : gl.uniform4f(p.u("X"), 1, 1, 0, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t);
    if (k < 2) { gl.uniform1f(p.u("m"), 0); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0); return; }
    for (let v = 0; v < FY; v++) for (let u = 0; u < FX; u++) { if (!imBild(n, u, v)) continue; const f = felder[u + "," + v], a = f && f.t ? f.a * (1 - weich((dist - 11000) / 5000)) : 0; gl.uniform1f(p.u("m"), a); if (a) { gl.uniform4f(p.u("L"), u / FX, v / FY, FX, FY); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, f.t); } gl.drawElements(gl.TRIANGLES, o.stueck, gl.UNSIGNED_INT, (v * FX + u) * o.stueck * 4); }
  });
  const waechst = 1 - weich((dist - 1500) / 1700); if (waechst > .01 && gr.baeume.anzahl) { const b = gr.baum; setze(b); gl.uniform3f(b.u("C"), waldOrt[0], waldOrt[1], WEIT); gl.uniform1f(b.u("W"), waechst); gl.bindVertexArray(gr.baeume.o); gl.drawArraysInstanced(gl.TRIANGLES, 0, gr.baeume.n, Math.round(gr.baeume.anzahl * (guete < .7 ? .5 : 1))); }
  const l = gr.linie, t = klemm(Math.log(dist / 900) / Math.log(40), 0, 1), b = 2.9 - 2 * t; setze(l); gl.uniform2f(l.u("V"), B / 2, H / 2); gl.depthMask(false);
  const zieh = (o, breite, farbe, hebe) => { gl.uniform1f(l.u("b"), breite); gl.uniform4f(l.u("Z"), ...farbe); gl.uniform1f(l.u("x"), hebe); gl.bindVertexArray(o.o); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0); };
  const leise = route || gr.mark, blass = leise ? [.84, .88, .94, .78] : [0, 0, 0, 0], duenn = leise ? .5 : 1;
  zieh(gr.pisten, (b + 1.15 - .5 * t) * duenn, [1, 1, 1, 1], 9); zieh(gr.pisten, b * duenn, blass, 11); if (!leise) zieh(gr.seile, (1.35 - .6 * t) * duenn, [1, 1, 1, .75], 2); if (!leise) zieh(gr.seile, (.75 - .3 * t) * duenn, leise ? [.7, .76, .84, .6] : [0, 0, 0, 0], 4);
  if (gr.rest) { zieh(gr.rest, 2.7, [1, 1, 1, 1], 12); zieh(gr.rest, 1.6, [0, 0, 0, 0], 13); }
  if (gr.seil) { zieh(gr.seil, 1.35 - .6 * t, [1, 1, 1, .75], 14); zieh(gr.seil, .75 - .3 * t, [0, 0, 0, 0], 15); }
  if (gr.wahl) { zieh(gr.wahl, 2, [1, 1, 1, 1], 16); zieh(gr.wahl, 1.1, [0, 0, 0, 0], 17); }
  if (gr.route) { zieh(gr.route, 5, [.4, .48, .6, 1], 16); zieh(gr.route, 4.2, [...RANDF, 1], 17); zieh(gr.route, 2.7, [0, 0, 0, 0], 18); } gl.depthMask(true); gl.bindVertexArray(null);
}

// ---------- Schilder ----------
const marken = new Map(), schilder = [];
const BLITZ = [[1.2, -6.2], [-4.2, 1], [-.6, 1], [-1.2, 6.2], [4.2, -1], [.6, -1]], VIOLETT = "#7a3ff2";
function marke(art, t, u) {
  const id = art + "|" + t + "|" + u, alt = marken.get(id); if (alt) return alt; const k = document.createElement("canvas"), m = k.getContext("2d");
  if (art === "nr") {
    const font = "700 13px" + SCHRIFT; m.font = font; const w = Math.max(23, Math.ceil(m.measureText(t).width) + 13), h = 22; k.width = Math.ceil((w + 4) * Q); k.height = Math.ceil((h + 4) * Q); m.scale(Q, Q); m.translate(2, 2); m.font = font; m.textAlign = "center"; m.textBaseline = "middle";
    m.fillStyle = "#fff"; m.beginPath(); m.roundRect(-1.6, -1.6, w + 3.2, h + 3.2, 8.4); m.fill(); m.fillStyle = F[u] || F.unbekannt; m.beginPath(); m.roundRect(0, 0, w, h, 6.8); m.fill(); m.fillStyle = "#fff"; m.fillText(t, w / 2, h / 2 + .5); const o = { k, w: w + 4, h: h + 4, y: 0 }; marken.set(id, o); return o;
  }
  if (art === "action") {
    const d = u ? 25 : 19, w = d + 4; k.width = k.height = Math.ceil(w * Q); m.scale(Q, Q); m.translate(w / 2, w / 2); m.fillStyle = "#fff"; m.beginPath(); m.arc(0, 0, d / 2 + 1.7, 0, 7); m.fill(); m.fillStyle = VIOLETT; m.beginPath(); m.arc(0, 0, d / 2, 0, 7); m.fill();
    m.scale(d / 21, d / 21); m.fillStyle = "#fff"; m.beginPath(); for (const q of BLITZ) m.lineTo(q[0], q[1]); m.closePath(); m.fill(); const o = { k, w, h: w, y: 0 }; marken.set(id, o); return o;
  }
  const zeilen = art === "gipfel" ? [[t, "600 13px"], [u, "500 11.5px"]] : [[t, u === "ziel" ? "700 14px" : art === "stadt" ? "700 17px" : art === "ort" ? "600 14.5px" : "600 12.5px"]]; let w = 0; for (const z of zeilen) { m.font = z[1] + SCHRIFT; w = Math.max(w, Math.ceil(m.measureText(z[0]).width)); } w += 10;
  const punkt = art === "gipfel" ? 9 : art === "huette" ? (u ? 22 : 17) : 0, h = zeilen.length * 15 + 8 + punkt; k.width = Math.ceil(w * Q); k.height = Math.ceil(h * Q); m.scale(Q, Q); m.textAlign = "center"; m.textBaseline = "middle"; m.lineJoin = "round"; m.strokeStyle = "#ffffffe6"; m.lineWidth = 3.4;
  zeilen.forEach((z, i) => { m.font = z[1] + SCHRIFT; const y = 12 + i * 15; m.strokeText(z[0], w / 2, y); m.fillStyle = i ? "#3a4c66" : DUNKEL; m.fillText(z[0], w / 2, y); });
  if (art === "huette") { m.translate(w / 2, h - 9); if (u) m.scale(1.3, 1.3); m.beginPath(); m.moveTo(-9, 0); m.lineTo(0, -8); m.lineTo(9, 0); m.lineTo(6.5, 0); m.lineTo(6.5, 7); m.lineTo(-6.5, 7); m.lineTo(-6.5, 0); m.closePath(); m.lineWidth = 3; m.stroke(); if (u) { m.lineWidth = 5; m.strokeStyle = DUNKEL; m.stroke(); } m.fillStyle = u ? RAND : "#8a4513"; m.fill(); m.fillStyle = u ? DUNKEL : "#fff"; m.fillRect(-1.8, 1.5, 3.6, 5.5); }
  else if (punkt) { m.beginPath(); m.arc(w / 2, h - 5, 2.6, 0, 7); m.lineWidth = 2.6; m.stroke(); m.fillStyle = DUNKEL; m.fill(); }
  const o = { k, w, h, y: art === "huette" ? -h / 2 + 4 : punkt ? -h / 2 + 5 : art === "lift" ? -13 : 0 }; marken.set(id, o); return o;
}
let takt = 0, tabu = [];
function maleStationen() { // schwarze Punkte an den Liften der Route, hinter dem Berg unsichtbar
  if (!route || markiert) return; g.setTransform(Q, 0, 0, Q, 0, 0); const schon = []; stationen.forEach((s, i) => {
    const e = bild(s[0], s[1], s[2]); if (!e || e[0] < -20 || e[0] > B + 20 || e[1] < -20 || e[1] > H + 20) return; if (((takt + i) & 3) === 0 || s.v === undefined) s.v = verdeckt(s[0], s[1], s[2] + 8); if (s.v || schon.some(o => Math.hypot(o[0] - e[0], o[1] - e[1]) < 18)) return; schon.push(e);
    for (const [w, f] of [[7.5, "#0a1c3a33"], [6.5, "#fff"], [4.2, "#111"]]) { g.fillStyle = f; g.beginPath(); g.arc(e[0], e[1], w, 0, 7); g.fill(); } }); g.setTransform(1, 0, 0, 1, 0, 0);
}
// Weg des Busses: gelbe Punkte mit dunklem Rand, hinter dem Berg unsichtbar
let busAn = "", busMerk = null; const busOrt = () => { const o = route ? route.busOrt : busAn; return o && netz.b[o] ? o : ""; };
function maleBus() {
  const o = busOrt(); if (!o || markiert) return; if (!busMerk || busMerk.o !== o) busMerk = { o, p: fuelle(netz.b[o].map(([x, y]) => M(x / 1e5, y / 1e5)), 45).map(([x, y]) => [x, y, HO(x, y) + 4]), v: [] };
  const l = []; let s = null; busMerk.p.forEach((q, i) => { const k = i >> 2; if (busMerk.v[k] === undefined || ((takt + k) & 7) === 0) busMerk.v[k] = verdeckt(q[0], q[1], q[2] + 8); const e = busMerk.v[k] ? null : bild(q[0], q[1], q[2]); if (!e) { s = null; return; } if (!s) l.push(s = []); s.push(e); });
  g.setTransform(Q, 0, 0, Q, 0, 0); const punkte = []; let rest = 0; for (const z of l) for (let i = 1; i < z.length; i++) { const a = z[i - 1], b = z[i], w = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = rest; for (; d < w; d += 13) { const u = d / w, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; if (x > -10 && x < B + 10 && y > -10 && y < H + 10) punkte.push([x, y]); } rest = d - w; }
  for (const [w, f] of [[5.2, "#13305c"], [3.8, "#ffb80d"]]) { g.fillStyle = f; for (const q of punkte) { g.beginPath(); g.arc(q[0], q[1], w, 0, 7); g.fill(); } }
  for (const q of [busMerk.p[0], busMerk.p[busMerk.p.length - 1]]) { const e = bild(q[0], q[1], q[2]); if (!e || verdeckt(q[0], q[1], q[2] + 8)) continue; g.fillStyle = "#13305c"; g.beginPath(); g.arc(e[0], e[1], 11.5, 0, 7); g.fill(); g.fillStyle = "#ffb80d"; g.beginPath(); g.arc(e[0], e[1], 9.5, 0, 7); g.fill(); g.fillStyle = "#13305c"; g.font = "800 12px" + SCHRIFT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("H", e[0], e[1] + .5); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
function zeigeBus() { markiere(null); waehleEtappe(null); zeigeStrecken([netz.b[busOrt()]], 1.2); }
const busbild = () => { const d = el("div"); d.innerHTML = '<i class="busbild"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 12h16M7 18v2M17 18v2M8 15h.01M16 15h.01"/></svg></i>'; return d.firstChild; };
function maleBahn() {
  if (!markiert) return; g.setTransform(Q, 0, 0, Q, 0, 0); g.lineJoin = g.lineCap = "round"; const alle = streckenVon(markiert).map(p => fuelle(p.map(([x, y]) => M(x / 1e5, y / 1e5)), 40).map(([x, y]) => bild(x, y, HO(x, y) + 9)).filter(Boolean)).filter(l => l.length > 1);
  const linie = (w, f) => { g.lineWidth = w; g.strokeStyle = f; for (const l of alle) { g.beginPath(); l.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); } }, punkt = (x, y, w, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); }, enden = f => { for (const l of alle) for (const q of [l[0], l[l.length - 1]]) f(q[0], q[1]); }, schatten = (b, f, y) => { g.shadowBlur = b * Q; g.shadowColor = f; g.shadowOffsetY = (y || 0) * Q; };
  schatten(5, "#0a1c3a88", 1.5); linie(7, "#fff"); enden((x, y) => punkt(x, y, 9, "#fff")); schatten(0, "#0000"); linie(4, "#007aff"); enden((x, y) => { punkt(x, y, 9, "#fff"); punkt(x, y, 6, "#111"); });
  schatten(0, "#0000"); g.shadowOffsetY = 0; g.setTransform(1, 0, 0, 1, 0, 0);
}
const AUSWEICH = [[0, 0], [0, -1], [1, 0], [-1, 0], [0, 1], [.75, -.75], [-.75, -.75], [.75, .75], [-.75, .75]];
const routenEnde = () => { if (!route || !route.schritte.length || route.ziel) return null; const l = route.schritte[route.schritte.length - 1].p, k = l[l.length - 1]; if (!k || !k.length) return null; const [x, y] = M(k[k.length - 1][0] / 1e5, k[k.length - 1][1] / 1e5); return bild(x, y, HO(x, y) + 3); };
function beschrifte() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); takt++; let weiter = false; const belegt = [], nummer = {}, frei = (x, y, w, h) => { for (const p of belegt) if (Math.abs(p[0] - x) < (p[2] + w) / 2 && Math.abs(p[1] - y) < (p[3] + h) / 2) return false; return true; };
  belegt.push(...tabu); const ende = routenEnde(); if (ende) belegt.push([ende[0], ende[1], 24, 24]); const p = ich && bild(ich[0], ich[1], HO(ich[0], ich[1]) + 2); if (p) belegt.push([p[0], p[1], 34, 34]);
  maleBus(); maleStationen(); maleBahn();
  for (const q of schilder) {
    let da = false, x, y, m; const fremd = (route || markiert) && !q.weg && (q.a === "nr" || q.a === "lift" || q.a === "huette" || q.a === "action" || q.a === "gipfel"); if (!fremd && dist > q.nah && dist < q.fern) { const s = bild(q.x, q.y, q.z); if (s && s[2] < q.weite * dist + 1500 && s[0] > -20 && s[0] < B + 20 && s[1] > -20 && s[1] < H + 20) {
      m = marke(q.a, q.t, q.u); x = s[0]; y = s[1] + (q.tafel ? 0 : m.y); if (q.tafel) { const v = m.w / 2 + 20, passt = k => { const n = s[0] + k * v; return n - m.w / 2 > 8 && n + m.w / 2 < B - 8 && frei(n, y, m.w + 12, m.h + 7); }; q.ks = [q.ks || 1, -(q.ks || 1)].find(passt) || q.ks || 1; x += q.ks * v; } if (q.a === "action" && !q.u || q.a === "nr" && q.weg) { const v = q.a === "nr" ? 30 : 25, passt = k => frei(x + k[0] * v, y + k[1] * v, m.w + 3, m.h + 1), k = [q.aus || AUSWEICH[0], ...AUSWEICH].find(passt) || AUSWEICH[0]; q.aus = k; x += k[0] * v; y += k[1] * v; } if (((takt + q.i) & 3) === 0 || q.v === undefined || !q.da) q.v = verdeckt(q.x, q.y, q.z + 8);
      if (!q.v && frei(x, y, m.w + 3, m.h + 1) && !(q.a === "nr" && (nummer[q.t] || []).some(n => Math.hypot(n[0] - x, n[1] - y) < 135))) { da = true; belegt.push([x, y, m.w, m.h]); if (q.a === "nr") (nummer[q.t] = nummer[q.t] || []).push([x, y]); } } }
    q.da = da; if (da) q.s = [x, y, m]; else if (q.d > 0) { const s = bild(q.x, q.y, q.z); if (s && q.s) q.s = [s[0] + (q.aus ? q.aus[0] * (q.a === "nr" ? 30 : 25) : q.tafel ? (q.ks || 1) * (q.s[2].w / 2 + 20) : 0), s[1] + (q.aus ? q.aus[1] * (q.a === "nr" ? 30 : 25) : q.tafel ? 0 : q.s[2].y), q.s[2]]; else q.d = 0; }
    const ziel = da ? 1 : 0; if (q.d !== ziel) { q.d = klemm(q.d + (da ? .14 : -.2), 0, 1); weiter = true; }
    if (q.d > 0) { g.globalAlpha = q.d * ((route || markiert) && (q.a === "nr" || q.a === "lift") && !q.weg ? .38 : 1); if (q.tafel) { const w = q.s[2].w + 10, h = q.s[2].h + 6; g.setTransform(Q, 0, 0, Q, 0, 0); g.shadowBlur = 5 * Q; g.shadowColor = "#0a1c3a66"; g.fillStyle = "#fff"; g.beginPath(); g.roundRect(q.s[0] - w / 2, q.s[1] - h / 2, w, h, h / 2); g.fill(); g.shadowBlur = 0; g.shadowColor = "#0000"; g.setTransform(1, 0, 0, 1, 0, 0); } g.drawImage(q.s[2].k, Math.round((q.s[0] - q.s[2].w / 2) * Q), Math.round((q.s[1] - q.s[2].h / 2) * Q)); }
  }
  g.globalAlpha = 1; { const e = ende; if (e) { g.setTransform(Q, 0, 0, Q, 0, 0); for (const [w, f] of [[11, "#14305c"], [9, RAND], [4, "#14305c"]]) { g.fillStyle = f; g.beginPath(); g.arc(e[0], e[1], w, 0, 7); g.fill(); } } }
  maleLeute(); if (p) { g.setTransform(Q, 0, 0, Q, 0, 0); const w = Math.max(20, (genauigkeit || 0) * brenn() / p[2]); g.fillStyle = ICH + "33"; g.beginPath(); g.ellipse(p[0], p[1], w, Math.max(13, w * Math.sin(neig)), 0, 0, 7); g.fill(); for (const [k, f] of [[13, "#0004"], [12, "#fff"], [8.5, r.veraltet ? "#8a8a8a" : ICH]]) { g.fillStyle = f; g.beginPath(); g.arc(p[0], p[1], k, 0, 7); g.fill(); } }
  return weiter;
}
const zeichne = () => { if (!offen) { offen = true; requestAnimationFrame(male); } };
// Ruckelt es, sinkt die Bildauflösung des Bergs stufenweise; Schrift bleibt immer scharf
let guete = 1, bildzeiten = [], letztes = 0;
function tempo(t) { const d = t - letztes; letztes = t; if (d > 4 && d < 120) bildzeiten.push(d); if (bildzeiten.length < 40) return; const m = bildzeiten.sort((a, b) => a - b)[20]; bildzeiten = []; if (m > 25 && guete > .5) { guete *= .78; document.body.classList.toggle("schlicht", guete < .7); groesse(); } }
function male(t) {
  offen = false; tempo(t || 0); const nord = Math.atan2(Math.sin(az), Math.cos(az)); $("nadel").style.transform = "rotate(" + -nord + "rad)"; $("nord").classList.toggle("weg", Math.abs(nord) < .04); $("ich").classList.toggle("an", folgen); if (!B || !H || !bereit || !gl || gl.isContextLost()) return; let weiter = kamera(false); pflanze(); weiter = nahbilder() || weiter; berg(); weiter = beschrifte() || weiter; if (weiter) zeichne();
}

// ---------- Standort und Ansichten ----------
let ich = null, genauer = null, genauigkeit = null; const arena = [];
function standort() { genauigkeit = r.genau; const p = genauer || r.position; ich = p ? M(p[0], p[1]) : null; }
const halt = () => { flug = null; };
function fliege(f) { flug = f; let t0 = performance.now(); const tick = t => { if (flug !== f) return; const dt = klemm(t - t0, 0, 50); t0 = t; if (f(dt) === false) flug = null; zeichne(); if (flug === f) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
// Weicher Kameraflug zu einem Ziel
function flieg(x, y, d, a) {
  const x0 = zx, y0 = zy, d0 = dist, a0 = az, w = Math.hypot(x - x0, y - y0), da = ((a - a0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, bogen = Math.max(0, Math.log(w * .9 / Math.max(d0, d, 1))), dauer = ruhig() ? 1 : 900 + 350 * bogen; let t = 0;
  fliege(dt => { t = Math.min(1, t + dt / dauer); const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; zx = x0 + (x - x0) * e; zy = y0 + (y - y0) * e; az = a0 + da * e; dist = klemm(Math.exp(Math.log(d0) + (Math.log(d) - Math.log(d0)) * e + bogen * Math.sin(Math.PI * e)), NAH, FERN); return t < 1; });
}
const freiOben = () => $("oben").getBoundingClientRect().bottom;
const alles = sofort => { folgen = false; const [x0, y0, x1, y1] = arena, x = (x0 + x1) / 2, y = (y0 + y1) / 2, a = B < H ? 1.02 : 0, d = B < H ? 27000 : 21000; if (sofort === true) { zx = x; zy = y; dist = d; az = a; kamera(true); zeichne(); } else flieg(x, y, d, a); };
const zuMir = (neu, sofort) => { if (!ich) return alles(sofort); folgen = true; if (sofort) { zx = ich[0]; zy = ich[1]; dist = 3600; az = 0; kamera(true); zeichne(); } else flieg(ich[0], ich[1], neu === true ? dist : 2600, neu === true ? az : 0); };
// Wird vom Skript aufgerufen, sobald Overland neue Punkte geschrieben hat oder das iPhone eine frische Position kennt.
function neu(n) { rAlle = n; weiterVonSelbst(); r = gezaehlt(); genauer = null; standort(); merkeTempo(); folgeRoute(); kopf(); werte(); steuer(); { const d = $("dauer"), s = $("temposatz"); if (d && route) d.textContent = dauerText(route); if (s) s.textContent = tempoSatz(); } $("ich").style.display = ich ? "" : "none"; folgen ? zuMir(true) : zeichne(); }
function position(lon, lat, m) { genauigkeit = m; genauer = [lon, lat]; ich = M(lon, lat); if (r.ohne) kopf(); folgeRoute(); $("ich").style.display = ""; folgen ? zuMir(true) : zeichne(); }

// ---------- Routenplaner ----------
const Route = (() => {
const RSTUFE = { leicht: { blau: 1, rot: -.8, schwarz: -99, skiroute: -99 }, mittel: { blau: .3, rot: 1, schwarz: -3, skiroute: -99 }, schwer: { blau: -.2, rot: .6, schwarz: 3, skiroute: -99 } };
const RTEMPO = { blau: 4.8, rot: 5.2, schwarz: 4.2, skiroute: 3.5, unbekannt: 4.5 }, RKX = 111320 * Math.cos(47.24 * Math.PI / 180) / 1e5, RKY = 1.1132;
const gleichText = t => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
const istPiste = e => e.f !== "lift" && e.f !== "schlepp" && e.f !== "weg";

function baueNetz(n) {
  const k = n.k.map(q => ({ x: q[0] * RKX, y: q[1] * RKY, z: q[2], lon: q[0] / 1e5, lat: q[1] / 1e5 })), kanten = [], aus = k.map(() => []);
  const neu = e => { e.i = kanten.length; e.g = e.v = e.s; kanten.push(e); aus[e.a].push(e); };
  for (const [a, b, f, nr, m, dz, beide, c] of n.e) {
    const p = []; let x = 0, y = 0; for (let i = 0; i < c.length; i += 2) { x += c[i]; y += c[i + 1]; p.push([x, y]); }
    const lift = f === "lift" || f === "schlepp", s = lift ? m / (f === "schlepp" ? 3 : 5) + 210 : m / (RTEMPO[f] || 5);
    neu({ a, b, f, n: nr, m, dz, s, p, ab: false }); if (beide) neu({ a: b, b: a, f, n: nr, m, dz: -dz, s: lift ? s : s * 2, p: p.slice().reverse(), ab: lift });
  }
  for (let i = 0; i < n.w.length; i += 3) neu({ a: n.w[i], b: n.w[i + 1], f: "weg", n: "", m: n.w[i + 2], dz: 0, s: n.w[i + 2] / 1.5 + 5, p: [], ab: false });
  return { k, kanten, aus, b: n.b || {}, act: (n.a || []).map(([name, typ, x, y, platz, wo, etwa, hinweis]) => ({ art: "action", n: name, typ, x: x * RKX, y: y * RKY, lon: x / 1e5, lat: y / 1e5, platz, wo, etwa: !!etwa, hinweis })), h: (n.h || []).map(([name, x, y, z]) => ({ art: "huette", n: name, x: x * RKX, y: y * RKY, z, lon: x / 1e5, lat: y / 1e5, wo: x < 1197200 ? "Zell" : x < 1206000 ? "Gerlos" : "Königsleiten" })) };
}
// Schlepplifte und Talfahrten nur, wenn es nicht anders geht. Skirouten kommen nie von allein vor.
// Tempo des Tages: Der Planer rechnet Pisten mit deinem Schnitt von heute. Für Liftschluss und Heimweg gilt nie mehr als das vorsichtige Grundtempo.
const GRUNDTEMPO = 18, tempoFaktor = kmh => kmh ? Math.max(.6, Math.min(2.5, kmh / GRUNDTEMPO)) : 1;
const tagesschnitt = (r, letzter) => r && r.schnitt > 0 && r.km >= 2 ? r.schnitt : letzter > 0 ? letzter : null; // letzter: eigener Schnitt vom letzten Skitag, für die ersten 2 km
function setzeTempo(netz, kmh) { const f = tempoFaktor(kmh); if (netz.tempo !== f) { netz.tempo = f; for (const e of netz.kanten) if (istPiste(e)) { e.s = e.g / f; e.v = e.g / Math.min(1, f); } } return netz; }
const dauer = (route, kmh) => route.grund === undefined ? route.min : Math.max(1, Math.round((route.fest + route.grund / tempoFaktor(kmh)) / 60));
const kosten = (e, o) => o.nie && o.nie(e) ? Infinity : e.s + (e.f === "schlepp" ? (o.schlepp ? 0 : 5400) : 0) + (e.ab ? (o.wenigSchwarz ? 200 : 1500) : 0) + (e.f === "skiroute" ? 7200 : 0) + (e.f === "schwarz" && o.ohneSchwarz ? 3600 : 0)  + (e.f === "schwarz" && o.wenigSchwarz ? 700 : 0) + (e.f === "rot" && o.leicht ? e.m / 4 : 0);
function wege(netz, start, o) { // Dijkstra von einem oder mehreren Startknoten
  const d = new Float64Array(netz.k.length).fill(Infinity), von = new Array(netz.k.length).fill(null), h = [];
  const rein = (w, i) => { let c = h.length; h.push([w, i]); while (c) { const p = (c - 1) >> 1; if (h[p][0] <= h[c][0]) break; [h[p], h[c]] = [h[c], h[p]]; c = p; } };
  const raus = () => { const r = h[0], l = h.pop(); if (h.length) { h[0] = l; let c = 0; for (;;) { let q = 2 * c + 1; if (q >= h.length) break; if (q + 1 < h.length && h[q + 1][0] < h[q][0]) q++; if (h[c][0] <= h[q][0]) break; [h[q], h[c]] = [h[c], h[q]]; c = q; } } return r; };
  for (const [i, w] of start) if (w < d[i]) { d[i] = w; rein(w, i); }
  while (h.length) { const [w, i] = raus(); if (w > d[i]) continue; for (const e of netz.aus[i]) { const v = w + kosten(e, o); if (v < d[e.b]) { d[e.b] = v; von[e.b] = e; rein(v, e.b); } } }
  return { d, zu: i => { const r = []; let e; while ((e = von[i])) { r.push(e); i = e.a; } return r.reverse(); } };
}
function amNaechsten(e, x, y) { // Abstand zur Kante und Anteil des Wegs, der schon hinter dir liegt
  let b = { d: 1e9, t: 0 }, s = 0, g = 0; const l = []; for (let i = 1; i < e.p.length; i++) { const w = Math.hypot((e.p[i][0] - e.p[i - 1][0]) * RKX, (e.p[i][1] - e.p[i - 1][1]) * RKY); l.push(w); g += w; }
  for (let i = 1; i < e.p.length; i++) { const ax = e.p[i - 1][0] * RKX, ay = e.p[i - 1][1] * RKY, dx = e.p[i][0] * RKX - ax, dy = e.p[i][1] * RKY - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - ax - u * dx, y - ay - u * dy); if (d < b.d) b = { d, t: (s + u * l[i - 1]) / (g || 1) }; s += l[i - 1]; }
  return b;
}
// Startknoten: auf einer Piste geht es nur nach unten weiter, sonst zählt die nächste Station oder Piste
function startpunkte(netz, lon, lat, imLift) {
  const x = lon * 1e5 * RKX, y = lat * 1e5 * RKY; let nah = [];
  for (const e of netz.kanten) if (e.p.length && !e.ab) { const q = amNaechsten(e, x, y); if (q.d < 400) nah.push({ e, ...q }); }
  nah.sort((a, b) => a.d - b.d);
  if (imLift) { const l = nah.find(q => !istPiste(q.e) && q.d < 60); if (l) return [[l.e.b, l.e.s * (1 - l.t)]]; }
  const pisten = nah.filter(q => istPiste(q.e)), auf = pisten.filter(q => q.d < Math.max(35, (pisten[0] || { d: 0 }).d + 15) && q.d < 200), s = auf.map(q => [q.e.b, q.e.s * (1 - q.t) + q.d / 1.5]); s.auf = auf;
  netz.k.forEach((k, i) => { const w = Math.hypot(k.x - x, k.y - y); if (w < 60 || (!s.length && w < 1500)) s.push([i, w / 1.2]); });
  if (!s.length) for (const n in TALORTE) for (const [i] of startTal(netz, n)) { const w = Math.hypot(netz.k[i].x - x, netz.k[i].y - y); if (w < 4000 && (!s.weit || w < s.weit)) { s.weit = w; s.ort = n; } } // im Ort, aber weg von der Talstation
  s.tal = Infinity; { const w = (netz.b && netz.b.Gerlos || []).map(q => [q[0] * RKX, q[1] * RKY]); for (let i = 1; i < w.length; i++) { const a = w[i - 1], dx = w[i][0] - a[0], dy = w[i][1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); s.tal = Math.min(s.tal, Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy)); } }
  s.gmuend = Math.hypot(x - 12.0054e5 * RKX, y - 47.21183e5 * RKY); return s;
}
// Einzelne Kanten zu Schritten zusammenfassen, wie man sie sagen würde
function schritte(folge, ziel) {
  const r = [];
  for (const e of folge) {
    if (e.f === "weg") { if (r.length) { r[r.length - 1].s += e.s; r[r.length - 1].v += e.v; } continue; }
    const l = r[r.length - 1], art = istPiste(e) ? "piste" : "lift";
    if (l && l.art === art && l.n === e.n && l.ab === e.ab && (art === "lift" ? false : e.n || l.f === e.f)) { l.m += e.m; l.hm += Math.max(0, e.dz); l.s += e.s; l.v += e.v; l.je[e.f] = (l.je[e.f] || 0) + e.m; l.p.push(e.p); l.e.push(e.i); }
    else r.push({ art, n: e.n, f: e.f, m: e.m, hm: Math.max(0, e.dz), s: e.s, v: e.v, ab: e.ab, je: { [e.f]: e.m }, p: [e.p], e: [e.i] });
  }
  for (const q of r) if (q.art === "piste") q.f = q.je.schwarz ? "schwarz" : q.je.skiroute ? "skiroute" : q.je.rot ? "rot" : q.je.blau ? "blau" : "unbekannt"; // die schwerste Farbe zählt
  // Ganz kurze Stücke sind nur Übergänge
  const laenger = (q, x) => x && x.art === "piste" && x.m > q.m, k = r.filter((q, i) => q.art === "lift" || q.n === ziel || q.m >= 130 || r.length === 1 || !laenger(q, r[i - 1]) && !laenger(q, r[i + 1]) && q.n); const o = [];
  for (const q of k) { const l = o[o.length - 1]; if (l && l.art === "piste" && q.art === "piste" && l.n && l.n === q.n) { l.m += q.m; l.hm += q.hm; l.s += q.s; l.v += q.v; l.p.push(...q.p); l.e.push(...q.e); if (["blau", "rot", "schwarz"].indexOf(q.f) > ["blau", "rot", "schwarz"].indexOf(l.f)) l.f = q.f; } else o.push(q); }
  return o;
}
const FOLGE = new WeakMap(), merke = (r, folge) => { FOLGE.set(r, folge); return r; };
function fasse(folge, titel, vorlauf, ziel) {
  const s = schritte(folge, ziel), pi = folge.filter(istPiste), li = folge.filter(e => e.f === "lift" || e.f === "schlepp");
  return { titel, schritte: s, linie: folge.filter(e => e.p.length).map(e => e.p), min: Math.max(1, Math.round((folge.reduce((a, e) => a + e.s, 0) + (vorlauf || 0)) / 60)), grund: pi.reduce((a, e) => a + e.g, 0), fest: folge.reduce((a, e) => a + (istPiste(e) ? 0 : e.s), 0) + (vorlauf || 0), km: pi.reduce((a, e) => a + e.m, 0) / 1000, hm: pi.reduce((a, e) => a + Math.max(0, e.dz), 0), lifte: li.length, schlepp: li.some(e => e.f === "schlepp"), talfahrt: li.some(e => e.ab), schwarz: pi.some(e => e.f === "schwarz"), schwarze: [...new Set(pi.filter(e => e.f === "schwarz").map(e => e.n || "ohne Nummer"))], skiroute: pi.some(e => e.f === "skiroute") };
}
const TALORTE = { "Zell": ["Karspitzbahn I", "Rosenalmbahn 1"], "Gerlos": ["Isskogelbahn", "Dorfbahn Gerlos I"], "Königsleiten": ["Dorfbahn Königsleiten I", "Sonnwendkopfbahn"] };
function ziele(netz) {
  const p = new Map(), l = new Map();
  for (const e of netz.kanten) { if (istPiste(e) && e.n) { const q = p.get(e.n) || { art: "piste", n: e.n, je: {} }; q.je[e.f] = (q.je[e.f] || 0) + e.m; p.set(e.n, q); } if (e.f === "lift" && !e.ab) l.set(e.n, { art: "lift", n: e.n }); }
  const pisten = [...p.values()].map(q => ({ art: "piste", n: q.n, f: ["schwarz", "rot", "blau"].sort((a, b) => (q.je[b] || 0) - (q.je[a] || 0))[0] })).sort((a, b) => parseInt(a.n) - parseInt(b.n) || (a.n < b.n ? -1 : 1));
  return [...Object.keys(TALORTE).map(n => ({ art: "ort", n })), ...netz.h, ...netz.act, ...pisten, ...[...l.values()].sort((a, b) => a.n < b.n ? -1 : 1)];
}
const zielname = z => z.art === "piste" ? "Piste " + z.n : z.n;
function pistenkette(netz, eigen, e) {
  const kette = [e], da = new Set([e.i]); let l = e, g = e.m; for (;;) { const f = netz.aus[l.b].filter(q => eigen.includes(q) && !da.has(q.i) && q.dz > -4).sort((a, b) => netz.k[a.b].z - netz.k[b.b].z)[0] || netz.aus[l.b].filter(q => q.f === "weg").flatMap(q => netz.aus[q.b]).filter(q => eigen.includes(q) && !da.has(q.i) && q.dz > 0)[0]; if (!f) break; da.add(f.i); kette.push(f); g += f.m; l = f; }
  return [kette, g];
}
// Start im Tal: an den Talstationen
const startTal = (netz, n) => netz.kanten.filter(e => !e.ab && TALORTE[n].includes(e.n)).map(e => [e.a, 0]);
// Stück einer Kante zwischen zwei Anteilen, für Hütten mitten an der Piste
function teil(e, von, bis) {
  const p = []; let s = 0, g = 0; const l = e.p.slice(1).map((q, i) => { const w = Math.hypot((q[0] - e.p[i][0]) * RKX, (q[1] - e.p[i][1]) * RKY); g += w; return w; });
  l.forEach((w, i) => { const a = e.p[i], b = e.p[i + 1], punkt = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u = Math.max(0, (von * g - s) / (w || 1)), v = Math.min(1, (bis * g - s) / (w || 1)); if (u <= 1 && v >= 0 && v > u) { if (!p.length) p.push(punkt(u)); p.push(punkt(v)); } s += w; });
  const k = bis - von; return { ...e, m: Math.round(e.m * k), dz: Math.round(e.dz * k), s: e.s * k, g: e.g * k, v: e.v * k, von, bis, p };
}
// Nachtragen: bis zu drei verschiedene Abfahrten von einer Bergstation zu einer Station unten, nur über Pisten, kürzeste zuerst
const stationen = netz => { const l = {}; for (const e of netz.kanten) if (!e.ab && e.n && (e.f === "lift" || e.f === "schlepp")) l[e.n] = e; return l; };
function abfahrten(netz, vonLift, bisLift) {
  const l = stationen(netz), a = l[vonLift], b = l[bisLift]; if (!a || !b) return [];
  const mal = new Map(), r = [];
  for (let i = 0; i < 8 && r.length < 3; i++) {
    const nie = e => !istPiste(e) && e.f !== "weg", d = { ...netz, aus: netz.aus.map(x => x.filter(e => !nie(e) && !(istPiste(e) && e.dz < -15)).map(e => ({ ...e, f: e.f === "weg" ? "weg" : "blau", ab: false, s: (e.f === "weg" ? e.m * 4 : e.m) * (mal.get(e.i) || 1), e }))) };
    const folge = wege(d, [[a.b, 0]], {}).zu(b.a).map(e => e.e); if (!folge.length) break;
    for (const e of folge) if (istPiste(e)) mal.set(e.i, (mal.get(e.i) || 1) * 1.6);
    const f = fasse(folge, "", 0), pisten = []; for (const q of f.schritte) if (q.art === "piste" && q.n && !pisten.some(p => p.nr === q.n)) pisten.push({ nr: q.n, farbe: q.f });
    const s = pisten.map(p => p.nr) + ""; if (f.km > .2 && !r.some(q => q.s === s)) r.push({ km: Math.round(f.km * 10) / 10, hm: Math.round(f.hm), pisten, s });
  }
  return r.filter(q => q.km < r[0].km * 2).map(({ s, ...q }) => q);
}
// Wer schwarze Pisten meiden will, bekommt zuerst einen Weg ganz ohne. Gibt es keinen, sagt die Route das und nennt sie.
function planeZiel(netz, start, z, o) {
  if (!o || !o.ohneSchwarz) return zumZiel(netz, start, z, o); const r = zumZiel(netz, start, z, { nie: e => e.f === "schwarz" }); if (!r.fehler || !start.length || r.da) return r;
  const s = zumZiel(netz, start, z, o); if (!s.fehler && s.schwarz) s.verbindungSchwarz = true; return s;
}
function zumZiel(netz, start, z, o) {
  // Action ohne festen Ort („zum Funpark“): die Station mit dem kürzesten Weg
  if (z.art === "action" && !z.n) { let b = null, f = null; for (const a of netz.act) if (a.typ === z.typ && (!z.nur || z.nur.includes(a.n))) { const r = zumZiel(netz, start, a, o); if (r.fehler) { if (!f || r.da) f = r; } else if (!b || r.min < b.min) b = r; } return f && f.da ? f : b || f; }
  if (!start.length) return { fehler: "Du bist zu weit weg von den Pisten und Liften der Zillertal Arena." };
  const w = wege(netz, start, o || {}), namen = z.art === "ort" ? TALORTE[z.n] : [z.n]; let best = null;
  if (z.art === "piste") {
    // Oben anfangen: der höchste Punkt der Nummer, den man ohne großen Umweg erreicht. Danach die Piste ganz hinunter.
    const eigen = netz.kanten.filter(e => istPiste(e) && e.n === z.n && !(o && o.nie && o.nie(e)));
    for (const e of eigen) if (w.d[e.a] < Infinity) {
      const [kette, g] = pistenkette(netz, eigen, e);
      const wert = w.d[e.a] - g * .6; if (!best || wert < best.wert) best = { wert, folge: [...w.zu(e.a), ...kette] };
    }
  } else if (z.art === "huette" || z.art === "action") {
    const h = (z.art === "action" ? netz.act : netz.h).find(q => q.n === z.n), auf = start.auf || [];
    for (const e of netz.kanten) if (istPiste(e) && !(o && o.nie && o.nie(e))) {
      const q = amNaechsten(e, h.x, h.y); if (q.d > 270) continue; const z0 = netz.k[e.a].z, hoch = h.z === undefined ? 0 : Math.max(0, h.z - (z0 + (netz.k[e.b].z - z0) * q.t)), rest = q.d * 3 + hoch * 40, bei = auf.find(a => a.e === e && a.t < q.t);
      const k = (f, w) => { if (!best || w < best.wert) best = { wert: w, folge: f }; };
      if (bei) k([teil(e, bei.t, q.t)], e.s * (q.t - bei.t) + rest); if (w.d[e.a] < Infinity) k([...w.zu(e.a), ...(q.t > .02 ? [teil(e, 0, q.t)] : [])], w.d[e.a] + kosten(e, o || {}) * q.t + rest);
    }
  } else for (const e of netz.kanten) if (!e.ab && !istPiste(e) && namen.includes(e.n) && w.d[e.a] < Infinity && (!best || w.d[e.a] < best.wert)) best = { wert: w.d[e.a], folge: [...w.zu(e.a), ...(z.art === "lift" ? [e] : [])] };
  if (!best) return { fehler: "Zu " + zielname(z) + " finde ich von hier keinen Weg mit Pisten und Liften." };
  const r = fasse(best.folge, "Nach " + zielname(z), 0, z.art === "piste" ? z.n : null); if (!r.schritte.length) return { fehler: "Du bist schon da.", da: true };
  if (z.art === "action" || z.art === "huette") r.ziel = z.n; return merke(r, best.folge);
}
// Runde: hängt immer wieder ein lohnendes neues Pistenstück an, solange Zeit für alle gewählten Gebiete und den Rückweg bleibt
const GEBIETE = ["Zell", "Gerlos", "Königsleiten"], gebietVon = x => x < 1197200 ? 0 : x < 1206000 ? 1 : 2, undListe = a => a.join(", ").replace(/, ([^,]*)$/, " und $1");
function gebietAm(start, netz) { const s = start.slice().sort((a, b) => a[1] - b[1])[0]; return s ? GEBIETE[gebietVon(netz.k[s[0]].lon * 1e5)] : null; }
// Wie viel zweier Runden gleich ist: gezählt werden gleiche Übergänge von Schritt zu Schritt
const gleichheit = (a, b) => { const p = q => new Set(q.slice(1).map((x, i) => q[i] + ">" + x)), x = p(a), y = p(b); let g = 0; for (const k of x) if (y.has(k)) g++; return g / Math.max(1, Math.min(x.size, y.size)); };
const merkmal = r => r.schritte.map(q => q.n);
function planeKombi(netz, start, stufe, minuten, zufall, verlauf, gebiete, notSchwarz, mehr) { // mehr: { enden, name, pflicht } für Zwischenziel und Endziel
  if (!start.length) return { fehler: "Du bist zu weit weg von den Pisten und Liften der Zillertal Arena." };
  const tabu = e => e.f === "schlepp" || e.f === "skiroute" || (e.f === "schwarz" && stufe !== "schwer" && !notSchwarz), punkte = RSTUFE[stufe], o = { wenigSchwarz: notSchwarz, leicht: stufe === "leicht", nie: tabu }, zeit = minuten * 60, los = start.slice().sort((a, b) => a[1] - b[1])[0], ab = [los], runden = [], enden = mehr && mehr.enden;
  const wahl = gebiete && gebiete.length ? gebiete.map(g => GEBIETE.indexOf(g)).filter(g => g >= 0) : null, ziel = wahl ? wahl.reduce((a, g) => a | 1 << g, 0) : 0;
  // Zurück heißt: zum nächsten Lift am Anfang der Runde
  const w0 = wege(netz, ab, o); let heim = null; for (const e of netz.kanten) if (e.f === "lift" && !e.ab && w0.d[e.a] < Infinity && (!heim || w0.d[e.a] < w0.d[heim.a])) heim = e; if (!heim && !enden) return { fehler: "Von hier finde ich keinen Lift." }; const schluss = enden || [{ a: heim.a, s: 0, rest: [] }];
  const umg = { k: netz.k, aus: netz.k.map(() => []) }; for (const e of netz.kanten) umg.aus[e.b].push({ ...e, a: e.b, b: e.a });
  const gb = netz.kanten.map(e => e.p.length ? gebietVon(e.p[e.p.length >> 1][0]) : 0), gut = e => istPiste(e) && punkte[e.f] > 0 && e.dz > 0;
  const kette = (e, da) => { const k = []; let l = e; while (l) { k.push(l); const j = l; l = netz.aus[j.b].filter(q => istPiste(q) && q.n === j.n && !tabu(q) && !(da && da.has(q.i)) && q.dz > 0 && !k.includes(q))[0]; } return k; };
  // Welche Gebiete zählt ein Stück als befahren? Mindestens 300 m passende Piste
  const besucht = k => { const m = [0, 0, 0]; for (const e of k) if (gut(e)) m[gb[e.i]] += e.m; return m.reduce((a, x, g) => x >= 300 ? a | 1 << g : a, 0); };
  // rest[S][Knoten]: kürzeste Zeit, um alle Gebiete in S noch zu befahren und zurückzukommen
  const alle = netz.kanten.filter(gut).map(e => { const k = kette(e); return { e, k, s: k.reduce((a, q) => a + q.s, 0), b: besucht(k) }; }), rest = [], pflicht = mehr && mehr.pflicht !== undefined ? mehr.pflicht : ziel;
  for (let m = 0; m < 8; m++) { if (m & ~pflicht) continue; const q = m ? alle.filter(x => x.b & m).map(x => [x.e.a, x.s + rest[m & ~x.b][x.k[x.k.length - 1].b]]).filter(x => x[1] < Infinity) : schluss.map(q => [q.a, q.s]); rest[m] = wege(umg, q, o).d; }
  const namen = wahl ? undListe(GEBIETE.filter((g, i) => ziel >> i & 1)) : "", braucht = rest[pflicht][los[0]] + los[1];
  // Zwischen Gebieten gibt es manchmal nur eine schwarze Verbindung. Mittel nimmt sie mit Hinweis, Leicht sagt ab.
  if (braucht === Infinity && !notSchwarz && stufe !== "schwer") { const r = planeKombi(netz, start, stufe, minuten, zufall, verlauf, gebiete, true, mehr); if (r.braucht || !r.fehler) { if (stufe === "leicht") return { fehler: (wahl ? "In " + namen : "Von hier") + " geht es nur über eine schwarze Piste. Wähle Mittel oder andere Gebiete.", nurSchwarz: true }; r.nurSchwarz = true; return r; } }
  if (braucht === Infinity) return { fehler: (wahl ? "In " + namen : "Von hier") + " finde ich mit dieser Stufe keine Runde ohne Schlepplift. Versuche eine andere Stufe." };
  if (braucht > zeit) return { fehler: "Für " + (wahl ? namen : "diese Runde") + " brauchst du von hier mindestens etwa " + rdauer(Math.ceil(braucht / 300) * 5) + ". Wähle mehr Zeit" + (wahl && wahl.length > 1 ? " oder weniger Gebiete." : ".") , braucht: braucht / 60 };
  const speicher = new Map(), von = i => { let w = speicher.get(i); if (!w) speicher.set(i, w = wege(netz, [[i, 0]], o)); return w; };
  // Was in den letzten Vorschlägen oft vorkam, zählt weniger; je länger her, desto schwächer
  const frueher = (verlauf || []).slice(-10), oft = {}, streu = () => Math.exp((zufall() + zufall() - 1) * 1.8), beginn = Date.now(); frueher.forEach((l, i) => { for (const x of new Set(l)) oft[x] = (oft[x] || 0) + Math.pow(.75, frueher.length - 1 - i); });
  for (let lauf = 0; lauf < 44 && (lauf < (mehr ? 8 : 14) || Date.now() - beginn < (mehr ? 180 : 350)); lauf++) {
    let ort = los[0], t = los[1], summe = 0, offen = pflicht; const folge = [], da = new Set(), je = [0, 0, 0];
    // Außerhalb der gewählten Gebiete zählt nichts, und wo du schon viel gefahren bist, zählt es weniger
    const laune = {}, mal = {}, wert = e => da.has(e.i) ? -.12 * e.m : Math.pow(.6, mal[e.i] || 0) *( e.dz <= -3 ? 0 : wahl && !wahl.includes(gb[e.i]) ? Math.min(0, punkte[e.f] || 0) * e.m : (punkte[e.f] || 0) * e.m * (wahl && wahl.length > 1 && punkte[e.f] > 0 ? 1.6 / (1 + je[gb[e.i]] / (minuten * 45 / wahl.length)) : 1));
    // Ist alles Lohnende gefahren und noch viel Zeit, dürfen Pisten ein weiteres Mal vorkommen
    let nochmal = 0; const voll = () => { if (offen || nochmal > 14 || !da.size || t + rest[0][ort] > zeit * .85) return true; da.clear(); nochmal++; return false; };
    for (let n = 0; n < 160; n++) {
      const neuheit = e => (laune[e.n] = laune[e.n] || streu()) / (1 + .9 * (oft[e.n] || 0));
      const w = von(ort), k = [];
      for (const { e, b } of alle) {
        if (da.has(e.i) || w.d[e.a] > 6000 || (wahl && !(b & ziel))) continue; const kt = kette(e, da), dt = w.d[e.a] + kt.reduce((s, q) => s + q.s, 0), bs = besucht(kt);
        if (t + dt + rest[offen & ~bs][kt[kt.length - 1].b] > zeit) continue; k.push({ e, kt, dt, bs, q: kt.reduce((s, q) => s + wert(q) * (gut(q) ? neuheit(q) : 1), 0) / (dt + 60) });
      }
      if (!k.length) { if (voll()) break; continue; } k.sort((a, b) => b.q - a.q); let best = null;
      for (const c of k.slice(0, 40)) { const an = w.zu(c.e.a); if (an.some(tabu)) continue; const g = [...an, ...c.kt].filter(istPiste).reduce((s, e) => s + wert(e), 0), q = n ? (g + (c.q * (c.dt + 60) - g) * .6) / (c.dt + 60) * (.4 + 1.2 * zufall()) : zufall(); if (!best || q > best.q) best = { q, g, an, ...c }; }
      if (!best || best.g <= 0 && !(best.bs & offen)) { if (voll()) break; continue; } const neu = [...best.an, ...best.kt]; for (const e of neu) { if (gut(e) && !da.has(e.i)) je[gb[e.i]] += e.m; folge.push(e); da.add(e.i); mal[e.i] = (mal[e.i] || 0) + 1; } offen &= ~besucht(neu); t += best.dt; summe += best.g; ort = folge[folge.length - 1].b;
    }
    // Reicht die Zeit gerade noch für fehlende Gebiete, den kürzesten Weg dorthin nehmen
    while (offen) { const w = von(ort); let b = null; for (const x of alle) if (x.b & offen) { const c = w.d[x.e.a] + x.s + rest[offen & ~x.b][x.k[x.k.length - 1].b]; if (c < Infinity && (!b || c < b.c)) b = { c, x }; } if (!b || t + b.c > zeit + 1) break; const neu = [...w.zu(b.x.e.a), ...b.x.k]; for (const e of neu) { t += e.s; folge.push(e); da.add(e.i); } offen &= ~b.x.b; ort = folge[folge.length - 1].b; }
    if (offen || !folge.length && !enden) continue; const wz = von(ort), aus = schluss.reduce((b, q) => { const c = wz.d[q.a] + q.s; return c < Infinity && (!b || c < b.c) ? { c, q } : b; }, null); if (!aus) continue; const z = wz.zu(aus.q.a); if (z.some(tabu)) continue; z.push(...aus.q.rest); for (const e of z) if (istPiste(e)) summe += wert(e); folge.push(...z); runden.push({ summe, folge });
  }
  // Gewinnt, was gut ist und den letzten Vorschlägen am wenigsten gleicht
  const schon = new Set((verlauf || []).map(l => l.join())), neue = runden.filter(q => !schon.has(schritte(q.folge).map(x => x.n).join())); if (neue.length) runden.splice(0, runden.length, ...neue);
  const top = Math.max(...runden.map(q => q.summe)); let best = null;
  for (const q of runden) { const m = schritte(q.folge).map(x => x.n), a = frueher.map((l, i) => gleichheit(m, l) * Math.pow(.88, frueher.length - 1 - i)), w = (top > 0 ? Math.min(.75, q.summe / top) : 0) - (a.length ? Math.max(...a) * 1.1 + a.reduce((x, y) => x + y, 0) / a.length * .7 : 0) - Math.max(0, .85 - q.folge.reduce((s, e) => s + e.s, 0) / zeit) * 1.5 + zufall() * .12; if (!best || w > best.w) best = { w, folge: q.folge }; }
  if (!best) return { fehler: "In dieser Zeit finde ich von hier keine passende Runde. Wähle mehr Zeit oder eine andere Stufe." };
  const r = fasse(best.folge, "Runde " + stufe + (wahl ? ": " + namen : ""), los[1]); r.runde = true; r.stufe = stufe; r.minuten = minuten; r.verbindungSchwarz = !!notSchwarz && r.schwarz; r.ende = enden ? mehr.name : heim.n; r.gebiete = wahl ? wahl.map(g => GEBIETE[g]) : null;
  const pi = best.folge.filter(istPiste), m = pi.reduce((a, e) => a + e.m, 0), einmal = [...new Set(pi)].reduce((a, e) => a + e.m, 0); r.mehrfach = m ? 1 - einmal / m : 0; return merke(r, best.folge);
}
// ---------- Zwischenziel und Endziel ----------
// Wo man für ein Ziel ankommen kann: Knoten, Zeit ab dort und die letzten Kanten
function enden(netz, z, nie) {
  const r = [], n = z.art === "ort" ? TALORTE[z.n] : [z.n];
  if (z.art === "piste") {
    const eigen = netz.kanten.filter(e => istPiste(e) && e.n === z.n), k = eigen.map(e => [e, ...pistenkette(netz, eigen, e)]), max = Math.max(...k.map(q => q[2]));
    for (const [e, l, g] of k) if (g >= max * .6) r.push({ a: e.a, s: l.reduce((a, q) => a + q.s, 0), rest: l });
  } else if (z.art === "huette" || z.art === "action") {
    for (const h of z.art === "huette" ? netz.h.filter(q => q.n === z.n) : netz.act.filter(q => z.n ? q.n === z.n : q.typ === z.typ && (!z.nur || z.nur.includes(q.n)))) for (const e of netz.kanten) if (istPiste(e)) {
      const q = amNaechsten(e, h.x, h.y); if (q.d > 270) continue; const z0 = netz.k[e.a].z, hoch = h.z === undefined ? 0 : Math.max(0, h.z - (z0 + (netz.k[e.b].z - z0) * q.t));
      r.push({ a: e.a, s: e.s * q.t + q.d * 3 + hoch * 40 + (nie(e) ? 3600 : 0), rest: q.t > .02 ? [teil(e, 0, q.t)] : [], n: h.n }); }
    const top = Math.min(...r.map(q => q.s - (q.rest[0] ? q.rest[0].s : 0))); return r.filter(q => q.s - (q.rest[0] ? q.rest[0].s : 0) <= top + 240);
  } else for (const e of netz.kanten) if (!e.ab && !istPiste(e) && n.includes(e.n)) r.push({ a: e.a, s: z.art === "lift" ? e.s : 0, rest: z.art === "lift" ? [e] : [] });
  return r;
}
// Von wo es nach einem Zwischenstopp weitergeht, auch mitten auf einer Piste
function weiterAb(netz, folge) {
  const l = folge[folge.length - 1]; if (l.bis === undefined || l.bis > .97) return { start: [[l.b, 0]], rest: [] };
  const e = netz.kanten[l.i], s = [[e.b, e.s * (1 - l.bis)]]; s.auf = [{ e, d: 0, t: l.bis }]; return { start: s, rest: [teil(e, l.bis, 1)] };
}
// Zwei Teile zu einer Route. Der Stopp bleibt als eigene Stelle in der Liste erhalten.
function verbinde(teile, titel, vorlauf, zielnummern) {
  const f = teile.map((l, i) => fasse(l, titel, i ? 0 : vorlauf, zielnummern[i])), r = fasse(teile.flat(), titel, vorlauf);
  r.schritte = f.flatMap(q => q.schritte); merke(r, teile.flat()); r.bis = f[0].schritte.length; return r;
}
const zielkurz = z => ({ art: z.art, n: z.n, ...(z.typ ? { typ: z.typ } : {}), ...(z.nur ? { nur: z.nur } : {}) });
const zielwort = z => z.n ? zielname(z) : { park: "Funpark", funrun: "Fun Run", movie: "SkiMovie", speed: "Speedcheck", foto: "Photopoint" }[z.typ] || "Ziel";
const nummer = z => z && z.art === "piste" ? z.n : null;
function planeUeber(netz, start, via, z, o) {
  const a = planeZiel(netz, start, via, o); if (a.fehler && !a.da) return a; const wo = zielwort(via.n ? via : { ...via, n: a.ziel });
  if (a.da) { const r = planeZiel(netz, start, z, o); if (!r.fehler) r.schonDort = wo; return r; }
  const f = FOLGE.get(a), w = weiterAb(netz, f), b = planeZiel(netz, w.start, z, o); if (b.fehler && !b.da) return { fehler: "Von " + wo + " aus: " + b.fehler };
  const g = b.da ? [] : FOLGE.get(b), l = f[f.length - 1], direkt = g[0] && g[0].i === l.i && g[0].von !== undefined && l.bis !== undefined && g[0].von >= l.bis - .001;
  const r = verbinde([f, direkt || !g.length ? g : [...w.rest, ...g]], "Über " + wo + " nach " + zielwort(z.n ? z : { ...z, n: b.ziel }), 0, [nummer(via), nummer(z)]);
  r.via = { ...zielkurz(via), n: via.n || a.ziel, bei: r.bis }; if (b.ziel) r.ziel = b.ziel; if (a.verbindungSchwarz || b.verbindungSchwarz) r.verbindungSchwarz = true; return r;
}
function rundeUeber(netz, start, stufe, minuten, zufall, verlauf, gebiete, via, ende) {
  if (!start.length) return { fehler: "Du bist zu weit weg von den Pisten und Liften der Zillertal Arena." };
  const tabu = e => e.f === "schlepp" || e.f === "skiroute" || e.f === "schwarz" && stufe !== "schwer", los = start.slice().sort((a, b) => a[1] - b[1])[0], o = { leicht: stufe === "leicht", nie: tabu }, weich = { leicht: stufe === "leicht", wenigSchwarz: true }, zeit = minuten * 60;
  const erste = (von, l) => { for (const q of [o, weich]) { const w = wege(netz, von, q); let b = null; for (const x of l) { const c = w.d[x.a] + x.s; if (c < Infinity && (!b || c < b.c)) b = { c, x }; } if (b) return b; } return null; };
  let schluss, name; if (ende) { schluss = enden(netz, ende, tabu); name = zielwort(ende); } else { const h = erste([los], netz.kanten.filter(e => e.f === "lift" && !e.ab).map(e => ({ a: e.a, s: 0, rest: [], n: e.n }))); if (!h) return { fehler: "Von hier finde ich keinen Lift." }; schluss = [h.x]; name = h.x.n; }
  const zuWenig = s => ({ fehler: "Dafür brauchst du von hier mindestens etwa " + rdauer(Math.ceil(s / 300) * 5) + ". Wähle mehr Zeit oder ein näheres Ziel.", braucht: s / 60 }), wahl = gebiete && gebiete.length ? gebiete.map(g => GEBIETE.indexOf(g)).filter(g => g >= 0) : [], alle = wahl.reduce((a, g) => a | 1 << g, 0);
  // Fehlt für ein gewähltes Gebiet die Zeit, zählt das Ziel mehr. Die Runde sagt es dazu.
  const kombi = (s, m, e, n, pflicht, v) => { let r = planeKombi(netz, s, stufe, m, zufall, v, gebiete, false, { enden: e, name: n, pflicht }); if (r.fehler && pflicht) r = planeKombi(netz, s, stufe, m, zufall, v, gebiete, false, { enden: e, name: n, pflicht: 0 }); if (r.nurSchwarz && r.fehler) r.fehler = "Mit deinen Zielen geht es nur über eine schwarze Piste. Wähle Mittel oder andere Ziele."; return r; };
  const besucht = f => { const m = [0, 0, 0]; for (const e of f) if (istPiste(e) && e.p.length) m[gebietVon(e.p[e.p.length >> 1][0])] += e.m; return m.reduce((a, x, g) => x >= 300 ? a | 1 << g : a, 0); };
  let r, viaName = "";
  if (via) {
    const l = enden(netz, via, tabu), a = erste([los], l); if (!a) return { fehler: "Zu " + zielwort(via) + " finde ich von hier keinen Weg mit Pisten und Liften." };
    const mitte = [[a.x.rest.length ? a.x.rest[a.x.rest.length - 1].b : a.x.a, 0]], b = erste(mitte, schluss); if (!b) return { fehler: "Von " + zielwort(via) + " finde ich keinen Weg nach " + name + "." };
    const knapp = a.c + b.c + los[1]; if (knapp > zeit) return zuWenig(knapp);
    const eins = kombi([los], (los[1] + a.c + (zeit - knapp) * .5) / 60 + .5, l, zielwort(via), 0, verlauf); if (eins.fehler) return eins; const f = FOLGE.get(eins), s1 = f.reduce((x, e) => x + e.s, los[1]); if (!f.length) return planeRundeRest();
    const w = weiterAb(netz, f), zwei = kombi(w.start, (zeit - s1) / 60 + .5, schluss, name, alle & ~besucht(f), [...(verlauf || []), eins.schritte.map(q => q.n)]); if (zwei.fehler) return zwei.braucht ? zuWenig(s1 + zwei.braucht * 60) : zwei;
    const l1 = f[f.length - 1]; viaName = via.n || (l.find(q => q.rest[0] && q.rest[0].i === l1.i && q.rest[0].bis === l1.bis) || {}).n || ""; r = verbinde([f, [...w.rest, ...FOLGE.get(zwei)]], "", los[1], [nummer(via), nummer(ende)]); r.via = { ...zielkurz(via), n: viaName || zielwort(via), bei: r.bis }; r.verbindungSchwarz = eins.verbindungSchwarz || zwei.verbindungSchwarz;
  } else r = planeRundeRest();
  function planeRundeRest() { const q = kombi([los], minuten, schluss, name, alle); if (q.fehler && q.braucht) return zuWenig(q.braucht * 60); return q; }
  if (r.fehler) return r; const f = FOLGE.get(r), pi = f.filter(istPiste), m = pi.reduce((a, e) => a + e.m, 0), da = besucht(f); if (!f.length) return { fehler: "Du bist schon da. Wähle ein anderes Ziel.", da: true };
  const nr = q => wahl.filter(g => !(da >> g & 1)).map(g => GEBIETE[g]); r.fehlt = nr(); r.titel = "Runde " + stufe + (r.via ? " über " + r.via.n : "") + (ende ? " nach " + zielwort(ende) : ""); r.runde = true; r.stufe = stufe; r.minuten = minuten; r.ende = name; r.gebiete = wahl.length ? wahl.map(g => GEBIETE[g]) : null;
  r.mehrfach = m ? 1 - [...new Set(pi.map(e => e.i))].reduce((a, i) => a + netz.kanten[i].m, 0) / m : 0; r.wunsch = { via: via ? zielkurz(via) : null, ende: ende ? zielkurz(ende) : null };
  if (ende && (ende.art === "huette" || ende.art === "action")) { const l1 = f[f.length - 1], q = schluss.find(q => q.rest[0] && q.rest[0].i === l1.i && q.rest[0].bis === l1.bis); r.ziel = ende.n || q && q.n || ""; } return r;
}
// ---------- Liftschluss: feste Zeiten, vorsichtig angenommen. Die App weiß nicht, wann heute wirklich Schluss ist ----------
// Stand 26.12.2026, zillertalarena.com, Winter 2026/27: Zell ab 8:00, Gerlos ab 8:30, Königsleiten und Hochkrimml ab 9:00
const oeffnet = route => { const q = route.schritte.find(q => q.art === "lift"); return q ? [480, 510, 540][gebietVon(q.p[0][0][0])] : 480; }, uhr = m => Math.floor(m / 60) + ":" + String(Math.floor(m % 60)).padStart(2, "0"), minuteAm = jetzt => { const d = new Date(jetzt); return d.getHours() * 60 + d.getMinutes(); };
// Betriebszeiten Winter 2026/27 von zillertalarena.com, gelesen am 26.12.2026. Je Zeile: von, bis, auf, zu. berg = letzte Bergfahrt, wenn die Seite eine nennt
const W = ["2026-12-04", "2027-04-11"], KURZ = ["2026-12-18", "2027-03-29"], LIFTZEITEN = [
  { g: "Zell am Ziller", n: "Rosenalmbahn", m: /^Rosenalmbahn/, berg: "16:00", z: [["2026-12-04", "2026-12-24", "8:30", "16:30"], ["2026-12-25", "2027-04-11", "8:00", "16:30"]] },
  { g: "Zell am Ziller", n: "Karspitzbahn, 1. Sektion", m: /^Karspitzbahn I$/, berg: "15:30", z: [[...KURZ, "8:00", "16:00"]] },
  { g: "Zell am Ziller", n: "Karspitzbahn, 2. Sektion", m: /^Karspitzbahn II$/, berg: "16:00", z: [["2026-12-04", "2026-12-17", "8:30", "16:00"], [...KURZ, "8:00", "16:00"], ["2027-03-30", "2027-04-11", "8:30", "16:00"]] },
  { g: "Gerlos", n: "Isskogelbahn", m: /^Isskogelbahn/, berg: "16:00", z: [[...W, "8:30", "16:30"]] },
  { g: "Gerlos", n: "Dorfbahn Gerlos", m: /^Dorfbahn Gerlos/, z: [[...W, "8:30", "16:00"]] },
  { g: "Königsleiten", n: "Dorfbahn Königsleiten", m: /^Dorfbahn Königsleiten/, z: [[...W, "9:00", "16:00"]] },
  { g: "Hochkrimml", n: "Hochkrimmler Seilbahnen", m: /^(Plattenkogel X-Press|Duxer|Speedy Filzstein)/, z: [[...W, "9:00", "16:00"]] },
  { g: "Gerlosstein", n: "Gerlossteinbahn", m: /^Gerlossteinbahn/, z: [[...KURZ, "8:30", "16:30"]], zusatz: "viertelstündlich, bei Bedarf durchgehend" }];
// Zeile für heute mit Stand laut Fahrplan. Ob ein Lift wirklich fährt, weiß die App nicht.
function liftzeit(l, jetzt) {
  const d = new Date(jetzt), tag = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"), z = l.z.find(q => q[0] <= tag && tag <= q[1]), min = t => { const [a, b] = t.split(":"); return a * 60 + +b; };
  if (!z) return { text: "Heute laut Fahrplan nicht in Betrieb", stand: "zu", kurz: "heute nicht" };
  const m = minuteAm(jetzt), ende = l.berg || z[3], text = z[2] + "–" + z[3] + " Uhr" + (l.berg ? ", letzte Bergfahrt " + l.berg : "") + (l.zusatz ? ", " + l.zusatz : "");
  return m < min(z[2]) ? { text, stand: "frueh", kurz: "ab " + z[2] } : m >= min(ende) ? { text, stand: "zu", kurz: "vorbei" } : { text, stand: min(ende) - m <= 30 ? "knapp" : "gut", kurz: "bis " + ende };
}
const zeitFuer = name => LIFTZEITEN.find(l => l.m.test(name)) || null;
const letzteFahrt = q => q.ab && /^Rosenalmbahn/.test(q.n) ? 990 : q.n === "Karspitzbahn I" ? 930 : 960; // Letzte Bergfahrt 16:00, nur Karspitzbahn 1. Sektion 15:30. Für Königsleiten nennt die Seite nur Betrieb bis 16:00. Talwärts fährt die Rosenalmbahn bis 16:30. Isskogelbahn: zillertalarena.com nennt 16:30, zillertal.at 16:00, deshalb vorsichtig 16:00
function liftschluss(route, jetzt) {
  const m = minuteAm(jetzt), auf = oeffnet(route), s = route.schritte.slice(route.bei || 0); let t = Math.max(m, auf), echt = t, eng = null; if (route.fertig) return null;
  const lifte = s.filter((q, i) => q.art === "lift" && !(i === 0 && route.sitzt)); if (lifte.length && lifte.every(q => letzteFahrt(q) <= m)) return { art: "zu", text: "Zu spät für heute: Nach Fahrplan fahren die Lifte dieser Route nicht mehr. Für morgen bitte morgen neu planen." };
  for (const q of s) {
    if (lifte.includes(q)) { const l = letzteFahrt(q), an = t + 3.5; // kurz anstehen
      if (an > l) return { art: "spaet", text: "Zu spät: " + vonSchritt(q) + " erreichst du erst gegen " + uhr(t) + " Uhr. Die App rechnet dort mit der letzten Fahrt um " + uhr(l) + " Uhr." };
      if (l - an < 20 && (!eng || l - an < eng.r)) eng = { r: l - an, q, t, l }; }
    t += (q.v || q.s) / 60; echt += q.s / 60;
  }
  const ende = Math.round(echt); if (eng) return { art: "knapp", ende, text: "Knapp: " + vonSchritt(eng.q) + " erreichst du gegen " + uhr(eng.t) + " Uhr, die App rechnet dort mit der letzten Fahrt um " + uhr(eng.l) + " Uhr. Für Pausen bleibt kaum Zeit, plane lieber kürzer." };
  return { art: m < auf ? "frueh" : "gut", ende, text: (m < auf ? "Gerechnet mit Start um " + uhr(auf) + " Uhr. " : "") + "Ohne Pausen fertig gegen " + uhr(ende) + " Uhr." };
}
// Späteste Abfahrt, damit jeder Lift der Route nach Fahrplan noch fährt, in Minuten seit Mitternacht. null = kein Lift nötig
function spaetestens(route) {
  let t = 0, m = null; route.schritte.slice(route.bei || 0).forEach((q, i) => { if (q.art === "lift" && !(i === 0 && route.sitzt)) { const x = letzteFahrt(q) - 3.5 - t; m = m === null ? x : Math.min(m, x); } t += (q.v || q.s) / 60; }); return m === null ? null : Math.floor(m);
}
const heimName = n => n === "Isskogelbahn" ? "Gmünd" : n === "Dorfbahn Gerlos I" ? "Gmünd (über Dorfbahn)" : n;
const HEIM = ["Isskogelbahn", "Dorfbahn Gerlos I", "Karspitzbahn I", "Rosenalmbahn 1", "Dorfbahn Königsleiten I", "Sonnwendkopfbahn"], RESERVE = 30;
// Heimweg zur Talstation: zuerst ohne schwarze Piste, dann ohne Talfahrt mit der Gondel. Der erste Weg, der nach Fahrplan noch klappt, gilt.
function planeHeimweg(netz, start, name, jetzt) {
  if (inGerlos(HEIM.includes(name) ? name : HEIM[0]) && start.gmuend < 800) return { fehler: "Du bist schon in Gmünd.", da: true, busOrt: "" };
  if (inGerlos(HEIM.includes(name) ? name : HEIM[0]) && start.tal < 120) return { fehler: "Du bist schon im Tal in Gerlos. " + busAb("Gerlos", minuteAm(jetzt), jetzt).text + " An den Haltestellen danach kommt er etwas später.", da: true, bus: true, busOrt: "Gerlos" };
  const z = { art: "heim", n: HEIM.includes(name) ? name : HEIM[0] }, l = [{ ohneSchwarz: true }, { nie: e => e.ab || e.f === "schwarz" }, { nie: e => e.ab }].map(o => planeZiel(netz, start, z, o)), gut = l.filter(r => !r.fehler), r = gut.find(r => { const s = liftschluss(r, jetzt); return !s || !/zu|spaet/.test(s.art); }) || gut[0] || l[0];
  const s = !r.fehler && liftschluss(r, jetzt); if (inGerlos(z.n) && !r.da && (r.fehler || s && /zu|spaet/.test(s.art))) { const x = ersatzweg(netz, start, z.n, jetzt); if (x && !(x.fest && r.fehler)) return x; }
  if (r.da) { r.fehler = "Du bist schon an der Talstation " + z.n + "." + (inGerlos(z.n) ? " " + busAb("Gerlos", minuteAm(jetzt), jetzt).text : ""); r.busOrt = inGerlos(z.n) ? "Gerlos" : ""; } else if (!r.fehler) { r.titel = inGerlos(z.n) ? "Heimweg nach Gmünd" : "Heimweg zur " + z.n; r.heim = z.n; if (inGerlos(z.n)) r.busOrt = "Gerlos"; if (r.schwarz) r.verbindungSchwarz = true; } return r;
}
// Skibusse nach Gmünd bei Gerlos. Quelle: Fahrpläne auf zillertalarena.com, gültig 4.12.2026 bis 11.4.2027, gelesen am 27.12.2026. [ab, an], ohne an: der Plan nennt keine Ankunft
const viertel = (a, b) => { const r = []; for (let m = a; m <= b; m += 15) r.push([uhr(m)]); return r; }, BUS = {
  hin: [...viertel(495, 690), ["12:00"], ["12:30"], ["13:00"], ["13:30"], ...viertel(840, 1035)], // ab Gmünd zur Dorfbahn und Isskogelbahn
  Gerlos: { halt: "Isskogelbahn", name: "Skibus Gerlos", z: [...viertel(510, 675), ["11:45"], ["12:15"], ["12:45"], ["13:15"], ["13:45"], ...viertel(840, 1050), ["17:43", "17:50", "Bus 4094"], ["18:33", "18:40", "Bus 4094"]] },
  Zell: { halt: "Rosenalmbahn", name: "Bus 4094", z: [["10:40", "11:05"], ["11:40", "12:05"], ["12:40", "13:05"], ["14:40", "15:05"], ["15:40", "16:05"], ["16:30", "16:55"], ["17:40", "18:05"], ["18:55", "19:20", "Bus 4094", "Zell am Ziller Bahnhof"]] },
  "Königsleiten": { halt: "Dorfbahn Königsleiten", name: "Bus 4094", z: [["10:20", "10:40"], ["11:15", "11:40"], ["12:15", "12:40"], ["13:15", "13:40"], ["14:15", "14:35"], ["15:15", "15:40"], ["15:45", "16:05"], ["16:15", "16:40"], ["16:45", "17:05"], ["17:20", "17:50"]] },
  Fussalm: { halt: "Fussalm X-Press", name: "Skibus", z: ["9:30", "10:00", "10:30", "11:00", "11:30", "12:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00"].map(q => [q]) } }; // fährt zur Isskogelbahn, vor 11.12. und nach 3.4. nur zur halben Stunde und um 17:00
const inMin = t => { const [a, b] = t.split(":"); return a * 60 + +b; }, UMSTIEG = 5, inGerlos = n => TALORTE.Gerlos.includes(n), tagText = jetzt => { const d = new Date(jetzt); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const busse = (z, ab, jetzt) => tagText(jetzt) < W[0] || tagText(jetzt) > W[1] ? [] : z.filter(q => inMin(q[0]) >= ab);
// Bus ab einer Talstation nach Gmünd, wenn du dort um "da" ankommst (Minuten seit Mitternacht)
function busAb(ort, da, jetzt) {
  const b = BUS[ort], neben = tagText(jetzt) < "2026-12-11" || tagText(jetzt) > "2027-04-03", l = busse(b.z, da + UMSTIEG, jetzt).filter(q => ort !== "Fussalm" || !neben || /:30|17:00/.test(q[0]) && q[0] !== "12:00"); if (!l.length) return { an: Infinity, text: "Nach Fahrplan fährt danach heute kein Skibus mehr nach Gmünd. Frag an der Talstation nach." };
  if (ort === "Fussalm") { const w = busse(BUS.Gerlos.z, inMin(l[0][0]) + 15 + UMSTIEG, jetzt)[0]; return { an: w ? inMin(w[0]) + 15 : Infinity, text: "Skibus ab Fussalm X-Press um " + l[0][0] + " Uhr zur Isskogelbahn, dort weiter mit dem Skibus nach Gmünd" + (w ? ", nächster um " + w[0] + " Uhr" : "") + ". " + (l.length === 1 ? "Das ist ab Fussalm nach Fahrplan der letzte." : "Der letzte ab Fussalm fährt um 17:00 Uhr.") }; }
  const [ab, an, name, halt] = l[0], letzter = b.z[b.z.length - 1][0];
  return { an: an ? inMin(an) : inMin(ab) + 15, text: (name || b.name) + " ab " + (halt || b.halt) + " um " + ab + " Uhr nach Gmünd" + (an ? ", Ankunft " + an + " Uhr" : "") + ". " + (l.length === 1 ? "Das ist nach Fahrplan der letzte." : "Der letzte fährt um " + letzter + " Uhr" + (b.z[b.z.length - 1][3] ? " ab Bahnhof" : "") + ".") };
}
function busSatz(route, jetzt) {
  if (!route.busOrt) return ""; const s = liftschluss(route, jetzt); if (s && /zu|spaet/.test(s.art)) return ""; return busAb(route.busOrt, s && s.ende || minuteAm(jetzt), jetzt).text;
}
// Fahrten zwischen Gmünd und den Gondeln in Gerlos, die nächsten drei
function busZeiten(jetzt) {
  const m = minuteAm(jetzt), f = z => { const l = busse(z, m, jetzt).slice(0, 3).map(q => q[0]); return l.length ? l.join(", ") + " Uhr" : "heute keiner mehr"; }; return { hin: f(BUS.hin), her: f(BUS.Gerlos.z) };
}
// Schaffst du es mit Liften nicht mehr nach Gerlos: ins Tal, das du noch erreichst, und von dort mit dem Bus
function ersatzweg(netz, start, heim, jetzt) {
  let best = null; const m = minuteAm(jetzt), nimm = (ort, r, da) => { const b = busAb(ort, da, jetzt), w = b.an === Infinity ? 1e5 + da : b.an; if (!best || w < best.w) best = { w, ort, r, b }; };
  if (start.ort) nimm(start.ort, null, m + start.weit / 1.2 / 60);
  else for (const [ort, n] of [["Gerlos", "Isskogelbahn"], ["Gerlos", "Dorfbahn Gerlos I"], ["Fussalm", "Fussalm X-Press"], ["Zell", "Rosenalmbahn 1"], ["Zell", "Karspitzbahn I"], ["Königsleiten", "Dorfbahn Königsleiten I"], ["Königsleiten", "Sonnwendkopfbahn"]]) for (const o of [{ ohneSchwarz: true }, { nie: e => e.ab }]) {
    const r = planeZiel(netz, start, { art: "heim", n }, o); if (r.da) { nimm(ort, null, m); continue; } if (r.fehler) continue; const s = liftschluss(r, jetzt); if (s && /zu|spaet/.test(s.art)) continue; r.tal = n; nimm(ort, r, s ? s.ende : m + r.min);
  }
  if (!best) return start.length ? { fehler: "Jeder Weg ins Tal, den ich von hier kenne, braucht einen Lift, der nach Fahrplan nicht mehr fährt. Sprich sofort das Liftpersonal oder die Pistenrettung an. Im Notfall: Bergrettung 140 oder 112.", bus: true, fest: true } : null; const warum = start.ort ? "Du bist im Tal bei " + start.ort + ", weg von den Liften." : "Mit den Liften schaffst du es nach Fahrplan nicht mehr zur " + heim + "."; if (!best.r) return { fehler: warum + " Nimm den Bus: " + best.b.text + " Prüfe die Zeit an der Haltestelle.", bus: true, busOrt: best.ort };
  const r = best.r; r.titel = "Heimweg nach Gmünd über " + r.tal; r.heim = r.tal; r.busOrt = best.ort; r.ersatz = warum + " Fahr zur Talstation " + r.tal + " und von dort mit dem Bus."; if (r.schwarz) r.verbindungSchwarz = true; return r;
}
function losSatz(route, jetzt) {
  if (route.runde || route.fertig) return ""; const m = spaetestens(route), n = minuteAm(jetzt); if (m === null) return "Dafür brauchst du keinen Lift."; if (m < n) return "";
  return "Fahr nach Fahrplan spätestens um " + uhr(m) + " Uhr los" + (m - RESERVE > n ? ", besser schon um " + uhr(m - RESERVE) + " Uhr." : ". Am besten jetzt.");
}
// Klares Ja oder Nein auf „Schaffe ich es noch?“
function schafftSatz(route, jetzt) {
  if (route.ersatz) return "Nein. " + route.ersatz; const s = liftschluss(route, jetzt); if (!s) return ""; if (/zu|spaet/.test(s.art)) return "Nein. " + s.text; if (s.art === "frueh") return "Ja. " + s.text;
  return (s.art === "knapp" ? "Es wird knapp. " : "Ja, nach Fahrplan. ") + "Ohne Pausen bist du gegen " + uhr(s.ende) + " Uhr dort. " + losSatz(route, jetzt);
}
// Runde mit Blick auf die Uhr: reicht es nicht bis zu den letzten Liften, wird sie kürzer
function planeRunde(netz, start, stufe, minuten, zufall, verlauf, gebiete, jetzt, via, ende) {
  const mache = m => via || ende ? rundeUeber(netz, start, stufe, m, zufall, verlauf, gebiete, via, ende) : planeKombi(netz, start, stufe, m, zufall, verlauf, gebiete), spaet = r => (liftschluss(r, jetzt) || {}).art === "spaet"; let r = mache(minuten); if (r.fehler) return r;
  if (spaet(r)) { let m = Math.min(minuten - 10, 975 - Math.max(minuteAm(jetzt), 480)); for (let i = 0; i < 5 && m >= 20; i++, m -= 15) { const k = mache(m); if (k.fehler) break; if (!spaet(k)) { r = k; r.minuten = minuten; r.gekuerzt = true; break; } } }
  if (!r.gekuerzt) { r.kurz = r.min < minuten * .8; if (!via && !ende && (r.kurz || r.mehrfach > .4) && gebiete && gebiete.length) r.mehr = GEBIETE.filter(g => { if (gebiete.includes(g)) return false; const q = planeKombi(netz, start, stufe, 1, zufall, verlauf, [...gebiete, g]); return q.braucht && !q.nurSchwarz && q.braucht <= minuten; }); }
  return r;
}
// Warum die Runde anders ist als gewünscht
const abweichung = r => !r.runde ? "" : r.fehlt && r.fehlt.length ? undListe(r.fehlt) + (r.fehlt.length > 1 ? " passen" : " passt") + " mit deinen Zielen nicht in diese Zeit." : r.gekuerzt ? "Kürzer als gewünscht (" + rdauer(r.minuten) + "), damit du die letzten Lifte erreichst." : r.kurz ? "Nur etwa " + rdauer(r.min) + " statt " + rdauer(r.minuten) + ": Mit dieser Stufe gibt es hier nicht mehr passende Pisten." : r.mehrfach > .4 ? "Damit " + rdauer(r.minuten) + " zusammenkommen, fährst du mehrere Pisten öfter. So viele passende Pisten gibt es hier nicht." : "";
const schwarzSatz = r => r.schwarze && r.schwarze.length ? (r.schwarze.length > 1 ? "Schwarze Pisten: " : "Schwarze Piste: ") + undListe(r.schwarze) : "";
// Welche Ziele hängen mit dem Start zusammen? Der Gerlosstein ist zum Beispiel ein eigener Berg.
function erreichbar(netz, start) { const w = wege(netz, start, {}), r = new Set(); for (const e of netz.kanten) if (w.d[e.a] < Infinity) r.add(istPiste(e) ? "piste" + e.n : "lift" + e.n); return r; }
const vonSchritt = (q, laut) => q.art === "lift" ? (q.f === "schlepp" ? "Schlepplift" + (q.n === "Schlepplift" ? "" : " " + q.n) : "Lift " + q.n) + (q.ab ? " talwärts" : "") : q.f === "skiroute" ? "Skiroute" + (q.n ? " " + q.n : "") : (q.n ? "Piste " + q.n + ", " + q.f : "Piste ohne Nummer" + (q.f === "unbekannt" ? "" : ", " + q.f));
// Wo bin ich auf der Route? Der Fortschritt geht nur vorwärts, außer man ist lange woanders.
function fortschritt(route, lon, lat, imLift) {
  route.sitzt = !!imLift; const x = lon * 1e5 * RKX, y = lat * 1e5 * RKY, s = route.schritte, ab = route.bei || 0; let b = null;
  for (let i = ab; i < Math.min(s.length, ab + 4); i++) {
    let d = 1e9, t = 0; s[i].p.forEach((p, j) => { const q = amNaechsten({ p }, x, y); if (q.d < d) { d = q.d; t = (j + q.t) / s[i].p.length; } });
    if (d > (s[i].art === "lift" ? 50 : 70) || (imLift && s[i].art !== "lift") || (!imLift && s[i].art === "lift" && t > .08 && t < .95)) continue;
    const w = d + (i - ab) * 25; if (!b || w < b.w) b = { i, t, w };
  }
  if (b) { route.bei = b.i; route.fertig = b.i === s.length - 1 && b.t > .9; route.weg = false; } else route.weg = true;
  return route;
}
function naechsterSatz(route) {
  const s = route.schritte, i = route.bei || 0; if (route.fertig) return "Die Route ist zu Ende";
  if (route.weg) return "Du bist gerade nicht auf der Route. Sie geht weiter mit " + vonSchritt(s[i]);
  return "Route: " + vonSchritt(s[i]) + (s[i + 1] ? ", dann " + vonSchritt(s[i + 1]) : ", dann bist du da");
}
const rdauer = genau => (m => m < 60 ? m + " Minuten" : (h => h === 1 ? "eine Stunde" : h + " Stunden")(Math.floor(m / 60)) + (m % 60 ? " und " + m % 60 + " Minuten" : ""))(Math.max(5, Math.round(genau / 5) * 5));
const PRUEFEN = "Ob alles offen ist, weiß ich nicht. Prüfe das vor Ort.";
// Gesprochener Wunsch: „Piste 52“, „nach Königsleiten“, „schwere Runde zwei Stunden“, „Route beenden“
function verstehe(text, netz) {
  const t = " " + gleichText(text) + " ", zahl = { ein: 1, eine: 1, einer: 1, zwei: 2, drei: 3, vier: 4, funf: 5 };
  if (/ (beenden|stop|stopp|abbrechen|losche|loschen|ende) /.test(t)) return { art: "ende" };
  const ab = / (?:ab|von) (zell|gerlos|konigsleiten) /.exec(t); if (ab) { const z = verstehe(t.replace(ab[0], " "), netz); return { ...z, ab: { zell: "Zell", gerlos: "Gerlos", konigsleiten: "Königsleiten" }[ab[1]] }; }
  if (/ (heim|heimweg|nachhause|nach hause|heimfahrt|zuruck zum hotel|zum hotel|ins hotel) /.test(t)) return { art: "heim" };
  if (/ (runde|kombination|kombi|pistenkombination|tour|schwer\w*|mittel\w*|leicht\w*|einfach\w*) /.test(t) && !/ piste \d/.test(t)) {
    let m = / (halbe|halben) stunde/.test(t) ? 30 : 120; const a = / (\d+|ein|eine|einer|zwei|drei|vier|funf)( ?einhalb)? ?(stunden?|h|minuten?|min) /.exec(t); if (/ (anderthalb|eineinhalb) /.test(t)) m = 90; else if (a) m = (zahl[a[1]] || +a[1]) * (/^m/.test(a[3]) ? 1 : 60) + (a[2] ? 30 : 0);
    return { art: "runde", stufe: / (schwer|schwarz)\w* /.test(t) ? "schwer" : / (leicht|einfach|blau)\w* /.test(t) ? "leicht" : "mittel", minuten: Math.max(30, Math.min(360, m)), gebiete: / (alle|allen|ganze|ganzen|gesamte) /.test(t) ? GEBIETE.slice() : GEBIETE.filter(g => t.includes(" " + gleichText(g) + " ")) };
  }
  const typ = [["park", /(fun|snow) ?parks? /], ["funrun", / fun ?runs? /], ["movie", / (ski ?movies?|(ski)?slaloms?|riesen(tor|s)?(lauf|slalom)|skirennen|rennstrecke) /], ["speed", / (speed ?(check|tracker|trap|messung)s?|tempomessung|geschwindigkeitsmessung) /], ["foto", / (photo|foto) ?(points?|punkte?|stelle) /]].find(q => q[1].test(t));
  if (typ) { const alle = netz.act.filter(a => a.typ === typ[0]), fest = alle.filter(a => gleichText(a.n + " " + a.platz + " " + a.wo + " " + a.hinweis.replace(/piste/gi, "")).split(" ").some(w => w.length > 3 && !/^(funpark|snowpark|skimovie|speedcheck|photopoint|kids|beim|oben|center|arena|berg|lift|zwischen)$/.test(w) && t.includes(" " + w + " "))), nur = fest.length ? fest : / arena center /.test(t) ? alle.filter(a => a.platz === "Arena Center") : []; return nur.length === 1 ? nur[0] : { art: "action", typ: typ[0], ...(nur.length ? { nur: nur.map(a => a.n) } : {}) }; }
  const alle = ziele(netz), nr = / (?:piste|nummer|abfahrt|nach|zur|zu|auf) (?:die |der |piste |nummer )*(\d+) ?([a-e])? /.exec(t) || /^ (\d+) ?([a-e])? $/.exec(t);
  if (nr) { const n = nr[1] + (nr[2] || ""), z = alle.find(q => q.art === "piste" && q.n === n); return z || { art: "unbekannt", n: "Piste " + n }; }
  const roemisch = s => gleichText(s).replace(/\bii\b/g, "2").replace(/\bi\b/g, "1").replace(/\b(x press|express|ex press|xpress)\b/g, "xpress").replace(/\s+/g, " "), u = roemisch(t); let best = null;
  for (const z of alle) if (z.art !== "piste" && z.art !== "action") { const w = roemisch(z.n).split(" "), g = w.filter(q => (" " + u + " ").includes(" " + q + " ") || (q.length > 5 && u.includes(q))).length; const q = g / w.length + g * .1 + (z.art === "ort" ? .05 : 0); if (u.replace(/ /g, "").includes(w.join("")) && w.join("").length > 4) { const q = 1.5 + w.join("").length * .01; if (!best || q > best.q) best = { q, z }; } else if (g && (w.length === 1 || g / w.length >= .5) && (!best || q > best.q)) best = { q, z }; }
  return best ? best.z : { art: "unbekannt", n: text };
}
// Ansage einer neuen Route
function routenSatz(q, jetzt) {
  const s = q.schritte.map(vonSchritt), l = jetzt && liftschluss(q, jetzt), ohnePunkt = x => x.replace(/\.$/, ""), h = [l && l.art !== "gut" && ohnePunkt(l.text), ohnePunkt(abweichung(q)), q.verbindungSchwarz ? "Achtung: Ohne schwarze Piste gibt es hier keine Verbindung. " + schwarzSatz(q) : schwarzSatz(q), q.schlepp && "Ohne Schlepplift geht es nicht", q.talfahrt && "Eine Gondel fährst du talwärts"].filter(Boolean);
  if (q.heim && jetzt) { if (q.ersatz) h.unshift(ohnePunkt(q.ersatz)); h.push(ohnePunkt(losSatz(q, jetzt)), ohnePunkt(busSatz(q, jetzt))); } const hh = h.filter(Boolean);
  return q.titel + (q.ab ? " ab " + q.ab : "") + ", etwa " + rdauer(q.min) + " ohne Pausen, " + (q.lifte === 1 ? "ein Lift" : q.lifte + " Lifte") + ". " + (s.length > 6 ? "Zuerst " + s.slice(0, 4).join(", dann ") + ". Die Aktionstaste sagt dir unterwegs den nächsten Schritt" : s.join(", dann ")) + ". " + hh.map(x => x + ". ").join("") + PRUEFEN;
}
return { stationen, abfahrten, planeUeber, setzeTempo, tagesschnitt, dauer, GRUNDTEMPO, zielwort, heimName, LIFTZEITEN, liftzeit, zeitFuer, baueNetz, startpunkte, startTal, planeZiel, planeKombi, planeRunde, liftschluss, spaetestens, planeHeimweg, losSatz, schafftSatz, busSatz, busZeiten, inGerlos, BUS, HEIM, abweichung, schwarzSatz, erreichbar, merkmal, gleichheit, gebietAm, GEBIETE, ziele, zielname, verstehe, fortschritt, naechsterSatz, routenSatz, vonSchritt, gleichText };

})(), netz = Route.baueNetz(D.n), alleZiele = Route.ziele(netz); const MERK = "ski-vorschau-route", heuteTag = () => new Date().toDateString(), gemerkt = () => { try { const s = JSON.parse(localStorage.getItem(MERK)); return s && s.tag === heuteTag() ? s.route : null; } catch (e) { return null; } }; let route = D.z || (D.vorschau ? gemerkt() : null) || null, routeNeu = false, gewaehlt = null;
let RAND = "#ffffff", RANDF = [1, 1, 1]; // Farbe, die die gewählte Route umrandet
let verlauf = D.v || []; // die letzten Runden, auch von früheren Tagen, damit Vorschläge sich abwechseln
const plan = { zeiten: false, frage: null, nurEins: false, art: "ziel", stufe: "mittel", min: 120, ab: "", ohneSchwarz: false, suche: "", fehler: "", gebiete: null, waehlt: "", via: null, viaR: null, endeR: null }; // waehlt: welches Feld gerade ein Ziel bekommt
const tempoHeute = () => Route.tagesschnitt(r, kreis.tempo), tempoSatz = () => { const v = tempoHeute(); return Route.tagesschnitt(r) ? "Gerechnet mit deinem Schnitt von heute, " + v + " km/h. Halte sind nicht dabei." : "Gerechnet mit " + (v ? "deinem letzten Schnitt, " + v : Route.GRUNDTEMPO) + " km/h. Ab 2 km Piste nimmt die App deinen Schnitt von heute."; };
const merkeTempo = () => { const v = Route.tagesschnitt(r); if (v && v !== kreis.tempo) { kreis.tempo = v; merkeKreis(); } }; // bleibt nur auf diesem Handy
const dauerText = n => { const m = Route.dauer(n, n.heim ? null : tempoHeute()); return "≈ " + (m < 60 ? m + " min" : komma(m / 60, 1) + " h"); };
const imLift = () => !!(r.ort && /^im Lift/.test(r.ort.text)), hier = () => genauer || r.position, hierStart = () => { const p = hier(); return p ? Route.startpunkte(netz, p[0], p[1], imLift()) : []; };
const LIFTFARBE = [.06, .07, .09]; let stationen = []; const seilteile = [];
const seilZu = a => { const d = (o, e) => Math.hypot(o[0] - e[0], o[1] - e[1]), e = a[a.length - 1]; let w = 160, z = null; for (const s of seilteile) { const n = Math.min(d(s.a, a[0]) + d(s.b, e), d(s.b, a[0]) + d(s.a, e)); if (n < w) { w = n; z = s; } } return z ? z.teile : [a]; };
let etappe = null; const naechste = () => etappe !== null ? [route.schritte[etappe]] : route.schritte.slice(route.bei || 0);
function routenband() {
  if (!gr || !gr.linien) return; for (const k of ["route", "seil", "wahl", "rest"]) if (gr[k]) { gl.deleteVertexArray(gr[k].o); gr[k] = null; } if (!route) return;
  const l = [], punkte = (p, h) => fuelle(p.map(([x, y]) => M(x / 1e5, y / 1e5)), 16).map(([x, y]) => [x, y, HO(x, y) + h]), weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let strang = null, war = null; stationen = [];
  const farben = z => { // Farbe je Punkt: gewichtetes Mittel über 110 m in beide Richtungen, so laufen Blau, Rot und Schwarz weich ineinander
    const s = [0]; for (let i = 1; i < z.p.length; i++) s.push(s[i - 1] + weit(z.p[i - 1], z.p[i])); let von = 0;
    return z.p.map((_, i) => { while (s[i] - s[von] > 110) von++; let g = 0; const c = [0, 0, 0]; for (let j = von; j < s.length && s[j] - s[i] <= 110; j++) { const w = 111 - Math.abs(s[j] - s[i]); g += w; for (let k = 0; k < 3; k++) c[k] += z.f[j][k] * w; } return c.map(x => x / g); }); };
  for (const [i, q] of route.schritte.entries()) {
    if (i < (route.bei || 0) && i !== etappe) { strang = null; continue; } const rest = etappe !== null && i !== etappe; if (rest !== war) strang = null; war = rest;
    if (i === etappe && q.art === "piste") for (const x of [q.p[0][0], q.p[q.p.length - 1].slice(-1)[0]]) stationen.push(punkte([x], 2.5)[0]);
    if (q.art === "lift") { strang = null; for (const p of q.p) { const a = punkte(p, 9); for (const s of seilZu(a)) l.push({ p: s, f: LIFTFARBE, lift: true, rest }); } continue; }
    q.p.forEach((p, i) => { const a = punkte(p, 2.5), k = netz.kanten[q.e[i]], f = FA[k && k.f] || FA[q.f] || FA.unbekannt; if (!strang || weit(strang.p[strang.p.length - 1], a[0]) > 40) l.push(strang = { p: [], f: [], rest }); for (const x of a) if (!strang.p.length || weit(strang.p[strang.p.length - 1], x) > .5) { strang.p.push(x); strang.f.push(f); } });
  }
  for (const z of l) if (z.f[0].length) z.f = farben(z);
  for (const [k, w] of [["route", z => !z.rest && !z.lift], ["seil", z => z.lift && (z.rest || etappe === null)], ["wahl", z => z.lift && !z.rest && etappe !== null], ["rest", z => z.rest && !z.lift]]) { const a = l.filter(w); if (a.length) gr[k] = gr.linien(band(a)); } gl.bindVertexArray(null);
}
// Schilder an der Route zuerst setzen, damit sie nie von anderen verdrängt werden
const anSchritt = (q, s) => s.art === "piste" && s.n === q.t && s.p.some(p => { const l = p.map(([x, y]) => M(x / 1e5, y / 1e5)); return l.some((b, i) => { if (!i) return false; const a = l[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], u = klemm(((q.x - a[0]) * dx + (q.y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(q.x - a[0] - u * dx, q.y - a[1] - u * dy) < 40; }); });
const amWeg = q => naechste().some(s => anSchritt(q, s));
function eigeneSchilder() {
  for (let i = schilder.length; i--;) if (schilder[i].eigen) schilder.splice(i, 1); if (!route) return;
  for (const s of naechste()) if (s.art === "piste" && s.n && !schilder.some(q => q.a === "nr" && q.u === s.f && anSchritt(q, s))) { const l = fuelle(s.p.reduce((a, b) => b.length > a.length ? b : a).map(([x, y]) => M(x / 1e5, y / 1e5)), 16), [x, y] = l[l.length >> 1]; schilder.push({ a: "nr", t: s.n, u: s.f, x, y, z: HO(x, y) + 3, g: 1, nah: 0, fern: 1e5, weite: 3, eigen: true, i: schilder.length, d: 0 }); }
}
function ordne() { eigeneSchilder(); const n = new Set(route ? naechste().map(q => (q.art === "piste" ? "nr" : "lift") + q.n) : []), zs = route ? [route.ziel, route.via && route.via.n].filter(Boolean) : []; for (const q of schilder) { if (q.a === "action") { const a = route && (q.l.find(a => a.n === route.ziel) || q.l.find(a => zs.includes(a.n))); q.weg = !!a; q.u = a ? "ziel" : ""; q.aus = null; [q.x, q.y] = a ? M(a.lon, a.lat) : q.o; q.z = HO(q.x, q.y) + 3; q.tafel = q.mark = false; continue; } q.aus = null; q.weg = n.has(q.a + q.t) && (q.a !== "nr" || amWeg(q)) || q.a === "huette" && zs.includes(q.t) || (q.mark = q.a === "lift" && !!markiert && markiert.m.test(q.t)); q.tafel = q.mark || q.a === "lift" && q.weg; if (q.a === "huette") q.u = q.weg ? "ziel" : ""; } schilder.sort((a, b) => (b.u === "ziel") - (a.u === "ziel") || b.weg - a.weg || a.i - b.i); }
const merkeHier = () => { if (D.vorschau) try { localStorage.setItem(MERK, JSON.stringify({ tag: heuteTag(), route })); } catch (e) {} };
function setzeRoute(n) { route = n; busAn = ""; etappe = null; markiert = null; markband(); plan.frage = null; merkeHier(); ordne(); routeNeu = true; routenband(); weiter(); maleplan(); zeichne(); }
// Die Hülle fragt regelmäßig nach und merkt sich die Route für Siri und die Aktionstaste.
function routeStand() { if (!routeNeu) return null; routeNeu = false; return JSON.stringify(route || 0); }
function weiter() {
  const w = $("weiter"); if (!route) return w.replaceChildren(); const s = route.schritte, i = route.bei || 0, t = q => q.art === "piste" && q.n ? schildchen(q.n, q.f) : el("span", "", q.art === "lift" && !q.ab && q.f !== "schlepp" && /bahn|lift|press|bubble/i.test(q.n) ? q.n : Route.vonSchritt(q));
  if (route.fertig) return w.replaceChildren(el("span", "", "Route fertig")); if (route.weg) return w.replaceChildren(el("span", "pfeil", "Weiter mit"), t(s[i]));
  w.replaceChildren(t(s[i]), ...(s[i + 1] ? [el("span", "pfeil", "dann"), t(s[i + 1])] : [el("span", "pfeil", "dann bist du da")]));
}
function folgeRoute() { const p = hier(); if (!route || !p || r.veraltet && !genauer) return; const a = [route.bei, route.fertig, route.weg] + ""; Route.fortschritt(route, p[0], p[1], imLift()); if (a !== [route.bei, route.fertig, route.weg] + "") { routeNeu = true; etappe = null; merkeHier(); ordne(); routenband(); weiter(); if (planung) maleplan(); } }
const schildchen = (n, f) => { const s = el("i", "nr", n); s.style.background = pistenfarbe(f); return s; };
const knopf = (k, t, f) => { const b = el("button", k, t); b.onclick = () => { if (!gezogen) f(); }; return b; };
const auswahl = (l, wert, f) => { const d = el("div", "wahl"); for (const [w, t, aus] of l) { const b = knopf("", t, () => f(w)); b.setAttribute("aria-pressed", w === wert); b.disabled = !!aus; d.append(b); } return d; };
const seilbild = () => { const d = el("div"); d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7 22 3M12 5v5M6 10h12a1.500 1.500 0 0 1 1.500 1.500V17a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4v-5.500A1.500 1.500 0 0 1 6 10zM5 15.500h14"/></svg>'.replace(/500/g, "5"); return d.firstChild; };
const huettenbild = () => { const d = el("div"); d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12 12 4l10 8M5 10v10h14V10M10 20v-6h4v6"/></svg>'; return d.firstChild; };
function zeigePlan(an, zeiten, art) { const w = art || (an ? "" : "heute"), wechsel = !!w !== voll || w && w !== reiter; if (wechsel) setzeVoll(!!w, w); planung = an; plan.waehlt = ""; plan.zeiten = !!zeiten; plan.seite = art || ""; document.body.classList.toggle("plan", an); $("blattname").textContent = art ? { frag: "Fragen", freunde: "Freunde", liga: "Bestenliste" }[art] : zeiten ? "Liftzeiten" : an ? "Route" : "Heute"; $("datum").textContent = art ? { frag: "Antworten aus deinen Daten", freunde: "Mit einem Tipp anrufen", liga: "Tempo zählt nicht für den Platz" }[art] : an ? "Zillertal Arena" : new Date().toLocaleDateString("de", { weekday: "long", day: "numeric", month: "long" }); if (an) { if (art) $("plan").replaceChildren(); maleplan(); } if (w) seite(true, null); else if (auf) lage(0); }
// Ohne eigene Wahl gilt das Gebiet, in dem du startest
const gebiete = () => plan.gebiete || [Route.gebietAm(plan.ab ? Route.startTal(netz, plan.ab) : hierStart(), netz) || "Zell"];
function rechne(z, trotzdem) {
  busAn = ""; const heim = z && z.art === "heim" && !z.ab && hier(), start = !heim && plan.ab ? Route.startTal(netz, plan.ab) : hierStart(), o = { ohneSchwarz: plan.ohneSchwarz }; plan.fehler = ""; plan.frage = null;
  Route.setzeTempo(netz, z && z.art === "heim" ? null : tempoHeute()); const via = z && z.art !== "heim" ? plan.via : null;
  const n = z && z.art === "heim" ? Route.planeHeimweg(netz, start, kreis.heim, Date.now()) : via ? Route.planeUeber(netz, start, via, z, o) : z ? Route.planeZiel(netz, start, z, o) : Route.planeRunde(netz, start, plan.stufe, plan.min, Math.random, verlauf, gebiete(), Date.now(), plan.viaR, plan.endeR); gewaehlt = null; $("plan").scrollTop = 0;
  if (n.fehler) { plan.fehler = heim || !n.da || !z || z.art !== "heim" ? n.fehler : n.fehler.replace("Du bist schon an der", "Ab der").replace(". ", ": "); if (z && z.art === "heim" && !route) busAn = n.busOrt || ""; zeichne(); return maleplan(); } if (z && z.art !== "heim" && plan.ohneSchwarz && n.verbindungSchwarz && !trotzdem) { plan.frage = { z, n }; return maleplan(); } n.ab = heim ? "" : plan.ab; if (z && z.art === "huette") n.ziel = z.n; if (n.runde) { verlauf = [...verlauf, Route.merkmal(n)].slice(-12); n.verlauf = verlauf; } if (z) plan.via = null; setzeRoute(n);
}
let markiert = null; const streckenVon = m => netz.kanten.filter(e => e.f === "lift" && !e.ab && m.m.test(e.n)).map(e => e.p);
function markiere(m) { markiert = m; markband(); ordne(); zeichne(); }
function markband() { if (!gr || !gr.linien) return; if (gr.mark) { gl.deleteVertexArray(gr.mark.o); gr.mark = null; } if (!markiert) return; gr.mark = gr.linien(band(streckenVon(markiert).map(p => ({ p: fuelle(p.map(([x, y]) => M(x / 1e5, y / 1e5)), 22).map(([x, y]) => [x, y, HO(x, y) + 9]), f: [.08, .19, .36] })))); gl.bindVertexArray(null); }
function zeigeLift(m) { waehleEtappe(null); markiere(m); zeigeStrecken(streckenVon(m), 1.38); }
const heimkarte = () => { const d = el("div", "heim"), w = el("select"); w.setAttribute("aria-label", "Ziel für den Heimweg"); for (const n of Route.HEIM) { const o = el("option", "", Route.heimName(n)); o.value = n; o.selected = n === kreis.heim; w.append(o); } w.onchange = () => { kreis.heim = w.value; merkeKreis(); maleplan(); }; const l = el("label", "", "Nach"); l.append(w); d.append(knopf("gross", "Heimweg zeigen", () => rechne({ art: "heim" })), l); return d; };
const buskarte = () => { const d = el("div", "heim"), b = Route.busZeiten(Date.now()); d.append(el("h3", "", "Skibus Gerlos")); for (const [x, y] of [["Gmünd → Isskogelbahn", b.hin], ["Isskogelbahn → Gmünd", b.her]]) { const z = el("div", "bus"); z.append(el("span", "", x), el("b", "", y.replace(" Uhr", ""))); d.append(z); } d.append(el("small", "", "Nächste Busse laut Fahrplan, Halt auch an der Dorfbahn.")); return d; };
const waehleEtappe = i => { etappe = i; if (route) { ordne(); routenband(); zeichne(); } };
const zeigeRoute = () => { markiere(null); waehleEtappe(null); zeigeStrecken([...naechste().flatMap(q => q.p), ...(busOrt() ? [netz.b[busOrt()]] : [])], 1.22); };
function zeigeEtappe(i) { markiere(null); waehleEtappe(i); zeigeStrecken(route.schritte[i].p, 1.38); }
function zeigeStrecken(l, luft) { let a = [1e9, 1e9, -1e9, -1e9]; for (const p of l) for (const k of p) { const [x, y] = M(k[0] / 1e5, k[1] / 1e5); a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; }
  folgen = false; seite(false); const w = a[2] - a[0], h = a[3] - a[1], q = h < w && B < H; const d = klemm(Math.max((q ? h : w) * brenn() / (B * .62), (q ? w : h) * brenn() / (H * .6)) * (luft || 1), 1800, 32000), u = luft ? d * .09 : 0, z = q ? 1.2 : 0; flieg((a[0] + a[2]) / 2 - u * Math.sin(z), (a[1] + a[3]) / 2 - u * Math.cos(z), d, z); }
// Liftschluss läuft mit der Uhr mit, ohne die Liste neu zu bauen
function maleSchluss(s) { s = s || $("schluss"); if (!s || !route) return; const l = Route.liftschluss(route, Date.now()), ernst = l && /zu|spaet|knapp/.test(l.art); s.className = "hinweis" + (ernst ? " warnung" : ""); s.hidden = !l; s.replaceChildren(...(l ? ernst ? [el("b", "", l.text.split(": ")[0]), l.text.slice(l.text.indexOf(": ") + 2)] : [l.text] : [])); const los = [Route.losSatz(route, Date.now()), Route.busSatz(route, Date.now())].filter(Boolean).join(" "); if (los) { s.hidden = false; s.append(" " + los); } }
setInterval(maleSchluss, 10000, null);
// Liftzeiten: was der Fahrplan sagt, nicht was wirklich fährt
function malezeiten(p) {
  const t = [], h = el("p", "hinweis"), jetzt = Date.now(); h.append(el("b", "", "Das ist der Fahrplan. Ob ein Lift gerade fährt, weiß die App nicht."), " Bei Wind oder Schnee kann sich alles ändern. Es gilt die Tafel am Lift. Tippe auf eine Bahn, dann siehst du sie auf der Karte."); t.push(h); let g = "", l = null;
  for (const q of Route.LIFTZEITEN) { if (q.g !== g) { g = q.g; l = el("div", "tafel"); t.push(el("h2", "", g), l); } const s = Route.liftzeit(q, jetzt), z = knopf("", "", () => zeigeLift(q)), x = el("div", "", q.n); z.setAttribute("aria-label", q.n + ", " + s.text + ", auf der Karte zeigen"); x.append(el("small", "", s.text)); z.append(seilbild(), x, el("span", "stand " + s.stand, s.kurz)); l.append(z); }
  t.push(el("h2", "", "Alle anderen Lifte"), el("p", "hinweis", "Für die Lifte oben am Berg stehen auf der Seite keine eigenen Zeiten. Der Routenplaner rechnet dort mit der letzten Fahrt um 16:00 Uhr."), el("p", "hinweis", "Quelle: zillertalarena.com, Winter 2026/27, Stand 26.12.2026.")); p.replaceChildren(...t);
}
setInterval(() => { if (auf && planung && plan.zeiten) malezeiten($("plan")); }, 30000);
// ---------- Fragen, Freunde, Bestenliste ----------
const Frage = (() => {
const komma = (z, n) => z.toFixed(n).replace(".", ","), uhr = t => { const d = new Date(t); return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0") + " Uhr"; };
const dauer = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? m + " Minuten" : Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : ""); };
const pisten = f => { const n = (f.pisten || []).filter(p => p.nr).map(p => p.nr); return n.length ? (n.length > 1 ? "Pisten " : "Piste ") + n.join(", ") : "abseits der Pisten"; };
const fahrt = f => pisten(f) + " um " + uhr(f.von) + ", " + komma(f.km, 1) + " km";
const LEER = "Dafür habe ich heute noch keine Werte. Bleibt die App offen?";
// u: { r, jetzt, Route, netz, route, freunde } gibt { text, tat, z, freund, claude }
function antworte(frage, u) {
  const { r, Route, jetzt } = u, t = " " + Route.gleichText(frage) + " ", hat = m => m.test(t), ab = (r.liste || []).filter(f => f.art !== "lift"), lifte = (r.liste || []).filter(f => f.art === "lift");
  const wert = (w, f) => ({ text: !r.punkte || w === null || w === undefined ? LEER : f(w) + (r.luecken ? " Die Aufzeichnung hat Lücken, der Wert ist eher zu niedrig." : "") });
  if (hat(/ (notruf|notfall|unfall|verletzt|verletzung|bergrettung|sos) /)) return { text: "Ruf jetzt selbst an: Bergrettung 140 oder Euro-Notruf 112. " + (r.ort && r.ort.gebiet ? "Zuletzt gemessen warst du hier: " + r.ort.gebiet + ", " + r.ort.text + (r.position ? " (" + r.position[1].toFixed(5) + ", " + r.position[0].toFixed(5) + ")" : "") + "." : "Deinen Ort kenne ich gerade nicht."), tat: "notruf" };
  if (hat(/ (ruf|rufe|anrufen|telefonieren|anruf) /)) { const f = (u.freunde || []).find(f => t.includes(" " + Route.gleichText(f.n).trim() + " ")); return f ? { text: f.n + " anrufen?", tat: "anruf", freund: f } : { text: "Diesen Namen finde ich nicht bei deinen Freunden. Dort kannst du ihn eintragen.", tat: "freunde" }; }
  const zeit = Route.LIFTZEITEN.filter(l => { const w = Route.gleichText(l.n).split(" ").filter(x => x.length > 4 && !/^(sektion|dorfbahn|gerlos|seilbahnen|konigsleiten)$/.test(x)); return w.some(x => t.includes(x)) || /^Dorfbahn/.test(l.n) && hat(/ dorfbahn /) && (t.includes(l.n.endsWith("Gerlos") ? "gerlos" : "konigsleiten") || !hat(/gerlos|konigsleiten/)); });
  const offen = hat(/ (offen|geoffnet|gesperrt|zu|geschlossen|offnet|offnungszeit\w*|schliesst|schlie t|macht|fahrt|fahren|betrieb|liftzeiten|letzte\w* (lift|bergfahrt|gondel|bahn)|wann) /);
  if (zeit.length && offen && !hat(/ (route|bring|komme|weg) /)) return { text: zeit.map(l => l.n + ": " + Route.liftzeit(l, jetzt).text + ".").join("\n") + "\nDas ist der Fahrplan. Ob die Bahn gerade fährt, weiß ich nicht.", tat: "zeiten" };
  if (hat(/ (liftzeiten|offnungszeiten|letzte\w* (lift|bergfahrt|gondel|bahn)) /)) return { text: "Die Zeiten sind je Bahn verschieden. Hier siehst du alle.", tat: "zeiten" };
  if (hat(/ (offen|geoffnet|gesperrt|geschlossen|lawine\w*|lawinen\w+|sicher|gefahrlich|vereist|eisig) /)) return { text: "Das weiß ich nicht. Richte dich nach den Schildern und Sperren vor Ort und frag im Zweifel die Pistenrettung oder das Liftpersonal." };
  if (hat(/ (wie geht s weiter|wie weiter|nachste\w* (schritt|piste|lift)|wohin jetzt|wo muss ich) /)) return { text: u.route ? Route.naechsterSatz(u.route) + "." : "Gerade läuft keine Route.", tat: u.route ? "karte" : "planen" };
  if (hat(/ (wo bin ich|mein standort|welche\w* piste (bin|ist|fahre)|auf welcher piste) /)) { const alt = r.zeit ? (jetzt - r.zeit) / 1000 : r.alter; return { text: !r.ort ? "Deinen Ort kenne ich gerade nicht." : (alt > 120 ? "Stand von " + uhr(r.zeit || jetzt - alt * 1000) + ": " : "") + (r.ort.gebiet ? r.ort.gebiet + ", " + r.ort.text : "Du bist außerhalb der Skigebiete") + (r.hoehe !== null && r.hoehe !== undefined ? ", " + r.hoehe + " m hoch" : "") + ".", tat: "ich" }; }
  if (hat(/ (hohenmeter|bergab|runter gefahren) /)) return wert(r.hoehenmeter, w => "Heute " + w + " Höhenmeter bergab.");
  if (hat(/ (wie hoch|hohe) /)) return { text: !r.punkte || r.hoehe === null ? LEER : (r.alter > 120 && !(r.zeit && jetzt - r.zeit < 120000) ? "Zuletzt gemessen: " : "") + r.hoehe + " m über dem Meer." };
  if (hat(/ (langste\w*) /)) { const f = ab.slice().sort((a, b) => b.km - a.km)[0]; return { text: f ? "Deine längste Abfahrt: " + fahrt(f) + "." : LEER }; }
  if (hat(/ (letzte\w* (abfahrt|fahrt|piste)|zuletzt) /)) { const f = ab[ab.length - 1]; return { text: f ? "Deine letzte Abfahrt: " + fahrt(f) + ", " + f.hm + " m bergab." : LEER }; }
  if (hat(/ (durchschnitt\w*|schnitt|durchschnittstempo|im schnitt) /)) return wert(r.schnitt, w => "Dein Schnitt beim Fahren: " + w + " km/h.");
  if (hat(/ (hochsttempo|hochstgeschwindigkeit|maximal\w*|max|topspeed|top speed|am schnellsten|schnellste\w*|wie schnell (war|bin ich (heute |maximal )?gefahren)) /)) { const f = ab.find(f => f.max === r.max); return wert(r.max, w => "Höchsttempo heute: " + w + " km/h" + (f ? ", auf " + pisten(f) + " um " + uhr(f.von) : "") + "."); }
  if (hat(/ (wie schnell bin ich|wie schnell fahre ich|tempo|geschwindigkeit) /)) { const alt = r.zeit ? (jetzt - r.zeit) / 1000 : r.alter; return { text: !r.punkte || r.tempo === null || alt > 120 ? "Dein aktuelles Tempo kenne ich gerade nicht, der letzte Wert fehlt oder ist älter als 2 Minuten." : "Gerade " + r.tempo + " km/h." }; }
  if (hat(/ (kilometer|km|wie weit|strecke) /) && !hat(/ (nach|bis|zur|zum) /)) return wert(r.km, w => "Heute " + komma(w, 1) + " km auf Pisten.");
  if (hat(/ (wie viele|wieviele|anzahl|wie oft) /) && hat(/ (lift\w*|gondel\w*|bahn\w*) /)) return wert(r.lifte, w => w === 1 ? "Heute eine Liftfahrt." : "Heute " + w + " Liftfahrten.");
  if (hat(/ (abfahrten|wie oft|wie viele fahrten) /)) return wert(r.abfahrten, w => w === 1 ? "Heute eine Abfahrt." : "Heute " + w + " Abfahrten.");
  if (hat(/ (wie lange|seit wann) /) && hat(/ (ich|unterwegs|heute|gefahren) /) && !hat(/ (nach|bis|zur|zum) /)) { const a = (r.liste || [])[0], z = (r.liste || [])[(r.liste || []).length - 1]; return { text: a ? "Von der ersten bis zur letzten Fahrt: " + uhr(a.von) + " bis " + uhr(z.bis) + ", also " + dauer(z.bis - a.von) + "." : LEER }; }
  if (hat(/ (mein tag|zusammenfassung|wie war|bilanz|heute gefahren|alles von heute) /)) return wert(r.km, () => "Heute: " + r.abfahrten + (r.abfahrten === 1 ? " Abfahrt, " : " Abfahrten, ") + komma(r.km, 1) + " km Piste, " + r.hoehenmeter + " Höhenmeter bergab, Schnitt " + (r.schnitt === null ? "unbekannt" : r.schnitt + " km/h") + ".");
  if (hat(/ (bestenliste|rangliste|wer fuhrt|wer hat (die )?meisten|freunde) /)) return { text: "Das steht in der Bestenliste.", tat: "liga" };
  // Ein Ziel oder eine Runde: nur wenn der Satz danach klingt, sonst rät die App
  const kurz = t.trim().split(" ").length <= 3, frei = hat(/ (warum|wieso|was ist|wer|wetter|schnee|essen|preis|kostet|skipass|tipp|technik|besser) /);
  if (hat(/ (skibus|skibusse|bus|busse|bushaltestelle) /)) { const b = Route.busZeiten(u.jetzt); return { text: "Skibus Gerlos nach Fahrplan. Von Gmünd zur Dorfbahn und Isskogelbahn: " + b.hin + ". Von der Isskogelbahn nach Gmünd: " + b.her + ". Prüfe die Zeit an der Haltestelle." }; }
  const schafft = hat(/ (schaffe?|schaffen|schaff|reicht|rechtzeitig|komme ich noch|kommen wir noch) /); if (schafft || hat(/ (heim|heimweg|nachhause|nach hause|zum hotel|ins hotel) /)) { const z = Route.verstehe(t.replace(/ (schaffe?|schaffen|schaff|reicht|rechtzeitig|komme|kommen|kommt|ich|wir|man|es|das|die|zeit|noch|jetzt|heute|wie|am|besten|muss|wann|spatestens|los) (?=\S)/g, " ").replace(/ (schaffe?|schaffen|schaff|reicht|rechtzeitig|komme|kommen|ich|wir|man|es|das|die|zeit|noch|jetzt|heute|wie|muss|wann|los) (?=\S)/g, " "), u.netz); if (z.n || z.art === "heim") if (z.art !== "unbekannt") return { text: "", tat: "route", z, schafft }; }
  if (!frei && (kurz || hat(/ (route|runde|bring|fuhr|fuhre|weg|wie komme|will|mochte|nach|zur|zum|tour|funpark|snowpark|fun park|fun run|skimovie|speedcheck|speed check|photopoint|fotopunkt|slalom|riesentorlauf|kombination|beenden) /))) { const z = Route.verstehe(frage, u.netz); if (z.art === "ende") return { text: u.route ? "Die Route ist beendet." : "Gerade läuft keine Route.", tat: "ende" }; if (z.art !== "unbekannt") return { text: "", tat: "route", z }; }
  return { text: "Das kann ich nicht aus deinen Daten beantworten. Claude kann dir weiterhelfen.", claude: true };
}
// Frage samt Tageswerten für die Claude-App. Namen und Nummern von Freunden gehen nie mit.
function fuerClaude(frage, r) {
  const w = r.punkte ? "Meine gemessenen Werte von heute (Stand " + uhr(r.zeit || Date.now() - (r.alter || 0) * 1000) + "): " + r.abfahrten + " Abfahrten, " + komma(r.km || 0, 1) + " km Piste, " + r.hoehenmeter + " Höhenmeter bergab, Höchsttempo " + (r.max === null ? "unbekannt" : r.max + " km/h") + ", Schnitt " + (r.schnitt === null ? "unbekannt" : r.schnitt + " km/h") + (r.ort && r.ort.gebiet ? ". Ort: " + r.ort.gebiet + ", " + r.ort.text : "") + "." : "Von heute habe ich noch keine Messwerte.";
  return "Ich bin beim Skifahren in der Zillertal Arena. " + w + " Nutze nur diese Zahlen und erfinde keine. Sag nicht, dass eine Piste oder ein Lift offen oder sicher ist. Antworte kurz auf Deutsch.\n\nMeine Frage: " + frage.trim();
}
return { antworte, fuerClaude };
})();
const Liga = (() => {
const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)?\.(firebasedatabase\.app|firebaseio\.com)$/, WERTE = [["km", "Kilometer"], ["ab", "Abfahrten"], ["hm", "Höhenmeter"]];
const schluessel = (n, zufall) => { const a = "abcdefghijkmnpqrstuvwxyz23456789", b = zufall || crypto.getRandomValues(new Uint8Array(n)); let s = ""; for (let i = 0; i < n; i++) s += a[b[i] & 31]; return s; };
// Eingabe: Adresse der Datenbank gründet eine Gruppe, ein Einladungscode tritt bei
function lies(text) {
  const t = text.trim().replace(/^https:\/\/[^\s#]*#(?=ski:)/, ""), c = /^ski:([a-z0-9.-]+)\/([a-z0-9]{24})$/i.exec(t); if (c && HOST.test(c[1].toLowerCase())) return { host: c[1].toLowerCase(), gruppe: c[2].toLowerCase() };
  const h = t.toLowerCase().replace(/^https:\/\//, "").replace(/\/.*$/, ""); return HOST.test(h) ? { host: h, gruppe: "" } : null;
}
const code = l => "ski:" + l.host + "/" + l.gruppe, tagName = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const adresse = (l, rest) => "https://" + l.host + "/gruppen/" + l.gruppe + (rest || "") + ".json";
const rund = z => typeof z === "number" && isFinite(z) && z >= 0 ? z : 0;
const tageswert = r => ({ km: Math.round(rund(r.km) * 10) / 10, ab: rund(r.abfahrten), hm: Math.round(rund(r.hoehenmeter)), max: rund(r.max), schnitt: rund(r.schnitt) });
// Tempo steht nur dabei. Gereiht wird nach km, Abfahrten oder Höhenmetern, damit niemand zum Rasen verleitet wird.
function rangliste(daten, ich, nach, tag) {
  const l = []; for (const [id, p] of Object.entries(daten || {})) { if (!p || typeof p !== "object") continue; const tage = p.tage && typeof p.tage === "object" ? p.tage : {}, w = tag ? (tage[tag] ? [tage[tag]] : []) : Object.values(tage).filter(q => q && typeof q === "object"), s = k => w.reduce((a, q) => a + rund(q[k]), 0), km = s("km");
    l.push({ id, ich: id === ich, n: String(p.n || "Ohne Namen").slice(0, 20), leer: !w.length, km, ab: s("ab"), hm: s("hm"), max: w.reduce((a, q) => Math.max(a, rund(q.max)), 0), schnitt: km ? Math.round(w.reduce((a, q) => a + rund(q.schnitt) * rund(q.km), 0) / km) : 0 }); }
  l.sort((a, b) => a.leer - b.leer || b[nach] - a[nach] || a.n.localeCompare(b.n, "de")); let platz = 0; l.forEach((q, i) => { q.platz = q.leer ? null : i && !l[i - 1].leer && l[i - 1][nach] === q[nach] ? platz : (platz = i + 1); }); return l;
}
const nummer = t => { const s = t.replace(/[^\d+]/g, ""); return /^(\+|00)?\d{5,15}$/.test(s) ? s : ""; };
const REGELN = { rules: { gruppen: { $g: { ".read": "$g.length === 24", $p: { ".write": "$g.length === 24 && $p.length === 16", n: { ".validate": "newData.isString() && newData.val().length <= 20" }, tage: { $t: { ".validate": "$t.length === 10 && newData.hasChildren(['km','ab','hm'])", $w: { ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() < 100000" } } }, live: { ".validate": "newData.hasChildren(['bis'])", bis: { ".validate": "newData.isNumber()" }, k: { ".validate": "newData.isString() && newData.val().length === 32" }, x: { ".validate": "newData.isNumber() && newData.val() >= -180 && newData.val() <= 180" }, y: { ".validate": "newData.isNumber() && newData.val() >= -90 && newData.val() <= 90" }, t: { ".validate": "newData.isNumber()" }, $y: { ".validate": false } }, $x: { ".validate": false } } } }, wege: { $k: { ".read": "$k.length === 32", ".write": "$k.length === 32 && !newData.exists()", $b: { ".write": "$k.length === 32 && (!data.exists() || !newData.exists())" } } } } };
// Live-Standort: jeder teilt nur sich selbst, höchstens bis 18 Uhr. Wer nach 17 Uhr einschaltet, teilt eine Stunde.
const liveBis = jetzt => { const d = new Date(jetzt); d.setHours(18, 0, 0, 0); return Math.max(d.getTime(), new Date(jetzt).getHours() >= 17 ? jetzt + 36e5 : 0); };
const ortOk = (x, y, t, jetzt) => typeof x === "number" && typeof y === "number" && Math.abs(x) <= 180 && Math.abs(y) <= 90 && t > jetzt - 864e5 && t < jetzt + 6e4;
const livePersonen = (daten, ich, jetzt) => Object.entries(daten || {}).filter(([id, p]) => id !== ich && p && p.live && p.live.bis > jetzt && p.live.bis < jetzt + 864e5).map(([id, p]) => ({ id, n: String(p.n || "Ohne Namen").slice(0, 20), k: /^[a-z0-9]{32}$/.test(p.live.k || "") ? p.live.k : "", p: ortOk(p.live.x, p.live.y, p.live.t, jetzt) ? { x: p.live.x, y: p.live.y, t: p.live.t } : null })).sort((a, b) => a.n.localeCompare(b.n, "de"));
// Neuester brauchbarer Punkt aus den letzten Paketen von Overland
function letzterOrt(pakete, jetzt) {
  let b = null; for (const q of Object.values(pakete || {})) { const l = q && q.locations; for (const f of Array.isArray(l) ? l : Object.values(l || {})) { const c = f && f.geometry && f.geometry.coordinates, e = f && f.properties, t = e && Date.parse(e.timestamp); if (!c || !ortOk(c[0], c[1], t, jetzt) || e.horizontal_accuracy < 0 || e.horizontal_accuracy > 100) continue; if (!b || t > b.t) b = { x: c[0], y: c[1], t }; } } return b;
}
const alterText = ms => { const m = Math.floor(Math.max(0, ms) / 6e4); return m < 1 ? "gerade eben" : m < 60 ? "vor " + m + " min" : "vor " + Math.floor(m / 60) + " h"; };
return { liveBis, livePersonen, letzterOrt, alterText, WERTE, schluessel, lies, code, tagName, adresse, tageswert, rangliste, nummer, REGELN };
})();
// Die Hülle holt sich alle Bruchteile einer Sekunde ab, was nur sie kann: speichern, anrufen, Claude öffnen, kopieren
const auftraege = [], wunsch = () => auftraege.length ? JSON.stringify(auftraege.splice(0)) : null;
const FMERK = "ski-freunde", kreis = (() => { let s = D.f; if (!s) try { s = JSON.parse(localStorage.getItem(FMERK)); } catch (e) {} s = s || {}; return { name: s.name || "", freunde: Array.isArray(s.freunde) ? s.freunde : [], tempo: s.tempo || 0, liga: s.liga || null, zaehl: s.zaehl || {}, heim: s.heim || Route.HEIM[0], live: s.live || null, weg: s.weg || null, nach: s.nach || {}, fertig: s.fertig || {} }; })();
const merkeKreis = () => { if (!D.vorschau) return auftraege.push({ merke: kreis }); try { localStorage.setItem(FMERK, JSON.stringify(kreis)); } catch (e) {} };
const verweis = (k, x, url) => { const a = el("a", k, x); a.href = url; if (/^https/.test(url)) { a.target = "_blank"; a.rel = "noopener"; } a.onclick = e => { if (gezogen) return e.preventDefault();  }; return a; };
const kopiere = (x, b) => { const alt = b.textContent, gut = () => { b.textContent = "Kopiert"; setTimeout(() => { b.textContent = alt; }, 2000); }; navigator.clipboard.writeText(x).then(gut, () => { b.textContent = "Kopieren ging nicht"; }); };
const feld = (id, name, platz, wert, art) => { const l = el("label", "", name), i = el("input"); l.htmlFor = i.id = id; i.placeholder = platz; i.value = wert || ""; i.autocomplete = "off"; if (art) i.type = art; return [l, i]; };
const zurKarte = f => { seite(false); if (f) f(); };
function frage(text) {
  text = text.trim(); if (!text) return; const a = Frage.antworte(text, { r, jetzt: Date.now(), Route, netz, route, freunde: kreis.freunde }), d = el("div", "rede"), k = el("div", "reihe"); let x = a.text;
  if (a.tat === "ende") { if (route) setzeRoute(null); }
  if (a.tat === "route") {
    const z = a.z, alt = [plan.ab, plan.stufe, plan.min, plan.gebiete]; plan.ab = z.ab || ""; plan.selbst = !!z.ab; if (z.art === "runde") { plan.stufe = z.stufe; plan.min = z.minuten; plan.gebiete = z.gebiete.length ? z.gebiete : null; plan.viaR = plan.endeR = null; } plan.via = null;
    if (!plan.ab && !(z.art === "heim" ? hier() : hierStart().length)) { x = "Ich kenne deinen Standort gerade nicht. Sag dazu, wo du startest, zum Beispiel „ab Gerlos“."; } else { rechne(z.art === "runde" ? null : z);
      if (plan.fehler) { x = plan.fehler; plan.fehler = ""; } else if (plan.frage) { x = "Ohne schwarze Piste geht es nicht. Im Planer kannst du entscheiden."; k.append(knopf("stark", "Zum Planer", () => { zeigePlan(true); seite(true); })); } else { x = ((a.schafft ? Route.schafftSatz(route, Date.now()) + " " : "") + Route.routenSatz(route, Date.now())).replace(/ Die Aktionstaste[^.]*\./, " Den ganzen Weg siehst du auf der Karte."); k.append(knopf("stark", "Auf der Karte zeigen", () => zurKarte(zeigeRoute))); } }
    if (plan.fehler || !route) [plan.ab, plan.stufe, plan.min, plan.gebiete] = alt;
  }
  if (a.tat === "karte") k.append(knopf("stark", "Auf der Karte zeigen", () => zurKarte(zeigeRoute))); if (a.tat === "planen") k.append(knopf("stark", "Route planen", () => { zeigePlan(true); seite(true); }));
  if (a.tat === "zeiten") k.append(knopf("", "Alle Liftzeiten", () => { zeigePlan(true, true); seite(true); })); if (a.tat === "liga") k.append(knopf("", "Zur Bestenliste", () => zeigeReiter("liga"))); if (a.tat === "freunde") k.append(knopf("", "Zu den Freunden", () => zeigeReiter("freunde"))); if (a.tat === "ich" && hier()) k.append(knopf("", "Auf der Karte zeigen", () => zurKarte(() => $("ich").onclick())));
  if (a.tat === "notruf") k.append(verweis("stark", "140 anrufen", "tel:140"), verweis("stark", "112 anrufen", "tel:112")); if (a.tat === "anruf") k.append(verweis("stark", a.freund.n + " anrufen", "tel:" + a.freund.t));
  if (a.claude) { const c = Frage.fuerClaude(text, r), b = knopf("", "Frage kopieren", () => kopiere(c, b)); k.append(verweis("stark", "Claude fragen", "https://claude.ai/new?q=" + encodeURIComponent(c)), b); }
  d.append(el("p", "ich", text), el("p", "app", x)); if (a.claude) d.append(el("p", "hinweis", "Öffnet Claude. Deine Tageswerte und dein letzter Ort gehen mit der Frage mit.")); if (k.childNodes.length) d.append(k);
  const v = $("verlauf"); if (v) v.prepend(d); $("plan").scrollTop = 0;
}
let fragTeile = null; // bleibt erhalten, wenn man zwischendurch woanders hinschaut
function malefrag(p) {
  if ($("fragfeld")) return; if (fragTeile) return p.replaceChildren(...fragTeile); const f = el("form", "eingabe"), i = el("input"), b = el("button"), v = el("div"), w = el("div", "reihe"); i.id = "fragfeld"; i.placeholder = "Frag etwas …"; i.autocomplete = "off"; i.enterKeyHint = "send"; i.setAttribute("aria-label", "Deine Frage"); b.setAttribute("aria-label", "Fragen"); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20V5M5.500 11.500 12 5l6.500 6.500"/></svg>'; v.id = "verlauf"; v.setAttribute("aria-live", "polite"); f.append(i, b);
  f.onsubmit = e => { e.preventDefault(); frage(i.value); i.value = ""; i.blur(); }; w.style.margin = "0 0 16px"; for (const q of ["Wie war mein Tag?", "Bis wann fährt die Rosenalmbahn?", "Leichte Runde, eine Stunde", "Meine längste Abfahrt?"]) w.append(knopf("", q, () => frage(q)));
  fragTeile = [f, v, w, el("p", "hinweis", "Fragen zu deinem Tag, zu Liftzeiten und Routen beantwortet die App selbst, auch ohne Netz. Für alles andere bietet sie dir Claude an.")]; p.replaceChildren(...fragTeile);
}
// ---------- Start, Pause, Stopp ----------
const Zaehl = (() => {
// stand: { "2026-12-28": { s: "l" | "p" | "s", i: [[von, bis | null], …] } }, l = läuft, p = Pause, s = beendet
const heute = (stand, tag) => (stand && stand[tag] && Array.isArray(stand[tag].i) && stand[tag].i.length ? stand[tag] : null);
function druecke(stand, tag, was, jetzt, ab) {
  const n = { ...stand }, a = heute(stand, tag), i = a ? a.i.map(z => [...z]) : [], l = i[i.length - 1];
  if (was === "start") { if (!l || l[1] !== null) i.push([ab || jetzt, null]); } else if (l && l[1] === null) l[1] = jetzt;
  if (i.length) n[tag] = { ...(a && a.v || !a && ab ? { v: 1 } : {}), s: was === "start" ? "l" : was === "pause" ? "p" : "s", i }; for (const t of Object.keys(n).filter(t => /^\d/.test(t)).sort().slice(0, -14)) delete n[t]; return n;
}
const dauer = (a, jetzt) => a ? a.i.reduce((s, [v, b]) => s + Math.max(0, (b === null ? jetzt : b) - v), 0) : 0;
// Pause hält nur die Uhr an. Wer fährt, macht keine Pause: Fahrten zählen vom ersten Start bis zum Stopp, auch wenn „Weiter“ fehlt.
function anwenden(r, stand, tag) {
  const a = heute(stand, tag); if (!a || !r || !r.fahrten) return r;
  const los = a.v ? -Infinity : a.i[0][0], ende = a.s === "s" ? a.i[a.i.length - 1][1] : Infinity, drin = f => (f.von + f.bis) / 2 >= los && f.von < ende, l = r.fahrten.filter(drin), ab = l.filter(f => f.ab), s = k => ab.reduce((x, f) => x + f[k], 0), m = ab.reduce((x, f) => Math.max(x, f.max), 0), u = r.fahrten.filter(f => f.ab).pop();
  return { ...r, abfahrten: ab.length, lifte: l.length - ab.length, km: s("m") / 1000, hoehenmeter: Math.round(s("fall")), luecken: s("luecken"), max: m ? Math.round(m * 3.6) : null, schnitt: s("sek") ? Math.round(s("m") / s("sek") * 3.6) : null, letzte: u && drin(u) ? r.letzte : null, ...(r.liste ? { liste: r.liste.filter(drin) } : {}) };
}
// Pause vergessen? Gibt die Zeit zurück, seit der wieder gefahren wird, sonst null
function gehtWeiter(r, stand, tag, jetzt) {
  const a = heute(stand, tag); if (!a || a.s !== "p" || !r) return null; const seit = a.i[a.i.length - 1][1], f = (r.fahrten || []).find(f => f.von >= seit && f.bis - f.von > 60000);
  if (f) return f.von; return jetzt - seit > 120000 && !r.veraltet && r.tempo >= 12 && !(r.ort && /^im Lift/.test(r.ort.text)) ? jetzt : null;
}
// Fahrten vor dem ersten Start, die nicht zählen. „mitVorher“ nimmt sie alle dazu, auch wenn Overland sie erst später schickt.
function vorher(r, stand, tag) { const a = heute(stand, tag); if (!a || a.v || !r || !r.fahrten) return null; const l = r.fahrten.filter(f => (f.von + f.bis) / 2 < a.i[0][0]), ab = l.filter(f => f.ab).length; return l.length ? { ab, lifte: l.length - ab } : null; }
const mitVorher = (stand, tag) => heute(stand, tag) ? { ...stand, [tag]: { ...stand[tag], v: 1 } } : stand;
// Von Hand nachgetragene Abfahrten: nur Kilometer und Höhenmeter aus dem Pistenplan, nie ein Tempo. Liegen getrennt unter „+Tag“.
const NACH = "+", eigene = (stand, tag) => (stand && Array.isArray(stand[NACH + tag]) ? stand[NACH + tag] : []);
function trageNach(stand, tag, f) { const n = { ...stand, [NACH + tag]: [...eigene(stand, tag), f].slice(0, 20) }; for (const t of Object.keys(n).filter(t => t[0] === NACH).sort().slice(0, -14)) delete n[t]; return n; }
function nimmWeg(stand, tag, i) { const l = eigene(stand, tag).filter((f, j) => j !== i), n = { ...stand, [NACH + tag]: l }; if (!l.length) delete n[NACH + tag]; return n; }
function mitEigenen(r, stand, tag) { const l = eigene(stand, tag); if (!l.length || !r) return r; const s = k => l.reduce((x, f) => x + f[k], 0); return { ...r, abfahrten: (r.abfahrten || 0) + l.length, km: (r.km || 0) + s("km"), hoehenmeter: (r.hoehenmeter || 0) + s("hm"), eigene: l }; }
// Gelöschte Fahrten liegen als Zeitspannen unter „-Tag“. Die GPS-Punkte bleiben, darum lassen sie sich zurückholen.
const WEG = "-", geloescht = (stand, tag) => (stand && Array.isArray(stand[WEG + tag]) ? stand[WEG + tag] : []);
function loesche(stand, tag, f) { const n = { ...stand, [WEG + tag]: [...geloescht(stand, tag), [f.von, f.bis]].slice(-60) }; for (const t of Object.keys(n).filter(t => t[0] === WEG).sort().slice(0, -14)) delete n[t]; return n; }
function holeZurueck(stand, tag) { const n = { ...stand }; delete n[WEG + tag]; return n; }
function ohneGeloeschte(r, stand, tag) {
  const w = geloescht(stand, tag); if (!w.length || !r || !r.fahrten) return r;
  const da = f => { const m = (f.von + f.bis) / 2; return !w.some(([v, b]) => m >= v && m <= b); }, l = r.fahrten.filter(da), ab = l.filter(f => f.ab), s = k => ab.reduce((x, f) => x + f[k], 0), m = ab.reduce((x, f) => Math.max(x, f.max), 0), u = r.fahrten.filter(f => f.ab).pop();
  return { ...r, fahrten: l, abfahrten: ab.length, lifte: l.length - ab.length, km: s("m") / 1000, hoehenmeter: Math.round(s("fall")), luecken: s("luecken"), max: m ? Math.round(m * 3.6) : null, schnitt: s("sek") ? Math.round(s("m") / s("sek") * 3.6) : null, letzte: u && da(u) ? r.letzte : null, ...(r.liste ? { liste: r.liste.filter(da) } : {}) };
}
return { geloescht, loesche, holeZurueck, heute, druecke, dauer, gehtWeiter, vorher: (r, stand, tag) => vorher(ohneGeloeschte(r, stand, tag), stand, tag), mitVorher, eigene, trageNach, nimmWeg, anwenden: (r, stand, tag) => mitEigenen(anwenden(ohneGeloeschte(r, stand, tag), stand, tag), stand, tag) };
})();
let rAlle = r, steuerBild = ""; merkeTempo();
const gezaehlt = () => Zaehl.anwenden(rAlle, kreis.zaehl, Liga.tagName(Date.now()));
r = gezaehlt();
const steuerText = () => D.steuerText ? D.steuerText() : rAlle.ohne ? "Dafür brauchst du die App Overland." : rAlle.punkte && Date.now() - (rAlle.zeit || 0) < 15 * 60000 ? "Läuft auch gesperrt, solange Overland an ist." : "Von Overland kommt gerade nichts. Schau dort, ob „Tracking Enabled“ an ist.";
function druecke(was, ab) { if (was === "stopp") weiterVonSelbst(); kreis.zaehl = Zaehl.druecke(kreis.zaehl, Liga.tagName(Date.now()), was, Date.now(), ab); merkeKreis(); r = gezaehlt(); steuerBild = ""; kopf(); werte(); steuer(); if (was === "stopp") ligaAbgleich(true); }
function weiterVonSelbst() { const ab = Zaehl.gehtWeiter(rAlle, kreis.zaehl, Liga.tagName(Date.now()), Date.now()); if (ab !== null) { kreis.zaehl = Zaehl.druecke(kreis.zaehl, Liga.tagName(Date.now()), "start", Date.now(), ab); merkeKreis(); steuerBild = ""; } }
let nachAuf = false, nachVon = "Stuanmandlbahn", nachBis = "Dorfbahn Gerlos II", nachBild = "";
function nachtragen(z) { kreis.zaehl = z; merkeKreis(); nachAuf = false; nachBild = ""; r = gezaehlt(); kopf(); werte(); steuer(); ligaAbgleich(true); }
function nachtrag() {
  const tag = Liga.tagName(Date.now()), weg = Zaehl.geloescht(kreis.zaehl, tag), v = Zaehl.vorher(rAlle, kreis.zaehl, tag), bild = [tag, nachAuf, nachVon, nachBis, v && v.ab, v && v.lifte, loeschAuf, (r.liste || []).length, weg.length].join("|"); if (bild === nachBild) return; nachBild = bild; const o = [];
  if (v) o.push(el("p", "", "Vor dem Start erkannt: " + [v.ab && v.ab + (v.ab === 1 ? " Abfahrt" : " Abfahrten"), v.lifte && v.lifte + (v.lifte === 1 ? " Liftfahrt" : " Liftfahrten")].filter(Boolean).join(", ") + "."), knopf("gross", "Mitzählen", () => nachtragen(Zaehl.mitVorher(kreis.zaehl, tag))));
  if (!nachAuf) o.push(knopf("gross zwei", "Abfahrt nachtragen", () => { nachAuf = true; nachtrag(); }));
  else {
    const k = el("div", "nk"), namen = Object.keys(Route.stationen(netz)).filter(n => n !== "Schlepplift").sort((a, b) => a.localeCompare(b, "de")), wahl = (t, w, f) => { const l = el("label", "", t), s = el("select"); for (const n of namen) { const q = el("option", "", n); q.value = n; q.selected = n === w; s.append(q); } s.onchange = () => { f(s.value); nachtrag(); }; l.append(s); return l; };
    k.append(wahl("Von oben an", nachVon, n => nachVon = n), wahl("Bis unten an", nachBis, n => nachBis = n)); const l = Route.abfahrten(netz, nachVon, nachBis);
    k.append(el("p", "", l.length ? "Tippe auf deinen Weg. Die Kilometer kommen aus dem Pistenplan, ein Tempo gibt es dabei nicht." : "Von dort führt keine Piste direkt dorthin."));
    for (const f of l) { const b = knopf("wahl", "", () => nachtragen(Zaehl.trageNach(kreis.zaehl, tag, { km: Math.round(f.km * 10) / 10, hm: f.hm, pisten: f.pisten }))); b.replaceChildren(); for (const q of f.pisten) { const s = el("i", "", q.nr); s.style.background = pistenfarbe(q.farbe); b.append(s); } b.append(el("b", "", komma(f.km, 1) + " km")); k.append(b); }
    k.append(knopf("gross zwei", "Abbrechen", () => { nachAuf = false; nachtrag(); })); o.push(k);
  }
  if (loeschAuf || (r.liste || []).length) o.push(knopf("gross zwei", loeschAuf ? "Fertig" : "Fahrt löschen", () => { loeschAuf = !loeschAuf; werte(); nachtrag(); if (loeschAuf) $("liste").scrollIntoView({ block: "center" }); }));
  if (weg.length) o.push(knopf("gross zwei", weg.length === 1 ? "Gelöschte Fahrt zurückholen" : weg.length + " gelöschte Fahrten zurückholen", () => nachtragen(Zaehl.holeZurueck(kreis.zaehl, tag))));
  $("nachtrag").replaceChildren(...o);
}
function steuer() {
  nachtrag();
  const a = Zaehl.heute(kreis.zaehl, Liga.tagName(Date.now())), min = Math.floor(Zaehl.dauer(a, Date.now()) / 60000), zeit = a ? Math.floor(min / 60) + ":" + String(min % 60).padStart(2, "0") + " h" : "", erste = !a && rAlle.fahrten && rAlle.fahrten[0], s = a ? a.s : "";
  const [n, u, t] = s === "l" ? ["Zählt mit", steuerText(), [["Pause", "h", "pause"], ["Stopp", "r", "stopp"]]] : s === "p" ? ["Pause", "Fährst du wieder los, zählt die App von selbst weiter.", [["Weiter", "", "start"], ["Stopp", "r", "stopp"]]] : s === "s" ? ["Beendet", kreis.liga ? "Deine Werte kommen in die Bestenliste." : "Dein Tag ist fertig.", [["Wieder starten", "h", "start"]]] : erste ? ["Start vergessen?", "Du fährst seit " + uhrzeit(erste.von) + " Uhr. Mitzählen?", [["Ja, mitzählen", "", "start", erste.von], ["Nein, ab jetzt", "h", "start"]]] : ["Bereit", "Tippe auf Start, bevor du losfährst.", [["Start", "", "start"]]];
  const bild = [n, u, zeit].join("|"); if (bild === steuerBild) return; steuerBild = bild; const z = el("div", "z"), k = el("div", "t"); z.append(el("i"), el("b", "", n), el("span", "", zeit)); for (const [x, c, was, ab] of t) k.append(knopf(c, x, () => druecke(was, ab))); $("steuer").className = s; $("steuer").replaceChildren(z, el("p", "", u), k);
  $("stand").className = "glas " + s; $("stand").lastChild.textContent = s || erste ? n : "Start"; if (bereit) masse();
}
if (!D.vorschau) { const w = setInterval(() => { if (!bereit || document.hidden) return; clearInterval(w); setTimeout(() => { $("osm").style.transition = "opacity .5s"; $("osm").style.opacity = 0; setTimeout(() => { $("osm").style.display = "none"; masse(); zeichne(); }, 520); }, 6000); }, 300); }
$("stand").onclick = () => zeigeReiter("heute"); setInterval(() => { if (!document.hidden) steuer(); }, 5000);
let ligaStand = null, ligaFehler = "", ligaNach = "km", ligaHeute = true, ligaZuletzt = 0, freundNeu = false, ligaNeu = false;
const BEISPIEL = { a: { n: "Anna", tage: { h: { km: 21.4, ab: 11, hm: 3920, max: 61, schnitt: 34 } } }, b: { n: "Paul", tage: { h: { km: 9.7, ab: 6, hm: 1840, max: 52, schnitt: 29 } } } };
const ligaHol = async (rest, wert) => { const o = new AbortController(), z = setTimeout(() => o.abort(), 12000); try { const a = await fetch(Liga.adresse(kreis.liga, rest), wert === undefined ? { cache: "no-store", signal: o.signal } : { method: "PUT", body: JSON.stringify(wert), signal: o.signal }); if (!a.ok) throw new Error(a.status === 401 || a.status === 403 ? "regeln" : "netz"); return await a.json(); } finally { clearTimeout(z); } };
async function ligaAbgleich(sofort) { // schickt die eigenen Tageswerte und holt die der anderen
  if (!kreis.liga || D.vorschau && !D.ligaTest || !sofort && Date.now() - ligaZuletzt < 60000) return; ligaZuletzt = Date.now(); const l = kreis.liga;
  try { if (r.punkte && !D.vorschau || D.ligaTest) await ligaHol("/" + l.id + "/tage/" + Liga.tagName(Date.now()), Liga.tageswert(r)); if (l.sauber !== kreis.name) { await ligaHol("/" + l.id + "/n", kreis.name); l.sauber = kreis.name; merkeKreis(); } for (const [t, w] of Object.entries(kreis.nach || {})) if (t !== Liga.tagName(Date.now())) { await ligaHol("/" + l.id + "/tage/" + t, w); (kreis.fertig = kreis.fertig || {})[t] = w; delete kreis.nach[t]; merkeKreis(); } const s = await ligaHol(""); if (kreis.liga !== l) return; ligaStand = s; ligaFehler = ""; }
  catch (e) { ligaFehler = e.message === "regeln" ? "Die Datenbank lehnt ab. Prüfe dort die Regeln." : "Gerade keine Verbindung. Die Liste kann alt sein."; } if (planung && plan.seite === "liga" && !(document.activeElement && document.activeElement.tagName === "INPUT") && !freundNeu && !ligaNeu) maleplan();
}
setInterval(() => ligaAbgleich(), 15000); setTimeout(() => ligaAbgleich(), 4000);
// Live-Standort: Wer teilen will, schaltet es selbst ein. Overland schickt weiter, auch wenn das iPhone gesperrt ist.
const live = { orte: {}, fehler: "", zuletzt: 0, laeuft: false, frage: false }, LFARBE = ["#7a3ff2", "#0b8a6a", "#c2185b", "#0277bd", "#b25000", "#5d4037", "#00838f", "#ad1457"];
const teilt = () => !!kreis.live && !kreis.live.aus && kreis.live.bis > Date.now(), leute = () => Liga.livePersonen(ligaStand, kreis.liga && kreis.liga.id, Date.now()).map((q, i) => { const o = live.orte[q.id]; return { ...q, f: LFARBE[i % LFARBE.length], p: o && (!q.p || o.t > q.p.t) ? o : q.p }; });
const liveMale = () => { const a = $("livean"); a.hidden = !(kreis.live && kreis.live.bis > Date.now()); if (planung && plan.seite === "freunde" && !freundNeu) maleplan(); if (bereit) zeichne(); };
async function liveHol(sofort) {
  if (!kreis.liga) { if (kreis.live) { kreis.live = null; merkeKreis(); liveMale(); } return; } if (D.vorschau && !D.ligaTest || document.hidden || live.laeuft || !sofort && Date.now() - live.zuletzt < 20000) return; live.laeuft = true; live.zuletzt = Date.now(); const l = kreis.liga, weg = "/" + l.id + "/live";
  try {
    if (kreis.live && (kreis.live.aus || kreis.live.bis <= Date.now())) { const s = kreis.live; await ligaHol(weg, null); if (kreis.live === s) kreis.live = null; merkeKreis(); }
    else if (kreis.live) { const w = { bis: kreis.live.bis }, h = hier(), t = genauer ? Date.now() : r.zeit || (typeof r.alter === "number" ? Date.now() - r.alter * 1000 : 0), s = kreis.live; if (kreis.weg) w.k = kreis.weg.k; if (h && t) { w.x = Math.round(h[0] * 1e5) / 1e5; w.y = Math.round(h[1] * 1e5) / 1e5; w.t = Math.round(t); } await ligaHol(weg, w); if (kreis.live !== s || s.aus) { live.zuletzt = 0; } }
    for (const q of Liga.livePersonen(ligaStand, l.id, Date.now())) {
      const n = await ligaHol("/" + q.id + "/live"); if (ligaStand && ligaStand[q.id]) ligaStand[q.id].live = n; if (!n) { delete live.orte[q.id]; continue; }
      if (q.k) { const a = await fetch("https://" + l.host + "/wege/" + q.k + '.json?orderBy="$key"&limitToLast=2', { cache: "no-store" }); if (a.ok) { const o = Liga.letzterOrt(await a.json(), Date.now()); if (o) live.orte[q.id] = o; } } } live.fehler = "";
  } catch (e) { live.fehler = e.message === "regeln" ? "Die Datenbank lehnt ab. Der Besitzer muss dort die neuen Regeln eintragen." : kreis.live && kreis.live.aus ? "Ohne Netz bist du noch sichtbar. Das Ausschalten wird nachgeholt, sobald Netz da ist und die App offen ist." : "Gerade keine Verbindung."; }
  live.laeuft = false; liveMale();
}
setInterval(liveHol, 3000); setTimeout(liveMale, 0);
function maleLeute() { // Personen auf der Karte
  g.setTransform(Q, 0, 0, Q, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; const voll = [];
  for (const q of leute()) { if (!q.p) continue; const [x, y] = M(q.p.x, q.p.y), e = bild(x, y, HO(x, y) + 3); if (!e || e[0] < -30 || e[0] > B + 30 || e[1] < -30 || e[1] > H + 40) continue; const a = Date.now() - q.p.t, f = a > 15 * 6e4 ? "#6b7280" : q.f;
    g.shadowBlur = 4 * Q; g.shadowColor = "#0a1c3a66"; g.fillStyle = "#fff"; g.beginPath(); g.arc(e[0], e[1], 14, 0, 7); g.fill(); g.shadowBlur = 0; g.shadowColor = "#0000"; g.fillStyle = f; g.beginPath(); g.arc(e[0], e[1], 11.5, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "700 13px" + SCHRIFT; g.fillText([...q.n][0].toUpperCase(), e[0], e[1] + .5);
    const s = q.n + " · " + Liga.alterText(a); g.font = "600 12.5px" + SCHRIFT; const w = g.measureText(s).width + 16; let h = e[1] - 29; while (voll.some(v => Math.abs(v[0] - e[0]) < (v[2] + w) / 2 && Math.abs(v[1] - h) < 24)) h -= 24; voll.push([e[0], h, w]); const m = klemm(e[0], w / 2 + 6, B - w / 2 - 6); g.fillStyle = "#fffffff0"; g.beginPath(); g.roundRect(m - w / 2, h - 11, w, 22, 11); g.fill(); g.fillStyle = DUNKEL; g.fillText(s, m, h + .5); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
function livekarte() {
  const d = el("div", "heim live"), an = teilt(), kopfz = el("h3", "", "Live-Standort"); d.append(kopfz);
  if (!kreis.liga) { d.append(el("p", "hinweis", "Dafür braucht ihr eine gemeinsame Gruppe."), knopf("gross", "Zur Bestenliste", () => zeigeReiter("liga"))); return d; }
  const s = knopf("schalter", "Meinen Standort teilen", () => { if (an) { kreis.live.aus = true; live.frage = false; merkeKreis(); liveMale(); live.zuletzt = 0; liveHol(true); } else { live.frage = !live.frage; maleplan(); } }); s.setAttribute("role", "switch"); s.setAttribute("aria-checked", an); s.append(el("i")); d.append(s);
  if (an) d.append(el("p", "hinweis", "Sichtbar für alle in eurer Gruppe bis " + new Date(kreis.live.bis).toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" }) + " Uhr. " + (kreis.weg ? "Overland schickt deinen Ort auch bei gesperrtem iPhone." : "Ohne Overland nur, solange die App offen ist.")));
  else if (live.frage) d.append(el("p", "hinweis", "Alle in eurer Gruppe sehen dann bis " + new Date(Liga.liveBis(Date.now())).toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" }) + " Uhr, wo du bist. " + (kreis.weg ? "Sie bekommen dabei den Schlüssel zu deinem Overland-Weg. Damit könnten sie technisch auch deinen Weg der letzten 2 Tage lesen, auch nach dem Ausschalten. Ganz entziehen kannst du ihn unter „Heute“ mit „Verbindung trennen“." : "")), knopf("gross", "Einverstanden, teilen", () => { kreis.live = { bis: Liga.liveBis(Date.now()) }; live.frage = false; merkeKreis(); liveMale(); live.zuletzt = 0; liveHol(true); }));
  if (live.fehler) d.append(el("p", "hinweis warnung", live.fehler)); const l = el("div", "tafel"), a = leute();
  for (const q of a) { const z = knopf("", "", () => { if (q.p) zurKarte(() => { folgen = false; const [x, y] = M(q.p.x, q.p.y); flieg(x, y, 3200, az); }); }), i = el("i", "nr", [...q.n][0].toUpperCase()), x = el("div", "", q.n); i.style.background = q.f; i.style.borderRadius = "50%"; x.append(el("small", "", q.p ? "Zuletzt gesehen " + Liga.alterText(Date.now() - q.p.t) : "Noch kein Standort angekommen")); z.append(i, x); l.append(z); }
  d.append(a.length ? l : el("p", "hinweis", ligaStand ? "Gerade teilt sonst niemand seinen Standort." : "Wer gerade teilt, siehst du, sobald Netz da ist.")); return d;
}
function malefreunde(p) {
  const t = [], fort = (n, f) => { const b = knopf("fort", "", f); b.setAttribute("aria-label", n + " entfernen"); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="m4 4 16 16M20 4 4 20"/></svg>'; return b; };
  t.push(livekarte(), el("h2", "", "Anrufen")); if (kreis.freunde.length) { const l = el("div", "tafel"); for (const f of kreis.freunde) { const z = el("div"), n = el("span", "", f.n); n.append(el("small", "", f.t)); z.append(n, verweis("ruf", "Anrufen", "tel:" + f.t), fort(f.n, () => { if (f.weg) { kreis.freunde = kreis.freunde.filter(q => q !== f); merkeKreis(); maleplan(); } else { f.weg = true; maleplan(); setTimeout(() => { delete f.weg; if (planung && plan.seite === "freunde" && !freundNeu && !ligaNeu) maleplan(); }, 4000); } })); if (f.weg) { const b = z.lastChild; b.textContent = "Löschen?"; b.style.cssText = "width:auto;color:var(--rot);font-weight:600"; } l.append(z); } t.push(l); }
  if (freundNeu) { const f = el("form"), [a, n] = feld("fname", "Name", "Papa", ""), [b, m] = feld("ftel", "Telefonnummer", "+43 660 1234567", "", "tel"), w = el("p", "hinweis warnung"), k = el("button", "gross", "Speichern"); f.append(a, n, b, m, w, k, knopf("gross zwei", "Abbrechen", () => { freundNeu = false; maleplan(); })); f.lastChild.type = "button"; f.onsubmit = e => { e.preventDefault(); const nr = Liga.nummer(m.value), na = n.value.trim().slice(0, 30); if (!na || !nr) { w.textContent = !na ? "Trag einen Namen ein." : "Die Nummer stimmt so nicht."; return; } kreis.freunde.push({ n: na, t: nr }); freundNeu = false; merkeKreis(); maleplan(); }; f.style.marginTop = "12px"; t.push(f); }
  else { t.push(knopf("gross zwei", "Freund hinzufügen", () => { freundNeu = true; ligaNeu = false; maleplan(); $("fname").focus({ preventScroll: true }); })); const h = el("p", "hinweis", "Nummern bleiben auf diesem Handy."); h.style.marginTop = "8px"; t.push(h); }
  p.replaceChildren(...t);
}
function maleliga(p) {
  const t = [], demo = !kreis.liga && D.vorschau, tag = Liga.tagName(Date.now());
  if (ligaNeu) { const f = el("form"), [a, n] = feld("lname", "Dein Name in der Liste", "Vorname", kreis.name), [b, c] = feld("lcode", "Einladungscode oder Adresse der Datenbank", "ski:…", ""), w = el("p", "hinweis warnung"), k = el("button", "gross", "Beitreten"); c.autocapitalize = "off"; c.spellcheck = false; f.append(a, n, b, c, el("p", "hinweis", "Alle in der Gruppe sehen deinen Namen, Kilometer, Abfahrten, Höhenmeter, Höchsttempo und Schnitt. Dein Ort wird nicht geteilt."), w, k, knopf("gross zwei", "Abbrechen", () => { ligaNeu = false; maleplan(); })); f.lastChild.type = "button";
    f.onsubmit = e => { e.preventDefault(); const l = Liga.lies(c.value), na = n.value.trim().slice(0, 20); if (!na || !l) { w.textContent = !na ? "Trag deinen Namen ein." : "Diesen Code erkenne ich nicht. Kopiere ihn noch einmal ganz."; return; } kreis.name = na; kreis.liga = { host: l.host, gruppe: l.gruppe || Liga.schluessel(24), id: Liga.schluessel(16) }; ligaStand = null; ligaNeu = false; merkeKreis(); maleplan(); ligaAbgleich(true); }; t.push(f); }
  else if (kreis.liga || demo) {
    t.push(auswahl([[true, "Heute"], [false, "Gesamt"]], ligaHeute, v => { ligaHeute = v; maleplan(); }), auswahl(Liga.WERTE, ligaNach, v => { ligaNach = v; maleplan(); }));
    const daten = demo ? { ...BEISPIEL, du: { n: "Du", tage: { h: Liga.tageswert(r) } } } : ligaStand, l = Liga.rangliste(daten, demo ? "du" : kreis.liga.id, ligaNach, ligaHeute ? (demo ? "h" : tag) : ""), d = el("div", "tafel");
    for (const q of l) { const z = el("div", q.ich ? "selbst" : ""), n = el("span", "", q.n + (q.ich && !demo ? " (du)" : "")); n.append(el("small", "", q.leer ? "Heute noch keine Werte" : "Max. " + q.max + " · Schnitt " + q.schnitt + " km/h")); z.append(el("span", "platz", q.platz === null ? "–" : q.platz), n, el("span", "rechts", q.leer ? "" : ligaNach === "km" ? komma(q.km, 1) + " km" : ligaNach === "hm" ? q.hm + " m" : q.ab)); d.append(z); }
    if (l.length) t.push(d); else t.push(el("p", "hinweis", ligaFehler ? "" : D.vorschau && !D.ligaTest ? "In der Vorschau ist die Online-Liste aus. Sie geht in der richtigen App." : "Liste wird geladen …")); const h = el("p", "hinweis", (demo ? "Beispiel, Anna und Paul sind erfunden. " : ligaFehler ? ligaFehler + " " : "") + "Max. und Schnitt stehen nur zur Info dabei."); h.style.marginTop = "10px"; t.push(h);
    if (demo) t.push(knopf("gross", "Gruppe einrichten", () => { ligaNeu = true; freundNeu = false; maleplan(); })); else { const b = knopf("gross", "Einladung kopieren", () => kopiere(location.origin + location.pathname + "#" + Liga.code(kreis.liga), b)); t.push(b, knopf("gross rot", plan.raus ? "Wirklich verlassen und meine Werte löschen?" : "Gruppe verlassen", async () => { if (!plan.raus) { plan.raus = true; return maleplan(); } plan.raus = false; try { await ligaHol("/" + kreis.liga.id, null); } catch (e) { ligaFehler = "Zum Verlassen brauchst du Netz, damit deine Werte gelöscht werden."; return maleplan(); } kreis.liga = null; kreis.live = null; live.orte = {}; ligaStand = null; merkeKreis(); liveMale(); maleplan(); })); }
  } else t.push(el("p", "hinweis", "Seht, wer die meisten Kilometer, Abfahrten und Höhenmeter hat. Dafür braucht ihr eine gemeinsame Gruppe."), knopf("gross", "Gruppe beitreten oder gründen", () => { ligaNeu = true; freundNeu = false; maleplan(); }));
  p.replaceChildren(...t);
}
const tempozeile = () => { const s = el("p", "hinweis", tempoSatz()); s.id = "temposatz"; return s; };
const zielbild = z => z.art === "huette" ? huettenbild() : z.art === "action" ? blitzbild() : z.art === "piste" ? schildchen(z.n, (alleZiele.find(q => q.art === "piste" && q.n === z.n) || {}).f) : seilbild();
const stoppzeile = v => { const z = el("div", "stopp"), x = el("div", "", Route.zielwort(v)); x.append(el("small", "", "Dein Zwischenziel")); z.append(zielbild(v), x); return z; };
// Feld, das ein Zwischenziel oder Endziel zeigt und beim Tippen die Auswahl öffnet
const FELD = { via: ["Zwischenziel", "Keins"], viaR: ["Zwischenziel", "Keins"], endeR: ["Endziel", "Zurück zum Start"] };
function zielfelder(...f) { const l = el("div", "tafel felder"); for (const k of f) { const b = knopf("", "", () => { plan.waehlt = k; plan.suche = ""; plan.fehler = ""; maleplan(); $("plan").scrollTop = 0; }); b.append(el("span", "", FELD[k][0]), el("b", plan[k] ? "" : "leer", plan[k] ? Route.zielwort(plan[k]) : FELD[k][1])); l.append(b); } return l; }
function nimm(z) { if (!plan.waehlt) return rechne(z); plan[plan.waehlt] = z; plan.waehlt = ""; plan.suche = ""; maleplan(); $("plan").scrollTop = 0; }
const wieder = () => { const w = route.wunsch || {}; plan.viaR = w.via || null; plan.endeR = w.ende || null; };
function maleplan() {
  const p = $("plan"), t = []; if (!planung) return;
  if (plan.seite) return ({ frag: malefrag, freunde: malefreunde, liga: maleliga })[plan.seite](p); if (plan.zeiten) return malezeiten(p);
  if (plan.frage) { const { z, n } = plan.frage, h = el("p", "hinweis warnung"); h.append(el("b", "", z.art === "piste" && n.schwarze + "" === z.n ? "Piste " + z.n + " ist selbst schwarz." : "Ohne schwarze Piste geht es nicht."), Route.schwarzSatz(n) + ". Du hast „Schwarze Pisten meiden“ an."); return p.replaceChildren(el("h2", "", "Nach " + Route.zielname(z)), h, knopf("gross", "Trotzdem zeigen", () => rechne(z, true)), knopf("gross zwei", "Anderes Ziel", () => { plan.frage = null; gewaehlt = null; if (route) setzeRoute(null); else maleplan(); })); }
  if (route && !gewaehlt && !plan.waehlt) {
    const drei = el("div", "drei"); for (const [a, b] of [[dauerText(route), "ohne Pausen"], [komma(route.km, 1) + " km", "Piste"], [route.lifte, route.lifte === 1 ? "Lift" : "Lifte"]]) { const d = el("div"); d.append(el("b", "", a), el("span", "", b)); drei.append(d); } drei.firstChild.firstChild.id = "dauer";
    const ers = route.ersatz ? [(() => { const q = el("p", "hinweis warnung"); q.append(el("b", "", "Anderer Heimweg"), route.ersatz); return q; })()] : [], h = el("p", "hinweis"), extra = [!route.verbindungSchwarz && Route.schwarzSatz(route) && Route.schwarzSatz(route) + ".", route.schlepp && (plan.ohneSchwarz ? "Ohne Schlepplift oder schwarze Piste geht es hier nicht." : "Ohne Schlepplift geht es hier nicht."), route.talfahrt && "Eine Gondel fährst du talwärts. Ob sie dich mitnimmt, vor Ort fragen.", route.skiroute && "Enthält eine Skiroute, die ist oft nicht präpariert.", route.runde && "Ende bei " + route.ende + "."].filter(Boolean).join(" ");
    h.append(el("b", "", "Ob alles offen ist, weiß die App nicht. Prüfe das vor Ort."), extra ? " " + extra : ""); const s = el("p", "hinweis"); s.id = "schluss"; maleSchluss(s); const warum = Route.abweichung(route), w = [route.verbindungSchwarz && ["Ohne schwarze Piste gibt es hier keine Verbindung.", Route.schwarzSatz(route) + "."], warum && ["Anders als gewünscht", warum, " ruhig"]].filter(Boolean).map(([a, b, k]) => { const q = el("p", "hinweis warnung" + (k || "")); q.append(el("b", "", a), b); return q; });
    const dazu = (route.mehr || []).map(g => knopf("gross zwei", g + " dazunehmen", () => { plan.stufe = route.stufe; plan.min = route.minuten; plan.ab = route.ab || ""; plan.gebiete = Route.GEBIETE.filter(x => x === g || route.gebiete.includes(x)); wieder(); rechne(); })); const l = el("div", "tafel");
    route.schritte.forEach((q, i) => { if (route.via && route.via.bei === i && i) l.append(stoppzeile(route.via)); const z = knopf(i < (route.bei || 0) || route.fertig ? "vorbei" : i === (route.bei || 0) ? "jetzt" : "", "", () => zeigeEtappe(i)), x = el("div", "", q.art === "piste" ? (q.n ? "Piste " + q.n : Route.vonSchritt(q)) : Route.vonSchritt(q)); x.append(el("small", "", q.art === "lift" ? "etwa " + Math.max(1, Math.round(q.s / 60)) + " min mit Warten" : komma(q.m / 1000, 1) + " km · " + Math.round(q.hm) + " m bergab")); z.append(q.art === "piste" ? schildchen(q.n || "", q.f) : seilbild(), x); l.append(z); });
    if (route.via && route.via.bei === route.schritte.length) l.append(stoppzeile(route.via)); if (busOrt()) { const z = knopf("", "", zeigeBus), x = el("div", "", "Bus nach Gmünd"), s = Route.busSatz(route, Date.now()).split(". ")[0]; if (s) x.append(el("small", "", s)); z.append(busbild(), x); l.append(z); }
    t.push(el("h2", "", route.titel + (route.ab ? ", ab " + route.ab : "")), ...ers, drei, s, ...w, knopf("gross", "Auf der Karte zeigen", zeigeRoute), ...dazu, h, ...(route.heim ? [] : [tempozeile()]), el("p", "hinweis", "Tippe auf einen Schritt, dann siehst du ihn auf der Karte."), l); if (route.runde) t.push(knopf("gross zwei", "Andere Runde", () => { plan.stufe = route.stufe; plan.min = route.minuten; plan.ab = route.ab || ""; plan.gebiete = route.gebiete || plan.gebiete; wieder(); rechne(); })); t.push(knopf("gross rot", "Route beenden", () => setzeRoute(null))); return p.replaceChildren(...t);
  }
  const nah = hierStart().length > 0; if (!plan.ab && !nah) plan.ab = "Zell"; const start = [el("h2", "", "Start"), auswahl([["", "Hier", !nah], ["Zell", "Zell"], ["Gerlos", "Gerlos"], ["Königsleiten", "Königsl."]], plan.ab, w => { plan.ab = w; plan.selbst = !!w; maleplan(); })];
  const ohne = knopf("schalter", "Schwarze Pisten meiden", () => { plan.ohneSchwarz = !plan.ohneSchwarz; ohne.setAttribute("aria-checked", plan.ohneSchwarz); }); ohne.setAttribute("role", "switch"); ohne.setAttribute("aria-checked", plan.ohneSchwarz); ohne.append(el("i"));
  const fehler = plan.fehler ? [(() => { const f = el("p", "hinweis"); f.append(el("b", "", plan.fehler)); return f; })()] : [];
  if (gewaehlt && !plan.waehlt) { const n = Route.zielname(gewaehlt); return p.replaceChildren(el("h2", "", "Nach " + n), ...(gewaehlt.art === "lift" ? [(() => { const q = Route.zeitFuer(gewaehlt.n); return el("p", "hinweis", q ? "Laut Fahrplan: " + Route.liftzeit(q, Date.now()).text + "." : "Für diesen Lift ist keine eigene Zeit bekannt. Die App rechnet mit der letzten Fahrt um 16:00 Uhr."); })()] : []), ...fehler, ...start, zielfelder("via"), ohne, knopf("gross", "Route hierhin", () => rechne(gewaehlt)), knopf("gross zwei", "Anderes Ziel", () => { gewaehlt = null; if (route) setzeRoute(null); else maleplan(); })); }
  if (plan.waehlt) t.push(el("h2", "", FELD[plan.waehlt][0] + " wählen"), knopf("gross zwei", plan[plan.waehlt] ? FELD[plan.waehlt][0] + " entfernen" : "Abbrechen", () => { plan[plan.waehlt] = null; plan.waehlt = ""; plan.suche = ""; maleplan(); }));
  else t.push(auswahl([["ziel", "Ziel"], ["runde", "Runde"]], plan.art, w => { plan.art = w; plan.nurEins = false; plan.fehler = ""; maleplan(); }), ...fehler, ...(fehler.length && busOrt() ? [knopf("gross zwei", "Busweg auf der Karte", zeigeBus)] : []), ...(plan.art === "ziel" ? [heimkarte(), ...(Route.inGerlos(kreis.heim) ? [buskarte()] : [])] : []), ...start);
  if (plan.art === "runde" && !plan.waehlt) {
    const g = gebiete(), feld = el("div", "mehrfach"); for (const n of Route.GEBIETE) { const an = g.includes(n), b = knopf("", "", () => { const neu = Route.GEBIETE.filter(x => x === n ? !an : g.includes(x)); plan.nurEins = !neu.length; if (!neu.length) maleplan(); else { plan.gebiete = neu; plan.fehler = ""; maleplan(); } }); b.setAttribute("aria-pressed", an); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>'; b.append(n); feld.append(b); }
    t.push(el("h2", "", "Gebiete, auch mehrere"), feld, ...(plan.nurEins ? [el("p", "hinweis", "Mindestens ein Gebiet muss gewählt sein. Wähle zuerst ein anderes dazu.")] : []), el("h2", "", "Schwierigkeit"), auswahl([["leicht", "Leicht"], ["mittel", "Mittel"], ["schwer", "Schwer"]], plan.stufe, w => { plan.stufe = w; maleplan(); }), el("p", "hinweis", { leicht: "Möglichst blaue Pisten. Kurze rote Stücke sind manchmal nötig.", mittel: "Vor allem rote Pisten, schwarze nur, wenn es zwischen den Gebieten keinen anderen Weg gibt.", schwer: "Viele schwarze Pisten, verbunden mit roten." }[plan.stufe]),
      el("h2", "", "Dauer, ohne Pausen"), auswahl([[60, "1 h"], [120, "2 h"], [180, "3 h"], [240, "4 h"], [300, "5 h"]], plan.min, w => { plan.min = w; maleplan(); }), tempozeile(), el("h2", "", "Ziele, wenn du willst"), zielfelder("viaR", "endeR"), knopf("gross", "Runde vorschlagen", () => rechne()));
    return p.replaceChildren(...t);
  }
  const feld = el("input"), liste = el("div"); feld.placeholder = "Hütte, Funpark, Piste oder Lift"; feld.value = plan.suche; feld.setAttribute("aria-label", "Ziel suchen"); feld.autocomplete = "off"; feld.autocapitalize = "none"; feld.setAttribute("autocorrect", "off"); feld.enterKeyHint = "search";
  const da = Route.erreichbar(netz, plan.ab ? Route.startTal(netz, plan.ab) : hierStart()), fest = q => q.art === "ort" || q.art === "huette" || q.art === "action" || da.has(q.art + q.n);
  const filter = () => { const w = Route.gleichText(plan.suche), treffer = alleZiele.filter(q => !w || (" " + Route.gleichText(Route.zielname(q))).includes(" " + w) || q.art === "piste" && q.n.startsWith(w)), z = treffer.filter(fest), fern = treffer.filter(q => !fest(q)), teile = [], g = el("div"), l = el("div", "tafel"), o = el("div", "tafel"), h = el("div", "tafel"), s = el("div", "tafel"); g.id = "nummern"; if (!w) for (const l of plaetze) { const b = knopf("", "", () => zeigePlatz(l)), d = el("div", "", l[0].platz); d.append(el("small", "", l.map(actionArt).join(", "))); b.append(blitzbild(), d); s.append(b); }
    for (const q of z) if (q.art === "action") { if (!w) continue; const b = knopf("", "", () => nimm(q)), d = el("div", "", q.n); d.append(el("small", "", q.wo + " · " + actionOrt(q))); b.append(blitzbild(), d); s.append(b); } else if (q.art === "piste") { const b = knopf("", q.n, () => nimm(q)); b.style.background = pistenfarbe(q.f); b.setAttribute("aria-label", "Piste " + q.n + " " + q.f); g.append(b); } else { const b = knopf("", "", () => nimm(q)); if (q.art === "lift") b.append(seilbild()); if (q.art === "huette") { const d = el("div", "", q.n); d.append(el("small", "", q.wo + " · " + q.z + " m")); b.append(huettenbild(), d); h.append(b); continue; } b.append(q.n + (q.art === "ort" ? " (Tal)" : "")); (q.art === "ort" ? o : l).append(b); }
    if (o.firstChild) teile.push(el("h2", "", "Orte"), o); if (h.firstChild) teile.push(el("h2", "", "Hütten"), h); if (s.firstChild) teile.push(el("h2", "", "Action"), s); if (g.firstChild) teile.push(el("h2", "", "Pisten"), g); if (l.firstChild) teile.push(el("h2", "", "Lifte"), l); if (fern.length) teile.push(el("p", "hinweis", "Von deinem Start nicht mit Pisten und Liften verbunden: " + fern.map(Route.zielname).join(", ") + ".")); liste.replaceChildren(...(teile.length ? teile : [el("p", "hinweis", "Nichts gefunden.")])); };
  const platz = () => { const k = t.filter(x => x.className === "heim"); for (const x of k) x.hidden = !!feld.value.trim(); }; platz(); feld.oninput = () => { plan.suche = feld.value; platz(); filter(); }; feld.onkeydown = e => { if (e.key === "Enter") { let z = Route.verstehe(feld.value, netz); if (z.art === "unbekannt") { const w = Route.gleichText(feld.value), l = alleZiele.filter(q => w && (" " + Route.gleichText(Route.zielname(q))).includes(" " + w)); if (l.length === 1) z = l[0]; } if ((z.n || z.art === "action") && z.art !== "unbekannt") { feld.blur(); plan.waehlt && !["huette", "action", "piste", "lift", "ort"].includes(z.art) ? 0 : nimm(z); } } }; filter(); t.push(...(plan.waehlt ? [] : [zielfelder("via"), ohne, el("h2", "", "Ziel")]), feld, liste); p.replaceChildren(...t);
}
// Action-Orte: ein Zeichen je Platz, die Karte darunter zeigt die Stationen
const plaetze = [...new Set(netz.act.map(a => a.platz))].map(p => netz.act.filter(a => a.platz === p)), ACTION = { park: "Funpark", funrun: "Fun Run", movie: "SkiMovie", speed: "Speedcheck", foto: "Photopoint" };
const actionArt = a => /^(Riesentorlauf|Kids Speedcheck|Snowpark)/.test(a.n) ? a.n.match(/^(Riesentorlauf|Kids Speedcheck|Snowpark)/)[0] : ACTION[a.typ], actionOrt = a => a.hinweis + (a.etwa ? ", Stelle ungefähr" : "");
const blitzbild = () => { const d = el("div"); d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 3 5 14h6l-.500 7L19 10h-6z"/></svg>'.replace(/500/g, "5"); return d.firstChild; };
function zuAction(a) { zuPlatz(); if (plan.waehlt) return nimm(a); plan.frage = null; plan.fehler = ""; if (!plan.selbst && hierStart().length) plan.ab = ""; if (plan.ab && plan.selbst || hierStart().length) { zeigePlan(true); seite(true); rechne(a); } else { gewaehlt = a; zeigePlan(true); seite(true); } }
const zuPlatz = () => { $("aktion").hidden = true; };
function zeigePlatz(l) {
  const zu = knopf("zu", "", zuPlatz), k = el("div", "k"); zu.setAttribute("aria-label", "Schließen"); zu.textContent = "×"; k.append(el("b", "", l[0].platz), zu);
  const fuss = el("p", "", "Ob heute offen ist, weiß die App nicht. "); fuss.append(verweis("", "Offiziell nachsehen", "https://www.zillertalarena.com/winter/skigebiet/snowparks/"));
  $("aktion").replaceChildren(k, ...l.map(a => { const b = knopf("", "", () => zuAction(a)), d = el("div", "", actionArt(a)); d.append(el("small", "", actionOrt(a))); b.append(d, el("span", "", plan.waehlt ? "Wählen" : "Route")); b.setAttribute("aria-label", (plan.waehlt ? "Wählen: " : "Route zu ") + a.n + ", " + actionOrt(a)); return b; }), fuss); $("aktion").hidden = false; $("aktion").scrollTop = 0;
}
addEventListener("pointerdown", e => { if (!$("aktion").hidden && !$("aktion").contains(e.target)) zuPlatz(); }, true);
// Tipp auf eine Pistennummer oder einen Lift in der Karte
function tippZiel(x, y) { let b = null; for (const q of schilder) if ((q.a === "nr" || q.a === "lift" || q.a === "huette" || q.a === "action") && q.d > .5 && q.s) { const dx = Math.max(0, Math.abs(q.s[0] - x) - q.s[2].w / 2), dy = Math.max(0, Math.abs(q.s[1] - y) - q.s[2].h / 2), d = Math.hypot(dx, dy); if (d < (q.a === "action" ? 12 : 9) && (!b || d < b.d)) b = { d, q }; } if (b && b.q.a === "action") { schluck = performance.now() + 700; if (!b.q.u) zeigePlatz(b.q.l); return true; } const z = b && alleZiele.find(q => q.n === b.q.t && q.art === { nr: "piste", lift: "lift", huette: "huette" }[b.q.a]); if (!z || b.q.x < -9500) return false; gewaehlt = z; plan.frage = null; plan.fehler = ""; schluck = performance.now() + 700; zeigePlan(true); seite(true); return true; }

// ---------- Bedienung ----------
const zoom = (f, x = B / 2, y = H / 2) => { const d = klemm(dist * f, NAH, FERN), k = 1 - d / dist; if (!folgen) schiebe(-(x - B / 2) * k, -(y - H / 2) * k); dist = d; zeichne(); };
function schiebe(dx, dy) { const m = dist / brenn(), a = -dx * m, b = dy * m / Math.max(.42, Math.sin(neig)), s = Math.sin(az), k = Math.cos(az); zx += a * k + b * s; zy += -a * s + b * k; }
const zoomSanft = (f, x, y) => { let rest = Math.log(klemm(dist * f, NAH, FERN) / dist); fliege(dt => { const d = Math.abs(rest) < .004 ? rest : rest * (1 - Math.exp(-dt / 110)); rest -= d; zoom(Math.exp(d), x, y); return rest !== 0; }); };
// Das Blatt folgt dem Finger, übernimmt beim Loslassen dessen Tempo und lässt sich jederzeit wieder greifen. by: 0 = ganz offen, bmax = unten
const blatt = $("blatt"); let by = 0, bv = 0, bmax = 1, auf = false, feder = 0, zug = null;
function lage(y) { by = y; const p = klemm(1 - y / bmax, 0, 1); blatt.style.transform = "translate3d(0," + y + "px,0)"; $("grund").style.opacity = p; $("titel").style.opacity = $("plan").style.opacity = $("heute").style.opacity = klemm(p * 4 - .6, 0, 1); }
function federe(v, daempfung, antwort) {
  const f = ++feder, w = 2 * Math.PI / antwort; let t0 = performance.now(); bv = v; if (ruhig()) { bv = 0; return lage(auf ? 0 : bmax); }
  const tick = t => { if (f !== feder) return; const ziel = auf ? 0 : bmax; let dt = klemm(t - t0, 0, 50) / 1000, y = by; t0 = t; for (; dt > 0; dt -= .002) { bv += (-w * w * (y - ziel) - 2 * daempfung * w * bv) * Math.min(dt, .002); y += bv * Math.min(dt, .002); }
    if (Math.abs(y - ziel) < .4 && Math.abs(bv) < 12) { bv = 0; return lage(ziel); } lage(y); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
let voll = false, reiter = "karte"; const rollstand = {}; // rollstand: wie weit jeder Bereich gescrollt war
function setzeVoll(an, name) { if (voll && reiter !== "karte") rollstand[reiter] = $(reiter === "heute" ? "heute" : "plan").scrollTop; voll = an; reiter = an ? name : "karte"; document.body.classList.toggle("voll", an); for (const b of $("reiter").children) b.dataset.r === reiter ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); blatt.setAttribute("aria-label", an ? name : "Route"); masse(); }
function zeigeReiter(n) {
  if (n === "karte") { if (auf) seite(false, null); return; } if (reiter === n) { $(n === "heute" ? "heute" : "plan").scrollTo({ top: 0, behavior: ruhig() ? "auto" : "smooth" }); return; }
  freundNeu = ligaNeu = plan.raus = false; if (n === "heute") zeigePlan(false); else zeigePlan(true, false, n); $(n === "heute" ? "heute" : "plan").scrollTop = rollstand[n] || 0; if (n === "liga") ligaAbgleich(true);
}
function seite(tag, v) {
  if (!tag && voll) { v = null; setzeVoll(false); } if (tag && voll) v = null;
  const war = auf; auf = tag; document.body.classList.toggle("tag", tag); $("plan").inert = $("heute").inert = $("titel").inert = !tag; if (!tag) { $("heute").scrollTop = $("plan").scrollTop = 0; if (document.activeElement && document.activeElement.blur && $("plan").contains(document.activeElement)) document.activeElement.blur(); }
  if (v === null) { feder++; bv = 0; lage(tag ? 0 : bmax); } else federe(v || 0, v ? .86 : 1, v ? .34 : .4); if (war !== tag && v !== null && tastatur) $(tag ? "zu" : "planen").focus({ preventScroll: true });
}
const gummi = (d, g) => d * g * .55 / (g + .55 * Math.abs(d));
const greif = (y, t, ziel) => { if (voll) return; zug = { y0: y, t0: t, frei: false, start: 0, bei: by, lauf: Math.abs(by - (auf ? 0 : bmax)) > 1, liste: auf && ziel.closest(".inhalt"), spur: [[y, t]], modus: null }; if (zug.lauf) { feder++; } };
function zieh(y, t) { // true = das Blatt übernimmt, false = die Liste scrollt
  if (!zug) return false; const d = y - zug.y0; if (zug.modus === null) { if (!d) return false; zug.modus = !zug.liste || zug.lauf || (d > 0 && $(planung ? "plan" : "heute").scrollTop <= 0); } if (!zug.modus) return false;
  zug.spur.push([y, t]); if (zug.spur.length > 12) zug.spur.shift(); if (!zug.frei) { if (Math.abs(d) < 8) return true; zug.frei = true; zug.start = zug.y0 + Math.sign(d) * 8; }
  const n = zug.bei + y - zug.start; lage(n < 0 ? gummi(n, 300) : n > bmax ? bmax + gummi(n - bmax, 120) : n); return true;
}
function lass(t) {
  if (!zug) return; const z = zug; zug = null; if (!z.frei) { if (z.lauf) federe(0, 1, .4); setTimeout(() => { gezogen = false; }, 0); return; } gezogen = true; setTimeout(() => { gezogen = false; }, 60);
  let j = z.spur.filter(q => t - q[1] < 110); if (j.length === 1) j = z.spur.slice(-2); /* ruckelt es, kommen wenige Punkte */ let v = 0; if (j.length > 1) v = (j[j.length - 1][0] - j[0][0]) / Math.max(8, j[j.length - 1][1] - j[0][1]) * 1000; // Es zählt, wo das Blatt mit dem Schwung landen würde. 30 % des Wegs genügen zum Umschalten
  seite(by + v * .499 < bmax * (auf ? .3 : .7), klemm(v, -4000, 4000) || .01);
}
let planung = false, gezogen = false, tastatur = false; addEventListener("keydown", () => { tastatur = true; }, true); addEventListener("pointerdown", () => { tastatur = false; }, true);
blatt.addEventListener("touchstart", e => { if (e.touches.length === 1) greif(e.touches[0].clientY, e.timeStamp, e.target); }, { passive: true });
blatt.addEventListener("touchmove", e => { if (zieh(e.touches[0].clientY, e.timeStamp) && e.cancelable) e.preventDefault(); }, { passive: false });
blatt.addEventListener("touchend", e => { if (!e.touches.length) lass(e.timeStamp); }); blatt.addEventListener("touchcancel", e => lass(e.timeStamp));
blatt.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.button || e.target.closest(".inhalt")) return; greif(e.clientY, e.timeStamp, e.target); const b = q => zieh(q.clientY, q.timeStamp), l = q => { removeEventListener("pointermove", b); removeEventListener("pointerup", l); lass(q.timeStamp); }; addEventListener("pointermove", b); addEventListener("pointerup", l); });
addEventListener("keydown", e => { if (e.key === "Escape" && auf) seite(false); });
$("zu").onclick = () => { if (!gezogen) seite(false); }; for (const b of $("reiter").children) b.onclick = () => zeigeReiter(b.dataset.r); setInterval(kopf, 10000); $("planen").onclick = () => { gewaehlt = null; plan.frage = null; zeigePlan(true); seite(true); }; $("oben").onclick = () => { if (route) { gewaehlt = null; zeigePlan(true); seite(true); } }; $("zeiten").onclick = () => { gewaehlt = null; plan.frage = null; zeigePlan(true, true); seite(true); }; $("nord").onclick = () => flieg(zx, zy, dist, 0);
$("ich").onclick = () => { waehleEtappe(null); markiere(null); zuMir(); }; $("alles").onclick = () => { waehleEtappe(null); markiere(null); alles(); }; $("plus").onclick = () => zoomSanft(.5); $("minus").onclick = () => zoomSanft(2);
const finger = new Map(); let spurV = [], dreh = 0, zoomV = 0, zoomT = 0, tipp = null, runter = null;
// Der Tipp, der das Blatt öffnet oder schließt, darf dort nichts mehr auslösen
let schluck = 0; addEventListener("pointerdown", () => { schluck = 0; }, true); for (const n of ["mousedown", "click"]) addEventListener(n, e => { if (performance.now() < schluck && e.target !== c) { e.preventDefault(); e.stopPropagation(); } }, true);
c.onpointerdown = e => { if (auf) { schluck = performance.now() + 700; return seite(false); } halt(); runter = finger.size ? null : [e.offsetX, e.offsetY, e.timeStamp]; zoomV = 0; spurV = []; dreh = 0; try { c.setPointerCapture(e.pointerId); } catch (x) {} finger.set(e.pointerId, [e.offsetX, e.offsetY]); };
c.onpointerup = c.onpointercancel = e => {
  const war = finger.size; if (!finger.delete(e.pointerId)) return;
  // Zwei Finger losgelassen: der Zoom läuft mit dem letzten Schwung aus
  if (war === 2 && e.timeStamp - zoomT < 60 && Math.abs(zoomV) > .0006 && !ruhig()) { let v = klemm(zoomV, -.004, .004); fliege(dt => { zoom(Math.exp(v * dt)); v *= Math.exp(-dt / 120); return Math.abs(v) > .00006; }); }
  // Doppeltipp holt genau diese Stelle näher
  if (e.type === "pointerup" && runter && e.timeStamp - runter[2] < 250 && Math.hypot(e.offsetX - runter[0], e.offsetY - runter[1]) < 10) { if (tippZiel(e.offsetX, e.offsetY)) { tipp = null; return; } if (tipp && e.timeStamp - tipp[2] < 320 && Math.hypot(e.offsetX - tipp[0], e.offsetY - tipp[1]) < 40) { tipp = null; return zoomSanft(.5, e.offsetX, e.offsetY); } tipp = [e.offsetX, e.offsetY, e.timeStamp]; } else tipp = null;
  if (war !== 1 || e.type !== "pointerup" || ruhig()) return;
  const jung = spurV.filter(q => e.timeStamp - q[2] < 90); if (jung.length < 2) return; const a = jung[0], b = jung[jung.length - 1], dt = Math.max(8, b[2] - a[2]); let vx = (b[0] - a[0]) / dt, vy = (b[1] - a[1]) / dt;
  if (Math.hypot(vx, vy) > .15) fliege(dt => { schiebe(vx * dt, vy * dt); const f = Math.exp(-dt / 420); vx *= f; vy *= f; return Math.hypot(vx, vy) > .015; });
};
c.onpointermove = e => {
  const alt = finger.get(e.pointerId); if (!alt) return; const neu = [e.offsetX, e.offsetY], and = [...finger].find(([i]) => i !== e.pointerId);
  if (and) { // zwei Finger: zoomen, drehen, schieben
    spurV = []; const p = and[1], d0 = Math.hypot(alt[0] - p[0], alt[1] - p[1]), d1 = Math.hypot(neu[0] - p[0], neu[1] - p[1]); let w = Math.atan2(neu[1] - p[1], neu[0] - p[0]) - Math.atan2(alt[1] - p[1], alt[0] - p[0]); w = Math.atan2(Math.sin(w), Math.cos(w)); dreh += w; if (Math.abs(dreh) > .14) az -= w;
    if (!folgen) schiebe((neu[0] - alt[0]) / 2, (neu[1] - alt[1]) / 2); if (d0 > 5 && d1 > 5) { const q = Math.max(4, e.timeStamp - zoomT); zoomV = q > 80 ? 0 : zoomV * .6 + Math.log(d0 / d1) / q * .4; zoomT = e.timeStamp; } if (d0 > 5 && d1 > 5) zoom(d0 / d1, (neu[0] + p[0]) / 2, (neu[1] + p[1]) / 2);
  } else if (e.pointerType === "mouse" && (e.buttons & 2 || e.shiftKey)) az += (neu[0] - alt[0]) * .006;
  else { folgen = false; schiebe(neu[0] - alt[0], neu[1] - alt[1]); spurV.push([neu[0], neu[1], e.timeStamp]); if (spurV.length > 12) spurV.shift(); }
  finger.set(e.pointerId, neu); zeichne();
};
c.oncontextmenu = e => e.preventDefault();
c.addEventListener("wheel", e => { e.preventDefault(); halt(); zoom(Math.exp(klemm(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? .01 : .0022)), e.offsetX, e.offsetY); }, { passive: false });
g3.addEventListener("webglcontextlost", e => e.preventDefault()); g3.addEventListener("webglcontextrestored", () => { starteGrafik(); zeichne(); }); // nach langem Hintergrund holt sich das iPhone den Grafikspeicher zurück
document.addEventListener("visibilitychange", () => { if (!document.hidden) zeichne(); });
let erst = true;
// Maße der Oberfläche: wie weit das Blatt fährt und wo die Karte keine Schrift hinsetzen darf
function masse() {
  const u = H - $("reiter").offsetTop, h = voll ? H : Math.max(u + 60, H - freiOben() - 10); blatt.style.height = h + "px"; bmax = h + 30; if (!zug) { feder++; lage(auf ? 0 : bmax); }
  $("knoepfe").style.bottom = u + 14 + "px"; $("stand").style.bottom = u + 12 + "px"; $("osm").style.bottom = u + 64 + "px"; $("aktion").style.bottom = u + 12 + "px"; tabu = ["oben", "knoepfe", "osm", "stand"].map(i => $(i).getBoundingClientRect()).map(q => [q.x + q.width / 2, q.y + q.height / 2, q.width + 4, q.height + 4]); tabu.push([B / 2, H, B, u * 2 + 8]);
}
function groesse() {
  // Eingebettet melden manche iPhone-Ansichten nur einfache Auflösung. Deshalb am Handy immer dreifach, am PC mindestens doppelt zeichnen.
  const q = Math.max(devicePixelRatio || 1, matchMedia("(pointer:coarse)").matches ? 3 : 2); B = c.clientWidth; H = c.clientHeight; if (q !== Q) { Q = q; marken.clear(); for (const s of schilder) s.d = 0; }
  for (const [e, f] of [[c, q], [g3, Math.min(q, 2.6) * guete]]) { const w = Math.round(B * f), h = Math.round(H * f); if (e.width !== w || e.height !== h) { e.width = w; e.height = h; } }
  masse(); if (bereit && erst && B && H) { erst = false; ich && r.ort && r.ort.gebiet ? zuMir(false, true) : alles(true); } zeichne();
}
standort(); folgeRoute(); weiter(); kopf(); werte(); steuer(); seite(false, null); { const o = new ResizeObserver(() => { if (B && H) { masse(); zeichne(); } }); o.observe($("oben")); } if (!ich) $("ich").style.display = "none"; new ResizeObserver(groesse).observe(c); for (const n of ["resize", "orientationchange", "pageshow"]) addEventListener(n, groesse);
document.addEventListener("visibilitychange", () => { if (!document.hidden) groesse(); }); setInterval(() => { if (!document.hidden && (c.clientWidth !== B || c.clientHeight !== H)) groesse(); }, 400);
(async () => {
  if (!T.netze) throw new Error("Die Datei ski-berg.json fehlt. Die Werte unter Heute gehen trotzdem.");
  const bilder = T.bilder.map(b => new Promise((ja, nein) => { const i = new Image(); i.onload = () => ja(i); i.onerror = nein; i.src = "data:image/jpeg;base64," + b; }));
  netze.push(...await Promise.all(T.netze.map(ladeNetz))); wald = { w: T.wald.w, h: T.wald.h, b: await entpacke(T.wald.d) }; flaechen = await Promise.all(bilder);
  const hoch = (a, h) => a.map(([x, y]) => [x, y, HO(x, y) + h]), nummern = []; let ax = [1e9, 1e9, -1e9, -1e9];
  strassen = band(T.pisten.map(([f, n, geb, k]) => {
    const a = paare(k), l = lang(a), p = hoch(fuelle(a, 22), 2.5); if (geb === HEIM && a[0][0] < 9000 && a[0][1] > -3500) for (const [x, y] of a) ax = [Math.min(ax[0], x), Math.min(ax[1], y), Math.max(ax[2], x), Math.max(ax[3], y)];
    if (n) for (const t of l > 1400 ? [.5, .2, .8] : [.5]) { const q = p[Math.round((p.length - 1) * t)]; nummern.push({ a: "nr", t: n, u: F[f] ? f : "unbekannt", x: q[0], y: q[1], z: q[2], g: l * (geb === HEIM ? 3 : 1) * (t === .5 ? 1 : .5), nah: 0, fern: geb === HEIM ? 26000 : 14000, weite: 1.9 }); } return { p, f: FA[f] || FA.unbekannt }; }));
  arena.push(...ax); const S = [], liftnamen = [], GRAU = [.13, .17, .22];
  for (const k of D.k) if (k.a === "lift") { const a = paare(k.k), l = lang(a), h = l < 330 ? 1.5 : 13, p = a.map(([x, y], i) => [x, y, HO(x, y) + (i && i < a.length - 1 ? h : Math.min(h, 6))]); if (l < 25) continue;
    // Seil gerade von Stütze zu Stütze; sind keine eingetragen, muss es trotzdem über dem Hang bleiben
    const seil = []; p.forEach((q, i) => { if (i) { const o = p[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - o[0], q[1] - o[1]) / 180)); for (let j = 1; j < n; j++) { const x = o[0] + (q[0] - o[0]) * j / n, y = o[1] + (q[1] - o[1]) * j / n; seil.push([x, y, Math.max(o[2] + (q[2] - o[2]) * j / n, HO(x, y) + 5)]); } } seil.push(q); }); const von = S.length; S.push({ p: seil, f: GRAU });
    if (h > 5) p.slice(1, -1).forEach(q => S.push({ p: [[q[0], q[1], q[2] - h - 1], q], f: GRAU })); seilteile.push({ a: seil[0], b: seil[seil.length - 1], teile: S.slice(von).map(z => z.p) }); if (k.n && l > 330) { const q = seil[seil.length >> 1]; liftnamen.push({ a: "lift", t: k.n, u: "", x: q[0], y: q[1], z: q[2], g: l, nah: 0, get fern() { return this.mark ? 1e5 : 6500; }, weite: 1.7 }); } }
  seile = band(S); const nach = (a, b) => b.g - a.g, o = (T.orte || []).map(q => { const [x, y] = M(q[1] / 1e5, q[2] / 1e5); return { a: q[3] ? "stadt" : "ort", t: q[0], u: "", x, y, z: HO(x, y) + 20, g: q[3], nah: 0, fern: 1e6, weite: 1.7 }; });
  const gi = (T.gipfel || []).map(q => { const [x, y] = M(q[2] / 1e5, q[3] / 1e5); return { a: "gipfel", t: q[0], u: q[1] + " m", x, y, z: Math.max(HO(x, y), HO(x + 25, y), HO(x - 25, y), HO(x, y + 25), HO(x, y - 25)) + 4, g: q[1], nah: 0, fern: 1e6, weite: 1.8 }; });
  schilder.push(...o.filter(q => q.a === "stadt"), ...nummern.sort(nach), ...plaetze.map(l => { const o = l.reduce((s, a) => { const [x, y] = M(a.lon, a.lat); return [s[0] + x / l.length, s[1] + y / l.length]; }, [0, 0]); return { a: "action", t: l[0].platz, u: "", l, o, x: o[0], y: o[1], z: HO(o[0], o[1]) + 3, g: 1, nah: 0, get fern() { return this.weg ? 1e5 : 26000; }, weite: 1.9 }; }), ...netz.h.map(q => { const [x, y] = M(q.lon, q.lat); return { a: "huette", t: q.n, u: "", x, y, z: HO(x, y) + 3, g: 1, nah: 0, get fern() { return this.weg ? 1e5 : 7500; }, weite: 1.7 }; }), ...o.filter(q => q.a === "ort"), ...gi.sort(nach), ...liftnamen.sort(nach)); schilder.forEach((q, i) => { q.i = i; q.d = 0; }); ordne();
  starteGrafik(); bereit = true; groesse(); { const l = $("laedt"); requestAnimationFrame(() => l.classList.add("weg")); setTimeout(() => l.remove(), 600); }
})().catch(e => { $("laedt").textContent = e.message || "Die 3D-Karte konnte nicht starten."; });
