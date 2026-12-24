// Les shaders des passions : la scène, les rayons, le halo, l'image finale.
const TETE = `#version 300 es
precision highp float;
uniform vec2 uRes; out vec4 o;
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float lum(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
`;

export const FS_SCENE = (S) => TETE + `
#define GAIN ${S.gain}
#define BRUME ${S.brume}
#define POSE0(q) ${S.pose}
#define POSE(q) POSE0(plan(q))
#define SOURCE vec2(${S.foyer[0].toFixed(3)}, ${(S.foyer[1] + 0.02).toFixed(3)})
uniform sampler2D uObjet, uRelief, uFaisceau;
uniform vec3 uCadre;                       // centre du cadrage (y vers le bas), hauteur visible
uniform vec2 uOeil, uLampe, uFoyer;        // point de vue ; lampe de la souris ; source du faisceau (plan de l'image)
uniform float uVise, uTemps, uAllume, uProf, uPouss;
uniform float uLum; uniform vec3 uObj; vec2 plan(vec2 q){ return uObj.xy + q * uObj.z; }     // pendant une ouverture, l'objet a sa propre avance sur le fond
const vec2 FORMAT = vec2(1.77778, 1.0);
float bruit(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.0), f.x), f.y); }
float nuee(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * bruit(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; a *= 0.5; } return s; }
// la lumière du faisceau en un point du plan ; flou : niveau de détail
vec3 faisceau(vec2 q, float flou){
  vec2 uv = (q - uFoyer + SOURCE) / FORMAT * 0.94 + 0.5;
  vec3 c = textureLod(uFaisceau, clamp(uv, 0.002, 0.998), flou).rgb;
  return uLum * c * c * mix(vec3(1.0), c, 0.2) * GAIN * smoothstep(-0.25, 0.02, uv.x) * smoothstep(1.3, 0.95, uv.x);
}
// des grains de poussière : une grille, un grain par case, qui dérive et scintille
float poudre(vec2 q, float pas, float taille, float graine, float flou){
  q += vec2(uTemps * 0.006, -uTemps * 0.004) * (1.0 + graine * 0.13) + 0.02 * vec2(sin(uTemps * 0.21 + graine), cos(uTemps * 0.17 + graine * 2.0));
  vec2 g = q / pas, i = floor(g), f = fract(g) - 0.5, r = h22(i + graine * 17.0);
  vec2 d = f - (r - 0.5) * 0.7 - 0.1 * vec2(sin(uTemps * 0.5 + r.x * 40.0), cos(uTemps * 0.43 + r.y * 40.0));
  float t = taille * (0.35 + r.y * r.y), v = step(0.42, h12(i + graine * 3.1));
  return v * smoothstep(t, t * (1.0 - flou), length(d)) * (0.55 + 0.45 * sin(uTemps * (0.6 + r.x) + r.y * 60.0));
}
${S.vent || 'vec2 vent(vec2 uv){ return uv; }'}
vec2 objetUV(vec2 q){                    // où tombe ce pixel sur la photo, une fois la profondeur prise en compte
  vec2 r = POSE(q) + uOeil * uProf;       // tout l'objet coulisse d'un bloc : un plan devant un autre
  return vent(r / FORMAT + 0.5);
}
float masque(vec2 uv, float flou){ vec2 b = step(vec2(-0.02, 0.0), uv) * step(uv, vec2(1.0, 1.02)); return textureLod(uObjet, clamp(uv, 0.001, 0.999), flou).a * b.x * b.y; }

${S.matiere}
void main(){
  vec2 P = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y, q = uCadre.xy + vec2(P.x, -P.y) * uCadre.z;
  float jeu = h12(gl_FragCoord.xy + fract(uTemps) * 61.0);

  /* ---- le fond : le faisceau, sa fumée, et l'ombre que l'objet y projette */
  vec2 f = q + uOeil * 0.004, sens = f - uFoyer;
  vec2 fl = f;
  float fumee = nuee(fl * 2.6 + vec2(-uTemps * 0.035, -uTemps * 0.055)), volute = nuee(fl * 6.0 + vec2(uTemps * 0.03, -uTemps * 0.09) + fumee * 1.4);
  vec3 fond = faisceau(f + (fumee - 0.5) * 0.10, 1.6);
  float ecart = atan(sens.x, sens.y) - uVise;
  fond *= 0.80 + 0.42 * exp(-ecart * ecart * 7.0);
  fond *= max(0.12 + 2.3 * fumee * fumee * (0.55 + 0.9 * volute), 0.05) * 0.92;
  float ombre = 0.0;
  for (int i = 0; i < 14; i++) {
    float k = (float(i) + jeu) / 14.0;
    ombre += masque(POSE(f + uOeil * uProf * 0.8 - sens * k * 0.62) / FORMAT + 0.5, 3.0 + 2.0 * k) * (1.0 - k * 0.55);
  }
  fond *= mix(1.0, exp(-ombre / 14.0 * 6.5), 0.92);
  fond += vec3(0.0018, 0.0036, 0.0052) * (0.6 + 1.2 * nuee(f * 1.8 - uTemps * 0.02));      // la nuit est bleue
  // la petite lampe éclaire la brume autour d'elle
  vec2 vl = f - uLampe; float dl = dot(vl, vl);
  fond += BRUME * uAllume * (0.050 * exp(-dl * 16.0) + 0.022 * exp(-dl * 4.0)) * (0.4 + 1.2 * fumee);
  // poussières lointaines, prises dans la lumière
  vec3 lueur = faisceau(f, 4.0) + BRUME * uAllume * 0.22 * exp(-dl * 9.0);
  float loin = poudre(f, 0.060, 0.060, 1.0, 0.7) + 0.8 * poudre(f + uOeil * 0.012, 0.095, 0.050, 2.0, 0.6);
  fond += lueur * loin * 5.0 * uPouss;

  /* ---- l'objet */
  vec2 uv = objetUV(q);
  float a = masque(uv, 0.0);
  vec3 col = fond;
  if (a > 0.002) {
    vec4 rl = texture(uRelief, uv);
    float calme = 1.0 / (1.0 + 16.0 * length(textureLod(uRelief, uv, 2.2).rg - rl.rg));      // dans les creux, pas d'éclat parasite
    vec3 N = vec3(rl.rg * 2.0 - 1.0, 0.0); N.z = sqrt(max(1.0 - dot(N.xy, N.xy), 0.04)); N = normalize(N);
    vec3 pos = vec3(q.x, -q.y, rl.b * 0.30), V = normalize(vec3(0.0, 0.0, 1.7) - vec3(pos.xy * 0.45, pos.z));
    // le projecteur, puis la lampe de la souris juste devant l'objet
    float ev = atan(q.x - uFoyer.x, q.y - uFoyer.y) - uVise;
    vec3 inc = (0.80 + 0.42 * exp(-ev * ev * 7.0)) * faisceau(mix(q, uFoyer, 0.16), 4.5) * 2.0, L = normalize(vec3(uFoyer.x, -uFoyer.y, 0.62) - pos);
    vec3 dL = vec3(uLampe.x, -uLampe.y, 0.58) - pos; float d2 = dot(dL, dL), att = uAllume / (0.55 + d2 * 5.0);
    col = mix(fond, matiere(q, uv, rl, N, V, L, normalize(dL), inc, att, calme), a);
  }

  /* ---- devant l'objectif : poussières proches, floues, plus mobiles */
  vec2 pr = q + uOeil * 0.052;
  float pres = poudre(pr, 0.21, 0.075, 5.0, 0.85) * 0.55 + poudre(pr + uOeil * 0.045, 0.46, 0.085, 7.0, 0.55) * 0.22;
  col += (lueur + 0.004) * pres * 1.5 * uPouss;
  col += lueur * 0.045 * smoothstep(0.35, 0.9, fumee);                                     // un voile de brume passe devant
  o = vec4(col, a);
}`;

