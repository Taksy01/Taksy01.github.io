// Les six matières des compétences, et la lumière du pointeur.
export const FS_COMPETENCES = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uRouge, uBleu, uMasque;    // les deux peintures ; titres et logos des lignes allumées
uniform vec2 uTaille; uniform float uK, uTemps, uOuverte, uFermee;
uniform vec4 uFente[6];                      // haut, bas, ouverture, effet
uniform float uNoir[6], uMat[6], uFond[6];   // opacité de la bande, matière, effet sur le fond
uniform vec3 uTeinte[6];
uniform vec2 uSouris; uniform vec3 uLampe;   // position ; force et longueur des rayons, étirement du fond
float lum(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

float bruit(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.0), f.x), f.y); }
// une dérive irrégulière, qui ne repasse jamais par le même chemin
vec2 derive(float t){ return vec2(bruit(vec2(t, 3.7)) + 0.5 * bruit(vec2(t * 2.3, 9.1)), bruit(vec2(t, 17.3)) + 0.5 * bruit(vec2(t * 2.1, 29.9))) - 0.75; }

/* ---- le mouvement, calculé une fois par pixel */
vec2 gFlux, gOnde; vec3 gPhase; float gBrume;        // écoulement ; les deux temps du fondu et leur dosage ; brume dans la lumière
vec2 cadre(int m, vec2 p){                    // du pixel à la peinture
  vec2 q = vec2(p.x, -p.y) / uTaille.y * 0.95 * vec2(0.5625, 1.0);
  return m == 0 ? vec2(0.42, 0.34) + q : m == 1 ? vec2(0.52, 0.50) + q : vec2(0.66, 0.62) + vec2(-q.x, q.y) * 0.85;
}
float relief(int m, vec2 uv){ return lum(m == 0 ? textureLod(uRouge, uv, 4.5).rgb : textureLod(uBleu, uv, 4.5).rgb); }
void mouvement(int m, vec2 p){
  if (m > 2) { vec2 b = p / uOuverte; float t = uTemps; gBrume = 0.62 * bruit(b * 2.6 + vec2(-t * 0.07, t * 0.045)) + 0.38 * bruit(b * 6.1 + vec2(-t * 0.11, t * 0.10)); return; }
  // la peinture avance le long de ses veines : on retire à sa direction ce qui les traverserait
  vec2 uv = cadre(m, p), e = vec2(0.012, 0.0), sens = m == 0 ? vec2(0.86, 0.30) : m == 1 ? vec2(0.62, -0.78) : vec2(0.70, -0.60);
  vec2 g = vec2(relief(m, uv + e.xy) - relief(m, uv - e.xy), relief(m, uv + e.yx) - relief(m, uv - e.yx));
  float force = dot(g, g); vec2 n = g / sqrt(force + 1e-6);
  gFlux = (sens - n * dot(n, sens) * smoothstep(0.00002, 0.0012, force)) * (0.75 + 0.5 * bruit(uv * 7.0));
  // par-dessus, une ondulation large et irrégulière qui voyage dans le même sens
  float t = uTemps * 0.11; vec2 o1 = uv * vec2(3.4, 3.0) - sens * t, o2 = uv * vec2(7.0, 6.0) - sens * t * 1.7;
  gOnde = (vec2(bruit(o1), bruit(o1 + 31.7)) - 0.5) * 0.050 + (vec2(bruit(o2 + 11.3), bruit(o2 + 57.1)) - 0.5) * 0.016;
  // deux copies décalées d'un demi-cycle se relaient sans cesse : l'écoulement ne s'arrête ni ne revient jamais
  float ph = uTemps / 16.0 + 0.4 * bruit(uv * 5.0) * step(0.001, uTemps);
  gPhase = vec3(fract(ph), fract(ph + 0.5), 0.0); gPhase.z = abs(2.0 * gPhase.x - 1.0); gPhase.z = gPhase.z * gPhase.z * (3.0 - 2.0 * gPhase.z);
}

