// Les trois passions : un objet au premier plan (trompette, manette, torii), un faisceau de lumière derrière lui.
//   La souris influence la lumière, sans que l'image de fond bouge vraiment : le faisceau s'intensifie du côté où elle va,
//   une lueur la suit sur l'objet, et les plans coulissent : l'objet d'un bloc, le fond à peine, la poussière proche plus vite.
//   Chaque pixel de l'objet a un relief (*-relief.webp : normale en rouge et vert, profondeur en bleu, brillance en alpha),
//   donc la matière répond vraiment. Chaque sujet apporte ses images, ses teintes, son cadrage et sa matière (SUJETS).
// Passes : la scène en lumière linéaire → les rayons (moitié) → le halo (pyramide floue) → l'image finale.
// Le contexte WebGL est partagé avec les transitions : on lui rend tout comme on l'a trouvé.

export const REGLAGES = {
  finesse: 1.25,            // densité maximale de l'image (pixels de rendu par pixel CSS)
  profondeur: 0.026,        // déplacement du premier plan quand le point de vue bouge
  lampe: 0.62, halo: 0.64, rayons: 0.72, poussiere: 0.62, grain: 0.030,
};

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const TETE = `#version 300 es
precision highp float;
uniform vec2 uRes; out vec4 o;
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float lum(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
`;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FS_SCENE = (S) => TETE + `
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

/* ---------------- les sujets : images, teintes, cadrage, matière */
const MATIERE_CUIVRE = `
// ce que voit le cuivre : une pièce sombre, le faisceau en haut à gauche, deux panneaux lumineux aux bords nets
vec3 piece(vec3 R, vec2 q, float suit){
  float haut = R.y, cote = R.x;
  vec3 c = faisceau(q + vec2(cote, -haut) * 0.70, 3.6) * 1.15;
  float panneau = smoothstep(0.24, 0.42, haut + cote * 0.10) * smoothstep(0.78, 0.58, haut + cote * 0.10);
  float lame = smoothstep(0.76, 0.85, haut - cote * 0.18) * smoothstep(0.98, 0.89, haut - cote * 0.18);
  float bas = smoothstep(-0.36, -0.60, haut) * smoothstep(-0.98, -0.66, haut);
  c += (vec3(1.0, 0.50, 0.34) * panneau * 0.34 + vec3(1.0, 0.72, 0.58) * lame * 0.60) * suit;
  c += vec3(0.62, 0.16, 0.10) * bas * 0.10 * suit;
  return c + vec3(0.016, 0.009, 0.008);
}
vec3 matiere(vec2 q, vec2 uv, vec4 rl, vec3 N, vec3 V, vec3 L, vec3 L2, vec3 inc, float att, float calme){
  float prof = rl.b, net = mix(1.6, 0.0, smoothstep(0.18, 0.42, prof));                   // l'embouchure est un peu hors de la mise au point
  vec3 base = textureLod(uObjet, uv, net).rgb; base *= base * mix(vec3(1.0), base, 0.2);
  base = mix(vec3(lum(base)), base, 1.12) * mix(0.72, 1.22, smoothstep(0.02, 0.34, lum(base)));       // le contraste d'un métal
  const vec3 CUIVRE = vec3(1.0, 0.47, 0.31), CHAUD = vec3(1.0, 0.50, 0.32);
  float nl = max(dot(N, L), 0.0), nh = max(dot(N, normalize(L + V)), 0.0), nl2 = max(dot(N, L2), 0.0), nh2 = max(dot(N, normalize(L2 + V)), 0.0);
  vec3 diff = inc * (nl * 1.9 + 0.55) + CHAUD * (nl2 * 1.0 + 0.30) * att * 1.9;            // module les reflets de la photo, sans voile mat
  vec3 spec = inc * CUIVRE * (pow(nh, 260.0) * 11.0 * calme * calme + pow(nh, 70.0) * 2.2 * calme);
  spec += CHAUD * CUIVRE * (pow(nh2, 320.0) * 9.0 * calme * calme + pow(nh2, 80.0) * 1.5 * calme) * att;
  // le métal reflète le faisceau ; un contre-jour froid détache la silhouette
  float suit = 0.25 + 1.5 * lum(inc) + 1.1 * att, fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);  // les panneaux ne brillent que là où il y a de la lumière
  vec3 env = piece(reflect(-V, N), q, suit) * calme;
  vec3 froid = vec3(0.16, 0.34, 0.44) * fr * fr * 1.6 * lum(base) * max(dot(N.xy, normalize(vec2(0.75, -0.6))), 0.0) * 0.20;
  vec3 contre = (faisceau(q, 3.0) * 1.3 + vec3(0.030, 0.008, 0.005)) * fr;
  vec3 metal = base * (0.06 + diff) + spec + env * mix(CUIVRE, vec3(1.0, 0.86, 0.78), fr) * (0.80 + 0.5 * fr) + froid + contre;
  return metal * mix(0.30, 1.0, smoothstep(0.06, 0.40, prof)) * mix(0.25, 1.0, smoothstep(1.0, 0.80, uv.y));     // elle sort de l'ombre
}`;
const MATIERE_SATIN = `
// une coque satinée (reflets larges et doux), des boutons laqués (reflets nets), des sticks en caoutchouc (presque rien)
vec3 matiere(vec2 q, vec2 uv, vec4 rl, vec3 N, vec3 V, vec3 L, vec3 L2, vec3 inc, float att, float calme){
  float prof = rl.b, g = clamp((rl.a - 0.4) / 0.6, 0.0, 1.0), laque = smoothstep(0.45, 0.95, g), satin = smoothstep(0.08, 0.30, g);
  float net = 1.8 * smoothstep(0.80, 1.0, uv.y);                                           // la poignée la plus proche sort de la mise au point
  vec3 base = textureLod(uObjet, uv, net).rgb; base *= base * mix(vec3(1.0), base, 0.2); base *= 1.7 / (1.0 + 3.2 * lum(base));        // les parties déjà claires ne brûlent pas
  const vec3 LAMPE = vec3(0.74, 0.93, 1.0);
  float nl = max(dot(N, L), 0.0), nh = max(dot(N, normalize(L + V)), 0.0), nl2 = max(dot(N, L2), 0.0), nh2 = max(dot(N, normalize(L2 + V)), 0.0);
  float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0), pied = 0.05 + 0.95 * fr;
  vec3 diff = inc * (nl * 2.1 + 0.45) + LAMPE * (nl2 * 1.7 + 0.22) * att * 3.2;
  vec3 mat = (inc * nl * 0.9 + LAMPE * nl2 * att) * vec3(0.020, 0.024, 0.028);              // le noir de la coque prend un peu la lumière
  float lobe = mix(0.35, 1.0, satin);
  vec3 spec = inc * (pow(nh, 16.0) * 0.045 * lobe + pow(nh, 60.0) * 0.10 * satin * calme + pow(nh, 340.0) * 2.6 * laque * calme);
  spec += LAMPE * att * (pow(nh2, 18.0) * 0.060 * lobe + pow(nh2, 70.0) * 0.11 * satin * calme + pow(nh2, 420.0) * 3.2 * laque * calme);
  // ce que la coque reflète : le faisceau en haut à gauche, une fenêtre de lumière froide, une bande à droite
  vec3 R = reflect(-V, N); float suit = 0.30 + 1.3 * lum(inc) + 1.2 * att, flou = mix(0.30, 0.06, laque);
  float fen = smoothstep(0.30 - flou, 0.30 + flou, R.y + R.x * 0.15) * smoothstep(0.86 + flou, 0.86 - flou, R.y + R.x * 0.15);
  float bande = smoothstep(0.55 - flou, 0.55 + flou, R.x) * smoothstep(1.0 + flou, 0.90 - flou, R.x);
  vec3 env = faisceau(q + vec2(R.x, -R.y) * 0.70, mix(4.6, 3.0, laque)) * 1.3 + (vec3(0.52, 0.80, 0.88) * fen * 0.42 + vec3(0.62, 0.74, 0.86) * bande * 0.30) * suit;
  vec3 contre = (faisceau(q, 3.0) * 0.9 + vec3(0.012, 0.026, 0.032)) * fr * satin + vec3(0.020, 0.052, 0.068) * pow(1.0 - N.z, 1.6) * max(dot(N.xy, vec2(0.80, -0.60)), 0.0);   // un liseré froid détache la poignée du noir
  vec3 c = base * (0.10 + diff) + mat + spec + env * pied * mix(0.45, 1.5, laque) * mix(0.4, 1.0, satin) * calme + contre;
  return c * mix(0.30, 1.0, smoothstep(1.02, 0.74, uv.y));
}`;
const MATIERE_BOIS = `
// du bois laqué (reflets doux, étirés par son fil), un toit sombre, de la paille et du papier que le soleil traverse
vec3 matiere(vec2 q, vec2 uv, vec4 rl, vec3 N, vec3 V, vec3 L, vec3 L2, vec3 inc, float att, float calme){
  float g = clamp((rl.a - 0.4) / 0.6, 0.0, 1.0), leger = smoothstep(0.30, 0.08, g), laque = smoothstep(0.42, 0.66, g);
  vec3 base = texture(uObjet, uv).rgb; base *= base * mix(vec3(1.0), base, 0.2);
  base = mix(base * 0.95, base * 0.80, leger);
  const vec3 LAMPE = vec3(1.0, 0.78, 0.52);
  float nl = max(dot(N, L), 0.0), nh = max(dot(N, normalize(L + V)), 0.0), nl2 = max(dot(N, L2), 0.0), nh2 = max(dot(N, normalize(L2 + V)), 0.0);
  float cote = dot(N.xy, normalize(L.xy)), rase = max(cote, 0.0), vu = smoothstep(-0.25, 0.55, cote), fr = pow(1.0 - max(dot(N, V), 0.0), 4.0) * vu;      // le dessous des poutres ne voit pas le ciel
  // le soleil est derrière, sur le côté : les flancs tournés vers lui s'allument, les faces restent dans la pénombre
  vec3 diff = inc * (nl * 1.15 + rase * 1.3 + 0.15 + 0.12 * vu) + LAMPE * (nl2 * 1.35 + 0.14) * att * 2.3;
  vec3 spec = inc * (pow(nh, 14.0) * 0.050 + pow(nh, 60.0) * 0.30 * laque) + LAMPE * att * (pow(nh2, 16.0) * 0.040 + pow(nh2, 90.0) * 0.30 * laque);
  vec3 trans = leger * base * inc * vec3(1.0, 0.92, 0.78) * 1.5;                            // la lumière passe à travers la paille et le papier
  vec3 env = faisceau(q + reflect(-V, N).xy * vec2(0.6, -0.6), 4.4) * (0.04 + 0.45 * fr) * (0.35 + 0.65 * laque) * calme;
  vec3 contre = (faisceau(q, 3.0) * 0.30 + vec3(0.020, 0.014, 0.012)) * fr;
  vec3 froid = vec3(0.020, 0.028, 0.046) * max(N.x, 0.0) * (0.4 + base.r);                  // la nuit, du côté opposé au soleil
  vec3 c = base * (vec3(0.040, 0.044, 0.060) + diff) + spec + trans + env + contre + froid;
  c *= mix(0.62, 1.0, smoothstep(-0.75, -0.25, N.y));                                       // dessous : l'ombre
  return c * mix(0.28, 1.0, smoothstep(1.02, 0.70, uv.y));
}`;
const VENT = `vec2 vent(vec2 uv){
  vec2 p = uv * vec2(1344.0, 756.0); if (p.x < 514.0 || p.x > 894.0) return uv;
  float haut = mix(412.0, 476.0, clamp((p.x - 540.0) / 325.0, 0.0, 1.0)), pend = clamp((p.y - haut) / 72.0, 0.0, 1.2); if (pend <= 0.0 || p.y > 560.0) return uv;
  float n = floor((p.x - pend * 5.0 - 516.0) / 41.5), souffle = sin(uTemps * 0.55 - n * 0.35) * 0.6 + sin(uTemps * 0.31 + 1.7) * 0.4;
  p.x += (3.4 * souffle + 1.6 * sin(uTemps * (1.35 + 0.13 * mod(n * 3.0, 4.0)) + n * 2.1)) * pend * pend;
  return p / vec2(1344.0, 756.0);
}
`;
const SUJETS = {
  musique: {
    images: ['trompette.webp', 'trompette-relief.webp', 'faisceau.webp'], matiere: MATIERE_CUIVRE,
    pose: '((q - vec2(-0.889, 0.5)) / 0.935 + vec2(-0.889, 0.5))',      // un peu d'air autour du pavillon
    gain: 'vec3(1.0)', brume: 'vec3(1.0, 0.30, 0.17)', trait: [1.0, 0.34, 0.24],
    foyer: [-0.46, -0.60], suit: 0.55, vise: [0.15, 1.15],
    haut: 0.425, portrait: 0.36,                                        // le pavillon reste toujours entier ; en portrait, on se rapproche de lui
  },
  jeux: {
    images: ['manette.webp', 'manette-relief.webp', 'faisceau-bleu.webp'], matiere: MATIERE_SATIN,
    pose: '(q - vec2(0.0, 0.030))', gain: 'vec3(1.38, 1.34, 1.36)', brume: 'vec3(0.30, 0.62, 0.74)', trait: [0.40, 0.80, 1.0],
    foyer: [-0.46, -0.60], suit: 0.55, vise: [0.15, 1.15],               // d'où vient la lumière, comment elle suit le cadrage, entre quels angles elle se tourne
    haut: 0.320, portrait: 0.325,
  },
  japon: {
    images: ['torii.webp', 'torii-relief.webp', 'faisceau-or.webp'], matiere: MATIERE_BOIS, vent: VENT,
    pose: '(q - vec2(0.0, 0.022))', gain: 'vec3(0.70, 0.41, 0.215)', soleil: 1, brume: 'vec3(1.0, 0.60, 0.32)', trait: [1.0, 0.72, 0.42],
    foyer: [-0.88, -0.46], suit: -0.9, vise: [0.55, 1.75],
    haut: 0.445, portrait: -0.24,                                       // en portrait : le pilier de gauche et la pointe du toit
  },
};

// les rayons : depuis chaque pixel on remonte vers les deux sources, en comptant ce que l'objet laisse passer
const FS_RAYONS = TETE + `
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