// les rayons : depuis chaque pixel on remonte vers les deux sources, en comptant ce que l'objet laisse passer
export const FS_RAYONS = TETE + `
uniform sampler2D uImage; uniform vec2 uA, uB; uniform float uGraine, uAllume; uniform vec4 uFen;
uniform vec4 uIm; vec2 tenir(vec2 u, sampler2D t){ vec2 d = 0.5 / vec2(textureSize(t, 0)); return clamp(u, uIm.xy + d, uIm.zw - d); }
vec3 remonte(vec2 uv, vec2 s, float portee){
  vec2 d = (s - uv) * portee; vec3 t = vec3(0.0); float p = 1.0, j = h12(gl_FragCoord.xy + uGraine);
  for (int i = 0; i < 26; i++) { vec2 c = uv + d * (float(i) + j) / 26.0; vec4 e = texture(uImage, tenir(c, uImage)); t += min(e.rgb, 1.6) * (1.0 - e.a) * p; p *= 0.955; }
  return t / 26.0;
}
void main(){ vec2 uv = gl_FragCoord.xy / uRes; vec3 b = remonte(uv, uB, 0.42);
  vec2 v = (uv - uB) * vec2(uRes.x / uRes.y, 1.0) / uFen.w;
  o = vec4(remonte(uv, uA, 0.62) + b * uAllume * 1.1 * exp(-dot(v, v) * 7.0), 1.0); }`;

