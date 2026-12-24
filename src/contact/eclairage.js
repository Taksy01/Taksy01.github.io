// Éclairage : le ballon est une vraie lampe pour la page.
//   sa couleur    lue dans la peinture, face par face : un côté rouge éclaire en rouge, un côté ardoise en bleu, et ça tourne avec lui
//   l'interface   cartes, champs, bouton, filets ont une forme et une épaisseur : leurs arêtes accrochent la lumière, ils se font de l'ombre
//   le décor      reçoit les mêmes six couleurs (voir uL dans shaders.js)
// Tout tient dans un calque transparent, posé sur l'interface et sous le ballon. Unité : 1 = le rayon du ballon.

import { creerProgramme, poserTriangle } from '../coeur/webgl.js';

export const LUMIERE = {
  force: 1.3,        // 0 = éteint, 1 = discret, 2 = très présent
  portee: 3.9,       // jusqu'où elle va, en rayons du ballon
  hauteur: 1.25,     // distance entre le ballon et la page : plus petit = flaque plus serrée, ombres plus longues
  aretes: 1,         // reflet sur le bord des cartes et des champs
  ombres: 1,         // ombres portées et ombre du ballon
  pixels: 13e5,      // nombre de pixels calculés, au maximum
};

/* ------------------------------------------------------------------ la couleur */
// 26 directions autour du ballon, résumées en six faces : +x -x +y -y +z -z (z s'éloigne de nous)
const DIRS = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const n = Math.hypot(x, y, z); if (n) DIRS.push([x / n, y / n, z / n]); }
const COTE = 48;
export function creerLumiere() {
  let px = null; const faces = new Float32Array(18).fill(0), lu = [0, 0, 0];
  for (let i = 0; i < 6; i++) faces.set([0.80, 0.09, 0.05], i * 3);
  const miroir = (v) => { v = Math.abs(v) % 2; return v > 1 ? 2 - v : v; };
  // même enroulement que peinture() dans le shader du ballon
  const lire = (a, b, ou, ov, poids) => { const u = 0.43 * (0.913 * a + 0.408 * b) + ou, v = 0.43 * (0.913 * b - 0.408 * a) + ov, i = (Math.min(COTE - 1, miroir(v) * COTE | 0) * COTE + Math.min(COTE - 1, miroir(u) * COTE | 0)) * 3; for (let j = 0; j < 3; j++) lu[j] += px[i + j] * poids; };
  return {
    faces,
    charger(image) {
      const c = document.createElement('canvas'); c.width = c.height = COTE; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(image, 0, 0, COTE, COTE);
      const d = x.getImageData(0, 0, COTE, COTE).data; px = new Float32Array(COTE * COTE * 3); for (let i = 0; i < COTE * COTE; i++) for (let j = 0; j < 3; j++) px[i * 3 + j] = (d[i * 4 + j] / 255) ** 2;
    },
    calculer(rot) {
      if (!px) return faces; const s = new Float32Array(18), p = new Float32Array(6);
      for (const l of DIRS) {
        const n = [0, 3, 6].map((c) => rot[c] * l[0] + rot[c + 1] * l[1] + rot[c + 2] * l[2]), a = n.map((v) => Math.abs(v) ** 5), t = a[0] + a[1] + a[2]; lu.fill(0);
        lire(n[0], n[1], 0.42, n[2] < 0 ? 0.46 : 0.60, a[2] / t); lire(n[2], n[1], n[0] < 0 ? 0.80 : 0.15, 0.52, a[0] / t); lire(n[0], n[2], 0.62, n[1] < 0 ? 0.50 : 0.66, a[1] / t);
        const m = Math.max(lu[0], lu[1], lu[2], 1e-4), g = m ** -0.42;                          // relève les faces sombres : l'ardoise éclaire aussi, moins fort
        for (let f = 0; f < 6; f++) { const c = l[f >> 1] * (f & 1 ? -1 : 1); if (c <= 0) continue; const w = c * c * c; p[f] += w; for (let j = 0; j < 3; j++) s[f * 3 + j] += lu[j] * g * w; }
      }
      for (let f = 0; f < 6; f++) {                                                              // une teinte un peu plus franche que la peinture, sinon le mélange grise
        const c = [0, 1, 2].map((j) => s[f * 3 + j] / p[f]), gris = Math.min(...c) * 0.45;
        faces[f * 3] = (c[0] - gris) * 1.3 + 0.06; faces[f * 3 + 1] = (c[1] - gris) * 1.3 + c[0] * 0.035; faces[f * 3 + 2] = (c[2] - gris) * 1.3;
      }
      return faces;
    },
  };
}
export const GLSL_LUMIERE = `uniform vec3 uL[6];
vec3 lampe(vec3 d){ vec3 q = d * d; return (d.x > 0. ? uL[0] : uL[1]) * q.x + (d.y > 0. ? uL[2] : uL[3]) * q.y + (d.z > 0. ? uL[4] : uL[5]) * q.z; }`;