/* ---- les matières. p : px depuis le milieu de la fente, y vers le haut */
const vec3 ACIER = vec3(0.498, 0.561, 0.659), BLANC = vec3(0.933, 0.949, 0.965), ROUGE = vec3(0.886, 0.22, 0.165), NUIT = vec3(0.016, 0.02, 0.039);
// l'ancienne « réfraction » : deux lobes de lumière qui se touchent, bords irisés
vec3 frange(float x){ return mix(mix(vec3(1.0, 0.93, 0.75), vec3(1.0, 0.55, 0.12), smoothstep(0.0, 0.45, x)), vec3(0.88, 0.13, 0.07), smoothstep(0.4, 0.9, x)); }
vec3 lobe(vec2 p, vec2 c, float R, vec2 dir){
  float sd = length(p - c) - R;
  float cote = smoothstep(-0.35, 0.7, dot(normalize(p - c), dir)), corps = smoothstep(0.02, -0.02, sd) * exp(sd * 4.0);
  vec3 col = mix(ACIER * 0.8, BLANC, exp(sd * 9.0)) * corps * (0.25 + 0.95 * cote);
  col += frange(clamp(sd / 0.08, -0.2, 1.2)) * exp(-pow((sd - 0.02) / 0.045, 2.0)) * cote * 0.95;
  col += vec3(0.25, 0.62, 0.58) * exp(-pow((sd + 0.035) / 0.022, 2.0)) * cote * 0.18;
  return col + BLANC * exp(-abs(sd) * 7.0) * 0.08;
}
vec3 matiere(int m, vec2 p){
  float t = uTemps * 0.16, large = step(760.0, uTaille.x);
  if (m <= 2) {                                                 // les peintures
    vec2 uv = cadre(m, p) + gOnde, a = uv - gFlux * (gPhase.x - 0.5) * 0.10, b = uv - gFlux * (gPhase.y - 0.5) * 0.10;
    if (m == 0) return mix(texture(uRouge, a).rgb, texture(uRouge, b).rgb, gPhase.z) * 1.1;
    vec3 c = mix(texture(uBleu, a).rgb, texture(uBleu, b).rgb, gPhase.z);
    if (m == 1) return c * 1.75;
    float l = lum(c);
    return mix(vec3(0.03, 0.034, 0.042), vec3(0.93, 0.95, 0.98), smoothstep(0.03, 0.5, l)) * (0.35 + 1.0 * smoothstep(0.02, 0.32, l));
  }
  vec2 lp = (p - vec2(uTaille.x * mix(0.16, 0.27, large), 0.0)) / uOuverte;
  if (m == 3) {
    lp /= mix(0.95, 1.12, large);
    vec2 a = vec2(-0.16, 0.3) + 0.035 * derive(t), b = vec2(0.2, -0.32) + 0.035 * derive(t + 40.0);
    vec3 col = NUIT + lobe(lp, a, 0.42, normalize(vec2(0.55, -0.85))) + lobe(lp, b, 0.42, normalize(vec2(0.9, 0.25)));
    vec2 d = lp - (a + b) * 0.5 - vec2(0.01, -0.01);
    col += ROUGE * exp(-dot(d, d) * 55.0) * 0.55;
    col *= 0.62 + 0.78 * gBrume;                                 // une brume passe lentement dans la lumière
    return col / (1.0 + col * 0.25);
  }
  if (m == 4) {                                                 // une éclipse : disque noir, couronne qui tourne lentement
    lp -= vec2(0.36 * large, -0.02);
    float sd = length(lp) - 0.40, an = -0.05 + 0.45 * derive(t * 0.6).x;
    float cote = 0.5 + 0.5 * dot(normalize(lp + 1e-5), vec2(cos(an), sin(an)));
    float dehors = smoothstep(-0.012, 0.004, sd);
    float jet = 0.45 + 1.1 * gBrume;                             // la couronne respire comme un gaz
    vec3 col = NUIT + frange(clamp(sd / 0.16, 0.0, 1.0)) * exp(-max(sd, 0.0) * 13.0 / jet) * dehors * pow(cote, 2.2) * 1.5;
    col += ROUGE * exp(-max(sd, 0.0) * 3.6) * dehors * cote * 0.42 * jet;
    col += vec3(1.0, 0.97, 0.92) * exp(-pow(sd / 0.012, 2.0)) * pow(cote, 5.0) * 1.3;
    return col / (1.0 + col * 0.25);
  }
  // la trame de points : une vague de lumière la traverse, bordée de rouge
  float pas = 10.0; vec2 g = (floor(p / pas) + 0.5) * pas, d = p - g;
  vec2 u = vec2(g.x / uTaille.x + 0.5, 0.5 - g.y / uOuverte);
  float c = (u.x - mix(0.62, 0.79, large)) * 1.5 - (u.y - 0.5) * 0.5 + 0.05 * sin(u.y * 3.0);
  // des nappes de lumière traversent la trame, toujours dans le même sens
  float nappe = bruit(vec2(u.x * 4.2 - t * 0.9, u.y * 1.7 + t * 0.35)), nappe2 = bruit(vec2(u.x * 7.0 - t * 1.3, u.y * 3.0 - t * 0.4));
  float l = max(0.0, 1.0 - abs(c - 0.2) * 2.4) * (0.35 + 1.05 * nappe) + 0.10 * nappe2 * smoothstep(-0.2, 0.3, c), rg = max(0.0, 1.0 - abs(c + 0.27) * 9.0) * (0.35 + 0.9 * nappe2);
  l = min(l, 1.0);
  float ray = pas * 0.47 * max(0.14, max(l, rg * 0.95)), pt = 1.0 - smoothstep(ray - 0.7, ray + 0.7, length(d));
  return NUIT + mix(vec3(0.80, 0.84, 0.89) + 0.2 * l, ROUGE * 1.1, step(l, rg)) * pt * (0.13 + 0.87 * max(l, rg));
}
vec3 rai(float x){ return mix(mix(vec3(1.0, 0.98, 0.94), vec3(1.0, 0.6, 0.2), smoothstep(0.0, 0.45, x)), vec3(0.88, 0.16, 0.09), smoothstep(0.4, 1.0, x)); }

