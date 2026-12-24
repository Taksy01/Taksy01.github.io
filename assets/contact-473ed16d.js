// Contact : un ballon de peinture (la matière rouge et ardoise du site) flotte sur une eau d'encre, en bas de page.
//   à l'arrivée  le ballon est retenu au fond ; on le lâche, il jaillit
//   à la souris  on l'attrape, on le lance, on l'enfonce : il pousse, il remonte, il rebondit. Il passe devant la page.
//   sa lumière   il éclaire la page et le décor avec les couleurs de sa peinture (voir eclairage-*.js)
//   sur l'eau    une vraie simulation de vagues : tout s'additionne (souris, ballon, gouttes), rien ne s'efface
// Rendu : les vagues, la scène, les gouttes, un halo sur cinq tailles, puis l'optique (franges, flou de premier plan, grain).
// Unités de la scène : 1 = le rayon du ballon. L'eau est à y = 0.

import { creerLumiere, creerEclairage, GLSL_LUMIERE } from './eclairage-1b590587.js';

export const REGLAGES = {
  texture: './tex/signal.webp',         // la peinture du ballon
  gravite: 20, densite: 0.19,           // densité par rapport à l'eau : 0.19 flotte haut, comme un ballon gonflé
  rebond: 0.7, main: 520,               // rebond sur les bords ; fermeté de la main qui le tient
  vagues: 2, calme: 0.5,                // vitesse des vagues ; à quelle vitesse l'eau se calme
  halo: 0.85, franges: 1, grain: 0.03,  // force des post-effets
  pixels: 15e5,                         // nombre de pixels calculés, au maximum
};

const NIVEAUX = 5, GOUTTES = 140, CHUTES = 16;                  // tailles du halo ; gouttes en l'air ; impacts sur l'eau par image
const DIST = 11, OEIL = 0.56, FOND = -2.4, REPOS = 0.44;        // distance du ballon, hauteur de l'œil, profondeur de départ, hauteur au repos
const BASSIN = [-8, 3.4, 16, 16], MAILLE = 384;                 // la zone d'eau simulée (x, z, largeur, longueur) et sa finesse
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const VS = `#version 300 es
layout(location=0) in vec2 p; out vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const FS_VAGUES = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uA; uniform vec4 uTrait, uChutes[${CHUTES}]; uniform vec2 uTraitF; uniform vec3 uB0, uB1; uniform float uDt, uC;
const vec4 Z = vec4(${BASSIN.map((v) => v.toFixed(2)).join(',')});
// hauteur d'eau que le ballon déplace au-dessus d'un point
float volume(vec2 p, vec3 b){ vec2 d = p - b.xz; float q = 1. - dot(d, d); if (q <= 0.) return 0.; float s = sqrt(q); return clamp(s - b.y, 0., 2. * s); }
void main(){
  vec2 e = vec2(1. / ${MAILLE}.), p = Z.xy + vUv * Z.zw; vec2 s = texture(uA, vUv).xy;
  float l = (4. * (texture(uA, vUv + vec2(e.x, 0.)).x + texture(uA, vUv - vec2(e.x, 0.)).x + texture(uA, vUv + vec2(0., e.y)).x + texture(uA, vUv - vec2(0., e.y)).x)
    + texture(uA, vUv + e).x + texture(uA, vUv - e).x + texture(uA, vUv + vec2(e.x, -e.y)).x + texture(uA, vUv + vec2(-e.x, e.y)).x - 20. * s.x) / 6.;
  float dx = Z.z / ${MAILLE}.;
  s.y += uC * uC * uDt / (dx * dx) * l; s.x += s.y * uDt + l * .02;
  // la main dans l'eau : elle creuse jusqu'à une profondeur donnée, jamais plus ; agiter la souris ne peut donc pas tout écraser
  if (uTraitF.y > 0.) {
    vec2 a = p - uTrait.xy, b = uTrait.zw - uTrait.xy; float r = uTraitF.x * (1. + (p.y - ${DIST}.) * .035), d = length(a - b * clamp(dot(a, b) / max(dot(b, b), 1e-6), 0., 1.));
    s.x += min(-uTraitF.y - s.x, 0.) * smoothstep(r, 0., d) * .3;
  }
  for (int i = 0; i < ${CHUTES}; i++) { vec4 c = uChutes[i]; if (c.w == 0.) continue; vec2 d = p - c.xy; float q = dot(d, d) / (c.z * c.z); if (q < 9.) s.x += c.w * (1. - q) * exp(-q); }
  s.x += (volume(p, uB1) - volume(p, uB0)) * .30;
  // les bords du bassin absorbent les vagues au lieu de les renvoyer
  vec2 m = min(vUv, 1. - vUv) * Z.zw; float bord = smoothstep(0., 1.6, min(m.x, m.y));
  s *= vec2(exp(-uDt * .3), exp(-uDt * ${REGLAGES.calme.toFixed(2)})) * mix(.94, 1., bord);
  o = vec4(clamp(s, vec2(-.45, -9.), vec2(.45, 9.)), 0., 1.);
}`;