/* ------------------------------------------------------------------ le calque */
const MAX = 16, CARTE = 0, CREUX = 1, BOUTON = 2, BLANC = 3, FILET = 4;
const PIECES = [['.cform, .mail', CARTE], ['.cfield > input, .cfield > textarea, .sujet__choix', CREUX], ['.cform .btn', BOUTON], ['.sujet__choix input:checked + span, .mail__state', BLANC], ['.links a:not(:last-child)', FILET]];

export const VS_LUMIERE = `#version 300 es
layout(location=0) in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
export const FS_LUMIERE = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uOrig; uniform float uPas, uPx, uSol, uForce, uT, uH, uPortee, uAretes, uOmbres; uniform int uN;     // uPas : un pixel du calque ; uPx : un pixel CSS, en rayons
uniform vec4 uR[${MAX}]; uniform vec2 uM[${MAX}];                                                             // centre et demi-taille ; arrondi et matière
${GLSL_LUMIERE}
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float boite(vec2 p, vec4 r, float a){ vec2 q = abs(p - r.xy) - r.zw + a; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - a; }
vec2 bord(vec2 p, vec4 r, float a){ vec2 v = p - r.xy, q = abs(v) - r.zw + a, s = vec2(v.x < 0. ? -1. : 1., v.y < 0. ? -1. : 1.); return s * (min(q.x, q.y) > 0. ? normalize(q) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.)); }
void main(){
  vec2 p = uOrig + gl_FragCoord.xy * uPas; float d = length(p), fen = smoothstep(uPortee, uPortee * .35, d), fondu = smoothstep(uSol, uSol + .9, p.y);
  if (p.y < uSol - .3) fen = 0.;
  if (fen <= 0.) { o = vec4(0.); return; }
  vec2 vers = -p / max(d, 1e-3); float D2 = d*d + uH*uH; vec3 L = vec3(-p, uH) / sqrt(D2);
  vec3 lum = lampe(normalize(vec3(-vers, -.30)));                                // la face du ballon tournée vers ce point, celle qu'on voit
  float mat = .10, poli = 0., ar = 0., sh = 0., nu = 1.;                        // la page nue : elle prend peu la lumière, le décor derrière s'en charge
  for (int i = 0; i < uN; i++) {
    vec4 r = uR[i]; float a = uM[i].x; int m = int(uM[i].y);
    float s = boite(p, r, a), dedans = smoothstep(uPas * .5, -uPas * .5, s);
    if (m == ${FILET}) { ar += smoothstep(uPx, 0., abs(s)) * .55; continue; }
    float haut = m == ${CARTE} ? .20 : m == ${CREUX} ? .045 : m == ${BOUTON} ? .06 : .03, l = haut / uH, flou = uPx * 3. + d * haut * .30;
    float so = boite(p * (1. - l), r, a);                                       // le même point, remonté vers la lampe jusqu'au dessus de la pièce
    if (m == ${CREUX}) {                                                        // un creux : sa paroi côté lampe fait de l'ombre au fond, celle d'en face s'allume
      sh = mix(sh, smoothstep(-flou, flou, so) * .75, dedans); mat = mix(mat, .36, dedans); poli = mix(poli, .10, dedans);
    } else {
      sh = max(sh * (1. - dedans), smoothstep(flou, -flou, so) * (1. - dedans) * (m == ${CARTE} ? .9 : .7));
      mat = mix(mat, m == ${CARTE} ? .52 : m == ${BOUTON} ? .60 : .55, dedans); poli = mix(poli, m == ${CARTE} ? .16 : m == ${BOUTON} ? .8 : .1, dedans);
    }
    if (m == ${CARTE}) nu *= 1. - dedans;
    vec2 n = bord(p, r, a) * (m == ${CREUX} ? -1. : 1.); float face = max(dot(n, vers), 0.), e = -s / uPx;
    float fil = smoothstep(-.2, .5, e) * smoothstep(1.9, .9, e), voile = smoothstep(0., .5, e) * exp(-max(e, 0.) / (m == ${CARTE} ? 9. : 4.));
    ar = ar * (1. - dedans) + (fil * (face + .06) + voile * face * .16) * (m == ${BLANC} ? .5 : 1.);
  }
  sh *= uOmbres; fen *= mix(1., fondu, nu);                                         // la page nue rejoint l'eau sans couture
  float grain = h12(floor(gl_FragCoord.xy)) - .5, cote = max(L.z, 0.);
  float E = 2.5 * cote / D2, sp = pow(max(normalize(L + vec3(0., 0., 1.)).z, 0.), 22.) * poli * 1.2 / (.6 + D2 * .3);
  float loin = 3.1 / (1. + d*d*.42);                                             // les arêtes, prises de côté, se voient de plus loin
  vec3 c = lum * (E * mat * (1. + grain * .10) + sp) * (1. - sh) + lum * ar * loin * uAretes * (1. - sh * .6) + vec3(1., .75, .66) * ar * uAretes * .22 * loin * dot(lum, vec3(.5));
  c *= fen * uForce;
  float x = max(c.r, max(c.g, c.b)) + 1e-5; c = pow(c / x, vec3(.92)) * pow(1. - exp(-x * 1.25), .80);
  // l'ombre : celle des cartes sur la page, et celle du ballon juste dessous
  float sous = exp(-max(length(p + vec2(0., .07)) - .98, 0.) * 5.) * .55 * uOmbres, noir = max(sous, sh * mix(.12, .42, nu) * min(E * 2.2, 1.)) * fen * min(uForce, 1.);
  float a = max(max(c.r, max(c.g, c.b)), noir);
  o = vec4(c, a) + (h12(gl_FragCoord.xy + floor(uT * 24.) * vec2(13.7, 7.1)) - .5) / 255. * step(.004, a); o = clamp(o, 0., 1.); o.rgb = min(o.rgb, o.a);
}`;