void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  float a = 0.0, dh = 0.0, db = 0.0, tranche = 0.0, noir = 0.0, ouv = 0.0, allume = 0.0, fond = 0.0; int mat = 0; vec3 teinte = vec3(1.0);
  for (int i = 0; i < 6; i++) {
    vec4 f = uFente[i];
    if (uNoir[i] < 0.002) continue;
    float th = P.y - f.x, tb = f.y - P.y, ai = clamp(min(th, tb) * uK + 0.5, 0.0, 1.0);
    if (ai > a) { a = ai; dh = th; db = tb; noir = uNoir[i]; ouv = f.z; allume = f.w; fond = uFond[i]; teinte = uTeinte[i]; mat = int(uMat[i] + 0.5); }
    tranche = max(tranche, step(0.0, th) * smoothstep(-2.2, -0.8, tb) * step(tb, 0.0) * uNoir[i]);   // le papier, éclairé sur sa tranche
  }
  if (a <= 0.0) { o = vec4(tranche * 0.9); return; }

  float large = step(760.0, uTaille.x), h = dh + db, mince = 1.0 - smoothstep(0.0, 0.9, ouv);   // 1 : ligne fermée, 0 : ouverte
  float hasard = h12(floor(gl_FragCoord.xy) + 0.5);
  vec2 vers = uSouris - P;                                       // du pixel vers la lampe
  vec2 p = vec2(P.x - uTaille.x * 0.5, (db - dh) * 0.5), dir = vec2(vers.x, -vers.y);
  mouvement(mat, p);

  /* ---- la matière, à travers l'objectif : les couleurs se séparent en s'éloignant de la lampe */
  vec3 col;
  if (fond * uLampe.z > 0.001) {
    // le prisme : on parcourt la matière vers le pointeur, chaque pas compte pour une couleur du spectre
    float d = length(dir), etire = uLampe.z * fond * smoothstep(0.03, 0.42, d / uTaille.y);
    etire *= min(1.0, mix(150.0, 95.0, mince) / max(d * etire, 0.001));
    vec3 total = vec3(0.0); col = vec3(0.0);
    for (int i = 0; i < 9; i++) {
      float k = (float(i) + hasard) / 9.0;
      vec3 sp = clamp(1.5 - abs(4.0 * k - vec3(1.0, 2.0, 3.0)), 0.0, 1.0);
      col += matiere(mat, p + dir * (k - 0.5) * etire) * sp; total += sp;
    }
    col /= total;
    col += max(col - 0.30, 0.0) * 0.75 * fond;                   // les hautes lumières débordent
  } else col = matiere(mat, p);

  /* ---- assombrie sous les textes (à gauche et en bas), pleine lumière en haut à droite */
  float x = P.x / uTaille.x, bas = 1.0 - smoothstep(0.3, 0.72, db / max(h, 1.0));
  float ombre = max(bas * 0.8, mix(0.79, (1.0 - smoothstep(0.3, 0.72, x)) * 0.84, large));
  // au survol : les textes occupent la gauche et la droite, la matière se montre surtout entre les deux
  float libre = smoothstep(0.30, 0.42, x) * (1.0 - smoothstep(0.54, 0.66, x));
  ombre = mix(ombre, mix(mat == 2 ? 0.88 : 0.76, 0.10, libre), mince);
  col = mix(col, col * 0.16 + vec3(0.012, 0.013, 0.018), ombre);
  /* ---- les rayons : on remonte vers la lampe en ramassant la lumière des lettres et des logos */
  float force = uLampe.x * allume;
  if (force > 0.004) {
    vec3 rayons = vec3(0.0); float perte = 1.0;
    for (int i = 0; i < 18; i++) {
      float k = (float(i) + hasard) / 18.0;
      vec2 q = P + vers * vec2(mix(1.0, 0.62, mince), 1.0) * uLampe.y * k;
      vec3 e = textureLod(uMasque, q / uTaille, 0.4 + 2.0 * k).rgb;
      rayons += e * mix(vec3(1.0, 0.97, 0.93), teinte, smoothstep(0.0, 0.42, k)) * perte;    // blancs à la source, puis teintés
      perte *= 0.885;
    }
    // un liseré sombre autour des lettres : la lumière part juste derrière, le titre reste net
    rayons *= force / 18.0 * 2.7 * (1.0 - 0.72 * smoothstep(0.02, 0.55, lum(textureLod(uMasque, P / uTaille, 2.6).rgb)));
    // le halo de la lampe elle-même, dans la brume
    float dl = length(vers) / uFermee;
    rayons += mix(teinte, vec3(1.0, 0.95, 0.9), exp(-dl * dl * 5.0)) * (0.42 * exp(-dl * 1.9) + 0.05 * exp(-dl * 0.35)) * force;
    col += rayons * (1.0 - 0.35 * col);
  }
  // le papier porte une ombre fine dans la fente
  col *= 1.0 - 0.5 * exp(-max(dh, 0.0) / 11.0);
  // un trait de lumière net court sur les bords, autour du pointeur
  float loin = (P.x - uSouris.x) / (0.24 * uTaille.x + 60.0), d0 = min(dh, db);
  float chaud = allume * (0.10 + 0.90 * exp(-loin * loin));
  col += rai(clamp(d0 / 9.0, 0.0, 1.0)) * (exp(-d0 / 1.6) + 0.22 * exp(-d0 / 9.0)) * chaud;
  float lg = lum(col);
  col += (h12(floor(gl_FragCoord.xy)) + h12(floor(gl_FragCoord.xy) * 1.31) - 1.0) * 0.07 * (0.3 + 1.6 * lg * (1.0 - min(lg, 1.0)));
  a *= noir;
  o = vec4(clamp(col, 0.0, 1.0) * a, a) + vec4(tranche * 0.9) * (1.0 - a);
}`;
