import{a as e,i as t,n,o as r,r as i,s as a,t as o}from"./index-DoaNMvaW.js";var s=`#version 300 es
precision highp float; out vec4 sortie; uniform vec2 uTaille; uniform float uTemps;
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * bruit(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`,c=`
vec2 ecaille(vec2 p, float bouge){
  float rang = floor(p.y * 2.0);
  for (int k = 0; k < 4; k++) {                                       // de l'écaille la plus proche à la plus lointaine
    float r = rang - 1.0 + float(k) - 0.0, dec = mod(r, 2.0) * 0.5 + bouge * sin(uTemps * 0.6 + r * 1.3);
    vec2 c = vec2(floor(p.x - dec) + 0.5 + dec, r * 0.5); float d = length(p - c); if (d < 0.5) return vec2(d * 2.0, h1(vec2(c.x - dec, r)));
  }
  return vec2(1.0, 0.0);
}`,l=`${s}${c}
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
}`,u=`${s}${c}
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
}`,d=`#version 300 es
in vec4 p; layout(location = 1) in vec4 aUv; layout(location = 2) in vec2 aPli; out vec2 vUv, vImg; out vec2 vPli; out vec2 vEcran;
void main(){ gl_Position = vec4(p.xy * p.w, 0.0, p.w); vUv = aUv.xy; vImg = aUv.zw; vPli = aPli; vEcran = p.xy; }`,f=`${s}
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
}`,p={vs:`#version 300 es
in vec4 p; uniform vec2 uTaille; uniform float uTemps, uPoint; out float vA;
void main(){ float t = uTemps * (0.05 + 0.05 * p.z); vec2 q = p.xy + vec2(0.06 * sin(t * 6.0 + p.w * 40.0) + 0.03 * sin(t * 13.0 + p.z * 9.0), 0.07 * sin(t * 5.0 + p.z * 30.0)); vA = pow(max(0.0, sin(uTemps * (0.5 + p.z * 0.7) + p.w * 60.0)), 3.0); gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = uPoint * (0.6 + p.z); }`,fs:`#version 300 es
precision highp float; in float vA; out vec4 sortie; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0, a = exp(-d * d * 7.0) * vA; sortie = vec4(vec3(1.0, 0.86, 0.42) * a, 0.0); }`},m=`#version 300 es
precision highp float; out vec4 sortie; uniform sampler2D uImage; uniform vec2 uTaille; uniform float uSeuil;
void main(){ vec3 c = texture(uImage, gl_FragCoord.xy / uTaille).rgb; float l = max(c.r, max(c.g, c.b)); float chaud = smoothstep(0.12, 0.50, c.r - c.b); sortie = vec4(c * smoothstep(uSeuil, uSeuil + 0.30, l) * mix(0.10, 1.0, chaud), 1.0); }`,h=`#version 300 es
precision highp float; out vec4 sortie; uniform sampler2D uImage; uniform vec2 uTaille, uPas; uniform float uGain;
void main(){ vec2 u = gl_FragCoord.xy / uTaille; vec3 s = texture(uImage, u).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 d = vec2(i < 2 ? -1.0 : 1.0, (i & 1) == 0 ? -1.0 : 1.0); s += texture(uImage, u + d * uPas).rgb * 2.0; s += texture(uImage, u + vec2(i == 0 ? 1.0 : i == 1 ? -1.0 : 0.0, i == 2 ? 1.0 : i == 3 ? -1.0 : 0.0) * uPas * 2.0).rgb; } sortie = vec4(s / 16.0 * uGain, 1.0); }`,g=`${s}
uniform sampler2D uImage, uHalo; uniform float uForce;
void main(){
  vec2 u = gl_FragCoord.xy / uTaille, d = (u - 0.5); float bord = dot(d, d); vec2 o = d * bord * 0.010;
  vec3 c = vec3(texture(uImage, u + o).r, texture(uImage, u).g, texture(uImage, u - o).b), h = texture(uHalo, u).rgb;
  c += h * vec3(1.0, 0.72, 0.52) * uForce; c = c / (1.0 + max(max(c.r, max(c.g, c.b)) - 0.92, 0.0));       // les lumières débordent, un peu plus chaudes
  c *= 1.0 - 0.55 * smoothstep(0.12, 0.62, bord); c += (h1(gl_FragCoord.xy + fract(uTemps) * 91.0) - 0.5) * 0.034; sortie = vec4(c, 1.0);
}`,_=`uniform sampler2D uBruit; float nuage(vec2 p){ return texture(uBruit, p * 0.125).r; }
`,v=`${s}
float periodique(vec2 p, float n, float g){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, n) + g, b = mod(i + 1.0, n) + g; return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float somme(vec2 u, float g){ float s = 0.0, a = 0.5, n = 8.0; for (int i = 0; i < 5; i++) { s += a * periodique(u * n, n, g + float(i) * 19.0); n *= 2.0; a *= 0.5; } return s; }
void main(){ vec2 u = gl_FragCoord.xy / uTaille; sortie = vec4(somme(u, 1.0), somme(u, 131.0), somme(u, 263.0), 1.0); }`,y=`${s}
uniform float uQuel;
void main(){ vec2 u = gl_FragCoord.xy / uTaille, q = vec2(u.x * uTaille.x / uTaille.y, 1.0 - u.y);
  sortie = uQuel < 0.5 ? vec4(fbm(q * vec2(90.0, 420.0)), fbm(q * vec2(7.0, 5.0) + 11.0), fbm(q * 13.0), fbm(q * 4.0 + 5.0)) : vec4(fbm(q * vec2(26.0, 34.0)), bruit(q * 60.0), bruit(q * 60.0 + 9.0), 1.0); }`,b=`${s.replace(`out vec4 sortie;`,`layout(location = 0) out vec4 sortie; layout(location = 1) out vec4 trace;`)}${_}
uniform sampler2D uJardin, uJardinN, uTemple, uTempleN, uCiel, uFond, uFondN; uniform vec2 uOeil, uLampe; uniform vec4 uCadre;
// un soleil lointain : la même direction pour toute l'image, jamais une lampe collée à la souris ; -0.75, sa place dans les images d'origine
vec3 soleil(float x){ return normalize(vec3(x * 1.7, 0.55, 0.62)); }
float encre(vec3 c, float bas, float haut){ return 1.0 - smoothstep(bas, haut, dot(c, vec3(0.3, 0.59, 0.11))); }
vec3 ciel(vec2 u){ vec2 d = (texture(uBruit, u * 0.375 + uTemps * vec2(0.0015, 0.0012)).rg - 0.5) * 0.012; return textureLod(uCiel, clamp((u - 0.5) / 1.03 + 0.5 + uOeil * 0.003 + d, 0.003, 0.997), 0.0).rgb; }
// les dérivées ne valent rien dans un branchement : le niveau de détail est calculé une fois, il est le même partout
float niveau(sampler2D t, float part){ return max(log2(float(textureSize(t, 0).x) / part * uCadre.z / uTaille.x), 0.0); }
vec2 uvTemple(vec2 u){ return (u - vec2(0.5, 0.60)) / 1.030 + vec2(0.5, 0.60) - vec2(0.0, 0.0530) + uOeil * 0.0060; }
// les arbres derrière le temple : une petite image, posée à sa place dans la grande
vec2 uvFond(vec2 u){ vec2 v = (uvTemple(u) - uOeil * 0.0016) * vec2(1344.0, 756.0); v.x += 0.5 * sin(uTemps * 0.8 + v.y * 0.05) * smoothstep(470.0, 380.0, v.y); return (v - vec2(528.0, 344.0)) / vec2(416.0, 272.0); }
vec2 uvJardin(vec2 u){
  vec2 v = (u - vec2(0.5, 0.70)) / 1.032 + vec2(0.5, 0.70) + uOeil * 0.0105;
  float arbre = smoothstep(0.235, 0.10, v.x) * smoothstep(0.80, 0.34, v.y) + smoothstep(0.775, 0.86, v.x) * smoothstep(0.80, 0.34, v.y);
  float souffle = sin(uTemps * 0.55 + v.y * 5.0) * 0.6 + sin(uTemps * 0.23) * 0.4; v.x += arbre * (0.0011 * souffle + 0.0006 * sin(uTemps * 1.7 + v.x * 60.0 + v.y * 40.0)); v.y += arbre * 0.0005 * sin(uTemps * 1.3 + v.x * 75.0); return v;
}
vec4 lire(sampler2D t, vec2 v){ vec4 c = textureLod(t, clamp(v, 0.001, 0.999), niveau(t, 1.0)); return c * step(-0.004, v.y) * step(v.y, 1.02); }
// les grandes formes surtout : la lumière tourne autour des volumes, sans faire grésiller les tuiles
vec3 normale(sampler2D t, vec2 v, float flou){ vec3 n = (textureLod(t, v, flou).rgb * 0.86 + textureLod(t, v, 1.0).rgb * 0.14) * 2.0 - 1.0; return n / max(length(n), 1e-3); }
// une lumière de fin de journée, très enveloppante : elle glisse sur les volumes et ne laisse jamais de bord net
float recu(vec3 n, float x){ float d = 0.5 + 0.5 * dot(n, soleil(x)); return 0.26 + d * d; }
// l'image contient déjà ses ombres : on ne change que le rapport entre le soleil déplacé et le soleil d'origine.
// Ce qui est à l'ombre dans l'image le reste (clair : la clarté moyenne autour du point)
vec3 eclairer(vec3 k, vec3 n, float clair, float dose){
  float l = recu(n, uLampe.x) / recu(n, -0.75) - 1.0; l = dose * (l > 0.0 ? l * smoothstep(0.03, 0.34, clair) : l * smoothstep(0.0, 0.16, clair)); l = l > 0.0 ? l / (1.0 + 0.75 * l) : l / (1.0 - 0.9 * l);
  return k * (1.0 + l) * mix(vec3(1.0), l > 0.0 ? vec3(1.14, 1.0, 0.80) : vec3(0.90, 0.98, 1.10), min(abs(l) * 1.3, 0.8));
}
float autour(sampler2D t, vec2 v){ vec4 c = textureLod(t, v, 4.5); return dot(c.rgb, vec3(0.3, 0.59, 0.11)) / max(c.a, 0.05); }
void main(){
  vec2 e = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y) / uTaille, u = uCadre.xy + (e - 0.5) * uCadre.zw, q = vec2((u.x - 0.5) * 1.77778, 0.5 - u.y); vec3 c = vec3(0.0); vec4 T = vec4(0.0, 0.0, 0.5, 0.5);
  // du premier plan vers le fond : ce qui est caché n'est pas calculé
  vec2 g = uvJardin(u); vec4 j = lire(uJardin, g);
  if (j.a < 0.997) {
  vec2 t = uvTemple(u); vec4 a = lire(uTemple, t); if (a.a < 0.997) { c = ciel(u);
  T = vec4(0.27 * (1.0 - smoothstep(0.22, 0.62, dot(c, vec3(0.333)))) * smoothstep(0.25, 0.75, nuage(u * vec2(3.0, 5.0) + 2.0) + 0.12), 0.0, 0.5, 0.5); }
  float brume = smoothstep(0.52, 0.84, u.y) * smoothstep(0.20, 0.78, nuage(vec2(u.x * 3.2 - uTemps * 0.018, u.y * 8.0 + uTemps * 0.006)));
  vec2 f = uvFond(u); if (a.a < 0.997 && f.x > 0.0 && f.y > 0.0 && f.x < 1.0 && f.y < 1.0) { vec4 b = textureLod(uFond, f, niveau(uFond, 0.3095)); if (b.a > 0.003) { vec3 n = normale(uFondN, f, 3.0), k = eclairer(b.rgb / b.a, n, autour(uFond, f), 0.60); T = mix(T, vec4(encre(k, 0.05, 0.74) * 0.72, 0.28, 0.5, 0.5), b.a); c = mix(c, mix(k, c, 0.13), b.a); } }      // un peu pris dans l'air
  if (a.a > 0.003) { vec3 k = a.rgb / a.a, n = normale(uTempleN, t, 3.0); k = eclairer(k, n, autour(uTemple, t), 0.95); T = mix(T, vec4(encre(k * (0.80 + 0.45 * max(n.y, 0.0)), 0.09, 0.80) * 0.96, 0.45, n.xy * 0.5 + 0.5), a.a); c = mix(c, k, a.a); }
  // la fumée de l'encens monte du grand brûloir
  float hf = (0.800 - u.y - uOeil.y * 0.0060) / 0.42; if (hf > 0.0 && hf < 1.0) { float cx = 0.6225 - uOeil.x * 0.0060 + 0.030 * hf * hf + (0.010 + 0.055 * hf) * (bruit(vec2(hf * 3.2 - uTemps * 0.16, 3.0)) - 0.5) * 2.0 * smoothstep(0.0, 0.25, hf), w = 0.0035 + 0.030 * hf, dx = (u.x - cx) / w; float fil = exp(-dx * dx) * (0.35 + 0.9 * nuage(vec2(dx * 1.1, hf * 5.0 - uTemps * 0.30))) * (1.0 - hf) * (1.0 - hf) * smoothstep(0.0, 0.05, hf); c = mix(c, vec3(0.66, 0.60, 0.54), clamp(fil * 0.30, 0.0, 1.0)); T.r *= 1.0 - clamp(fil * 0.8, 0.0, 0.8); }
  T.r *= 1.0 - 0.44 * brume; }
  if (j.a > 0.003) {
    vec4 r = textureLod(uJardinN, clamp(g, 0.001, 0.999), 0.0); float eau = 1.0 - r.a;
    if (eau > 0.02) { vec2 o = vec2(bruit(vec2(g.x * 34.0 + uTemps * 0.25, g.y * 190.0 - uTemps * 0.9)), bruit(vec2(g.x * 26.0 - 9.0, g.y * 150.0 + uTemps * 0.7))) - 0.5; vec4 w = lire(uJardin, g + o * vec2(0.0045, 0.0022) * eau); if (w.a > 0.9) j = mix(j, vec4(w.rgb * (1.0 + 0.35 * o.y), w.a), eau); }      // l'étang ondule
    vec3 k = j.rgb / j.a, n = normale(uJardinN, clamp(g, 0.001, 0.999), 2.6); float vert = smoothstep(0.02, 0.10, k.g - k.b) * smoothstep(0.75, 0.40, k.r); k = mix(eclairer(k, n, autour(uJardin, clamp(g, 0.001, 0.999)), mix(0.95, 0.70, vert)), k, eau);
    float en = encre(k * (0.85 + 0.35 * max(n.y, 0.0)), 0.05, 0.68); en = mix(en, 0.30 + 0.45 * en, eau); T = mix(T, vec4(en, 1.0, mix(n.xy * 0.5 + 0.5, vec2(0.5), max(vert * 0.75, eau))), j.a); c = mix(c, k, j.a);
  }
  // l'air aussi : tout le côté du soleil, ciel compris, est plus clair et plus chaud
  float cote = (uLampe.x + 0.75) * clamp(q.x / 0.89, -1.0, 1.0); c *= mix(vec3(1.0), cote > 0.0 ? vec3(1.17, 1.10, 0.98) : vec3(0.87, 0.875, 0.875), min(abs(cote), 1.6));
  trace = clamp(T, 0.0, 1.0); sortie = vec4(c, 1.0);
}`,x=`${s}${_}
uniform sampler2D uAvant; uniform vec4 uTrait; uniform float uForce, uRayon, uPas, uFormat;
void main(){
  vec2 u = gl_FragCoord.xy / uTaille, x = 1.0 / uTaille, q = vec2(u.x, 1.0 - u.y) * vec2(uFormat, 1.0), a = uTrait.xy * vec2(uFormat, 1.0), b = uTrait.zw * vec2(uFormat, 1.0), d = b - a; vec4 m = texture(uAvant, u);
  float n = nuage(q * 5.0 + 3.0), fin = bruit(q * 38.0); vec4 h = texture(uAvant, u + vec2(x.x, 0.0)), g = texture(uAvant, u - vec2(x.x, 0.0)), k = texture(uAvant, u + vec2(0.0, x.y)), l = texture(uAvant, u - vec2(0.0, x.y));
  float voisin = max(max(h.r, g.r), max(k.r, l.r)), eau = (h.g + g.g + k.g + l.g) * 0.25, gagne = clamp(uPas * 34.0 * max(m.g, eau) * smoothstep(0.34, 0.62, n * 0.7 + fin * 0.3), 0.0, 1.0);
  float r = mix(m.r, max(m.r, voisin * 0.992), gagne), w = mix(m.g, max(m.g, eau), 0.5) * exp(-uPas * 1.15);
  float t = clamp(dot(q - a, d) / max(dot(d, d), 1e-6), 0.0, 1.0), loin = length(q - a - d * t) / (uRayon * (0.72 + 0.56 * n)), pose = smoothstep(1.0, 0.45, loin + (fin - 0.5) * 0.22) * uForce;
  sortie = vec4(max(r, pose), max(w, pose), 0.0, 1.0);
}`,S=`${s}${_}
uniform sampler2D uImage, uTrace, uPeint, uPapierA, uPapierB; uniform float uPret, uUn;
void main(){
  vec2 u = gl_FragCoord.xy / uTaille, e = vec2(u.x, 1.0 - u.y), d = u - 0.5, px = uUn / uTaille; float A = uTaille.x / uTaille.y, r2 = dot(d * vec2(A, 1.0), d * vec2(A, 1.0)); vec2 q = e * vec2(A, 1.0);
  /* ---- en couleur */
  vec3 c = texture(uImage, u).rgb; c = mix(c, c * c * (3.0 - 2.0 * c), 0.30); c *= 1.0 - 0.20 * smoothstep(0.25, 1.10, r2);
  /* ---- à l'encre, sur le papier de la page */
  vec4 pa = texture(uPapierA, u), pb = texture(uPapierB, u); float grain = pa.r, fibre = pa.g, tache = pa.b; vec3 papier = vec3(0.937, 0.898, 0.816) * (0.975 + 0.05 * grain), n = papier;
  /* ---- le pinceau est passé : le lavis de couleur recouvre l'encre, plus dense sur son bord */
  float bh = nuage(vec2(q.x * 5.0, 2.0)), marge = smoothstep(0.0, 0.050, e.y - 0.018 - 0.045 * bh); vec4 P = texture(uPeint, u); float seuil = P.r + (tache - 0.5) * 0.42 + (grain - 0.5) * 0.16, p = smoothstep(0.36, 0.60, seuil) * marge * step(0.004, P.r), lisere = smoothstep(0.30, 0.42, seuil) * smoothstep(0.80, 0.46, seuil) * marge * step(0.004, P.r);
  if (p < 0.998) {                                                                        // sous la couleur, l'encre ne se voit plus
  vec2 v = u + (pb.gb - 0.5) * px * 2.6;
  vec4 T = texture(uTrace, v), g1 = texture(uTrace, v + vec2(px.x, 0.0)), g2 = texture(uTrace, v - vec2(px.x, 0.0)), g3 = texture(uTrace, v + vec2(0.0, px.y)), g4 = texture(uTrace, v - vec2(0.0, px.y));
  float bordE = abs(g1.r - g2.r) + abs(g3.r - g4.r), bordZ = abs(g1.g - g2.g) + abs(g3.g - g4.g), bordN = length(g1.ba - g2.ba) + length(g3.ba - g4.ba), pres = mix(0.55, 1.0, smoothstep(0.3, 0.9, T.g));
  float ligne = smoothstep(0.24, 0.80, bordE * 0.60 + bordZ * 1.25 + bordN * 0.50) * pres * mix(0.55, 1.0, smoothstep(0.30, 0.62, fibre + 0.18 * grain));
  vec4 F = (texture(uTrace, v + px * vec2(3.0, 2.0)) + texture(uTrace, v + px * vec2(-2.0, 3.0)) + texture(uTrace, v + px * vec2(-3.0, -2.0)) + texture(uTrace, v + px * vec2(2.0, -3.0))) * 0.25; float s = F.r * 0.62 + T.r * 0.38 + (tache - 0.5) * 0.20 * step(0.02, F.r);
  // des lavis superposés : une nuance continue, et le bord de chaque passage
  float a1 = smoothstep(0.10, 0.22, s), a2 = smoothstep(0.42, 0.52, s), a3 = smoothstep(0.70, 0.80, s), D = a1 * 0.07 + a2 * 0.10 + a3 * 0.14 + 0.66 * pow(clamp(mix(s, T.r, 0.55), 0.0, 1.0), 1.45); D += 0.12 * (a1 * (1.0 - a1) + a2 * (1.0 - a2) + a3 * (1.0 - a3)); D *= 0.74 + 0.52 * pa.a; D *= mix(0.92, 1.08, smoothstep(0.3, 0.9, T.g));
  D *= 1.0 - 0.30 * smoothstep(0.52, 0.80, pb.r) * a1;                // l'encre prend moins par endroits
  D = clamp(max(D, ligne * mix(0.62, 0.90, T.r)), 0.0, 0.97) * uPret;
  n = mix(papier, vec3(0.085, 0.078, 0.090), D);
  }
  vec3 aqua = mix(n * mix(vec3(1.0), c * 1.15 + 0.10, 0.85), c, smoothstep(0.35, 0.95, p)); n = mix(n, papier, (1.0 - marge) * 0.9);
  c = mix(n, aqua, p); c *= 1.0 - 0.16 * lisere;
  // en bas, l'encre recouvre tout et rejoint le noir de la page
  float fond = smoothstep(0.0, 0.055, e.y - 0.950 - 0.055 * (nuage(vec2(q.x * 4.0, 7.0)) - 0.35) - 0.018 * (grain - 0.5)); c = mix(c, vec3(0.039, 0.043, 0.055), fond);
  c += (h1(gl_FragCoord.xy + fract(uTemps) * 91.0) - 0.5) * 0.020; sortie = vec4(c, 1.0);
}`,C=`float h(float n){ return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
`,w={vs:`#version 300 es
precision highp float;
uniform sampler2D uPeint; uniform vec2 uVent; uniform float uTemps, uSol, uPoint; out vec2 vTon;
${C}void main(){
  float i = float(gl_VertexID) + 40.0, a = h(i), b = h(i + 57.0), c = h(i + 131.0), d = h(i + 211.0), pres = 0.35 + 0.65 * c * c, t = uTemps; bool floue = d > 0.90;
  vec2 o = vec2(sin(t * 0.21 * (0.6 + b) + a * 40.0), cos(t * 0.17 * (0.6 + a) + b * 40.0)) * 0.035;
  vec2 p = fract(vec2(a + t * 0.0045 * (0.4 + pres), b - t * 0.0075 * (0.3 + d)) + uVent * pres) * vec2(1.12, 0.95) - vec2(0.06, 0.0) + o;
  float cote = 0.5 + 0.5 * clamp((p.x - 0.5) * 2.0 * uSol * 1.2, -1.0, 1.0), brille = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * (0.5 + 1.1 * c) + d * 40.0), 2.0), peint = smoothstep(0.30, 0.65, textureLod(uPeint, vec2(p.x, 1.0 - p.y), 0.0).r);
  vTon = vec2((floue ? 0.17 : 1.0) * brille * mix(0.45, 1.0, cote) * smoothstep(0.03, 0.16, p.y) * smoothstep(0.96, 0.84, p.y) * peint, floue ? 1.0 : 0.0);
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0); gl_PointSize = max(uPoint * (floue ? mix(0.75, 1.25, c) : mix(0.17, 0.42, pres)), 1.5);
}`,fs:`#version 300 es
precision highp float;
in vec2 vTon; out vec4 sortie;
void main(){ float r = length(gl_PointCoord * 2.0 - 1.0), a = (vTon.y > 0.5 ? smoothstep(1.0, 0.72, r) * (0.75 + 0.25 * r) : exp(-r * r * 4.5) * smoothstep(1.0, 0.7, r)) * vTon.x; sortie = vec4(vec3(1.0, 0.83, 0.52) * a, a * 0.25); }`},T={mailles:7,vs:`#version 300 es
precision highp float;
uniform vec2 uTaille, uVent; uniform float uTemps, uNombre; out vec2 vU, vEcran; out vec3 vN; flat out vec3 vInfo;
${C}
mat3 autour(vec3 a, float t){ float c = cos(t), s = sin(t); vec3 k = a * (1.0 - c); return mat3(k.x * a.x + c, k.x * a.y + a.z * s, k.x * a.z - a.y * s, k.y * a.x - a.z * s, k.y * a.y + c, k.y * a.z + a.x * s, k.z * a.x + a.y * s, k.z * a.y - a.x * s, k.z * a.z + c); }
// la feuille sèche se creuse, ses pointes retombent, et elle vrille un peu
vec3 surface(vec2 q, float g){ float r = dot(q, q); return vec3(q * (1.0 - 0.10 * r), (0.34 + 0.22 * g) * r - 0.20 * q.y + (g - 0.5) * 0.7 * q.x * q.y + 0.07 * sin(q.x * 5.0 + g * 9.0)); }
void main(){
  const int G = 7; int n = gl_VertexID / 6, k = gl_VertexID % 6; vec2 coin = vec2(k == 1 || k == 2 || k == 4 ? 1.0 : 0.0, k == 2 || k == 4 || k == 5 ? 1.0 : 0.0), q = (vec2(n % G, n / G) + coin) / float(G) * 2.0 - 1.0;
  float i = float(gl_InstanceID), pres = (i + 0.5) / uNombre, t = uTemps, a = h(i), g = h(i + 9.0), dure = mix(26.0, 11.0, pres) * mix(0.85, 1.2, g), vie = t / dure + a, tour = floor(vie), v = fract(vie), e = i + tour * 17.0, b = h(e + 3.0), c = h(e + 5.0), d = h(e + 7.0);
  // elle glisse d'un côté puis de l'autre, ralentit au bout de chaque balancement et s'incline dans le virage
  float f = v * dure * mix(0.75, 1.15, c) + d * 6.3, ampl = mix(0.012, 0.050, pres) * mix(0.6, 1.3, b); vec2 p = vec2(b * 1.35 - 0.10 - v * mix(0.10, 0.30, d) + ampl * sin(f) + ampl * 0.4 * sin(f * 0.43 + 2.0), -0.10 + 1.18 * v + ampl * 0.42 * cos(f * 2.0)) + uVent * (0.3 + pres);
  mat3 R = autour(vec3(0.0, 0.0, 1.0), -0.75 * cos(f) + (c - 0.5) * 1.2) * autour(vec3(1.0, 0.0, 0.0), -0.95 + 0.55 * sin(f * 2.0 + b * 6.0) + (d > 0.62 ? f * 0.55 : 0.0)) * autour(vec3(0.0, 0.0, 1.0), f * mix(-0.35, 0.35, h(e + 11.0)) + c * 6.3);
  vec3 s = surface(q, g), dx = surface(q + vec2(0.05, 0.0), g) - s, dy = surface(q + vec2(0.0, 0.05), g) - s; vN = R * normalize(cross(dx, dy)); s = R * s;
  float taille = mix(0.013, 0.027, smoothstep(0.0, 0.85, pres)) + 0.030 * smoothstep(0.88, 0.97, pres); vec2 u = p + vec2(s.x * uTaille.y / uTaille.x, -s.y) * taille * (1.0 + 0.22 * s.z);
  vU = vec2((q.x * 0.5 + 0.5 + floor(h(e + 13.0) * 4.0)) * 0.25, 0.5 - q.y * 0.5); vEcran = u; vInfo = vec3(pres, smoothstep(0.04, 0.13, p.y) * smoothstep(0.97, 0.90, p.y), smoothstep(0.88, 0.97, pres)); gl_Position = vec4(u.x * 2.0 - 1.0, 1.0 - u.y * 2.0, 0.0, 1.0);
}`,fs:`#version 300 es
precision highp float;
uniform sampler2D uFeuille, uPeint, uTrace; uniform float uSol; in vec2 vU, vEcran; in vec3 vN; flat in vec3 vInfo; out vec4 sortie;
void main(){
  vec4 c = texture(uFeuille, vU, vInfo.z * 1.6); if (c.a < 0.01) discard; vec2 e = vec2(vEcran.x, 1.0 - vEcran.y);
  vec3 k = c.rgb / c.a, n = normalize(vN), L = normalize(vec3(uSol * 1.7, 0.75, 0.45)); float face = n.z < 0.0 ? -1.0 : 1.0, d = dot(n * face, L); if (face < 0.0) k = mix(k, vec3(dot(k, vec3(0.4, 0.5, 0.1))) * vec3(1.15, 0.92, 0.72), 0.35);       // le dessous est plus pâle
  k = k * (0.48 + 0.95 * max(d, 0.0)) + k * sqrt(k) * vec3(1.25, 1.0, 0.7) * max(-d, 0.0) * 1.15;          // éclairée de face, ou traversée par la lumière
  float loin = 1.0 - vInfo.x; k = mix(k, vec3(0.60, 0.47, 0.34), 0.36 * loin); float a = c.a * vInfo.y * mix(1.0, 0.82, vInfo.z);
  a *= mix(1.0, 1.0 - smoothstep(0.62, 0.90, texture(uTrace, e).g), step(vInfo.x, 0.42));          // les plus lointaines passent derrière le jardin
  float peint = smoothstep(0.30, 0.65, texture(uPeint, e).r); vec3 encre = vec3(0.13, 0.12, 0.125) + 0.42 * dot(k, vec3(0.3, 0.59, 0.11)); k = mix(encre, k, peint); a *= mix(0.72, 1.0, peint); sortie = vec4(k * a, a);
}`},E=`${s}
uniform sampler2D uA, uB; uniform vec4 uRa, uRb; uniform float uT, uFondA, uFondB, uAa, uAb; uniform vec2 uOrigine;
vec4 couche(sampler2D t, vec4 r, float la, float fond, vec2 p){ vec2 v = (p - r.xy) / r.zw; vec4 f = vec4(vec3(0.030, 0.027, 0.030) * fond, fond); if (la < 0.5 || v.x < 0.0 || v.y < 0.0 || v.x > 1.0 || v.y > 1.0) return f; return vec4(texture(t, v).rgb, 1.0); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y), q = p / uTaille.y, o = uOrigine / uTaille.y; float loin = length(vec2(max(o.x, uTaille.x / uTaille.y - o.x), max(o.y, 1.0 - o.y)));
  vec2 dv = vec2(fbm(q * 3.0), fbm(q * 3.0 + 7.0)); float n = fbm(q * 4.5 + dv * 1.6), fin = fbm(q * 26.0 + dv * 4.0);
  float av = uT * (loin + 0.62) - 0.06 - length(q - o) - (n - 0.5) * 0.62 - (fin - 0.5) * 0.10, m = smoothstep(0.0, 0.035, av), encre = m * (1.0 - smoothstep(0.02, 0.34, av)), aureole = smoothstep(-0.05, 0.0, av) * (1.0 - m);
  vec4 a = couche(uA, uRa, uAa, uFondA, p), b = couche(uB, uRb, uAb, uFondB, p); b.rgb = mix(b.rgb, vec3(0.022, 0.018, 0.026) * b.a, encre * 0.96); vec4 c = mix(a, b, m); c.rgb *= 1.0 - aureole * 0.5; c = max(c, vec4(0.0, 0.0, 0.0, aureole * 0.4 * step(0.001, uT))); sortie = c;
}`,D=`${s}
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
}`;function O(){let s=document.createElement(`canvas`).getContext(`webgl2`,{antialias:!1,alpha:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!0});if(!s)return null;let c={},_=!1;t(s,{estampe:[n,l],fond:[n,u],panneau:[d,f],clair:[n,m],flou:[n,h],final:[n,g],lucioles:[p.vs,p.fs],paysage:[n,b],tirage:[n,S],peint:[n,x],poussiere:[w.vs,w.fs],feuille:[T.vs,T.fs],bruit:[n,v],papier:[n,y],pinceau:[n,D],encre:[n,E]},c).then(e=>{_=!e},()=>{_=!0});let C=s.createVertexArray();s.bindVertexArray(C),e(s);let O=s.createVertexArray(),k=s.createBuffer();s.bindVertexArray(O),s.bindBuffer(s.ARRAY_BUFFER,k),s.enableVertexAttribArray(0),s.vertexAttribPointer(0,4,s.FLOAT,!1,40,0),s.enableVertexAttribArray(1),s.vertexAttribPointer(1,4,s.FLOAT,!1,40,16),s.enableVertexAttribArray(2),s.vertexAttribPointer(2,2,s.FLOAT,!1,40,32);let A=s.createVertexArray(),j=s.createVertexArray();s.bindVertexArray(j),s.bindBuffer(s.ARRAY_BUFFER,s.createBuffer()),s.bufferData(s.ARRAY_BUFFER,Float32Array.from({length:136},(e,t)=>{let n=Math.sin(t*127.1+3)*43758.5453;return n-Math.floor(n)}),s.STATIC_DRAW),s.enableVertexAttribArray(0),s.vertexAttribPointer(0,4,s.FLOAT,!1,0,0);let M=new Map,N=[],P=s.createTexture();s.bindTexture(s.TEXTURE_2D,P),s.texImage2D(s.TEXTURE_2D,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,new Uint8Array([20,18,20,255]));let F=!1,I=new Map,L=!!s.getExtension(`EXT_color_buffer_float`)||!!s.getExtension(`EXT_color_buffer_half_float`),R=(e,t,n=!1)=>{let i=s.createTexture(),a=s.createFramebuffer();return s.bindTexture(s.TEXTURE_2D,i),n&&L?s.texImage2D(s.TEXTURE_2D,0,s.RGBA16F,e,t,0,s.RGBA,s.HALF_FLOAT,null):s.texImage2D(s.TEXTURE_2D,0,s.RGBA8,e,t,0,s.RGBA,s.UNSIGNED_BYTE,null),r(s),s.bindFramebuffer(s.FRAMEBUFFER,a),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,i,0),{t:i,f:a,w:e,h:t}},z=0,B=null,V=(e,t,n)=>{s.useProgram(e.programme),e.u.uTaille&&s.uniform2f(e.u.uTaille,t,n),e.u.uTemps&&s.uniform1f(e.u.uTemps,z)},H=(e,t,n)=>{s.activeTexture(s.TEXTURE0+t),s.bindTexture(s.TEXTURE_2D,n),s.uniform1i(e,t)},U=()=>{s.bindVertexArray(C),s.drawArrays(s.TRIANGLES,0,3)},W=(e,t,n)=>{e.globalCompositeOperation=`copy`,e.drawImage(s.canvas,0,s.canvas.height-n,t,n,0,0,t,n)},G=(e,t)=>{i(s.canvas,e,t),s.bindFramebuffer(s.FRAMEBUFFER,null),s.viewport(0,0,e,t)},K=(e,t)=>{s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE),V(c.lucioles,e,t),s.uniform1f(c.lucioles.u.uPoint,t*.022),s.bindVertexArray(j),s.drawArrays(s.POINTS,0,34)};return{photo:function(e,t=!1){let n=M.get(e);return n||(n={tex:P,pret:0,la:!1,w:1,h:1},M.set(e,n),fetch(`${o}${e}.webp`).then(e=>e.ok?e.blob():Promise.reject(e.status)).then(e=>createImageBitmap(e,{premultiplyAlpha:t?`premultiply`:`none`,colorSpaceConversion:`none`})).then(e=>{F?e.close():N.push([n,e,t])}).catch(()=>{M.delete(e)}),n)},recevoir:function(e){let t=N.shift();if(t){let[e,n,i]=t;e.tex=s.createTexture(),s.bindTexture(s.TEXTURE_2D,e.tex),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i),s.texImage2D(s.TEXTURE_2D,0,s.RGBA,s.RGBA,s.UNSIGNED_BYTE,n),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.generateMipmap(s.TEXTURE_2D),r(s,{reduction:s.LINEAR_MIPMAP_LINEAR}),e.w=n.width,e.h=n.height,e.la=!0,n.close()}for(let t of M.values())t.la&&t.pret<1&&(t.pret=Math.min(1,t.pret+e/.7))},perdu:()=>_||s.isContextLost(),pret:(...e)=>e.every(e=>c[e]),occupe:()=>N.length>0||[...M.values()].some(e=>e.pret<1),avancer:e=>{z=e},estampe(e,t,n){G(t,n),s.disable(s.BLEND),V(c.estampe,t,n),U(),W(e,t,n)},paravent(e,t,n,r){(function(e,t,n,r,i,a,o){let l=function(e,t,n){let r=I.get(e);if(r&&r.w===t&&r.h===n)return r;if(r){s.deleteRenderbuffer(r.rb),s.deleteFramebuffer(r.ms);for(let e of[r.scene,...r.halo])s.deleteTexture(e.t),s.deleteFramebuffer(e.f)}let i=s.createRenderbuffer(),a=s.createFramebuffer();s.bindRenderbuffer(s.RENDERBUFFER,i),s.renderbufferStorageMultisample(s.RENDERBUFFER,Math.min(4,s.getParameter(s.MAX_SAMPLES)),s.RGBA8,t,n),s.bindFramebuffer(s.FRAMEBUFFER,a),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,i);let o=[];for(let e=1;e<=5;e++)o.push(R(Math.max(2,t>>e),Math.max(2,n>>e)));return r={w:t,h:n,rb:i,ms:a,scene:R(t,n),halo:o},I.set(e,r),r}(e,n,r);s.bindFramebuffer(s.FRAMEBUFFER,l.ms),s.viewport(0,0,n,r),o(),s.disable(s.BLEND),s.bindFramebuffer(s.READ_FRAMEBUFFER,l.ms),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,l.scene.f),s.blitFramebuffer(0,0,n,r,0,0,n,r,s.COLOR_BUFFER_BIT,s.NEAREST);let u=e=>{s.bindFramebuffer(s.FRAMEBUFFER,e.f),s.viewport(0,0,e.w,e.h)},d=l.halo;u(d[0]),V(c.clair,d[0].w,d[0].h),H(c.clair.u.uImage,0,l.scene.t),s.uniform1f(c.clair.u.uSeuil,a),U();for(let e=1;e<5;e++)u(d[e]),V(c.flou,d[e].w,d[e].h),H(c.flou.u.uImage,0,d[e-1].t),s.uniform2f(c.flou.u.uPas,1/d[e-1].w,1/d[e-1].h),s.uniform1f(c.flou.u.uGain,1),U();s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE);for(let e=3;e>=0;e--)u(d[e]),V(c.flou,d[e].w,d[e].h),H(c.flou.u.uImage,0,d[e+1].t),s.uniform2f(c.flou.u.uPas,1/d[e+1].w,1/d[e+1].h),s.uniform1f(c.flou.u.uGain,.62),U();s.disable(s.BLEND),G(n,r),V(c.final,n,r),H(c.final.u.uImage,0,l.scene.t),H(c.final.u.uHalo,1,d[0].t),s.uniform1f(c.final.u.uForce,i),U(),W(t,n,r)})(`paravent`,e,t,n,.5,.66,()=>{s.disable(s.BLEND),V(c.fond,t,n),s.uniform2f(c.fond.u.uLune,...r.lune),s.uniform1f(c.fond.u.uSol,r.sol),s.uniform1f(c.fond.u.uEch,r.ech),U(),V(c.panneau,t,n),s.uniform2f(c.panneau.u.uLampe,...r.lampe),s.bindVertexArray(O),s.bindBuffer(s.ARRAY_BUFFER,k),s.bufferData(s.ARRAY_BUFFER,r.sommets,s.DYNAMIC_DRAW),s.enable(s.BLEND),s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);for(let e of[1,0]){s.uniform1f(c.panneau.u.uReflet,e);for(let t of r.groupes)H(c.panneau.u.uPhoto,0,t.photo.tex),s.uniform1f(c.panneau.u.uPret,t.photo.pret),s.uniform1f(c.panneau.u.uVif,t.vif),s.drawArrays(s.TRIANGLES,(e?r.total:0)+t.de,t.n)}K(t,n)})},paysage(e,t,n,i,{cadre:a,oeil:o,lampe:l,pret:u,trait:d,force:f,rayon:p,pas:m,vent:h,grains:g,feuilles:_}){if(!B||B.w!==t||B.h!==n){if(B)for(let e of[B.scene,B.trace,...B.papier])s.deleteTexture(e.t),s.deleteFramebuffer(e.f);if(B={...B,w:t,h:n,scene:R(t,n),trace:R(t,n)},s.bindFramebuffer(s.FRAMEBUFFER,B.scene.f),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT1,s.TEXTURE_2D,B.trace.t,0),s.drawBuffers([s.COLOR_ATTACHMENT0,s.COLOR_ATTACHMENT1]),s.disable(s.BLEND),!B.bruit){let e=B.bruit=R(256,256);s.viewport(0,0,256,256),V(c.bruit,256,256),U(),s.bindTexture(s.TEXTURE_2D,e.t),r(s,{bord:s.REPEAT})}B.papier=[0,1].map(e=>{let r=R(t,n);return s.viewport(0,0,t,n),V(c.papier,t,n),s.uniform1f(c.papier.u.uQuel,e),U(),r}),B.peint??=[0,1].map(()=>{let e=R(640,400,!0);return s.clearColor(0,0,0,1),s.clear(s.COLOR_BUFFER_BIT),e})}let v=e=>{s.bindFramebuffer(s.FRAMEBUFFER,e.f),s.viewport(0,0,e.w,e.h)},y=c.paysage.u,b=c.peint.u,x=c.tirage.u,[S,C]=B.peint;if(s.disable(s.BLEND),v(B.scene),V(c.paysage,t,n),H(y.uJardin,0,i.jardin.tex),H(y.uJardinN,1,i.jardinN.tex),H(y.uTemple,2,i.temple.tex),H(y.uTempleN,3,i.templeN.tex),H(y.uCiel,4,i.ciel.tex),H(y.uBruit,7,B.bruit.t),H(y.uFond,5,i.fond.tex),H(y.uFondN,6,i.fondN.tex),s.uniform2f(y.uOeil,...o),s.uniform2f(y.uLampe,...l),s.uniform4f(y.uCadre,...a),U(),m>0&&(v(C),V(c.peint,C.w,C.h),H(b.uBruit,7,B.bruit.t),H(b.uAvant,0,S.t),s.uniform4f(b.uTrait,...d),s.uniform1f(b.uForce,f),s.uniform1f(b.uRayon,p),s.uniform1f(b.uPas,m),s.uniform1f(b.uFormat,t/n),U(),B.peint.reverse()),G(t,n),V(c.tirage,t,n),H(x.uImage,0,B.scene.t),H(x.uTrace,1,B.trace.t),H(x.uPeint,2,B.peint[0].t),H(x.uPapierA,3,B.papier[0].t),H(x.uPapierB,4,B.papier[1].t),H(x.uBruit,7,B.bruit.t),s.uniform1f(x.uPret,u),s.uniform1f(x.uUn,Math.max(.75,n/900)),U(),s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE_MINUS_SRC_ALPHA),s.bindVertexArray(A),c.poussiere){let e=c.poussiere.u;V(c.poussiere,t,n),H(e.uPeint,0,B.peint[0].t),s.uniform2f(e.uVent,...h),s.uniform1f(e.uSol,l[0]),s.uniform1f(e.uPoint,Math.max(12,n*.027)),s.drawArrays(s.POINTS,0,g)}if(c.feuille){let e=c.feuille.u;V(c.feuille,t,n),H(e.uFeuille,0,i.feuilles.tex),H(e.uPeint,1,B.peint[0].t),H(e.uTrace,2,B.trace.t),s.uniform2f(e.uVent,...h),s.uniform1f(e.uSol,l[0]),s.uniform1f(e.uNombre,_),s.drawArraysInstanced(s.TRIANGLES,0,6*T.mailles**2,_)}s.disable(s.BLEND),W(e,t,n)},encre(e,t,n,{a:r,b:i,t:a,origine:o}){G(t,n),s.disable(s.BLEND),V(c.encre,t,n);let l=c.encre.u;H(l.uA,0,r.photo?.tex??P),H(l.uB,1,i.photo?.tex??P),s.uniform4f(l.uRa,...r.rect),s.uniform4f(l.uRb,...i.rect),s.uniform1f(l.uAa,+!!r.photo?.la),s.uniform1f(l.uAb,+!!i.photo?.la),s.uniform1f(l.uFondA,r.fond),s.uniform1f(l.uFondB,i.fond),s.uniform1f(l.uT,a),s.uniform2f(l.uOrigine,...o),U(),W(e,t,n)},pinceau(e,t,n,r,i,a,o){G(t,n),s.disable(s.BLEND),V(c.pinceau,t,n);let l=c.pinceau.u;H(l.uCarte,0,r.tex),s.uniform1f(l.uNum,i),s.uniform1f(l.uAge,a),s.uniform1f(l.uGraine,i*13.7+2),s.uniform1fv(l.uDebut,o.debut),s.uniform1fv(l.uDuree,o.duree),s.uniform1fv(l.uLong,o.long),U(),W(e,t,n)},detruire(){F=!0,a(s),M.clear(),I.clear()}}}export{O as creerScenes};