export function creerEclairage({ section, repere, avant }) {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl) return null;
  const p = creerProgramme(gl, VS_LUMIERE, FS_LUMIERE, 'eclairage'); if (!p) return null;
  const { u } = p; poserTriangle(gl); gl.useProgram(p.programme);
  cv.className = 'contact__lumiere'; cv.setAttribute('aria-hidden', 'true'); avant.before(cv);
  cv.addEventListener('webglcontextlost', () => { perdu = true; cv.remove(); });

  let perdu = false, pieces = [], tour = 0, arrive = 0, W = 0, H = 0, visible = true, enVue = false; const R = new Float32Array(MAX * 4), M = new Float32Array(MAX * 2);
  // les pièces de l'interface, relevées dans la page : si la mise en page change, la lumière suit
  const relever = () => {
    const o = repere.getBoundingClientRect(); pieces = [];
    for (const [sel, matiere] of PIECES) for (const el of section.querySelectorAll(sel)) {
      const b = el.getBoundingClientRect(); if (!b.width || pieces.length >= MAX) continue;
      const filet = matiere === FILET, ht = filet ? 1 : b.height, y = filet ? b.bottom - 0.5 : b.top + b.height / 2;
      pieces.push([b.left + b.width / 2 - o.left, y - o.top, b.width / 2, ht / 2, filet ? 0 : Math.min(parseFloat(getComputedStyle(el).borderRadius) || 0, ht / 2, b.width / 2), matiere]);
    }
  };
  // elles bougent quand elles apparaissent (les deux premières secondes), quand on choisit un sujet, quand un champ change de
  // taille. Le reste du temps, une vérification par seconde suffit : relire la page coûte cher, et c'était fait sept fois par seconde
  const bouge = () => { tour = 0; arrive = performance.now(); };
  section.addEventListener('change', bouge); section.addEventListener('click', bouge);
  const tailles = new ResizeObserver(bouge); for (const el of section.querySelectorAll('textarea, .cform')) tailles.observe(el);
  return {
    relever,
    partir() { enVue = false; },                                    // la section n'est plus à l'écran
    // cx, cy, r : le ballon, en px dans la section ; haut, bas : la partie visible ; sol : où finit l'interface
    peindre({ cx, cy, r, w, haut, bas, sol, force, faces, t, qualite = 1 }) {
      if (perdu) return; if (!enVue) { enVue = true; bouge(); } if (tour-- <= 0) { relever(); tour = performance.now() - arrive < 2500 ? 4 : 60; }
      const L = LUMIERE, S = L.portee * r * 2, oui = force * L.force > 0.004 && cy - S / 2 < sol && haut < sol;
      if (oui !== visible) { visible = oui; cv.style.visibility = oui ? 'visible' : 'hidden'; } if (!oui) return;
      const lw = Math.ceil(Math.min(S, w)), lh = Math.ceil(Math.min(S, bas - haut)), k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(L.pixels / (lw * lh))) * qualite;
      const pw = Math.max(8, Math.round(lw * k)), ph = Math.max(8, Math.round(lh * k));
      if (pw !== cv.width || ph !== cv.height || lw !== W || lh !== H) { W = lw; H = lh; cv.width = pw; cv.height = ph; cv.style.width = lw + 'px'; cv.style.height = lh + 'px'; }
      const x0 = Math.round(Math.max(0, Math.min(w - lw, cx - lw / 2))), y0 = Math.round(Math.max(haut, Math.min(bas - lh, cy - lh / 2)));
      cv.style.transform = `translate3d(${x0}px,${y0}px,0)`;
      pieces.forEach(([x, y, a, b, c, m], i) => { R.set([(x - cx) / r, (cy - y) / r, a / r, b / r], i * 4); M.set([c / r, m], i * 2); });
      gl.viewport(0, 0, pw, ph); gl.uniform2f(u.uOrig, (x0 - cx) / r, (cy - y0 - lh) / r); gl.uniform1f(u.uPas, lw / pw / r); gl.uniform1f(u.uPx, 1 / r); gl.uniform1f(u.uSol, (cy - sol) / r);
      gl.uniform1f(u.uForce, force * L.force); gl.uniform1f(u.uT, t); gl.uniform1f(u.uH, L.hauteur); gl.uniform1f(u.uPortee, L.portee); gl.uniform1f(u.uAretes, L.aretes); gl.uniform1f(u.uOmbres, L.ombres);
      gl.uniform1i(u.uN, pieces.length); gl.uniform4fv(u.uR, R); gl.uniform2fv(u.uM, M); gl.uniform3fv(u.uL, faces); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