const FS_SCENE = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uEau; uniform vec2 uTaille; uniform vec4 uCam;       // cam : x du centre, y de l'horizon, focale (px CSS), glissement
uniform float uT, uEclat, uPret, uSim; uniform vec3 uB; uniform vec4 uDef; uniform mat3 uRot;   // ballon : position, déformation, orientation
${GLSL_LUMIERE}
const float D = ${DIST}., OEIL = ${OEIL}; const vec4 Z = vec4(${BASSIN.map((v) => v.toFixed(2)).join(',')});
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h12(i), h12(i + vec2(1,0)), f.x), mix(h12(i + vec2(0,1)), h12(i + 1.), f.x), f.y); }
float brume(vec2 p){ return .55*bruit(p) + .3*bruit(p*2.1 + 7.) + .15*bruit(p*4.3 + 19.); }
vec3 serrer(vec3 v){ return vec3(uDef.x*v.x + uDef.y*v.y, uDef.y*v.x + uDef.z*v.y, uDef.w*v.z); }      // vers la forme ronde du ballon
// rencontre d'un rayon et du ballon : distance, point sur la forme ronde ; renvoie l'écart au bord (négatif = touché)
float touche(vec3 ro, vec3 rd, out float t, out vec3 l, out float k){
  vec3 v = serrer(ro - uB), r = serrer(rd); float a = dot(r, r), b = dot(v, r), c = dot(v, v), m2 = c - b*b/a;
  t = 1e6; l = vec3(0., 0., -1.); k = 0.;
  if (m2 < 1. && b < 0.) { k = sqrt(1. - m2); t = (-b - k * sqrt(a)) / a; l = v + r * t; }
  return b < 0. ? sqrt(max(m2, 0.)) - 1. : sqrt(c) - 1.;
}
// la peinture, enroulée sur le ballon : elle tourne avec lui et coule lentement
vec3 bain(vec2 q, vec2 ou, float lod){
  q += .040 * vec2(bruit(q*5. + ou*9. + uT*.10), bruit(q*5. + 9. - uT*.08)) + .016 * vec2(sin(q.y*9. + uT*.21), cos(q.x*8. - uT*.17));
  vec3 t = textureLod(uTex, q + ou, lod).rgb; return t * t;
}
vec3 peinture(vec3 l, float lod){                                        // trois faces fondues l'une dans l'autre : aucune couture, quel que soit le côté qu'on voit
  vec3 n = l * uRot, a = abs(n); a = pow(a, vec3(5.)); a /= a.x + a.y + a.z; float s = .43;
  mat2 m = mat2(.913, -.408, .408, .913); vec3 c = vec3(0.);
  if (a.z > .02) c += a.z * bain(m * n.xy * s, vec2(.42, n.z < 0. ? .46 : .60), lod);
  if (a.x > .02) c += a.x * bain(m * n.zy * s, vec2(n.x < 0. ? .80 : .15, .52), lod);
  if (a.y > .02) c += a.y * bain(m * n.xz * s, vec2(.62, n.y < 0. ? .50 : .66), lod);
  return mix(vec3(.5, .06, .035), c, uPret);
}
vec3 ballon(vec3 l, vec3 rd, float lod){
  vec3 n = normalize(serrer(l)); float mu = max(dot(n, -rd), 0.); vec3 c = peinture(l, lod);
  float l0 = dot(c, vec3(.6, .3, .1));
  vec3 e = c * (2.0 + 1.3 * uEclat) * mix(.22, 1.15, smoothstep(0., .95, mu)) + vec3(.030, .002, .002);
  vec3 r = reflect(rd, normalize(n + .10 * (l0 - .25) * vec3(.6, 1., 0.)));
  float boite = smoothstep(.45, 1., dot(r, normalize(vec3(-.55, .72, -.42)))); e += vec3(.62, .76, .88) * boite * boite * .075;
  return e + pow(1. - mu, 4.2) * mix(vec3(1., .16, .08) * .8, vec3(.42, .60, .74) * .55, smoothstep(-.1, .8, n.y - n.x * .5));
}
// ce que voit un rayon au-dessus de l'eau
vec3 ciel(vec3 ro, vec3 rd, float lod, float air){
  float t, k; vec3 l; float a = max(touche(ro, rd, t, l, k), 0.), haut = max(rd.y, 0.), sorti = smoothstep(-1.1, .5, uB.y);
  float nappe = brume(vec2(rd.x*7.5 + uT*.022, rd.y*23. - uT*.012));
  vec3 pres = ro + rd * max(dot(uB - ro, rd), 0.) - uB, teinte = lampe(normalize(pres + vec3(0., 0., -.25)));      // la face du ballon tournée vers ce coin de brume
  teinte = mix(vec3(.95, .13, .06), teinte * 1.35, .85);
  vec3 col = teinte * (exp(-a*5.)*.22 + exp(-a*1.7)*.075 + exp(-a*.62)*.016) * (.35 + 1.1*nappe) * sorti * (1. + .8*uEclat);
  col += vec3(.75, .08, .04) * exp(-haut*27.) * exp(-abs(rd.x - uB.x/D)*2.9) * (.012 + .11*nappe*nappe) * (.35 + .65*sorti);
  col += vec3(.16, .27, .36) * exp(-haut*20.) * smoothstep(.07, .45, abs(rd.x)) * (.004 + .075*nappe*nappe);            // le contre-jour ardoise, sur les côtés
  if (k > 0. && (ro + rd*t).y > air) col = mix(col, ballon(l, rd, lod), smoothstep(0., .10, k));
  return col;
}
vec2 pente(vec2 p, float loin){
  float e = .06; vec2 u = vec2(uT*.16, -uT*.22), s = vec2(-uT*.30, -uT*.26);
  float a = bruit(p*1.5 + u); vec2 g = vec2(bruit((p + vec2(e,0))*1.5 + u) - a, bruit((p + vec2(0,e))*1.5 + u) - a) / e * .045;
  a = bruit(p*4.6 + s); g += vec2(bruit((p + vec2(e*.4,0))*4.6 + s) - a, bruit((p + vec2(0,e*.4))*4.6 + s) - a) / (e*.4) * .0095;
  vec2 q = (p - Z.xy) / Z.zw, m = min(q, 1. - q);
  if (uSim > 0. && min(m.x, m.y) > 0.) {
    vec2 h = vec2(1.25 / ${MAILLE}.); float dx = 2.5 * Z.z / ${MAILLE}.;
    g += vec2(texture(uEau, q + vec2(h.x, 0.)).x - texture(uEau, q - vec2(h.x, 0.)).x, texture(uEau, q + vec2(0., h.y)).x - texture(uEau, q - vec2(0., h.y)).x) / dx * smoothstep(0., .06, min(m.x, m.y)) * 1.15;
  }
  return g * loin;
}
void main(){
  vec2 P = vUv * uTaille;
  vec3 ro = vec3(uCam.w, OEIL, 0.), rd = normalize(vec3((P.x - uCam.x) / uCam.z - uCam.w / D, (P.y - uCam.y) / uCam.z, 1.));
  float te = rd.y < -1e-4 ? -OEIL / rd.y : 1e5, ts, k; vec3 l; touche(ro, rd, ts, l, k);
  vec3 col;
  if (ts < te || te > 1e4) col = ciel(ro, rd, 0., -9.);
  else {
    vec3 p = ro + rd * te; vec2 g = pente(p.xz, 1. / (1. + te*te*.0035)); g *= 1. / (1. + length(g) * .9);
    vec3 n = normalize(vec3(-g.x, 1., -g.y)), r = reflect(rd, n); r.y = abs(r.y) + .001;
    float f = .05 + .95 * pow(1. - max(dot(n, -rd), 0.), 5.);
    col = ciel(p, normalize(r), 1.5, 0.) * min(f * 1.3, .92);
    vec2 vers = uB.xz - p.xz; float d = length(vers) - sqrt(max(1. - uB.y*uB.y, 0.)), pres = smoothstep(-1.2, .1, uB.y) * exp(-max(uB.y - .6, 0.) * .7);
    // sous la surface : le ballon qu'on enfonce se voit encore, mangé par l'encre
    float plonge = smoothstep(.30, -.35, uB.y);
    if (plonge > 0.) {
      vec3 rt = normalize(rd + vec3(-g.x, -.012, -g.y) * .22); float t2, k2; vec3 l2; touche(p, rt, t2, l2, k2);
      if (k2 > 0.) col = mix(col, ballon(l2, rt, 1.5) * vec3(1., .62, .55) * 1.15 * exp((p + rt*t2).y * .95), plonge * .88 * smoothstep(0., .4, k2));
    }
    vec3 lueur = mix(vec3(.85, .09, .04), lampe(normalize(vec3(-vers.x, -.35, -vers.y))) * 1.35, .85);
    col += lueur * (exp(-max(d, 0.)*3.) * .12 * pres + exp(-dot(vers, vers) * .5) * .16 * exp(-abs(uB.y + 1.)*1.3)) * (1. + uEclat);
    // les crêtes tournées vers le ballon accrochent sa lumière : c'est ce qui dessine les vagues, même loin de lui
    float face = max(dot(-g, vers / max(length(vers), .3)) - .010, 0.);
    col += (lueur * 1.1 + vec3(.06, .04, .035)) * min(face * 5., 1.) * exp(-max(d, 0.) * .40) * .5 * max(pres, .25 * exp(-abs(uB.y + 1.))) * (1. + uEclat);
    col = mix(col, ciel(ro, normalize(vec3(rd.x, .0015, rd.z)), 3., -9.), smoothstep(26., 170., te));       // l'horizon se perd dans la brume
  }
  o = vec4(min(col, 12.), 1.);
}`;

const VS_GOUTTES = `#version 300 es
layout(location=0) in vec4 g; uniform vec4 uCam; uniform vec2 uTaille; uniform float uK; out float vZ;
void main(){ vec2 P = vec2(uCam.x + uCam.z * ((g.x - uCam.w) / g.z + uCam.w / ${DIST}.), uCam.y + uCam.z * (g.y - ${OEIL}) / g.z);
  gl_Position = vec4(P / uTaille * 2. - 1., 0., 1.); gl_PointSize = max(g.w * uCam.z / g.z * uK * 2., 1.5); vZ = g.x; }`;
const FS_GOUTTES = `#version 300 es
precision highp float; in float vZ; out vec4 o; uniform vec3 uB;
void main(){ vec2 q = gl_PointCoord * 2. - 1.; q.y = -q.y; float d = dot(q, q); if (d > 1.) discard;
  vec3 n = vec3(q, sqrt(1. - d)); float cote = clamp((uB.x - vZ) * 1.2, -1., 1.);
  float lu = pow(max(dot(n, normalize(vec3(cote, -.2, .35))), 0.), 3.), fil = pow(1. - n.z, 2.), pt = smoothstep(.86, .97, dot(n, normalize(vec3(-.5, .65, .6))));
  vec3 c = vec3(1., .20, .11) * (lu * 1.3 + fil * .55) + vec3(.8, .9, 1.) * pt * .9 + vec3(.02, .012, .012); float a = smoothstep(1., .75, d); o = vec4(c * a, a * .85); }`;

const FS_BAS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uA; uniform vec2 uPx; uniform float uSeuil;
void main(){
  vec3 c = texture(uA, vUv).rgb * .5;
  for (int i = 0; i < 4; i++) c += texture(uA, vUv + (vec2(i & 1, i >> 1) * 2. - 1.) * uPx).rgb * .125;
  if (uSeuil > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uSeuil * .4, uSeuil * 1.6, l); }
  o = vec4(c, 1.);
}`;
const FS_HAUT = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uA, uB; uniform vec2 uPx; uniform float uPart;
void main(){
  vec3 c = vec3(0.);
  for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) c += texture(uB, vUv + vec2(i, j) * uPx).rgb * float((2 - abs(i)) * (2 - abs(j)));
  o = vec4(texture(uA, vUv).rgb + c / 16. * uPart, 1.);
}`;
const FS_OPTIQUE = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB, uC; uniform vec2 uTaille; uniform vec4 uCam; uniform float uT, uHalo, uFranges, uGrain, uEclat;
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec2 c = (vUv * uTaille - uCam.xy) / uTaille.x, d = c * dot(c, c) * (.030 + .03 * uEclat) * uFranges * uTaille.x / uTaille;
  float net = smoothstep(uCam.y * .40, 0., vUv.y * uTaille.y);                                    // l'eau tout près est hors de la zone de netteté
  vec3 a = vec3(texture(uA, vUv + d).r, texture(uA, vUv).g, texture(uA, vUv - d).b), f = vec3(texture(uC, vUv + d).r, texture(uC, vUv).g, texture(uC, vUv - d).b);
  vec3 col = mix(a, f, net * .9);
  col += texture(uB, vUv).rgb * uHalo;
  vec3 s = vec3(0.); for (int i = -10; i < 11; i++) s += texture(uB, vec2(vUv.x + float(i) * .011, vUv.y)).rgb * exp(-float(i*i) * .022) * .42;
  col += s * vec3(1., .35, .28) * .05 * exp(-pow((vUv.y * uTaille.y - uCam.y + 40.) / 90., 2.));   // un filet de lumière au ras de l'eau
  // courbe de tons qui garde la teinte, puis passage à l'écran
  float m = max(col.r, max(col.g, col.b)) + 1e-5; vec3 q = col / m; float x = 1. - exp(-m * 1.15);
  col = mix(q, vec3(1., .82, .74), smoothstep(.84, 1.15, x) * .42) * x;
  col = pow(max(col, 0.), vec3(.4545)); col = mix(col, col*col*(3. - 2.*col), .55);
  float haut = smoothstep(0., 160., uTaille.y * (1. - vUv.y));                                    // rejoint le noir de la page, sans couture
  float eau = smoothstep(uCam.y, 0., vUv.y * uTaille.y);
  col = col * haut + vec3(.0392, .0431, .0549) * (1. - col * haut) * (1. - .45 * eau);
  col += (h12(gl_FragCoord.xy + floor(uT * 24.) * vec2(13.7, 7.1)) - .5) * uGrain * haut;
  o = vec4(col, 1.);
}`;

