// Les shaders du contact : les vagues, la scène, les gouttes, le halo, l'optique.
import { GLSL_LUMIERE } from './eclairage.js';
import { BASSIN, CHUTES, DIST, OEIL, REGLAGES } from './reglages.js';

export const VS = `#version 300 es
layout(location=0) in vec2 p; out vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

export const FS_VAGUES = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uA; uniform vec4 uTrait, uChutes[${CHUTES}]; uniform vec2 uTraitF; uniform vec3 uB0, uB1; uniform float uDt, uC, uMaille;                    // uMaille : points de l'eau, par côté
const vec4 Z = vec4(${BASSIN.map((v) => v.toFixed(2)).join(',')});
// hauteur d'eau que le ballon déplace au-dessus d'un point
float volume(vec2 p, vec3 b){ vec2 d = p - b.xz; float q = 1. - dot(d, d); if (q <= 0.) return 0.; float s = sqrt(q); return clamp(s - b.y, 0., 2. * s); }
void main(){
  vec2 e = vec2(1. / uMaille), p = Z.xy + vUv * Z.zw; vec2 s = texture(uA, vUv).xy;
  float l = (4. * (texture(uA, vUv + vec2(e.x, 0.)).x + texture(uA, vUv - vec2(e.x, 0.)).x + texture(uA, vUv + vec2(0., e.y)).x + texture(uA, vUv - vec2(0., e.y)).x)
    + texture(uA, vUv + e).x + texture(uA, vUv - e).x + texture(uA, vUv + vec2(e.x, -e.y)).x + texture(uA, vUv + vec2(-e.x, e.y)).x - 20. * s.x) / 6.;
  float dx = Z.z / uMaille;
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

export const FS_SCENE = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uEau; uniform vec2 uTaille; uniform vec4 uCam;       // cam : x du centre, y de l'horizon, focale (px CSS), glissement
uniform float uT, uEclat, uPret, uSim, uMaille; uniform vec3 uB; uniform vec4 uDef; uniform mat3 uRot;   // ballon : position, déformation, orientation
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
    vec2 h = vec2(1.25 / uMaille); float dx = 2.5 * Z.z / uMaille;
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

export const VS_GOUTTES = `#version 300 es
layout(location=0) in vec4 g; uniform vec4 uCam; uniform vec2 uTaille; uniform float uK; out float vZ;
void main(){ vec2 P = vec2(uCam.x + uCam.z * ((g.x - uCam.w) / g.z + uCam.w / ${DIST}.), uCam.y + uCam.z * (g.y - ${OEIL}) / g.z);
  gl_Position = vec4(P / uTaille * 2. - 1., 0., 1.); gl_PointSize = max(g.w * uCam.z / g.z * uK * 2., 1.5); vZ = g.x; }`;
export const FS_GOUTTES = `#version 300 es
precision highp float; in float vZ; out vec4 o; uniform vec3 uB;
void main(){ vec2 q = gl_PointCoord * 2. - 1.; q.y = -q.y; float d = dot(q, q); if (d > 1.) discard;
  vec3 n = vec3(q, sqrt(1. - d)); float cote = clamp((uB.x - vZ) * 1.2, -1., 1.);
  float lu = pow(max(dot(n, normalize(vec3(cote, -.2, .35))), 0.), 3.), fil = pow(1. - n.z, 2.), pt = smoothstep(.86, .97, dot(n, normalize(vec3(-.5, .65, .6))));
  vec3 c = vec3(1., .20, .11) * (lu * 1.3 + fil * .55) + vec3(.8, .9, 1.) * pt * .9 + vec3(.02, .012, .012); float a = smoothstep(1., .75, d); o = vec4(c * a, a * .85); }`;

export const FS_BAS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uA; uniform vec2 uPx; uniform float uSeuil;
void main(){
  vec3 c = texture(uA, vUv).rgb * .5;
  for (int i = 0; i < 4; i++) c += texture(uA, vUv + (vec2(i & 1, i >> 1) * 2. - 1.) * uPx).rgb * .125;
  if (uSeuil > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uSeuil * .4, uSeuil * 1.6, l); }
  o = vec4(c, 1.);
}`;
export const FS_HAUT = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uA, uB; uniform vec2 uPx; uniform float uPart;
void main(){
  vec3 c = vec3(0.);
  for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) c += texture(uB, vUv + vec2(i, j) * uPx).rgb * float((2 - abs(i)) * (2 - abs(j)));
  o = vec4(texture(uA, vUv).rgb + c / 16. * uPart, 1.);
}`;
export const FS_OPTIQUE = `#version 300 es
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