export const FS_BAS = TETE + `
uniform sampler2D uImage; uniform float uSeuil;
uniform vec4 uIm; vec2 tenir(vec2 u, sampler2D t){ vec2 d = 0.5 / vec2(textureSize(t, 0)); return clamp(u, uIm.xy + d, uIm.zw - d); }
vec3 lis(vec2 u){ vec3 c = texture(uImage, tenir(u, uImage)).rgb; if (uSeuil > 0.0) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(uSeuil * 0.4, uSeuil * 1.6, m); c = min(c, 6.0); } return c; }
void main(){ vec2 u = gl_FragCoord.xy / uRes, d = 0.5 / uRes; o = vec4((lis(u) * 4.0 + lis(u + d) + lis(u - d) + lis(u + vec2(d.x, -d.y)) + lis(u - vec2(d.x, -d.y))) / 8.0, 1.0); }`;
export const FS_HAUT = TETE + `
uniform sampler2D uImage; uniform float uDose;
uniform vec4 uIm; vec2 tenir(vec2 u, sampler2D t){ vec2 d = 0.5 / vec2(textureSize(t, 0)); return clamp(u, uIm.xy + d, uIm.zw - d); }
vec3 lire(vec2 u){ return texture(uImage, tenir(u, uImage)).rgb; }
void main(){ vec2 u = gl_FragCoord.xy / uRes, d = 0.5 / vec2(textureSize(uImage, 0)); vec3 c = lire(u + vec2(-d.x * 2.0, 0)) + lire(u + vec2(d.x * 2.0, 0)) + lire(u + vec2(0, d.y * 2.0)) + lire(u - vec2(0, d.y * 2.0));
  c += 2.0 * (lire(u + d) + lire(u - d) + lire(u + vec2(d.x, -d.y)) + lire(u - vec2(d.x, -d.y))); o = vec4(c / 12.0 * uDose, 1.0); }`;

export const FS_FIN = TETE + `
uniform sampler2D uImage, uHalo, uFlou, uRayons; uniform float uTemps, uDoseH, uDoseR, uGrain; uniform vec3 uTrait, uSoleil; uniform vec4 uFen, uCarte; uniform float uCoin;   // l'image et la carte visible : centre, taille (en part de la toile)
uniform vec4 uIm; vec2 tenir(vec2 u, sampler2D t){ vec2 d = 0.5 / vec2(textureSize(t, 0)); return clamp(u, uIm.xy + d, uIm.zw - d); }
vec3 film(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes, ve = (uv - uFen.xy) / uFen.zw + 0.5, c = ve - 0.5; float A = uRes.x * uFen.z / (uRes.y * uFen.w), r2 = dot(c * vec2(A, 1.0), c * vec2(A, 1.0));
  // l'objectif : les couleurs se séparent un peu vers les bords
  vec2 ca = c * r2 * 0.0036 * uFen.zw * step(uIm.x, uv.x) * step(uv.x, uIm.z) * step(uIm.y, uv.y) * step(uv.y, uIm.w);
  vec4 m = texture(uImage, uv); vec3 col = vec3(texture(uImage, tenir(uv - ca, uImage)).r, m.g, texture(uImage, tenir(uv + ca, uImage)).b);
  vec3 halo = texture(uHalo, tenir(uv, uHalo)).rgb, ray = texture(uRayons, tenir(uv, uRayons)).rgb;
  // reflets étirés à l'horizontale, comme dans un objectif de cinéma
  vec3 trait = vec3(0.0); float s = 0.0;
  for (int i = -7; i <= 7; i++) { float k = float(i) / 7.0, w = exp(-k * k * 3.0); trait += max(texture(uFlou, tenir(uv + vec2(k * 0.16 * uFen.z, 0.0), uFlou)).rgb - 0.10, 0.0) * w; s += w; }
  col += halo * uDoseH + trait / s * uTrait * 0.32 * uDoseH;
  col += ray * uDoseR * mix(1.0, 0.42, m.a);                                             // la brume passe aussi devant l'objet
  col += halo * m.a * (1.0 - m.a) * 1.0;                                                 // la lumière mord sur les contours
  col = film(max(col - 0.0025, 0.0) * 1.10);
  col = pow(col, vec3(1.0 / 2.2));
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.42);
  col += vec3(-0.004, 0.004, 0.012) * (1.0 - smoothstep(0.0, 0.35, lum(col)));             // ombres froides
  vec2 vs = (uv - uSoleil.xy) / uFen.zw * vec2(A, 1.0); float pres = uSoleil.z * exp(-dot(vs, vs) * 1.6);       // une source dans le cadre : le coin où elle brille ne s'assombrit pas
  col *= 1.0 - 0.50 * smoothstep(0.18, 1.05, r2) * (1.0 - pres);
  col *= 1.0 - 0.74 * smoothstep(0.46, 0.02, ve.y) * smoothstep(1.0, 0.15, ve.x);          // sous le titre
  float g = h12(gl_FragCoord.xy + fract(uTemps * 7.13) * 191.0) + h12(gl_FragCoord.xy * 1.27 + fract(uTemps * 3.7) * 77.0) - 1.0;
  col += g * uGrain * (0.35 + 1.3 * lum(col) * (1.0 - lum(col)));
  vec2 bq = abs(uv - uCarte.xy) * uRes - uCarte.zw * uRes * 0.5 + uCoin;
  float al = 1.0 - smoothstep(-0.5, 0.5, length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - uCoin);
  o = vec4(col * al, al);
}`;