/* ------------------------------------------------------------------ le ballon */
// Poussée d'Archimède sur la partie immergée, eau entraînée avec lui (c'est elle qui le freine quand il entre), frottements
// de l'eau et de l'air, rotation, et une peau élastique qui s'écrase aux chocs.
export function creerBallon() {
  const R = REGLAGES, EAU = 1 / R.densite;
  const b = { x: 0, y: FOND, vx: 0, vy: 0, w: [0, 0.12, 0], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], q: 0, qv: 0, axe: [0, 1], tenu: null, libre: false, niveau: 0, mur: 4, plafond: 4, choc: null };
  const part = (y) => { const d = borne(1 - (y - b.niveau), 0, 2); return d * d * (3 - d) / 4; };                    // part du volume sous l'eau
  const ecraser = (ax, ay, v) => { if (Math.abs(v) < 1.2) return; if (Math.abs(b.q) < 0.03) b.axe = [ax, ay]; b.qv -= Math.min(Math.abs(v), 15) * 0.27; };
  let f = part(b.y), masse = 1 + 0.5 * EAU * f;
  b.pas = (dt, t) => {
    b.niveau = 0.028 * Math.sin(t * 1.15) + 0.016 * Math.sin(t * 1.9 + 1);
    if (!b.libre) { b.vx = b.vy = 0; b.y = FOND; f = part(b.y); masse = 1 + 0.5 * EAU * f; return; }
    const v = Math.hypot(b.vx, b.vy), surface = 4 * f * (1 - f), frein = 0.05 + 0.03 * v + f * (1.2 + 1.0 * v) + surface * 2;
    let fx = -frein * b.vx, fy = -frein * b.vy - R.gravite + EAU * R.gravite * f;
    if (!b.tenu) fx -= b.x * 0.55 * Math.min(1, f * 5);                                                          // un léger courant le ramène au centre
    else {
      const c = 1.8 * Math.sqrt(R.main * masse); let hx = (b.tenu.x - b.x) * R.main - b.vx * c, hy = (b.tenu.y - b.y) * R.main - b.vy * c; const h = Math.hypot(hx, hy), max = 420;
      if (h > max) { hx *= max / h; hy *= max / h; }
      fx += hx; fy += hy;
      const [ox, oy] = b.tenu.prise, oz = -Math.sqrt(Math.max(0, 1 - ox * ox - oy * oy)), g = dt * 0.35;             // la main tire sur la peau : ça le fait tourner
      b.w[0] += (oy * 0 - oz * hy) * g; b.w[1] += (oz * hx) * g; b.w[2] += (ox * hy - oy * hx) * g;
    }
    b.vx += fx / masse * dt; b.vy += fy / masse * dt;
    const vm = Math.hypot(b.vx, b.vy); if (vm > 26) { b.vx *= 26 / vm; b.vy *= 26 / vm; }
    const y0 = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
    // l'eau qu'il met en mouvement en entrant lui prend son élan
    f = part(b.y); const m = 1 + 0.5 * EAU * f; if (m > masse && !b.tenu) { b.vx *= masse / m; b.vy *= masse / m; } masse = m;
    const bas0 = y0 - b.niveau - 1, bas1 = b.y - b.niveau - 1;
    if (bas0 >= 0 && bas1 < 0) { ecraser(0, 1, b.vy); b.choc?.('entre', -b.vy); }
    if (bas0 < 0 && bas1 >= 0) b.choc?.('sort', b.vy);
    if (y0 - b.niveau + 1 < 0.15 && b.y - b.niveau + 1 >= 0.15) b.choc?.('perce', b.vy);
    // les bords de l'écran
    if (Math.abs(b.x) > b.mur) { const s = Math.sign(b.x); b.x = s * b.mur; if (b.vx * s > 0) { ecraser(1, 0, b.vx); b.w[2] += s * b.vy * 0.5; b.vx *= -R.rebond; b.vy *= 0.96; } }
    if (b.y > b.plafond) { b.y = b.plafond; if (b.vy > 0) { ecraser(0, 1, b.vy); b.vy *= -0.5; } }
    if (b.y < -3.4) { b.y = -3.4; if (b.vy < 0) b.vy *= -0.3; }
    // la peau
    b.qv += (-900 * b.q - 13 * b.qv) * dt; b.q = borne(b.q + b.qv * dt, -0.17, 0.17);
    // la rotation
    const am = Math.exp(-dt * (0.25 + 1.5 * f + (b.tenu ? 5 : 0))); b.w[0] *= am; b.w[1] = 0.12 + (b.w[1] - 0.12) * am; b.w[2] = b.w[2] * am + (-b.vx * 0.8 - b.w[2]) * f * dt * 1.4;
    const wn = Math.hypot(...b.w); if (wn > 16) b.w = b.w.map((n) => n * 16 / wn);
    tourner(b.rot, b.w, dt);
  };
  b.reposer = () => { Object.assign(b, { x: 0, y: FOND, vx: 0, vy: 0, q: 0, qv: 0, libre: false, tenu: null }); f = part(b.y); masse = 1 + 0.5 * EAU * f; };
  return b;
}
// matrice (colonnes) tournée de w * dt, puis redressée
function tourner(m, w, dt) {
  for (let c = 0; c < 9; c += 3) { const x = m[c], y = m[c + 1], z = m[c + 2]; m[c] += (w[1] * z - w[2] * y) * dt; m[c + 1] += (w[2] * x - w[0] * z) * dt; m[c + 2] += (w[0] * y - w[1] * x) * dt; }
  const n = (a) => { const l = Math.hypot(m[a], m[a + 1], m[a + 2]) || 1; m[a] /= l; m[a + 1] /= l; m[a + 2] /= l; };
  n(0); const d = m[0] * m[3] + m[1] * m[4] + m[2] * m[5]; for (let i = 0; i < 3; i++) m[3 + i] -= d * m[i]; n(3);
  m[6] = m[1] * m[5] - m[2] * m[4]; m[7] = m[2] * m[3] - m[0] * m[5]; m[8] = m[0] * m[4] - m[1] * m[3];
}