const FS_BAS = TETE + `
uniform sampler2D uImage; uniform float uSeuil;
uniform vec4 uIm; vec2 tenir(vec2 u, sampler2D t){ vec2 d = 0.5 / vec2(textureSize(t, 0)); return clamp(u, uIm.xy + d, uIm.zw - d); }
vec3 lis(vec2 u){ vec3 c = texture(uImage, tenir(u, uImage)).rgb; if (uSeuil > 0.0) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(uSeuil * 0.4, uSeuil * 1.6, m); c = min(c, 6.0); } return c; }
void main(){ vec2 u = gl_FragCoord.xy / uRes, d = 0.5 / uRes; o = vec4((lis(u) * 4.0 + lis(u + d) + lis(u - d) + lis(u + vec2(d.x, -d.y)) + lis(u - vec2(d.x, -d.y))) / 8.0, 1.0); }`;
const FS_HAUT = TETE + `
uniform sampler2D uImage; uniform float uDose;
uniform vec4 uIm; vec2 tenir(vec2 u, sampler2D t){ vec2 d = 0.5 / vec2(textureSize(t, 0)); return clamp(u, uIm.xy + d, uIm.zw - d); }
vec3 lire(vec2 u){ return texture(uImage, tenir(u, uImage)).rgb; }
void main(){ vec2 u = gl_FragCoord.xy / uRes, d = 0.5 / vec2(textureSize(uImage, 0)); vec3 c = lire(u + vec2(-d.x * 2.0, 0)) + lire(u + vec2(d.x * 2.0, 0)) + lire(u + vec2(0, d.y * 2.0)) + lire(u - vec2(0, d.y * 2.0));
  c += 2.0 * (lire(u + d) + lire(u - d) + lire(u + vec2(d.x, -d.y)) + lire(u - vec2(d.x, -d.y))); o = vec4(c / 12.0 * uDose, 1.0); }`;

