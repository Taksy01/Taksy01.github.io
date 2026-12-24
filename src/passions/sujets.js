// Les trois sujets : images, teintes, cadrage, matière.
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
export const SUJETS = {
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
