// Tout le WebGL de la page Japon, dans un seul contexte : l'estampe, le paravent, l'encre de la visionneuse, les kanjis et le paysage.
// Chaque scène est dessinée ici puis recopiée dans son propre canvas 2D. Le contexte est rendu quand on ferme la fiche.
import { agrandir, creerProgrammes, poserTriangle, reglerTexture, rendreContexte, VS_PLEIN } from '../coeur/webgl.js';
import { PHOTOS } from './donnees.js';

const TETE = `#version 300 es
precision highp float; out vec4 sortie; uniform vec2 uTaille; uniform float uTemps;
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * bruit(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
// les vagues en écailles (seigaiha) : rend la distance au centre de l'écaille visible, et un numéro par écaille
const SEIGAIHA = `
vec2 ecaille(vec2 p, float bouge){
  float rang = floor(p.y * 2.0);
  for (int k = 0; k < 4; k++) {                                       // de l'écaille la plus proche à la plus lointaine
    float r = rang - 1.0 + float(k) - 0.0, dec = mod(r, 2.0) * 0.5 + bouge * sin(uTemps * 0.6 + r * 1.3);
    vec2 c = vec2(floor(p.x - dec) + 0.5 + dec, r * 0.5); float d = length(p - c); if (d < 0.5) return vec2(d * 2.0, h1(vec2(c.x - dec, r)));
  }
  return vec2(1.0, 0.0);
}`;

const ESTAMPE = `${TETE}${SEIGAIHA}
float barre(vec2 p, float x0, float x1, float y, float r){ p.x = max(x0 - p.x, p.x - x1); return length(vec2(max(p.x, 0.0), p.y - y)) - r; }
float nuage(vec2 p, float t){ float d = barre(p, 0.0, 0.42, 0.0, 0.017); d = min(d, barre(p, 0.10, 0.55, 0.033, 0.017)); d = min(d, barre(p, -0.12, 0.26, -0.033, 0.017)); return d; }
float oiseau(vec2 p, float b){ p.x = abs(p.x); float y = 0.45 * p.x - 9.0 * p.x * p.x + b * p.x; return max(abs(p.y - y) - 0.0035 * smoothstep(0.05, 0.0, p.x) - 0.0006, p.x - 0.046); }
void main(){
  vec2 p = gl_FragCoord.xy / uTaille.y; float A = uTaille.x / uTaille.y, px = 1.2 / uTaille.y, x = p.x / A;
  p += (vec2(bruit(p * 38.0), bruit(p * 38.0 + 9.0)) - 0.5) * 0.0022;                       // la gouge tremble un peu
  vec3 papier = vec3(0.945, 0.900, 0.800), indigo = vec3(0.075, 0.150, 0.300), prusse = vec3(0.130, 0.290, 0.470), vermillon = vec3(0.855, 0.235, 0.140), encre = vec3(0.075, 0.065, 0.085);
  // le ciel : un dégradé essuyé à la main sur la planche
  vec3 c = mix(vec3(0.965, 0.745, 0.500), papier, smoothstep(0.36, 0.70, p.y)); c = mix(c, prusse, smoothstep(0.80, 0.93, p.y + 0.012 * fbm(p * 7.0))); c = mix(c, indigo, smoothstep(0.90, 1.0, p.y));
  vec2 s = vec2(A * 0.60, 0.665); float ds = length(p - s);
  c = mix(c, vermillon * mix(0.93, 1.06, smoothstep(0.55, 0.80, p.y)), smoothstep(px, -px, ds - 0.158));
  // la montagne
  float cx = A * 0.47, u = p.x - cx, dents = 0.006 * bruit(vec2(p.x * 60.0, 3.0));
  float ligne = 0.622 - 0.60 * pow(max(abs(u + 0.012) - 0.032, 0.0), 0.78) * 0.92 - dents - 0.004 * sin(u * 90.0) * step(abs(u), 0.05), dm = p.y - ligne, dans = smoothstep(px, -px, dm);
  float pente = u / max(0.665 - p.y, 0.02), stries = fbm(vec2(pente * 9.0, p.y * 2.0));
  vec3 mont = mix(vec3(0.250, 0.400, 0.520), indigo * 1.12, smoothstep(0.34, 0.62, p.y)); mont = mix(mont, mont * 0.80, smoothstep(0.45, 0.62, stries) * 0.65);
  float neige = smoothstep(0.004, -0.004, (0.525 + 0.085 * (bruit(vec2(pente * 13.0, 1.0)) - 0.5) + 0.040 * (bruit(vec2(pente * 34.0, 5.0)) - 0.5)) - p.y);
  mont = mix(mont, papier * 1.03 - 0.10 * smoothstep(0.50, 0.75, stries), neige); mont = mix(mont, papier, smoothstep(0.40, 0.30, p.y) * 0.85);
  c = mix(c, mont, dans); c = mix(c, encre, smoothstep(0.0024, 0.0008, abs(dm)) * 0.75);
  // les bandes de brume
  float t = uTemps * 0.006;
  float n1 = nuage(p - vec2(A * -0.10 + 0.05 * sin(t * 2.0), 0.402), t), n2 = nuage(vec2(A - p.x, p.y) - vec2(A * -0.06 + 0.05 * cos(t * 2.4), 0.470), t), n3 = nuage(p - vec2(A * 0.50 + 0.04 * sin(t * 1.7 + 1.0), 0.795), t);
  float n = min(n1, min(n2, n3)); c = mix(c, papier * 1.01, smoothstep(px, -px, n)); c = mix(c, encre, smoothstep(0.0019, 0.0006, abs(n)) * 0.55);
  // la mer
  float houle = 0.338 + 0.006 * sin(p.x * 14.0 + uTemps * 0.5); vec2 e = ecaille(vec2(p.x, p.y) * 9.5 + vec2(uTemps * 0.035, 0.12 * sin(uTemps * 0.4)), 0.06);
  float an = fract(e.x * 3.5 + 0.12), trait = smoothstep(0.16, 0.24, an) * smoothstep(0.62, 0.54, an);
  vec3 mer = mix(mix(prusse, indigo, smoothstep(0.32, 0.0, p.y)), papier, trait * mix(0.86, 0.42, smoothstep(0.30, 0.0, p.y))); mer = mix(mer, encre, smoothstep(0.955, 0.985, e.x) * 0.7);
  mer = mix(mer, vermillon, step(0.965, e.y) * step(e.x, 0.97) * (1.0 - trait));
  c = mix(c, mer, smoothstep(px, -px, p.y - houle)); c = mix(c, encre, smoothstep(0.0028, 0.0010, abs(p.y - houle)) * 0.8);
  for (int i = 0; i < 4; i++) { float f = float(i); vec2 q = p - vec2(A * (0.20 + 0.10 * f) + 0.012 * sin(uTemps * 0.3 + f), 0.730 + 0.026 * sin(f * 2.3) + 0.004 * sin(uTemps * 0.9 + f)); c = mix(c, encre, smoothstep(px, -px, oiseau(q * (1.25 + 0.2 * f), 0.35 * sin(uTemps * 1.7 + f * 1.9)))); }
  // le bois de la planche, le papier et l'encre qui manque par endroits
  float bois = fbm(vec2(p.x * 5.0 + 0.6 * fbm(p * 2.0), p.y * 90.0)); c *= 0.93 + 0.13 * bois; c = mix(c, papier, smoothstep(0.70, 0.82, fbm(p * 60.0)) * 0.42);
  c *= 0.965 + 0.07 * fbm(p * vec2(300.0, 190.0)); c *= mix(0.84, 1.0, smoothstep(0.0, 0.05, min(min(p.x, A - p.x), min(p.y, 1.0 - p.y)) + 0.012));
  sortie = vec4(c, 1.0);
}`;

// la nuit derrière le paravent : une lune rousse, des nuages d'or, un sol laqué
const FOND = `${TETE}${SEIGAIHA}
uniform vec2 uLune; uniform float uSol, uEch;
void main(){
  vec2 px = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y), q = px / uEch; float sol = uSol / uEch;
  vec3 c = mix(vec3(0.020, 0.030, 0.070), vec3(0.060, 0.070, 0.135), smoothstep(0.0, sol, q.y));
  vec2 l = q - uLune / uEch; float d = length(l), g = fbm(l * 5.0 + 3.0);
  c = mix(c, vec3(0.760, 0.170, 0.095) * (0.72 + 0.42 * g) * mix(1.0, 0.35, smoothstep(-0.1, 0.36, l.y)), smoothstep(0.004, -0.004, d - 0.36)); c += vec3(0.20, 0.045, 0.02) * exp(-max(d - 0.36, 0.0) * 4.5);
  float voile = 0.0; for (int i = 0; i < 4; i++) { float f = float(i), y = sol * (0.24 + 0.17 * f) + 0.015 * sin(uTemps * 0.1 + f), larg = 0.26 + 0.16 * h1(vec2(f, 2.0)), cx = uTaille.x / uEch * fract(0.23 + 0.37 * f) + 0.06 * sin(uTemps * 0.05 + f * 2.0); vec2 r = vec2(max(abs(q.x - cx) - larg, 0.0), q.y - y); voile = max(voile, smoothstep(0.003, -0.003, length(r) - 0.017)); r = vec2(max(abs(q.x - cx - 0.13) - larg * 0.7, 0.0), q.y - y - 0.033); voile = max(voile, smoothstep(0.003, -0.003, length(r) - 0.017)); }
  c = mix(c, vec3(0.42, 0.29, 0.13) * (0.55 + 0.6 * fbm(q * 26.0)), voile * 0.42);
  if (q.y > sol) {
    float f = (q.y - sol) / max(uTaille.y / uEch - sol, 0.01); c = mix(vec3(0.030, 0.034, 0.062), vec3(0.010, 0.012, 0.024), f); c += vec3(0.30, 0.07, 0.03) * exp(-abs(l.x) * 3.2) * (1.0 - f) * 0.20;
    vec2 e = ecaille(vec2((q.x - uLune.x / uEch) / (0.5 + 1.1 * f), 1.0 / (0.20 + f)) * vec2(5.0, 3.2), 0.0); float an = fract(e.x * 3.5 + 0.12); c += vec3(0.50, 0.34, 0.15) * smoothstep(0.30, 0.38, an) * smoothstep(0.54, 0.46, an) * 0.10 * smoothstep(0.0, 0.25, f);
  }
  sortie = vec4(c, 1.0);
}`;
const VS_PANNEAU = `#version 300 es
in vec4 p; in vec4 aUv; in vec2 aPli; out vec2 vUv, vImg; out vec2 vPli; out vec2 vEcran;
void main(){ gl_Position = vec4(p.xy * p.w, 0.0, p.w); vUv = aUv.xy; vImg = aUv.zw; vPli = aPli; vEcran = p.xy; }`;
const PANNEAU = `${TETE}
in vec2 vUv, vImg, vPli, vEcran; uniform sampler2D uPhoto; uniform float uPret, uReflet, uVif; uniform vec2 uLampe;
void main(){
  float larg = vPli.y, a = vPli.x, bx = min(vUv.x, 1.0 - vUv.x) * larg, by = min(vUv.y, 1.0 - vUv.y), b = min(bx, by), aa = fwidth(b) + 1e-5;
  vec3 c = mix(vec3(0.075, 0.070, 0.085), texture(uPhoto, vImg).rgb, uPret);
  c *= 0.955 + 0.09 * fbm(vImg * vec2(420.0, 260.0));                                      // le grain du washi
  float lum = 0.60 + 0.46 * cos(a - 0.42), ombre = 1.0 - 0.42 * abs(sin(a)) * exp(-bx * 16.0);
  vec2 d = (vEcran - uLampe) * vec2(uTaille.x / uTaille.y, 1.0); float lampe = exp(-dot(d, d) * 5.0);
  c *= min(lum * ombre + lampe * 0.20, 1.05) * uVif; c += vec3(1.0, 0.62, 0.30) * lampe * 0.035;
  vec3 laque = vec3(0.045, 0.018, 0.016) + vec3(0.30, 0.16, 0.10) * lampe * 0.5 + 0.05 * max(cos(a - 0.42), 0.0);
  vec3 or = vec3(0.86, 0.62, 0.28) * (0.42 + 0.5 * lum + 1.1 * lampe);
  c = mix(or, c, smoothstep(0.0150 - aa, 0.0150 + aa, b)); c = mix(laque, c, smoothstep(0.0112 - aa, 0.0112 + aa, b));
  float al = 1.0; if (uReflet > 0.5) { float loin = 1.0 - vUv.y; al = 0.34 * exp(-loin * 4.2); c *= 0.8; }
  sortie = vec4(c, al);
}`;
const LUCIOLES = { vs: `#version 300 es
in vec4 p; uniform vec2 uTaille; uniform float uTemps, uPoint; out float vA;
void main(){ float t = uTemps * (0.05 + 0.05 * p.z); vec2 q = p.xy + vec2(0.06 * sin(t * 6.0 + p.w * 40.0) + 0.03 * sin(t * 13.0 + p.z * 9.0), 0.07 * sin(t * 5.0 + p.z * 30.0)); vA = pow(max(0.0, sin(uTemps * (0.5 + p.z * 0.7) + p.w * 60.0)), 3.0); gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = uPoint * (0.6 + p.z); }`, fs: `#version 300 es
precision highp float; in float vA; out vec4 sortie; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0, a = exp(-d * d * 7.0) * vA; sortie = vec4(vec3(1.0, 0.86, 0.42) * a, 0.0); }` };
const CLAIR = `#version 300 es
precision highp float; out vec4 sortie; uniform sampler2D uImage; uniform vec2 uTaille; uniform float uSeuil;
void main(){ vec3 c = texture(uImage, gl_FragCoord.xy / uTaille).rgb; float l = max(c.r, max(c.g, c.b)); float chaud = smoothstep(0.12, 0.50, c.r - c.b); sortie = vec4(c * smoothstep(uSeuil, uSeuil + 0.30, l) * mix(0.10, 1.0, chaud), 1.0); }`      // surtout les lumières chaudes : un ciel clair ne doit pas brûler;
const FLOU = `#version 300 es
precision highp float; out vec4 sortie; uniform sampler2D uImage; uniform vec2 uTaille, uPas; uniform float uGain;
void main(){ vec2 u = gl_FragCoord.xy / uTaille; vec3 s = texture(uImage, u).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 d = vec2(i < 2 ? -1.0 : 1.0, (i & 1) == 0 ? -1.0 : 1.0); s += texture(uImage, u + d * uPas).rgb * 2.0; s += texture(uImage, u + vec2(i == 0 ? 1.0 : i == 1 ? -1.0 : 0.0, i == 2 ? 1.0 : i == 3 ? -1.0 : 0.0) * uPas * 2.0).rgb; } sortie = vec4(s / 16.0 * uGain, 1.0); }`;
const FINAL = `${TETE}
uniform sampler2D uImage, uHalo; uniform float uForce;
void main(){
  vec2 u = gl_FragCoord.xy / uTaille, d = (u - 0.5); float bord = dot(d, d); vec2 o = d * bord * 0.010;
  vec3 c = vec3(texture(uImage, u + o).r, texture(uImage, u).g, texture(uImage, u - o).b), h = texture(uHalo, u).rgb;
  c += h * vec3(1.0, 0.72, 0.52) * uForce; c = c / (1.0 + max(max(c.r, max(c.g, c.b)) - 0.92, 0.0));       // les lumières débordent, un peu plus chaudes
  c *= 1.0 - 0.55 * smoothstep(0.12, 0.62, bord); c += (h1(gl_FragCoord.xy + fract(uTemps) * 91.0) - 0.5) * 0.034; sortie = vec4(c, 1.0);
}`;
// Le paysage du bas de page : un ciel, un temple, un jardin, chacun à sa profondeur, éclairés par le soleil derrière et par une lampe que la souris promène
// entre le temple et le jardin. Elle éclaire donc le temple de face et ne fait que dessiner le contour des arbres.
const PAYSAGE = `${TETE.replace('out vec4 sortie;', 'layout(location = 0) out vec4 sortie; layout(location = 1) out vec4 trace;')}
uniform sampler2D uJardin, uJardinN, uTemple, uTempleN, uCiel; uniform vec2 uOeil, uLampe; uniform vec4 uCadre; uniform float uPret;
const vec3 OR = vec3(1.0, 0.79, 0.56); const float F = 1.77778;
// trace : ce dont l'encre a besoin (quantité d'encre, distance, relief)
float encre(vec3 alb, float bas, float haut){ return 1.0 - smoothstep(bas, haut, pow(dot(alb, vec3(0.3, 0.59, 0.11)), 0.42)); }
vec3 lin(vec3 c){ return c * c * (0.35 + 0.65 * c) + c * 0.012; }
vec2 roule;
vec3 ciel(vec2 u, float flou){
  vec2 v = (u - 0.5) / 1.10 + 0.5 + uOeil * 0.004 + roule;       // les nuages roulent à peine
  vec3 c = lin(textureLod(uCiel, clamp(v, 0.003, 0.997), flou).rgb); c = pow(c, vec3(0.80)); float l = dot(c, vec3(0.3, 0.59, 0.11)); return mix(vec3(l), c, 0.74) * mix(vec3(0.94, 0.97, 1.06), vec3(1.03, 0.95, 0.85), smoothstep(0.10, 0.60, l)) * (0.40 - 0.10 * l);
}
vec2 uvTemple(vec2 u){ return (u - vec2(0.5, 0.60)) / 1.050 + vec2(0.5, 0.60) - vec2(0.0, 0.0530) + uOeil * 0.0095; }
// ce que le ciel envoie dans une direction : chaud à gauche, froid à droite
vec3 ambiance(vec2 u, vec3 n){ return lin(textureLod(uCiel, clamp(vec2(u.x, u.y * 0.55) + vec2(n.x, -n.y) * 0.26, 0.02, 0.98), 6.0).rgb) * vec3(0.90, 0.95, 1.06); }
vec2 uvJardin(vec2 u){
  vec2 v = (u - vec2(0.5, 0.70)) / 1.056 + vec2(0.5, 0.70) + uOeil * 0.0230;
  float arbre = smoothstep(0.235, 0.10, v.x) * smoothstep(0.80, 0.34, v.y) + smoothstep(0.775, 0.86, v.x) * smoothstep(0.80, 0.34, v.y);
  float souffle = sin(uTemps * 0.55 + v.y * 5.0) * 0.6 + sin(uTemps * 0.23) * 0.4; v.x += arbre * (0.0011 * souffle + 0.0006 * sin(uTemps * 1.7 + v.x * 60.0 + v.y * 40.0)); v.y += arbre * 0.0005 * sin(uTemps * 1.3 + v.x * 75.0); return v;
}
vec4 lire(sampler2D t, vec2 v){ vec4 c = texture(t, clamp(v, 0.001, 0.999)); return c * step(-0.004, v.y) * step(v.y, 1.02); }
vec3 normale(vec3 t){ vec3 n = t * 2.0 - 1.0; return n / max(length(n), 1e-3); }
// une matière mate avec un léger lustre ; alb : couleur, n : normale, z : profondeur du point (0 = temple, 1 = objectif)
vec3 eclairer(vec3 alb, vec3 n, vec2 u, float z, float feuille, float lustre, vec3 brume){
  vec3 pos = vec3((u.x - 0.5) * F, 0.5 - u.y, z), S = normalize(vec3(-0.80, 0.52, 0.05)), V = normalize(vec3(0.0, 0.0, 1.9) - pos);
  float ns = dot(n, S), sol = max(ns, 0.0), rase = pow(max(dot(n.xy, normalize(S.xy)), 0.0), 2.0);
  vec3 amb = ambiance(u, n), c = alb * (vec3(0.400, 0.400, 0.425) + amb * (0.95 + 0.35 * n.y) + OR * (sol * 0.50 + rase * 0.16));
  c += amb * pow(1.0 - max(n.z, 0.0), 3.0) * 0.10;                                            // le ciel glisse sur les arêtes
  c += OR * lustre * (0.35 * pow(max(dot(n, normalize(S + V)), 0.0), 26.0) + 0.06 * rase);
  vec3 L = vec3(uLampe.x, uLampe.y, 0.27) - pos; float d2 = dot(L, L), att = 1.0 / (0.085 + d2 * 2.6 + d2 * d2 * 5.0); L /= sqrt(d2);
  float nl = max(dot(n, L), 0.0), tr = max(dot(-n, L), 0.0) * feuille, bord = pow(1.0 - max(n.z, 0.0), 2.0) * max(dot(n.xy, normalize(L.xy + 1e-4)), 0.0);
  c += alb * OR * att * (0.60 * nl + 0.13 * tr + 0.30 * bord + 0.045) * vec3(1.0, 0.94, 0.86);
  c += OR * att * lustre * 0.22 * pow(max(dot(n, normalize(L + V)), 0.0), 34.0);
  return c;
}
float poussiere(vec2 q, float pas, float t, float g){ q += vec2(uTemps * 0.006, -uTemps * 0.0045) * (1.0 + g * 0.2) + 0.015 * vec2(sin(uTemps * 0.21 + g), cos(uTemps * 0.17 + g)); vec2 i = floor(q / pas), f = fract(q / pas) - 0.5; float a = h1(i + g * 17.0), b = h1(i + g * 31.0 + 5.0); vec2 d = f - (vec2(a, b) - 0.5) * 0.7; float r = t * (0.35 + a * a); return step(0.45, h1(i + g * 3.1 + 9.0)) * smoothstep(r, r * 0.25, length(d)) * (0.5 + 0.5 * sin(uTemps * (0.5 + a) + b * 60.0)); }
void main(){
  vec2 e = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y) / uTaille, u = uCadre.xy + (e - 0.5) * uCadre.zw, q = vec2((u.x - 0.5) * F, 0.5 - u.y);
  roule = (vec2(fbm(u * 3.0 + vec2(uTemps * 0.012, 0.0)), fbm(u * 3.0 + vec2(4.0, uTemps * 0.010))) - 0.5) * 0.011;
  vec3 c = ciel(u, 0.0), flou = ciel(u, 5.0); vec2 vl = q - uLampe; float dl = dot(vl, vl), halo = exp(-dl * 26.0) * 0.55 + exp(-dl * 5.5) * 0.26;
  c += OR * halo * 0.07; float gris = dot(flou * 0.35 + c * 0.65, vec3(0.333)); vec4 T = vec4(0.27 * (1.0 - smoothstep(0.0, 0.20, gris)) * smoothstep(0.25, 0.75, fbm(u * vec2(3.0, 5.0) + 2.0) + 0.12), 0.0, 0.5, 0.5);
  // le temple, un peu pris dans l'air
  vec2 t = uvTemple(u); vec4 a = lire(uTemple, t); float sol = u.y;
  float brume = fbm(vec2(u.x * 3.2 - uTemps * 0.018, u.y * 8.0 + uTemps * 0.006)), nappe = smoothstep(0.52, 0.84, sol) * smoothstep(0.20, 0.78, brume) * 0.8;
  if (a.a > 0.003) { vec3 alb = lin(a.rgb / a.a), n = normale(texture(uTempleN, t).rgb); float toit = smoothstep(0.30, 0.75, n.y);
    vec3 k = eclairer(alb, n, u, 0.0, 0.0, mix(0.10, 0.42, toit), flou);
    vec2 px = t * vec2(1344.0, 756.0); float lant = exp(-dot(px - vec2(1189.0, 437.0), px - vec2(1189.0, 437.0)) / 16.0) + exp(-dot(px - vec2(1078.0, 450.0), px - vec2(1078.0, 450.0)) / 12.0); k += OR * lant * (0.34 + 0.10 * bruit(vec2(uTemps * 2.0, 1.0)));
    k = mix(k, flou + 0.006, 0.04 + 0.05 * smoothstep(0.75, 0.40, t.x)); c = mix(c, k, a.a); T = mix(T, vec4(encre(alb * (0.75 + 0.9 * max(n.y, 0.0)), 0.16, 0.78) * 0.92 - 0.10 * lant, 0.45, n.xy * 0.5 + 0.5), a.a); }
  // la fumée de l'encens monte du grand brûloir
  float hf = (0.800 - u.y - uOeil.y * 0.0095) / 0.42; if (hf > 0.0 && hf < 1.0) { float cx = 0.6225 - uOeil.x * 0.0095 + 0.030 * hf * hf + (0.010 + 0.055 * hf) * (bruit(vec2(hf * 3.2 - uTemps * 0.16, 3.0)) - 0.5) * 2.0 * smoothstep(0.0, 0.25, hf), w = 0.0035 + 0.030 * hf, dx = (u.x - cx) / w; float fil = exp(-dx * dx) * (0.35 + 0.9 * fbm(vec2(dx * 1.1, hf * 5.0 - uTemps * 0.30))) * (1.0 - hf) * (1.0 - hf) * smoothstep(0.0, 0.05, hf); c = mix(c, flou * 1.15 + OR * (0.05 + halo * 0.35), clamp(fil * 0.42, 0.0, 1.0)); T.r *= 1.0 - clamp(fil * 0.8, 0.0, 0.8); }
  // une nappe de brume entre le temple et le jardin, que la lampe allume
  c = mix(c, flou * 0.95 + vec3(0.020, 0.014, 0.010) + OR * halo * 0.40, nappe * 0.30); c += OR * halo * (0.05 + 0.13 * brume);
  float devant = 0.0;
  vec2 g = uvJardin(u); vec4 j = lire(uJardin, g);
  if (j.a > 0.003) {
    vec3 alb = lin(j.rgb / j.a); vec4 r = texture(uJardinN, clamp(g, 0.001, 0.999)); vec3 n = normale(r.rgb); float eau = 1.0 - r.a, z = mix(0.10, 0.62, smoothstep(0.80, 1.0, g.y)), feuille = smoothstep(0.02, 0.10, (alb.g - alb.b) / (alb.r + alb.g + alb.b + 0.02)) * smoothstep(0.60, 0.25, max(alb.r, alb.g));
    if (g.y < 0.80) z = 0.40; vec3 k = eclairer(alb, n, u, z, feuille, 0.16 * (1.0 - feuille), flou);
    if (eau > 0.02) {                                                       // l'étang : le ciel et la pagode à l'envers, étirés, troublés par des rides
      float loin = (g.y - 0.812) / 0.13; vec2 o = vec2(bruit(vec2(g.x * 34.0 + uTemps * 0.25, g.y * 190.0 - uTemps * 0.9)), bruit(vec2(g.x * 26.0 - 9.0, g.y * 150.0 + uTemps * 0.7))) - 0.5;
      vec2 m = vec2(u.x + o.x * 0.020 * (0.35 + loin), 0.795 - max(loin, 0.0) * 0.62 + o.y * 0.055); vec3 w = ciel(m, 2.0); vec2 mt = uvTemple(m); vec4 at = textureLod(uTemple, clamp(mt, 0.001, 0.999), 1.0); if (at.a > 0.01) w = mix(w, lin(at.rgb / at.a) * (0.42 + flou), at.a);
      vec2 ll = vec2(q.x - uLampe.x + o.x * 0.10, (0.5 - m.y) - uLampe.y); w += OR * exp(-dot(ll, ll) * vec2(1.0).x * 16.0) * 0.42; float eclat = smoothstep(0.30, 0.50, o.y + 0.5 * o.x) * 0.22; k = mix(k, alb * 0.55 + w * 0.27 + (w + 0.03) * eclat * 0.6, eau); }
    // une flamme dans chaque lanterne de pierre
    vec2 px = g * vec2(1344.0, 756.0); vec2 b1 = abs(px - vec2(683.0, 542.5)), b2 = abs(px - vec2(1082.0, 536.5)); float feu = smoothstep(12.0, 8.0, b1.x) * smoothstep(12.0, 8.5, b1.y) + smoothstep(13.0, 9.0, b2.x) * smoothstep(11.0, 8.0, b2.y), vac = 0.82 + 0.18 * bruit(vec2(uTemps * 3.1, floor(g.x * 2.0) * 9.0));
    k += vec3(1.0, 0.40, 0.10) * feu * smoothstep(0.085, 0.012, dot(alb, vec3(0.333))) * 0.95 * vac; k += alb * vec3(1.0, 0.50, 0.18) * vac * (exp(-dot(px - vec2(683.0, 542.5), px - vec2(683.0, 542.5)) / 2600.0) + exp(-dot(px - vec2(1082.0, 536.5), px - vec2(1082.0, 536.5)) / 3600.0)) * 0.9;
    k *= mix(1.0, 0.72, smoothstep(0.92, 1.0, g.y)); c = mix(c, k, j.a); devant = j.a; float en = mix(encre(alb * (0.85 + 0.7 * max(n.y, 0.0)), 0.12, 0.66), 0.16 + 0.55 * encre(k, 0.18, 0.62), eau) * (1.0 - 0.9 * feu); T = mix(T, vec4(en, 1.0, mix(n.xy * 0.5 + 0.5, vec2(0.5), max(feuille * 0.75, eau))), j.a);
  }
  // des poussières dans la lumière, plus grosses et plus floues près de l'objectif
  vec3 lueur = flou * 0.9 + OR * halo * 0.9; vec2 p = q + vec2(uOeil.x, -uOeil.y) * 0.010;
  c += lueur * (poussiere(p, 0.055, 0.050, 1.0) * 0.9 * (1.0 - devant) + poussiere(p + vec2(uOeil.x, -uOeil.y) * 0.030, 0.120, 0.034, 2.0) * 0.45);
  T.r *= 1.0 - 0.55 * nappe * (1.0 - devant); T.r *= 1.0 - min(halo * 0.42, 0.34); trace = clamp(T, 0.0, 1.0);      // la lampe éclaircit aussi l'encre
  sortie = vec4(max(c, 0.0) * max(uPret, 1.0), max(devant, a.a * 0.85));
}`;
// les rayons : on remonte vers le soleil, puis vers la lampe, en comptant la lumière que rien n'arrête
const RAYONS = `${TETE}
uniform sampler2D uImage; uniform vec2 uA, uB;
vec3 vers(vec2 u, vec2 s, float portee, float seuil){ vec2 d = (s - u) * portee / 24.0; float j = h1(gl_FragCoord.xy + fract(uTemps) * 7.0), p = 1.0; vec3 t = vec3(0.0); for (int i = 0; i < 24; i++) { vec4 e = texture(uImage, clamp(u + d * (float(i) + j), 0.002, 0.998)); t += max(min(e.rgb, 1.8) - seuil, 0.0) * (1.0 - e.a) * p; p *= 0.955; } return t / 24.0; }
void main(){ vec2 u = gl_FragCoord.xy / uTaille, v = (u - uB) * vec2(uTaille.x / uTaille.y, 1.0); sortie = vec4(vers(u, uA, 0.70, 0.12) * 1.0 + vers(u, uB, 0.55, 0.04) * 0.45 * exp(-dot(v, v) * 6.0), 1.0); }`;
// Le passage du pinceau : R la couleur posée, G l'eau encore fraîche. La couleur suit le trajet de la souris, puis gagne un peu le papier tant qu'il est mouillé.
const PEINT = `${TETE}
uniform sampler2D uAvant; uniform vec4 uTrait; uniform float uForce, uRayon, uPas, uFormat;
void main(){
  vec2 u = gl_FragCoord.xy / uTaille, x = 1.0 / uTaille, q = vec2(u.x, 1.0 - u.y) * vec2(uFormat, 1.0), a = uTrait.xy * vec2(uFormat, 1.0), b = uTrait.zw * vec2(uFormat, 1.0), d = b - a; vec4 m = texture(uAvant, u);
  float n = fbm(q * 5.0 + 3.0), fin = bruit(q * 38.0); vec4 h = texture(uAvant, u + vec2(x.x, 0.0)), g = texture(uAvant, u - vec2(x.x, 0.0)), k = texture(uAvant, u + vec2(0.0, x.y)), l = texture(uAvant, u - vec2(0.0, x.y));
  float voisin = max(max(h.r, g.r), max(k.r, l.r)), eau = (h.g + g.g + k.g + l.g) * 0.25, gagne = clamp(uPas * 34.0 * max(m.g, eau) * smoothstep(0.34, 0.62, n * 0.7 + fin * 0.3), 0.0, 1.0);
  float r = mix(m.r, max(m.r, voisin * 0.992), gagne), w = mix(m.g, max(m.g, eau), 0.5) * exp(-uPas * 1.15);
  float t = clamp(dot(q - a, d) / max(dot(d, d), 1e-6), 0.0, 1.0), loin = length(q - a - d * t) / (uRayon * (0.72 + 0.56 * n)), pose = smoothstep(1.0, 0.45, loin + (fin - 0.5) * 0.22) * uForce;
  sortie = vec4(max(r, pose), max(w, pose), 0.0, 1.0);
}`;
const TIRAGE = `${TETE}
uniform sampler2D uImage, uHalo, uRayons, uTrace, uPeint; uniform vec2 uLueur; uniform float uPret, uUn;
vec3 film(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main(){
  vec2 u = gl_FragCoord.xy / uTaille, e = vec2(u.x, 1.0 - u.y), d = u - 0.5, px = uUn / uTaille; float A = uTaille.x / uTaille.y, r2 = dot(d * vec2(A, 1.0), d * vec2(A, 1.0)); vec2 q = e * vec2(A, 1.0);
  /* ---- en couleur */
  vec2 o = d * r2 * 0.0014; vec4 m = texture(uImage, u); vec3 halo = texture(uHalo, u).rgb;
  vec3 c = vec3(texture(uImage, u + o).r, m.g, texture(uImage, u - o).b) + halo * vec3(0.13, 0.135, 0.14) + texture(uRayons, u).rgb * mix(0.13, 0.04, m.a) * vec3(0.98, 0.97, 0.98);
  c = pow(film(c * 1.12), vec3(1.0 / 2.2)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.34); float l = dot(c, vec3(0.3, 0.59, 0.11)); c += vec3(-0.004, 0.003, 0.012) * (1.0 - smoothstep(0.0, 0.35, l)); c *= 1.0 - 0.22 * smoothstep(0.25, 1.10, r2);
  /* ---- à l'encre, sur le papier de la page */
  float grain = fbm(q * vec2(90.0, 420.0)), fibre = fbm(q * vec2(7.0, 5.0) + 11.0), tache = fbm(q * 13.0); vec2 w = (vec2(bruit(q * 60.0), bruit(q * 60.0 + 9.0)) - 0.5) * px * 2.6, v = u + w;
  vec4 T = texture(uTrace, v), g1 = texture(uTrace, v + vec2(px.x, 0.0)), g2 = texture(uTrace, v - vec2(px.x, 0.0)), g3 = texture(uTrace, v + vec2(0.0, px.y)), g4 = texture(uTrace, v - vec2(0.0, px.y));
  float bordE = abs(g1.r - g2.r) + abs(g3.r - g4.r), bordZ = abs(g1.g - g2.g) + abs(g3.g - g4.g), bordN = length(g1.ba - g2.ba) + length(g3.ba - g4.ba), pres = mix(0.55, 1.0, smoothstep(0.3, 0.9, T.g));
  float ligne = smoothstep(0.24, 0.80, bordE * 0.60 + bordZ * 1.25 + bordN * 0.50) * pres * mix(0.55, 1.0, smoothstep(0.30, 0.62, fibre + 0.18 * grain));
  vec4 F = (texture(uTrace, v + px * vec2(3.0, 2.0)) + texture(uTrace, v + px * vec2(-2.0, 3.0)) + texture(uTrace, v + px * vec2(-3.0, -2.0)) + texture(uTrace, v + px * vec2(2.0, -3.0))) * 0.25; float s = F.r * 0.62 + T.r * 0.38 + (tache - 0.5) * 0.20 * step(0.02, F.r);
  // des lavis superposés : une nuance continue, et le bord de chaque passage
  float a1 = smoothstep(0.10, 0.22, s), a2 = smoothstep(0.42, 0.52, s), a3 = smoothstep(0.70, 0.80, s), D = a1 * 0.07 + a2 * 0.10 + a3 * 0.14 + 0.66 * pow(clamp(mix(s, T.r, 0.55), 0.0, 1.0), 1.45); D += 0.10 * (a1 * (1.0 - a1) + a2 * (1.0 - a2) + a3 * (1.0 - a3)); D *= 0.74 + 0.52 * fbm(q * 4.0 + 5.0); D *= mix(0.72, 1.0, smoothstep(0.3, 0.9, T.g));
  D *= 1.0 - 0.30 * smoothstep(0.52, 0.80, fbm(q * vec2(26.0, 34.0))) * a1;                // l'encre prend moins par endroits
  D = clamp(max(D, ligne * mix(0.62, 0.90, T.r)), 0.0, 0.96) * uPret;
  vec2 vl = (e - uLueur) * vec2(A, 1.0); float lampe = exp(-dot(vl, vl) * 5.0);
  vec3 papier = vec3(0.937, 0.898, 0.816) * (0.975 + 0.05 * grain) * mix(vec3(0.985), vec3(1.035, 1.020, 0.975), lampe), n = mix(papier, vec3(0.085, 0.078, 0.090), D);
  /* ---- le pinceau est passé : le lavis de couleur recouvre l'encre, plus dense sur son bord */
  float bh = fbm(vec2(q.x * 5.0, 2.0)), marge = smoothstep(0.0, 0.050, e.y - 0.018 - 0.045 * bh); vec4 P = texture(uPeint, u); float seuil = P.r + (tache - 0.5) * 0.42 + (grain - 0.5) * 0.16, p = smoothstep(0.36, 0.60, seuil) * marge * step(0.004, P.r), lisere = smoothstep(0.30, 0.42, seuil) * smoothstep(0.80, 0.46, seuil) * marge * step(0.004, P.r);
  vec3 aqua = mix(n * mix(vec3(1.0), c * 1.15 + 0.10, 0.85), c, smoothstep(0.35, 0.95, p)); n = mix(n, papier, (1.0 - marge) * 0.9);
  c = mix(n, aqua, p); c *= 1.0 - 0.16 * lisere; c = mix(c, c * 1.04 + 0.012, P.g * p * 0.6);
  // en bas, l'encre recouvre tout et rejoint le noir de la page
  float fond = smoothstep(0.0, 0.055, e.y - 0.930 - 0.075 * (fbm(vec2(q.x * 4.0, 7.0)) - 0.35) - 0.018 * (grain - 0.5)); c = mix(c, vec3(0.039, 0.043, 0.055), fond);
  c += (h1(gl_FragCoord.xy + fract(uTemps) * 91.0) - 0.5) * 0.020; sortie = vec4(c, 1.0);
}`;
// l'encre gagne la page depuis l'endroit touché, et la photo apparaît dedans
const ENCRE = `${TETE}
uniform sampler2D uA, uB; uniform vec4 uRa, uRb; uniform float uT, uFondA, uFondB, uAa, uAb; uniform vec2 uOrigine;
vec4 couche(sampler2D t, vec4 r, float la, float fond, vec2 p){ vec2 v = (p - r.xy) / r.zw; vec4 f = vec4(vec3(0.030, 0.027, 0.030) * fond, fond); if (la < 0.5 || v.x < 0.0 || v.y < 0.0 || v.x > 1.0 || v.y > 1.0) return f; return vec4(texture(t, v).rgb, 1.0); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y), q = p / uTaille.y, o = uOrigine / uTaille.y; float loin = length(vec2(max(o.x, uTaille.x / uTaille.y - o.x), max(o.y, 1.0 - o.y)));
  vec2 dv = vec2(fbm(q * 3.0), fbm(q * 3.0 + 7.0)); float n = fbm(q * 4.5 + dv * 1.6), fin = fbm(q * 26.0 + dv * 4.0);
  float av = uT * (loin + 0.62) - 0.06 - length(q - o) - (n - 0.5) * 0.62 - (fin - 0.5) * 0.10, m = smoothstep(0.0, 0.035, av), encre = m * (1.0 - smoothstep(0.02, 0.34, av)), aureole = smoothstep(-0.05, 0.0, av) * (1.0 - m);
  vec4 a = couche(uA, uRa, uAa, uFondA, p), b = couche(uB, uRb, uAb, uFondB, p); b.rgb = mix(b.rgb, vec3(0.022, 0.018, 0.026) * b.a, encre * 0.96); vec4 c = mix(a, b, m); c.rgb *= 1.0 - aureole * 0.5; c = max(c, vec4(0.0, 0.0, 0.0, aureole * 0.4 * step(0.001, uT))); sortie = c;
}`;

// Un kanji au pinceau. La carte (encre.webp) dit, pour chaque point, où il est dans le caractère : distance au bord de l'encre,
// place le long du trait, place en travers, numéro du trait. Le reste est ici : les poils, l'encre qui s'épuise, le papier qui boit.
const PINCEAU = `${TETE}
uniform sampler2D uCarte; uniform float uNum, uAge, uGraine; uniform float uDebut[12], uDuree[12], uLong[12];
ivec2 place(ivec2 c, int bas){ return ivec2(clamp(c.x, 0, 319) + int(uNum) * 320, clamp(c.y, 0, 319) + bas * 320); }
int trait(ivec2 c){ return int(texelFetch(uCarte, place(c, 1), 0).r * 255.0 / 16.0); }
void main(){
  vec2 u = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y) / uTaille, b = u * 117.0;
  b += (vec2(bruit(b * 0.9 + uGraine), bruit(b * 0.9 + 40.0 + uGraine)) - 0.5) * 0.9;                 // la main n'est jamais parfaitement droite
  vec2 q = b / 117.0 * 320.0 - 0.5; ivec2 c = ivec2(floor(q)); vec2 f = fract(q); int n = trait(c + ivec2(step(0.5, f)));
  // entre quatre points de la carte, on ne mélange que ceux du même trait
  vec2 m = vec2(0.0); float sd = 0.0, poids = 0.0;
  for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1); vec3 t = texelFetch(uCarte, place(c + o, 0), 0).rgb; float w = mix(1.0 - f.x, f.x, float(o.x)) * mix(1.0 - f.y, f.y, float(o.y)); sd += w * t.r; if (trait(c + o) == n) { m += w * t.gb; poids += w; } }
  sd = (sd - 0.5) * 16.0; m /= max(poids, 1e-3); float L = uLong[n], s = m.x * 2.0 - 0.5, d = (m.y - 0.5) * 28.0, id = float(n) * 7.3 + uGraine, l = s * L;
  // où en est le pinceau sur ce trait
  float p = clamp((uAge - uDebut[n]) / uDuree[n], 0.0, 1.0); p = mix(p, p * p * (3.0 - 2.0 * p), 0.7); float commence = step(uDebut[n], uAge);
  float poils = bruit(vec2(d * 1.7 + id, l * 0.035 + id)), fins = bruit(vec2(d * 4.2 - id, l * 0.09)), tete = -9.0 + p * (L + 22.0), passe = tete - l + 3.5 * (poils - 0.5) - 0.030 * d * d;
  float la = commence * smoothstep(0.0, 1.2, passe), age = max(uAge - uDebut[n] - uDuree[n] * clamp((l + 9.0) / (L + 22.0), 0.0, 1.0), 0.0);
  // l'encre s'épuise : les poils s'écartent vers la fin du trait et le papier reparaît
  float sec = smoothstep(0.34, 1.02, s + 0.22 * (h1(vec2(id, 3.0)) - 0.5)) * smoothstep(22.0, 60.0, L), vif = sec * (0.55 + 0.45 * h1(vec2(id, 9.0)));
  float manque = smoothstep(0.02, 0.16, poils * 0.62 + fins * 0.38 - mix(0.0, 0.47, vif)); manque = mix(1.0, manque, smoothstep(0.02, 0.3, vif)); manque = max(manque, 0.86 * smoothstep(1.4, 0.2, abs(sd - 0.7)) * step(0.5, bruit(vec2(l * 0.25, id))) * step(0.0, sd));
  // le bord : franc là où l'encre est grasse, râpé là où elle manque, puis bu par les fibres
  float fibres = fbm(b * vec2(1.1, 1.9) + uGraine), boit = 1.0 - exp(-age * 1.6), bord = sd + (bruit(b * 2.2 + id) - 0.5) * 0.6 + (fins - 0.5) * 2.2 * vif + boit * (0.25 + 0.75 * smoothstep(0.50, 0.72, fibres));
  float corps = smoothstep(-0.12, 0.38, bord) * manque, halo = 0.34 * boit * exp(-max(-sd, 0.0) * 1.05) * smoothstep(0.36, 0.66, fibres) * step(sd, 0.6) * (1.0 - vif);
  // la densité : plus noire au bord et là où le pinceau s'est posé, plus légère au milieu
  float flaque = smoothstep(2.6, 0.2, sd), pose = exp(-max(l, 0.0) * 0.16), nuance = 0.91 + 0.09 * flaque + 0.08 * pose - 0.13 * smoothstep(0.42, 0.75, fbm(b * 0.16 + id)) - 0.05 * (1.0 - fins) - 0.08 * vif; nuance *= 0.94 + 0.10 * bruit(b * 5.5);
  float mouille = exp(-age * 1.7), a = clamp(corps * mix(nuance, 0.98, mouille * 0.8), 0.0, 1.0); a = max(a, halo * (1.0 - corps)) * la;
  vec3 encre = mix(vec3(0.050, 0.043, 0.050), vec3(0.105, 0.082, 0.076), smoothstep(0.95, 0.55, nuance)); encre += vec3(0.36, 0.38, 0.42) * mouille * corps * smoothstep(0.62, 0.80, bruit(vec2(d * 0.7 + id, l * 0.16))) * smoothstep(0.6, 2.4, sd) * 0.55;       // l'encre encore mouillée brille
  sortie = vec4(encre * a, a);
}`;

export async function creerScenes(vivante = () => true) {
  const gl = document.createElement('canvas').getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const P = await creerProgrammes(gl, { estampe: [VS_PLEIN, ESTAMPE], fond: [VS_PLEIN, FOND], clair: [VS_PLEIN, CLAIR], flou: [VS_PLEIN, FLOU], final: [VS_PLEIN, FINAL], paysage: [VS_PLEIN, PAYSAGE], rayons: [VS_PLEIN, RAYONS], tirage: [VS_PLEIN, TIRAGE], peint: [VS_PLEIN, PEINT], encre: [VS_PLEIN, ENCRE], pinceau: [VS_PLEIN, PINCEAU], lucioles: [LUCIOLES.vs, LUCIOLES.fs], panneau: [VS_PANNEAU, PANNEAU] });
  if (!P || !vivante()) { rendreContexte(gl); return null; }
  // trois jeux de sommets : le triangle plein écran, les panneaux, les lucioles
  const vaPlein = gl.createVertexArray(); gl.bindVertexArray(vaPlein); poserTriangle(gl);
  const vaPan = gl.createVertexArray(), tampon = gl.createBuffer(); gl.bindVertexArray(vaPan); gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
  const lu = gl.getAttribLocation(P.panneau.programme, 'aUv'), lp = gl.getAttribLocation(P.panneau.programme, 'aPli');
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 40, 0); gl.enableVertexAttribArray(lu); gl.vertexAttribPointer(lu, 4, gl.FLOAT, false, 40, 16); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 40, 32);
  const vaLuc = gl.createVertexArray(), N = 34; gl.bindVertexArray(vaLuc); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: N * 4 }, (_, i) => { const x = Math.sin(i * 127.1 + 3) * 43758.5453; return x - Math.floor(x); }), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  /* ---- les photos : chargées à la demande, décodées à côté, une seule envoyée par image */
  const photos = new Map(), file = [];
  const vide = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, vide); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 18, 20, 255]));
  let fini = false;
  function photo(nom, calque = false) {
    let e = photos.get(nom); if (e) return e; e = { tex: vide, pret: 0, la: false, w: 1, h: 1 }; photos.set(nom, e);
    fetch(`${PHOTOS}${nom}.webp`).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => createImageBitmap(b, { premultiplyAlpha: calque ? 'premultiply' : 'none', colorSpaceConversion: 'none' })).then((im) => { if (fini) im.close(); else file.push([e, im, calque]); }).catch(() => { photos.delete(nom); });
    return e;
  }
  function recevoir(dt) {
    const s = file.shift();
    if (s) { const [e, im, calque] = s; e.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, e.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, calque); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR }); e.w = im.width; e.h = im.height; e.la = true; im.close(); }
    for (const e of photos.values()) if (e.la && e.pret < 1) e.pret = Math.min(1, e.pret + dt / 0.7);
  }

  /* ---- la suite d'images de l'effet : la scène (lissée), puis cinq tailles de halo */
  const jeux = new Map();
  const large = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  const cible = (w, h, hdr = false) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); if (hdr && large) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); reglerTexture(gl); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  function jeu(cle, w, h) {
    let j = jeux.get(cle); if (j && j.w === w && j.h === h) return j;
    if (j) { gl.deleteRenderbuffer(j.rb); gl.deleteFramebuffer(j.ms); for (const c of [j.scene, ...j.halo]) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); } }
    const rb = gl.createRenderbuffer(), ms = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    const halo = []; for (let i = 1; i <= 5; i++) halo.push(cible(Math.max(2, w >> i), Math.max(2, h >> i)));
    j = { w, h, rb, ms, scene: cible(w, h), halo }; jeux.set(cle, j); return j;
  }
  let temps = 0, decor = null;
  const lier = (p, w, h) => { gl.useProgram(p.programme); if (p.u.uTaille) gl.uniform2f(p.u.uTaille, w, h); if (p.u.uTemps) gl.uniform1f(p.u.uTemps, temps); };
  const tex = (u, n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); };
  const triangle = () => { gl.bindVertexArray(vaPlein); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const recopier = (c2, w, h) => { c2.globalCompositeOperation = 'copy'; c2.drawImage(gl.canvas, 0, gl.canvas.height - h, w, h, 0, 0, w, h); };
  const surEcran = (w, h) => { agrandir(gl.canvas, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); };
  function avecHalo(cle, c2, w, h, force, seuil, dessiner) {
    const j = jeu(cle, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, j.ms); gl.viewport(0, 0, w, h); dessiner(); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, j.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, j.scene.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const vers = (c) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); }, H = j.halo;
    vers(H[0]); lier(P.clair, H[0].w, H[0].h); tex(P.clair.u.uImage, 0, j.scene.t); gl.uniform1f(P.clair.u.uSeuil, seuil); triangle();
    for (let i = 1; i < 5; i++) { vers(H[i]); lier(P.flou, H[i].w, H[i].h); tex(P.flou.u.uImage, 0, H[i - 1].t); gl.uniform2f(P.flou.u.uPas, 1 / H[i - 1].w, 1 / H[i - 1].h); gl.uniform1f(P.flou.u.uGain, 1); triangle(); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = 3; i >= 0; i--) { vers(H[i]); lier(P.flou, H[i].w, H[i].h); tex(P.flou.u.uImage, 0, H[i + 1].t); gl.uniform2f(P.flou.u.uPas, 1 / H[i + 1].w, 1 / H[i + 1].h); gl.uniform1f(P.flou.u.uGain, 0.62); triangle(); }
    gl.disable(gl.BLEND); surEcran(w, h); lier(P.final, w, h); tex(P.final.u.uImage, 0, j.scene.t); tex(P.final.u.uHalo, 1, H[0].t); gl.uniform1f(P.final.u.uForce, force); triangle(); recopier(c2, w, h);
  }
  const lucioles = (w, h) => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); lier(P.lucioles, w, h); gl.uniform1f(P.lucioles.u.uPoint, h * 0.022); gl.bindVertexArray(vaLuc); gl.drawArrays(gl.POINTS, 0, N); };

  return {
    photo, recevoir,
    perdu: () => gl.isContextLost(),
    occupe: () => file.length > 0 || [...photos.values()].some((e) => e.pret < 1),
    avancer: (t) => { temps = t; },
    estampe(c2, w, h) { surEcran(w, h); gl.disable(gl.BLEND); lier(P.estampe, w, h); triangle(); recopier(c2, w, h); },
    // v : { lune, sol, ech, lampe, sommets, groupes: [{ de, n, photo, vif }] }
    paravent(c2, w, h, v) {
      avecHalo('paravent', c2, w, h, 0.50, 0.66, () => {
        gl.disable(gl.BLEND); lier(P.fond, w, h); gl.uniform2f(P.fond.u.uLune, ...v.lune); gl.uniform1f(P.fond.u.uSol, v.sol); gl.uniform1f(P.fond.u.uEch, v.ech); triangle();
        lier(P.panneau, w, h); gl.uniform2f(P.panneau.u.uLampe, ...v.lampe); gl.bindVertexArray(vaPan); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferData(gl.ARRAY_BUFFER, v.sommets, gl.DYNAMIC_DRAW);
        gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        for (const reflet of [1, 0]) { gl.uniform1f(P.panneau.u.uReflet, reflet); for (const g of v.groupes) { tex(P.panneau.u.uPhoto, 0, g.photo.tex); gl.uniform1f(P.panneau.u.uPret, g.photo.pret); gl.uniform1f(P.panneau.u.uVif, g.vif); gl.drawArrays(gl.TRIANGLES, (reflet ? v.total : 0) + g.de, g.n); } }
        lucioles(w, h);
      });
    },
    // calques : { jardin, jardinN, temple, templeN, ciel } ; cadre : centre et taille visibles ; oeil, lampe : la souris
    paysage(c2, w, h, k, { cadre, oeil, lampe, pret, trait, force, rayon, pas }) {
      if (!decor || decor.w !== w || decor.h !== h) {
        if (decor) for (const c of [decor.scene, decor.trace, decor.rayons, ...decor.halo]) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); }
        decor = { ...decor, w, h, scene: cible(w, h, true), trace: cible(w, h), rayons: cible(w >> 1, h >> 1, true), halo: [1, 2, 3, 4, 5].map((i) => cible(Math.max(2, w >> i), Math.max(2, h >> i), true)) };
        gl.bindFramebuffer(gl.FRAMEBUFFER, decor.scene.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, decor.trace.t, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        decor.peint ??= [0, 1].map(() => { const c = cible(640, 400, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return c; });
      }
      const vers = (c) => { gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); }, H = decor.halo, u = P.paysage.u; gl.disable(gl.BLEND);
      vers(decor.scene); lier(P.paysage, w, h); tex(u.uJardin, 0, k.jardin.tex); tex(u.uJardinN, 1, k.jardinN.tex); tex(u.uTemple, 2, k.temple.tex); tex(u.uTempleN, 3, k.templeN.tex); tex(u.uCiel, 4, k.ciel.tex); gl.uniform2f(u.uOeil, ...oeil); gl.uniform2f(u.uLampe, ...lampe); gl.uniform4f(u.uCadre, ...cadre); gl.uniform1f(u.uPret, pret); triangle();
      { const [av, ap] = decor.peint, v = P.peint.u; vers(ap); lier(P.peint, ap.w, ap.h); tex(v.uAvant, 0, av.t); gl.uniform4f(v.uTrait, ...trait); gl.uniform1f(v.uForce, force); gl.uniform1f(v.uRayon, rayon); gl.uniform1f(v.uPas, pas); gl.uniform1f(v.uFormat, w / h); triangle(); decor.peint.reverse(); }
      const surImage = (x, y) => [(x - cadre[0]) / cadre[2] + 0.5, 0.5 - (y - cadre[1]) / cadre[3]];                             // du paysage vers l'écran
      vers(decor.rayons); lier(P.rayons, w >> 1, h >> 1); tex(P.rayons.u.uImage, 0, decor.scene.t); gl.uniform2f(P.rayons.u.uA, ...surImage(0.03, -0.06)); gl.uniform2f(P.rayons.u.uB, ...surImage(lampe[0] / 1.77778 + 0.5, 0.5 - lampe[1])); triangle();
      vers(H[0]); lier(P.clair, H[0].w, H[0].h); tex(P.clair.u.uImage, 0, decor.scene.t); gl.uniform1f(P.clair.u.uSeuil, 0.45); triangle();
      for (let i = 1; i < 5; i++) { vers(H[i]); lier(P.flou, H[i].w, H[i].h); tex(P.flou.u.uImage, 0, H[i - 1].t); gl.uniform2f(P.flou.u.uPas, 1 / H[i - 1].w, 1 / H[i - 1].h); gl.uniform1f(P.flou.u.uGain, 1); triangle(); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = 3; i >= 0; i--) { vers(H[i]); lier(P.flou, H[i].w, H[i].h); tex(P.flou.u.uImage, 0, H[i + 1].t); gl.uniform2f(P.flou.u.uPas, 1 / H[i + 1].w, 1 / H[i + 1].h); gl.uniform1f(P.flou.u.uGain, 0.66); triangle(); }
      gl.disable(gl.BLEND); surEcran(w, h); lier(P.tirage, w, h); tex(P.tirage.u.uImage, 0, decor.scene.t); tex(P.tirage.u.uHalo, 1, H[0].t); tex(P.tirage.u.uRayons, 2, decor.rayons.t); tex(P.tirage.u.uTrace, 3, decor.trace.t); tex(P.tirage.u.uPeint, 4, decor.peint[0].t); { const [a, b] = surImage(lampe[0] / 1.77778 + 0.5, 0.5 - lampe[1]); gl.uniform2f(P.tirage.u.uLueur, a, 1 - b); } gl.uniform1f(P.tirage.u.uPret, pret); gl.uniform1f(P.tirage.u.uUn, Math.max(0.75, h / 900)); triangle(); recopier(c2, w, h);
    },
    encre(c2, w, h, { a, b, t, origine }) {
      surEcran(w, h); gl.disable(gl.BLEND); lier(P.encre, w, h); const u = P.encre.u; tex(u.uA, 0, a.photo?.tex ?? vide); tex(u.uB, 1, b.photo?.tex ?? vide); gl.uniform4f(u.uRa, ...a.rect); gl.uniform4f(u.uRb, ...b.rect); gl.uniform1f(u.uAa, a.photo?.la ? 1 : 0); gl.uniform1f(u.uAb, b.photo?.la ? 1 : 0); gl.uniform1f(u.uFondA, a.fond); gl.uniform1f(u.uFondB, b.fond); gl.uniform1f(u.uT, t); gl.uniform2f(u.uOrigine, ...origine); triangle(); recopier(c2, w, h);
    },
    // n : le kanji ; age : secondes depuis le premier coup de pinceau ; rythme : { debut, duree, long } par trait
    pinceau(c2, w, h, carte, n, age, rythme) { surEcran(w, h); gl.disable(gl.BLEND); lier(P.pinceau, w, h); const u = P.pinceau.u; tex(u.uCarte, 0, carte.tex); gl.uniform1f(u.uNum, n); gl.uniform1f(u.uAge, age); gl.uniform1f(u.uGraine, n * 13.7 + 2.0); gl.uniform1fv(u.uDebut, rythme.debut); gl.uniform1fv(u.uDuree, rythme.duree); gl.uniform1fv(u.uLong, rythme.long); triangle(); recopier(c2, w, h); },
    detruire() { fini = true; rendreContexte(gl); photos.clear(); jeux.clear(); },
  };
}