export function creerContact({ section, reduit = false }) {
  const cv = section.querySelector('[data-contact-scene]'), devant = section.querySelector('[data-contact-devant]'), prise = section.querySelector('[data-ballon]'); if (!cv) return null;
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const secours = () => { section.classList.add('contact--simple'); return null; };             // sans WebGL : un simple dégradé
  if (!gl) return secours();
  const programme = (fs, vs = VS) => {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error('[contact]', gl.getShaderInfoLog(sh));
    }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    const u = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const nom = gl.getActiveUniform(pr, i).name; u[nom.replace('[0]', '')] = gl.getUniformLocation(pr, nom); }
    return { pr, u };
  };
  const P = { vagues: programme(FS_VAGUES), scene: programme(FS_SCENE), gouttes: programme(FS_GOUTTES, VS_GOUTTES), bas: programme(FS_BAS), haut: programme(FS_HAUT), optique: programme(FS_OPTIQUE) };
  if (Object.values(P).some((p) => !p)) return secours();
  const plein = gl.createVertexArray(), semis = gl.createVertexArray(), tampon = gl.createBuffer();
  gl.bindVertexArray(plein); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(semis); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferData(gl.ARRAY_BUFFER, GOUTTES * 16, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(plein);
  const f32 = !!gl.getExtension('EXT_color_buffer_float'), large = f32 || !!gl.getExtension('EXT_color_buffer_half_float'), fin32 = f32 && !!gl.getExtension('OES_texture_float_linear');

  const cible = () => ({ t: gl.createTexture(), f: gl.createFramebuffer(), w: 0, h: 0 });
  const tailler = (c, w, h, precis = false) => {
    if (c.w === w && c.h === h) return; c.w = w; c.h = h;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t);
    if (precis) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
    else if (large) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.t, 0);
  };
  const scene = cible(), bas = Array.from({ length: NIVEAUX }, cible), haut = Array.from({ length: NIVEAUX - 1 }, cible), eau = [cible(), cible()];
  const simule = large && !reduit, lumiere = creerLumiere(), eclairage = creerEclairage({ section, repere: cv, avant: devant });
  if (simule) for (const e of eau) { tailler(e, MAILLE, MAILLE, fin32); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }

  // la peinture
  const tex = gl.createTexture(); let pret = 0, charge = false, demande = false;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([150, 30, 20, 255]));
  const charger = () => {
    if (demande) return; demande = true;
    const im = new Image(); im.decoding = 'async';
    im.onload = async () => {
      lumiere.charger(im);
      const b = await createImageBitmap(im, { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' }).catch(() => im);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
      charge = true; if (reduit) { pret = 1; peindre(); }
    };
    im.src = REGLAGES.texture;
  };

  let w = 1, h = 1, k = 1, r = 200, qualite = 1, ecran = 800, sol = 480, B = 0, fin = 0, t = 20, eclat = 0, glisse = 0, vise = 0, lent = 0, tw = 0, th = 0, reste = 0, resteEau = 0, perdu = false;
  let y0 = 0, y1 = 1;                                            // bande visible de la section, en px depuis son bas : on ne calcule qu'elle
  const cam = [0, 0, 1, 0], ballon = creerBallon(), vu = { x: 0, y: FOND, z: DIST };
  const G = new Float32Array(GOUTTES * 8), vues = new Float32Array(GOUTTES * 4); let nG = 0, tourG = 0;    // x, y, z, taille, vx, vy, vz, vivante
  const file = [], chutes = new Float32Array(CHUTES * 4);        // les impacts attendent leur tour, aucun n'est perdu
  const goutte = (x, y, z, s, vx, vy, vz) => { G.set([x, y, z, s, vx, vy, vz, 1], tourG * 8); tourG = (tourG + 1) % GOUTTES; };
  const impact = (x, z, rayon, force) => { if (file.length < 160) file.push([x, z, rayon, force]); };
  const gerbe = (n, v, x = ballon.x, rayon = 0.8) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, c = Math.cos(a), s = Math.sin(a), e = 0.45 + Math.random() * 0.75, u = v * e; goutte(x + c * rayon, 0.02, DIST + s * rayon * 0.9 - 0.12, 0.010 + Math.random() ** 3 * 0.042, c * u * 0.42 + ballon.vx * 0.25, u * (0.55 + Math.random() * 0.5), s * u * 0.32); } };
  let egoutte = 0;
  ballon.choc = (quoi, v) => {
    if (v < 1.3) return;
    if (quoi === 'entre') { gerbe(Math.min(46, Math.round(v * 4)), Math.min(v, 14) * 0.62, ballon.x, 0.6); impact(ballon.x, DIST, 0.55, -Math.min(0.30, v * 0.026)); eclat = Math.min(1, eclat + v * 0.03); }
    if (quoi === 'perce') { gerbe(Math.min(40, Math.round(v * 5)), Math.min(v, 12) * 0.62); impact(ballon.x, DIST, 0.8, Math.min(0.26, v * 0.03)); eclat = Math.min(1, eclat + v * 0.05); }
    if (quoi === 'sort') { gerbe(Math.min(18, Math.round(v * 2)), v * 0.5, ballon.x, 0.35); egoutte = 0.9; }
  };

  // ------------------------------------------------ la souris
  const monde = (x, y) => [(x - cam[0]) / cam[2] * DIST, OEIL + (y - cam[1]) / cam[2] * DIST];       // un point de l'écran, dans le plan du ballon
  let trait = null, main = null, vueLe = 0;
  if (!reduit) {
    section.addEventListener('pointermove', (e) => {
      const q = cv.getBoundingClientRect(), x = e.clientX - q.left, y = q.bottom - e.clientY; vise = (x / w - 0.5) * 0.5;
      if (ballon.tenu || e.pointerType === 'touch') { main = null; return; }
      const sous = cam[1] - y; if (sous < cam[2] * OEIL / (BASSIN[1] + BASSIN[3] - 1)) { main = null; return; }
      const d = OEIL * cam[2] / sous, p = [cam[3] + ((x - cam[0]) / cam[2] - cam[3] / DIST) * d, d], n = performance.now();
      if (main && n - vueLe < 160) {
        if (trait) { trait[2] = p[0]; trait[3] = p[1]; trait[4] += Math.hypot(e.movementX, e.movementY); } else trait = [main[0], main[1], p[0], p[1], Math.hypot(e.movementX, e.movementY)];
        const dx = p[0] - main[0], loin = Math.hypot(p[0] - ballon.x, (p[1] - DIST) * 0.7);                  // un geste tout près le pousse un peu
        if (loin < 1.7 && Math.abs(ballon.y - REPOS) < 0.8) ballon.vx += borne(dx, -0.4, 0.4) * 0.5 * (1.7 - loin);
      }
      main = p; vueLe = n;
    }, { passive: true });
    const viser = (e) => { const q = cv.getBoundingClientRect(); return monde(borne(e.clientX, 0, innerWidth) - q.left, q.bottom - borne(e.clientY, 0, innerHeight)); };
    const placer = (e) => { const [x, y] = viser(e), b = ballon.tenu; b.x = borne(x - b.prise[0], -ballon.mur, ballon.mur); const c = y - b.prise[1]; b.y = Math.min(ballon.plafond, c < REPOS ? REPOS - (REPOS - c) * 1.15 : c); };  // sous l'eau, la main va un peu plus profond que l'écran
    prise.addEventListener('pointerdown', (e) => {
      if (e.button || !ballon.libre) return; e.preventDefault(); e.stopPropagation(); prise.setPointerCapture(e.pointerId);
      const [x, y] = viser(e); let ox = x - ballon.x, oy = y - ballon.y; const n = Math.hypot(ox, oy); if (n > 0.95) { ox *= 0.95 / n; oy *= 0.95 / n; }
      ballon.tenu = { x: ballon.x, y: ballon.y, prise: [ox, oy] }; placer(e); section.classList.add('ballon-tenu'); delete prise.dataset.cursor; document.querySelector('.cursor')?.classList.remove('has-label');
    });
    prise.addEventListener('pointermove', (e) => { if (ballon.tenu) placer(e); });
    const lacher = () => { if (!ballon.tenu) return; ballon.tenu = null; section.classList.remove('ballon-tenu'); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) prise.addEventListener(n, lacher);
    addEventListener('blur', lacher);
  }
  const form = section.querySelector('[data-form]'), copie = section.querySelector('[data-copy]'), note = section.querySelector('[data-note]');
  const enfoncer = (v) => { eclat = Math.min(1.4, eclat + 0.5); if (!reduit && ballon.libre && !ballon.tenu && ballon.y < 1.2) ballon.vy -= v; };
  let cote = 1, frappe = 0;
  form?.addEventListener('input', () => { const n = performance.now(); if (n - frappe < 70 || reduit) return; frappe = n; cote = -cote; impact(ballon.x + cote * (1.3 + Math.random() * 1.8), DIST - 0.6 - Math.random() * 2.2, 0.16, -0.10); });
  copie?.addEventListener('click', () => enfoncer(6));
  form?.addEventListener('submit', () => { enfoncer(13); if (note) { const avant = note.textContent; note.textContent = "Ta messagerie s'ouvre, le message est prêt."; setTimeout(() => { note.textContent = avant; }, 7000); } });
  cv.addEventListener('webglcontextlost', () => { perdu = true; devant.style.display = 'none'; section.querySelector('.contact__lumiere')?.remove(); secours(); });

  // ------------------------------------------------ le dessin
  const dessiner = (p, c, textures) => {
    gl.useProgram(p.pr); gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.f : null); const W = c ? c.w : cv.width, H = c ? c.h : cv.height; gl.viewport(0, 0, W, H);
    if (c === eau[0] || c === eau[1]) gl.disable(gl.SCISSOR_TEST); else { gl.enable(gl.SCISSOR_TEST); const a = Math.floor(y0 / h * H), b = Math.ceil(y1 / h * H); gl.scissor(0, a, W, Math.max(1, b - a)); }
    textures.forEach(([nom, tx], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(p.u[nom], i); });
  };
  const trait3 = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  function onduler(dt) {
    resteEau = Math.min(resteEau + dt, 0.05); const pas = 1 / 120, n = Math.floor(resteEau / pas); if (!n) return; resteEau -= n * pas;
    const u = P.vagues.u, de = [vu.x, vu.y, vu.z], a = [ballon.x, ballon.y - ballon.niveau, DIST];
    for (let i = 0; i < n; i++) {
      dessiner(P.vagues, eau[1], [['uA', eau[0].t]]);
      chutes.fill(0); file.splice(0, CHUTES).forEach((c, j) => chutes.set(c, j * 4));
      const m = (f) => de.map((v, j) => v + (a[j] - v) * f), s = trait && [trait[0] + (trait[2] - trait[0]) * i / n, trait[1] + (trait[3] - trait[1]) * i / n, trait[0] + (trait[2] - trait[0]) * (i + 1) / n, trait[1] + (trait[3] - trait[1]) * (i + 1) / n];
      gl.uniform4fv(u.uChutes, chutes); gl.uniform4fv(u.uTrait, s || [0, 0, 0, 0]); gl.uniform2f(u.uTraitF, 0.17, trait ? borne(0.025 + trait[4] * 0.0016, 0, 0.085) : 0);
      gl.uniform3fv(u.uB0, m(i / n)); gl.uniform3fv(u.uB1, m((i + 1) / n)); gl.uniform1f(u.uDt, pas); gl.uniform1f(u.uC, REGLAGES.vagues); trait3(); eau.reverse();
    }
    [vu.x, vu.y, vu.z] = a; trait = null;
  }
  const deformer = () => { const [a, b] = ballon.axe, p = 1 / (1 - ballon.q / 2), d = 1 / (1 + ballon.q) - p; return [p + d * a * a, d * a * b, p + d * b * b, p]; };
  function peindre() {
    if (perdu) return; const by = reduit ? REPOS : ballon.y, faces = lumiere.calculer(ballon.rot);
    let u = P.scene.u; dessiner(P.scene, scene, [['uTex', tex], ['uEau', simule ? eau[0].t : tex]]);
    gl.uniform2f(u.uTaille, w, h); gl.uniform4fv(u.uCam, cam); gl.uniform1f(u.uT, t); gl.uniform1f(u.uSim, simule ? 1 : 0); gl.uniform3f(u.uB, ballon.x, by, DIST); gl.uniform4fv(u.uDef, deformer()); gl.uniformMatrix3fv(u.uRot, false, ballon.rot); gl.uniform1f(u.uEclat, eclat); gl.uniform1f(u.uPret, pret); gl.uniform3fv(u.uL, faces); trait3();
    if (nG) {
      dessiner(P.gouttes, scene, []); u = P.gouttes.u; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(semis); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vues, 0, nG * 4);
      gl.uniform2f(u.uTaille, w, h); gl.uniform4fv(u.uCam, cam); gl.uniform1f(u.uK, scene.h / h); gl.uniform3f(u.uB, ballon.x, by, DIST); gl.drawArrays(gl.POINTS, 0, nG); gl.bindVertexArray(plein); gl.disable(gl.BLEND);
    }
    u = P.bas.u; let a = scene;
    bas.forEach((b, i) => { dessiner(P.bas, b, [['uA', a.t]]); gl.uniform2f(u.uPx, 1 / a.w, 1 / a.h); gl.uniform1f(u.uSeuil, i === 1 ? 0.22 : 0); trait3(); a = b; });
    u = P.haut.u;
    for (let i = NIVEAUX - 2; i >= 1; i--) { const petit = i === NIVEAUX - 2 ? bas[NIVEAUX - 1] : haut[i + 1]; dessiner(P.haut, haut[i], [['uA', bas[i].t], ['uB', petit.t]]); gl.uniform2f(u.uPx, 1 / petit.w, 1 / petit.h); gl.uniform1f(u.uPart, 0.95); trait3(); }
    u = P.optique.u; dessiner(P.optique, null, [['uA', scene.t], ['uB', haut[1].t], ['uC', bas[0].t]]);
    gl.uniform2f(u.uTaille, w, h); gl.uniform4fv(u.uCam, cam); gl.uniform1f(u.uT, t); gl.uniform1f(u.uHalo, REGLAGES.halo * 0.30); gl.uniform1f(u.uFranges, REGLAGES.franges); gl.uniform1f(u.uGrain, REGLAGES.grain); gl.uniform1f(u.uEclat, eclat); trait3();
    // sous l'eau, l'encre avale la lumière ; un choc l'avive
    const sorti = borne((by + 1.1) / 1.5), force = pret * sorti * sorti * (3 - 2 * sorti) * (1 + 0.6 * eclat);
    eclairage?.peindre({ cx: cam[0] + ballon.x * r, cy: h - (cam[1] + (by - OEIL) * r), r, w, haut: Math.max(0, h - y1), bas: h - y0, sol: h - sol, force, faces, t, qualite });
  }
  // Le ballon passe devant la page : on recopie son disque, déjà éclairé, dans un petit canvas posé au-dessus du texte.
  const c2 = devant.getContext('2d'); let montre = false, dispo = false, cote2 = 0;
  function avancer() {
    // son contour exact à l'écran, déformation et perspective comprises
    const [a, b_, c, z] = deformer(), C = [cam[3] - ballon.x, OEIL - ballon.y, -DIST], E = [a * C[0] + b_ * C[1], b_ * C[0] + c * C[1], z * C[2]], L = Math.hypot(...E), R = Math.sqrt(1 - 1 / (L * L)), n = E.map((v) => v / L);
    const l = Math.hypot(n[0], n[2]) || 1, U = [n[2] / l, 0, -n[0] / l], V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]], [ax, ay] = ballon.axe, s = 1 + ballon.q, p = 1 - ballon.q / 2, pts = []; let hautY = -1e9;
    for (let i = 0; i < 56; i++) {
      const an = i / 56 * 6.28318, co = Math.cos(an) * R, si = Math.sin(an) * R, q = [0, 1, 2].map((j) => n[j] / L + U[j] * co + V[j] * si), d = (q[0] * ax + q[1] * ay) * (s - p);
      const X = ballon.x + q[0] * p + ax * d, Y = ballon.y + q[1] * p + ay * d, Z = DIST + q[2] * p, x = cam[0] + cam[2] * ((X - cam[3]) / Z + cam[3] / DIST), y = cam[1] + cam[2] * (Y - OEIL) / Z; pts.push([x, h - y]); hautY = Math.max(hautY, y);
    }
    const cx = cam[0] + ballon.x * r, cy = h - (cam[1] + (ballon.y - OEIL) * r), oui = hautY > sol - 14 && ballon.y > -1;
    prise.style.transform = `translate3d(${(cx - r).toFixed(1)}px,${(cy - r).toFixed(1)}px,0)`;
    const pr = ballon.libre && ballon.y > -1.1; if (pr !== dispo) { dispo = pr; prise.classList.toggle('est-la', pr); }
    if (oui !== montre) { montre = oui; devant.style.visibility = oui ? 'visible' : 'hidden'; } if (!oui) return;
    const S = Math.ceil(r * 2.7), e = cv.width / w, x0 = Math.round(cx - S / 2), yh = Math.round(cy - S / 2), N = Math.round(S * e);
    if (cote2 !== N) { cote2 = N; devant.width = devant.height = N; devant.style.width = devant.style.height = S + 'px'; }
    devant.style.transform = `translate3d(${x0}px,${yh}px,0)`;
    const zf = DIST - Math.sqrt(Math.max(0, 1 - Math.min(1, ballon.y * ballon.y))), ligne = ballon.y < 1 ? h - (cam[1] - cam[2] * OEIL / zf) : 1e6;      // en dessous, c'est l'eau
    c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'source-over'; c2.clearRect(0, 0, N, N); c2.save(); c2.beginPath(); c2.rect(0, 0, N, (ligne - yh) * e); c2.clip(); c2.beginPath();
    pts.forEach(([x, y], i) => { const ux = cx - x, uy = cy - y, d = Math.hypot(ux, uy) || 1; c2[i ? 'lineTo' : 'moveTo']((x + ux / d * 0.8 - x0) * e, (y + uy / d * 0.8 - yh) * e); }); c2.closePath(); c2.clip();
    c2.drawImage(cv, x0 * e, yh * e, N, N, 0, 0, N, N); c2.restore();
  }
  function dimensionner() {
    k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(REGLAGES.pixels / Math.max(1, w * Math.min(h, ecran + 200)))) * qualite;
    const W = Math.max(8, Math.round(w * k)), Hh = Math.max(8, Math.round(h * k));
    if (W !== tw || Hh !== th) { tw = cv.width = W; th = cv.height = Hh; }
    tailler(scene, W, Hh); bas.forEach((b, i) => tailler(b, Math.max(2, W >> (i + 1)), Math.max(2, Hh >> (i + 1)))); haut.forEach((b, i) => tailler(b, bas[i].w, bas[i].h));
  }
  function pleuvoir(dt) {
    if (egoutte > 0 && ballon.y > 0.9) { egoutte -= dt; if (Math.random() < dt * 34) goutte(ballon.x + (Math.random() - 0.5) * 0.9, ballon.y - 0.95, DIST - 0.25, 0.012 + Math.random() * 0.02, ballon.vx * 0.6, ballon.vy * 0.6, 0); }
    nG = 0;
    for (let i = 0; i < GOUTTES; i++) {
      const q = i * 8; if (!G[q + 7]) continue;
      G[q + 5] -= REGLAGES.gravite * dt; for (let j = 0; j < 3; j++) G[q + j] += G[q + 4 + j] * dt;
      if (G[q + 1] < 0) { G[q + 7] = 0; impact(G[q], G[q + 2], 0.07 + G[q + 3], -G[q + 3] * 1.8); continue; }
      vues.set([G[q], G[q + 1], G[q + 2], G[q + 3]], nG++ * 4);
    }
  }
  return {
    mesurer(v) {
      w = cv.clientWidth; h = cv.clientHeight; ecran = v; if (!w || !h) return;
      sol = parseFloat(getComputedStyle(section.querySelector('.foot')).paddingTop) || 480;     // la place laissée libre sous le formulaire
      B = 0; for (let e = section; e && e !== document.body; e = e.offsetParent) B += e.offsetTop; fin = B + section.offsetHeight;
      r = Math.min(w * 0.29, sol * 0.40);                                                       // rayon du ballon, en px
      cam[0] = w / 2; cam[1] = sol * 0.58; cam[2] = r * DIST; ballon.mur = Math.max(0.2, w / 2 / r - 1.02); ballon.plafond = OEIL + (h - cam[1]) / r - 1.05;
      prise.style.width = prise.style.height = 2 * r + 'px'; y0 = 0; y1 = h;
      dimensionner(); eclairage?.relever(); if (reduit) { charger(); peindre(); }
    },
    lacher() {},
    maj(y, v, _, dt) {
      if (reduit || perdu) return;
      if (y + v * 2.5 > B) charger();
      if (y + v < B || y > fin) { if (ballon.libre) { ballon.reposer(); G.fill(0); nG = 0; avancer(); } return; }
      t += dt; if (charge) pret = Math.min(1, pret + dt * 1.5);
      if (!ballon.libre && charge && y + v > fin - sol * 0.5) ballon.libre = true;             // on arrive en bas : on le lâche
      reste = Math.min(reste + dt, 0.05); while (reste >= 1 / 240) { ballon.pas(1 / 240, t); reste -= 1 / 240; }
      pleuvoir(dt); glisse += (vise - glisse) * (1 - Math.exp(-dt * 2)); cam[3] = glisse; eclat *= Math.exp(-dt * 1.7);
      // si la machine peine, on calcule moins de pixels plutôt que de saccader
      lent = lent * 0.96 + (dt > 0.024 ? 1 : 0) * 0.04; if (lent > 0.75 && qualite > 0.7) { qualite *= 0.8; lent = 0; dimensionner(); }
      y0 = borne(fin - (y + v) - 140, 0, h - 1); y1 = borne(fin - y + 140, y0 + 1, h);
      if (simule) onduler(dt); peindre(); avancer();
    },
    prechauffer() { try { dimensionner(); if (simule) onduler(0.02); peindre(); } catch { /* rien */ } },
    ballon,
  };
}