const FS_FIN = TETE + `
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

export function creerPassions({ gl, dossier = './tex/', reduit = false }) {
  const toile = gl.canvas, R = REGLAGES;
  const flottant = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const programme = (fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error('[passions]', gl.getShaderInfoLog(sh));
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nom = gl.getActiveUniform(p, i).name; u[nom] = gl.getUniformLocation(p, nom); }
    return { p, u };
  };
  const pgm = { rayons: programme(FS_RAYONS), bas: programme(FS_BAS), haut: programme(FS_HAUT), fin: programme(FS_FIN) };

  /* ---- les images */
  const charger = async (fichier) => {
    const im = new Image(); im.src = dossier + fichier; await im.decode();
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };

  /* ---- les toiles intermédiaires, communes aux sujets, gardées pour deux tailles (la vignette et la fiche) */
  const toiles = new Map();
  const surface = (w, h) => {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    if (flottant) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };
  const jeu = (w, h) => {
    const cle = `${w}x${h}`; let j = toiles.get(cle);
    if (j) { toiles.delete(cle); toiles.set(cle, j); return j; }
    if (toiles.size > 1) { const [k, v] = toiles.entries().next().value; for (const s of [v.scene, v.rayons, ...v.bas, ...v.haut]) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); } toiles.delete(k); }
    j = { scene: surface(w, h), rayons: surface(Math.ceil(w / 2.5), Math.ceil(h / 2.5)), bas: [], haut: [] };
    for (let i = 0, a = w, b = h; i < 6 && Math.min(a, b) > 12; i++) { a = Math.ceil(a / 2); b = Math.ceil(b / 2); j.bas.push(surface(a, b)); if (i) j.haut.unshift(null); }
    j.haut = j.bas.slice(0, -1).map((s) => surface(s.w, s.h));
    toiles.set(cle, j); return j;
  };

  /* ---- la main : une position, une présence, et de l'inertie */
  const doigt = { cx: 0, cy: 0, quand: -1e9 };
  const noter = (e) => { doigt.cx = e.clientX; doigt.cy = e.clientY; doigt.quand = performance.now(); };
  addEventListener('pointermove', noter, { passive: true }); addEventListener('pointerdown', noter, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { doigt.quand = -1e9; });
  // sans souris, la lumière se promène, sans repasser par le même chemin
  const flane = (t) => [0.34 * Math.sin(t * 0.23) + 0.20 * Math.sin(t * 0.37 + 1.3) + 0.12 * Math.sin(t * 0.71 + 4), 0.16 * Math.sin(t * 0.29 + 2) + 0.12 * Math.sin(t * 0.53 + 0.7) + 0.05];

  /* ---- la cadence : un ralentissement durable, et on dessine un peu moins fin */
  let finesse = 1, rythme = 1 / 60, repos = 2, bat = 0, avantBat = 0, vu = 0, mouvement = -1e9;
  const battre = (ts) => {
    const dt = Math.min((ts - avantBat) / 1000, 0.05); if (avantBat && dt > 0) { rythme += (dt - rythme) * 0.05; repos -= dt; }
    avantBat = ts;
    if (performance.now() - mouvement < 1500) { rythme = 1 / 60; repos = 2; }      // jamais de changement de finesse pendant une ouverture
    if (rythme > 0.027 && repos <= 0 && finesse > 0.5) { finesse *= 0.8; repos = 1.5; rythme = 1 / 60; }
    if (performance.now() - vu < 400) bat = requestAnimationFrame(battre); else { bat = 0; avantBat = 0; }
  };

  const bouger = (main, el, A, vue) => {
    const n = performance.now(), dt = borne((n - main.t) / 1000, 0, 0.05); if (dt < 0.002) return 0; main.t = n;
    const r = vue ? { left: vue.image.x - vue.image.w / 2 + (vue.decal?.[0] || 0), top: vue.image.y - vue.image.h / 2 + (vue.decal?.[1] || 0), width: vue.image.w, height: vue.image.h } : el.getBoundingClientRect(), nx = (doigt.cx - r.left) / r.width - 0.5, ny = 0.5 - (doigt.cy - r.top) / r.height;
    const dedans = !reduit && Math.abs(nx) < 0.56 && Math.abs(ny) < 0.56 && (n - doigt.quand < 6000 || matchMedia('(hover: hover)').matches && doigt.quand > 0) ? 1 : 0;
    const k = (v) => 1 - Math.exp(-dt * v);
    main.ici += (dedans - main.ici) * k(dedans ? 4 : 1.4);
    const [fx, fy] = flane(reduit ? 3 : n / 1000), cx = fx * A * 0.8 * (1 - main.ici) + borne(nx, -0.5, 0.5) * A * main.ici, cy = fy * (1 - main.ici) + borne(ny, -0.5, 0.5) * main.ici;
    main.x += (cx - main.x) * k(3.6); main.y += (cy - main.y) * k(3.6);
    main.ox += (borne(cx / A * 2, -1, 1) - main.ox) * k(2.0); main.oy += (borne(cy * 2, -1, 1) - main.oy) * k(2.0);
    vu = n; if (!bat) bat = requestAnimationFrame(battre);
    return dt;
  };

  const passe = (p, cible, w, h, images) => {
    gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, cible); gl.viewport(0, 0, w, h); gl.uniform2f(p.u.uRes, w, h);
    images.forEach(([nom, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[nom], i); });
    return p.u;
  };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  /* ---- un sujet : son programme, ses images, sa propre inertie */
  const creer = (S) => {
    const scene = programme(FS_SCENE(S)), tex = {}, main = { x: 0.25, y: 0.1, ici: 0, ox: 0, oy: 0, vise: (S.vise[0] + S.vise[1]) / 2, t: 0 }; let pret = false;
    const chargement = Promise.all(S.images.map(charger)).then(([a, b, c]) => { tex.objet = a; tex.relief = b; tex.faisceau = c; pret = true; }).catch((e) => console.error('[passions]', e));
    // le cadrage d'une image de telle taille : centre et hauteur visible
    const cadrer = (A) => { const large = borne((A - 0.7) / 1.0), ech = A > 1.7778 ? 1.7778 / A : 1; return { ech, cx: (S.portrait * (1 - large)) * (A < 1.7778 ? 1 : 0), cy: Math.min(0.5 - ech * 0.5 - 0.008, ech * 0.5 - S.haut) }; };
    const densite = (L, H) => Math.min(devicePixelRatio || 1, R.finesse, Math.sqrt(2.4e6 / (L * H)));
    // vue (facultative) : pendant une ouverture la toile couvre l'écran ; image, objet et carte disent où tombe chaque plan
    function dessiner(el, ctx, temps, vue) {
      const L = el.offsetWidth, H = el.offsetHeight; if (L < 2 || H < 2) return;
      if (!pret) { if (!el.dataset.noir) { ctx.fillStyle = '#050608'; ctx.fillRect(0, 0, el.width, el.height); el.dataset.noir = 1; } return; }
      if (vue) mouvement = performance.now();
      const k = (vue ? vue.densite : densite(L, H)) * finesse, w = Math.round(L * k), h = Math.round(H * k), A = vue ? vue.image.w / vue.image.h : w / h;
      const dt = bouger(main, el, A, vue), t = reduit ? 5 : temps;
      // le cadrage : toute la hauteur ; en portrait, on se rapproche de l'objet
      const { ech, cx, cy } = cadrer(A);
      const foyer = [S.foyer[0] + cx * S.suit, S.foyer[1]];
      const lx = cx + main.x * ech, ly = cy - main.y * ech;
      // le projecteur se tourne vers la main, lentement et sans rebond
      const vise = borne(Math.atan2(lx - foyer[0], ly - foyer[1]), S.vise[0], S.vise[1]), doux = 1 - Math.exp(-dt * 1.9);
      main.vise += (vise - main.vise) * doux;

      const avant = gl.getParameter(gl.CURRENT_PROGRAM), j = jeu(w, h);
      gl.disable(gl.BLEND);
      let u = passe(scene, j.scene.f, w, h, [['uObjet', tex.objet], ['uRelief', tex.relief], ['uFaisceau', tex.faisceau]]);
      // passer de la toile au plan de l'image : centre X, Y et hauteur Z couverts par toute la toile
      const V = vue?.image || { x: L / 2, y: H / 2, w: L, h: H }, Z = ech * H / V.h, X = cx + (L / 2 - V.x) * ech / V.h, Y = cy + (H / 2 - V.y) * ech / V.h, AL = w / h;
      let obj = [0, 0, 1];
      if (vue?.objet) { const O = vue.objet, a = cadrer(O.w / O.h), zo = a.ech / O.h, z = ech / V.h, g = zo / z;
        obj = [a.cx + (V.x - O.x) * zo - cx * g, a.cy + (V.y - O.y) * zo - cy * g, g]; }
      gl.uniform3f(u.uObj, ...obj);
      const im = [borne((V.x - V.w / 2) / L), borne(1 - (V.y + V.h / 2) / H), borne((V.x + V.w / 2) / L), borne(1 - (V.y - V.h / 2) / H)], bords = (u) => gl.uniform4fv(u.uIm, im), fen = (u) => gl.uniform4f(u.uFen, V.x / L, 1 - V.y / H, V.w / L, V.h / H);
      const limiter = (a, b, c, d, l, m) => { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(a * l) - 1, Math.floor(b * m) - 1, Math.ceil((c - a) * l) + 3, Math.ceil((d - b) * m) + 3); };
      if (vue) limiter(...im, w, h);
      gl.uniform3f(u.uCadre, X, Y, Z); gl.uniform2f(u.uOeil, main.ox, -main.oy); gl.uniform2f(u.uLampe, lx, ly); gl.uniform2f(u.uFoyer, foyer[0], foyer[1]);
      gl.uniform1f(u.uVise, main.vise); gl.uniform1f(u.uTemps, t); gl.uniform1f(u.uAllume, R.lampe * (0.55 + 0.45 * main.ici) * (vue?.lumiere ?? 1)); gl.uniform1f(u.uLum, vue?.lumiere ?? 1); gl.uniform1f(u.uProf, R.profondeur); gl.uniform1f(u.uPouss, R.poussiere); tri();

      const ecran = (x, y) => [((x - X) / Z) / AL + 0.5, 0.5 - (y - Y) / Z];
      u = passe(pgm.rayons, j.rayons.f, j.rayons.w, j.rayons.h, [['uImage', j.scene.t]]);
      if (vue) limiter(...im, j.rayons.w, j.rayons.h);
      bords(u); fen(u); gl.uniform2fv(u.uA, ecran(foyer[0], foyer[1])); gl.uniform2fv(u.uB, ecran(lx, ly)); gl.uniform1f(u.uGraine, (t * 60) % 64); gl.uniform1f(u.uAllume, 0.35 + 0.65 * main.ici); tri();

      gl.disable(gl.SCISSOR_TEST);
      let src = j.scene.t;
      j.bas.forEach((s, i) => { u = passe(pgm.bas, s.f, s.w, s.h, [['uImage', src]]); bords(u); gl.uniform1f(u.uSeuil, i ? 0 : 0.55); tri(); src = s.t; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = j.bas.length - 2; i >= 0; i--) { const s = j.bas[i]; u = passe(pgm.haut, s.f, s.w, s.h, [['uImage', j.bas[i + 1].t]]); bords(u); gl.uniform1f(u.uDose, 0.92); tri(); }
      gl.disable(gl.BLEND);

      if (toile.width < w || toile.height < h) { toile.width = Math.max(toile.width, w); toile.height = Math.max(toile.height, h); }
      u = passe(pgm.fin, null, w, h, [['uImage', j.scene.t], ['uHalo', j.bas[0].t], ['uFlou', j.bas[Math.min(2, j.bas.length - 1)].t], ['uRayons', j.rayons.t]]);
      gl.uniform1f(u.uTemps, t); gl.uniform1f(u.uDoseH, R.halo / j.bas.length * 0.72); gl.uniform1f(u.uDoseR, R.rayons * 0.34); gl.uniform1f(u.uGrain, R.grain); gl.uniform3fv(u.uTrait, S.trait); gl.uniform3f(u.uSoleil, ...ecran(foyer[0], foyer[1]), S.soleil || 0);
      const F = vue?.carte || { x: L / 2, y: H / 2, w: L + 40, h: H + 40, rayon: 0 };
      bords(u); fen(u); gl.uniform4f(u.uCarte, F.x / L, 1 - F.y / H, F.w / L, F.h / H); gl.uniform1f(u.uCoin, F.rayon * k); tri();
      gl.useProgram(avant); gl.activeTexture(gl.TEXTURE0);

      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      ctx.globalCompositeOperation = 'copy'; ctx.drawImage(toile, 0, toile.height - h, w, h, 0, 0, w, h); ctx.globalCompositeOperation = 'source-over';
    }
    return { dessiner, chargement, main, densite };
  };
  const musique = creer(SUJETS.musique), jeux = creer(SUJETS.jeux), japon = creer(SUJETS.japon);
  return { musique, jeux, japon, chargement: Promise.all([musique.chargement, jeux.chargement, japon.chargement]) };
}
