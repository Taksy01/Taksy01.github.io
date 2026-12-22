// Compétences : un index de six lignes, toutes fermées au départ. Un clic ouvre une ligne et referme l'autre ; un clic sur son titre ou sa croix la referme.
//   Tout fermé, les lignes sont plus hautes et se partagent la place : la scène garde toujours la même hauteur.
//   Chaque ligne a une ouverture w, de 0 à 1. Tout le reste en découle : hauteurs, titre, logos, fente.
//   La somme des w reste à 1 : la liste garde toujours la même hauteur, la page ne bouge pas.
//   Derrière la fente, chaque domaine a sa matière. Elle ne se déplace jamais : la ligne qui s'ouvre en montre seulement plus.
//   Au survol, deux post-effets :
//     fond : net autour du pointeur, il s'étire plus loin en traînées décomposées par un prisme. Il vaut pour la ligne
//       fermée comme pour la ligne ouverte : rien ne change au clic, l'effet suit seulement la présence du pointeur ;
//     eff : le titre et les logos découpent la lumière du pointeur. Réservé à la ligne fermée, il s'éteint pendant l'ouverture.

export const REGLAGES = {
  duree: 1.05,                  // secondes pour ouvrir une ligne
  prisme: 0.17,                 // étirement du fond, en part de la distance au pointeur
  rayons: 1, longueur: 0.42,    // force des rayons, et longueur (part de la distance à la lampe)
  // une matière par domaine, dans l'ordre des lignes
  matieres: ['lumiere', 'bleu', 'points', 'rouge', 'acier', 'eclipse'],
};
// la couleur que prennent les rayons en s'éloignant, par matière
const TEINTES = { rouge: [1, 0.2, 0.12], bleu: [0.1, 0.62, 0.95], acier: [0.5, 0.62, 0.8], lumiere: [1, 0.45, 0.12], eclipse: [1, 0.3, 0.08], points: [0.95, 0.24, 0.2] };
const MATIERES = { rouge: 0, bleu: 1, acier: 2, lumiere: 3, eclipse: 4, points: 5 };
// départ souple, arrivée longue, sans à-coup aux deux bouts
const elan = (t) => (t * t) / (t * t + (1 - t) ** 3);

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const mel = (a, b, t) => a + (b - a) * t;

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `#version 300 es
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

function peinture(cv, images) {
  const gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error('[compétences]', gl.getShaderInfoLog(sh)); return null; }
  }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uRouge', 'uBleu', 'uTaille', 'uK', 'uTemps', 'uOuverte', 'uFermee', 'uMasque', 'uTeinte', 'uLampe', 'uFente', 'uNoir', 'uFond', 'uMat', 'uSouris'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  images.forEach((src, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([12, 13, 17, 255]));
    const im = new Image();
    im.onload = async () => {
      try { await im.decode(); } catch {}
      const c = document.createElement('canvas'); c.width = 2048; c.height = 1152;      // assez pour l'écran, quatre fois moins lourd
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    };
    im.src = src;
  });
  gl.uniform1i(u.uRouge, 0); gl.uniform1i(u.uBleu, 1); gl.uniform1i(u.uMasque, 2);
  const tm = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tm);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  const masque = (c) => { gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); };
  return { gl, u, masque };
}

export function creerCompetences({ section, lenis, images, ouvrir, hauteur = () => innerHeight, reduit = false }) {
  const cx = section.querySelector('[data-cx]'), scene = cx.querySelector('.cx__scene'), liste = cx.querySelector('.cx__liste');
  const cv = cx.querySelector('.cx__marbre'), R = REGLAGES;
  const lignes = [...cx.querySelectorAll('.cx__ligne')].map((el) => ({
    el, n: el.querySelector('.cx__n'), nom: el.querySelector('.cx__nom'), phrase: el.querySelector('.cx__phrase'), plus: el.querySelector('.cx__plus'),
    tech: [...el.querySelectorAll('.cx__sk > li')].map((li) => ({ li, bt: li.firstElementChild, im: li.querySelector('img') })),
  }));
  const N = lignes.length, fin = document.createElement('i');
  fin.className = 'cx__fin'; liste.append(fin);
  const w = new Float32Array(N), w0 = new Float32Array(N), Y = new Float32Array(N + 1), fentes = new Float32Array(N * 4);
  let actif = -2, survol = -1, G = null, haut = 0, entree = 0, sale = true, image = 0, av = 1, eff0 = 0;      // avancement de l'ouverture en cours ; effet au moment du clic
  const noir = new Float32Array(N), eff = new Float32Array(N), fond = new Float32Array(N), mats = new Float32Array(N), voiles = new Float32Array(N);   // bande visible ; rayons ; effet du fond
  const souris = { x: 0, y: 0, tx: 0, cy: 0, vu: false }, lampe = { vitesse: 0 };
  let finesse = 1, rythme = 1 / 60, repos = 0;             // résolution de l'effet, temps moyen d'une image
  const mc = document.createElement('canvas'), m2 = mc.getContext('2d'), teintes = new Float32Array(R.matieres.flatMap((n) => TEINTES[n]));
  for (let i = 0; i < N; i++) mats[i] = MATIERES[R.matieres[i % R.matieres.length]];
  let m = peinture(cv, images), secours = null;
  const passerEnSecours = () => { m = null; cv.remove(); secours = document.createElement('i'); secours.className = 'cx__secours'; secours.setAttribute('aria-hidden', 'true'); scene.prepend(secours); sale = true; };
  if (!m) passerEnSecours();
  else cv.addEventListener('webglcontextlost', passerEnSecours, { once: true });

  const activer = (i) => {
    if (i === actif) return;
    w0.set(w); av = 0; eff0 = eff[i]; actif = i; sale = true;
    lignes.forEach((l, k) => {
      const o = k === i;
      l.el.classList.toggle('is-ouverte', o);
      l.nom.firstElementChild.setAttribute('aria-expanded', o);
      if (o) delete l.el.dataset.cursor; else l.el.dataset.cursor = 'Ouvrir';
      l.tech.forEach(({ bt }) => { if (bt.tagName === 'BUTTON') bt.tabIndex = o ? 0 : -1; });
      if (G) l.el.style.height = `${o ? G.o : i < 0 ? G.F : G.f}px`;
    });
  };
  // un clic ouvre la ligne ; la page n'accompagne que si la ligne ouverte sortait de l'écran
  const choisir = (i) => {
    if (i === actif) { activer(-1); survol = -1; return; }
    activer(i); survol = -1;
    document.querySelector('.cursor')?.classList.remove('has-label');
    const t = haut + G.y0 + i * G.f, v = innerHeight, bas = G.mob ? 88 : 16;
    const y = t - 72 < scrollY ? t - 72 : t + G.o + bas > scrollY + v ? Math.min(t - 72, t + G.o + bas - v) : scrollY;
    if (Math.abs(y - scrollY) > 24) reduit || !lenis ? scrollTo(0, y) : lenis.scrollTo(y, { duration: 0.9, easing: (x) => 1 - (1 - x) ** 3 });
  };
  scene.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { souris.tx = e.clientX; souris.cy = e.clientY; souris.vu = true; } }, { passive: true });
  scene.addEventListener('pointerleave', () => { souris.vu = false; });
  lignes.forEach((l, i) => {
    l.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && i !== actif) { survol = i; sale = true; } });
    // les lignes ont glissé sous un pointeur immobile : le survol reprend au premier geste
    l.el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && av >= 1 && i !== actif && survol !== i) { survol = i; sale = true; } }, { passive: true });
    l.el.addEventListener('pointerleave', () => { if (survol === i) { survol = -1; sale = true; } });
    l.el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-projet]');
      if (i !== actif) choisir(i);
      else if (t) ouvrir(t.dataset.projet, t);
      else if (e.target.closest('.cx__nom, .cx__plus')) choisir(i);
    });
  });

  // la place occupée ne dépend que de la fenêtre : elle est fixée avant que la page calcule ses positions
  function gabarit() {
    const v = hauteur() || innerHeight, W = scene.clientWidth, mob = W <= 760, zone = Math.max(520, v - (mob ? 156 : 104));
    const f = mob ? borne(zone * 0.078, 46, 60) : borne(zone * 0.098, 56, 100), o = Math.min(zone - f * (N - 1), mob ? 440 : 640), y0 = mob ? 40 : 56;
    scene.style.height = `${Math.round(y0 + f * (N - 1) + o + 24)}px`;
    return { v, W, mob, f, o, y0 };
  }
  gabarit();

  function dimensionner() {
    const { W, H } = G, k = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(18e5 / Math.max(1, W * H))) * finesse;
    cv.width = Math.round(W * k); cv.height = Math.round(H * k); G.k = k;
    m.gl.viewport(0, 0, cv.width, cv.height);
  }
  function mesurer(v) {
    haut = 0; for (let e = cx; e && e !== document.body; e = e.offsetParent) haut += e.offsetTop;
    const { W, mob, f, o, y0 } = gabarit(), H = scene.offsetHeight;
    const L = liste.clientWidth, marge = mob ? 0 : borne(L * 0.055, 48, 84), pp = mob ? 26 : 54;      // pp : la place du +
    // tailles naturelles
    lignes.forEach((l) => { l.nom.style.fontSize = '100px'; });
    const em = lignes.map((l) => l.nom.offsetWidth / 100), emMax = Math.max(...em);
    let t, ts;                                                                         // touche, et taille du nom de la techno
    const tailler = (x) => {
      t = x; ts = t / 2.3;
      lignes.forEach((l) => l.tech.forEach(({ li }) => { li.style.fontSize = `${ts}px`; }));
      lignes.forEach((l) => l.tech.forEach((k) => {
        k.L = k.li.offsetWidth; k.H = k.li.offsetHeight;
        const e = k.li.querySelector('.cx__txt');
        k.N = e.offsetLeft + e.firstElementChild.offsetWidth;
      }));
      return Math.max(...lignes.filter((l) => l.tech.length > 4).flatMap((l) => l.tech.map((k) => k.L))) + 10 <= (L - marge) / 5;
    };
    // un peu plus petites s'il le faut pour tenir à cinq de front
    const t0 = mob ? 38 : borne(o * 0.145, 46, 74);
    if (!tailler(t0) && !mob) { let x = t0, ok = false; while (!ok && (x *= 0.95) >= 44) ok = tailler(x); if (!ok) tailler(t0); }
    const tf = mob ? Math.min(24, f * 0.46) : Math.min(34, f * 0.42), s0 = tf / t, ecart = mob ? 5 : 20;
    const largeur = (l, noms) => l.tech.reduce((a, k) => a + (noms ? k.N * s0 : tf), 0) + ecart * (l.tech.length - 1);
    let fs0 = f * 0.47, noms = !mob;
    const tient = (taille) => lignes.every((l, i) => marge + em[i] * taille + 36 + largeur(l, true) + pp <= L);
    if (noms && !tient(fs0)) { fs0 = f * 0.38; noms = tient(fs0); if (!noms) fs0 = f * 0.47; }
    if (!noms) lignes.forEach((l, i) => { fs0 = Math.min(fs0, (L - marge - 12 - pp - largeur(l, false)) / em[i]); });
    const fs1 = Math.min(mob ? 46 : o * 0.24, (mob ? L - 40 : 0.86 * (L - marge)) / emMax, 128);
    const pasY = t + (mob ? 16 : 22), dispo = L - marge;
    const padH = mob ? 20 : o * 0.1, padB = mob ? 22 : o * 0.115;
    lignes.forEach((l) => {
      l.nom.style.fontSize = `${fs1}px`;
      l.phrase.style.width = mob ? `${L}px` : '';
      l.phrase.style.fontSize = mob ? '' : `${borne(o * 0.045, 15, 22).toFixed(1)}px`;
      // une seule rangée tant qu'elle tient, sur la même grille de cinq colonnes
      const col = Math.max(...l.tech.map((k) => k.L)) + 10, cols = borne(Math.floor(dispo / col), 2, 5), pasX = dispo / cols, rangs = Math.ceil(l.tech.length / cols);
      let x = L - pp - largeur(l, noms);
      l.tech.forEach((k, j) => {
        k.x0 = x; k.y0 = (f - k.H * s0) / 2; x += (noms ? k.N * s0 : tf) + ecart;
        k.x1 = marge + (j % cols) * pasX; k.y1 = o - padB - t - (rangs - 1 - Math.floor(j / cols)) * pasY + (t - k.H) / 2;
      });
    });
    // tout fermé : la même hauteur en six parts égales, et des titres et logos agrandis d'autant que la largeur le permet
    const F = (f * (N - 1) + o) / N, plein = Math.max(...lignes.map((l, i) => em[i] * fs0 + largeur(l, noms))), grand = borne((L - marge - pp - (mob ? 14 : 48)) / plein, 1, mob ? 1.25 : 1.42);
    G = { F, grand, droite: L - pp, t, x0: liste.getBoundingClientRect().left - scene.getBoundingClientRect().left, H, W, L, marge, f, o, fs0, fs1, s0, noms, padH, y0, mob };
    lignes.forEach((l, i) => { l.el.style.height = `${i === actif ? o : actif < 0 ? F : f}px`; });
    // le titre dans le masque : même police, étirée à la largeur exacte du titre affiché
    const st = getComputedStyle(lignes[0].nom);
    G.police = `850 ${fs1}px ${st.fontFamily}`; m2.setTransform(1, 0, 0, 1, 0, 0); m2.font = G.police;
    if ('fontStretch' in m2) m2.fontStretch = 'expanded';
    lignes.forEach((l) => { l.texte = l.nom.textContent.trim().toUpperCase(); l.kx = l.nom.offsetWidth / Math.max(1, m2.measureText(l.texte).width); l.base = fs1 * 0.85; });
    if (m) {
      dimensionner();
    }
    souris.x = souris.tx = W * 0.72; souris.y = H * 0.35;
    sale = true;
  }

  const bande = (i, p) => noir[i] * doux(p * 1.9 - i * 0.16);
  function poser(p) {
    // les lignes arrivent l'une après l'autre quand la scène entre
    let y = G.y0, ouvertes = 0; for (let i = 0; i < N; i++) ouvertes += w[i];
    const libre = borne(1 - ouvertes), fr = G.f + libre * (G.F - G.f), g = 1 + libre * (G.grand - 1);      // libre : 1 quand tout est fermé
    for (let i = 0; i < N; i++) {
      const l = lignes[i], a = w[i], e = bande(i, p), h = fr + w[i] * (G.o - G.f);
      const arr = 1 - doux(p * 1.9 - i * 0.16), prec = i ? bande(i - 1, p) : 0;
      Y[i] = y;
      l.el.style.transform = `translate3d(0, ${(y + arr * 70).toFixed(2)}px, 0)`;
      l.el.style.opacity = (1 - arr).toFixed(3);
      l.el.style.setProperty('--trait', (1 - Math.max(e, prec)).toFixed(3));
      l.el.style.setProperty('--trace', (1 - arr).toFixed(3));
      const te = doux((e - 0.32) / 0.3), c = (A, B) => Math.round(mel(A, B, te));      // le texte ne blanchit qu'une fois le fond noir en place
      l.el.style.setProperty('--sombre', te.toFixed(3));
      l.el.style.color = `rgb(${c(10, 244)}, ${c(11, 246)}, ${c(14, 248)})`;
      const s = mel(G.fs0 * g / G.fs1, 1, a), ty = mel((fr - G.fs0 * g) / 2, G.padH, a);
      l.t = [G.marge + eff[i] * (1 - a) * 0.22 * G.fs1 * s, y + ty, s];
      l.nom.style.transform = `translate(${G.marge}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
      l.n.style.transform = `translate(0, ${mel(fr / 2 - 9, G.padH + G.fs1 * 0.12, a).toFixed(2)}px)`;
      l.n.style.color = te > 0.5 ? '#ff8f76' : '';
      l.plus.style.transform = `translate(${(G.L - (G.mob ? 16 : 32)).toFixed(1)}px, ${(mel(fr / 2, G.padH + G.fs1 * 0.46, a) - (G.mob ? 8 : 16)).toFixed(1)}px)`;
      const q = doux((w[i] - 0.62) / 0.36);
      l.phrase.style.opacity = q.toFixed(3);
      l.phrase.style.visibility = q > 0.002 ? 'visible' : 'hidden';
      l.phrase.style.transform = `translate(${G.marge}px, ${(G.padH + G.fs1 * 1.2 + (1 - q) * 18).toFixed(2)}px)`;
      const n = l.tech.length;
      l.tech.forEach((k, j) => {
        const b = doux(w[i] * 1.45 - (j / Math.max(1, n - 1)) * 0.45), sc = mel(G.s0 * g, 1, b);
        const kx = mel(G.droite - (G.droite - k.x0) * g, k.x1, b ** 2), ky = mel((fr - k.H * G.s0 * g) / 2, h - G.o + k.y1, 1 - (1 - b) ** 1.8);      // ils descendent d'abord, puis vont à leur place : jamais sur le titre
        k.t = [kx, y + ky, sc];
        k.li.style.transform = `translate(${kx.toFixed(2)}px, ${ky.toFixed(2)}px) scale(${sc.toFixed(4)})`;
        k.li.style.setProperty('--o', borne((b - 0.7) / 0.3).toFixed(3));
        k.li.style.setProperty('--nom', G.noms ? 1 : borne((b - 0.35) / 0.4).toFixed(3));
      });
      // la fente
      fentes[i * 4] = y; fentes[i * 4 + 1] = y + h; fentes[i * 4 + 2] = w[i]; fentes[i * 4 + 3] = eff[i]; voiles[i] = e;
      if (secours && w[i] > 0.5) { secours.style.transform = `translateY(${y}px)`; secours.style.height = `${h}px`; }
      y += h;
    }
    if (secours) secours.style.opacity = borne(ouvertes * 2 - 1).toFixed(2);
    Y[N] = y;
    fin.style.transform = `translateY(${y.toFixed(2)}px) scaleX(${doux(p * 1.9 - N * 0.16).toFixed(3)})`;
    fin.style.opacity = (1 - bande(N - 1, p)).toFixed(3);
  }

  // le masque : ce qui découpe la lumière, redessiné quand les lignes bougent
  function masquer() {
    const q = Math.min(1, 900 / G.W), L = Math.round(G.W * q), H = Math.round(G.H * q);
    if (mc.width !== L || mc.height !== H) { mc.width = L; mc.height = H; }
    m2.setTransform(1, 0, 0, 1, 0, 0); m2.globalAlpha = 1; m2.fillStyle = '#000'; m2.fillRect(0, 0, L, H);
    lignes.forEach((l, i) => {
      const e = eff[i];
      if (e < 0.01) return;
      const [x, y, s] = l.t;
      m2.setTransform(q * s * l.kx, 0, 0, q * s, q * (G.x0 + x), q * y);
      m2.globalAlpha = e; m2.fillStyle = '#fff'; m2.font = G.police; m2.textBaseline = 'alphabetic';
      if ('fontStretch' in m2) m2.fontStretch = 'expanded';
      m2.fillText(l.texte, 0, l.base);
      for (const k of l.tech) {
        const [a, b, c] = k.t, t = G.t;
        m2.setTransform(q * c, 0, 0, q * c, q * (G.x0 + a), q * (b + ((k.H - t) / 2) * c));
        m2.globalAlpha = 0.3 * e; m2.fillStyle = '#fff'; m2.beginPath(); m2.roundRect ? m2.roundRect(0, 0, t, t, t * 0.27) : m2.rect(0, 0, t, t); m2.fill();
        if (k.im?.complete && k.im.naturalWidth) { m2.globalAlpha = e; m2.drawImage(k.im, t * 0.16, t * 0.16, t * 0.68, t * 0.68); }
      }
    });
    m.masque(mc);
  }

  function dessiner(t) {
    const { gl, u } = m;
    gl.uniform2f(u.uTaille, G.W, G.H); gl.uniform1f(u.uK, G.k); gl.uniform1f(u.uTemps, t);
    gl.uniform1f(u.uOuverte, G.o); gl.uniform1f(u.uFermee, G.f);
    gl.uniform3fv(u.uTeinte, teintes); gl.uniform3f(u.uLampe, reduit ? 0 : R.rayons, borne(R.longueur + lampe.vitesse, 0.1, 0.72), reduit ? 0 : R.prisme + lampe.vitesse * 0.6);
    gl.uniform4fv(u.uFente, fentes); gl.uniform1fv(u.uNoir, voiles); gl.uniform1fv(u.uFond, fond); gl.uniform1fv(u.uMat, mats);
    gl.uniform2f(u.uSouris, souris.x, souris.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  activer(-1); av = 1;                                     // rien d'ouvert : c'est au visiteur de choisir
  return {
    choisir, etat: () => ({ finesse, actif, survol, w: [...w], G, haut }),
    mesurer,
    lacher() { gabarit(); },
    maj(y, v, t, dt) {
      if (!G) return;
      const s = haut - y;                                    // haut de la scène dans l'écran
      if (s > v * 1.05 || s < -G.H) return;
      // l'ouverture : les six w glissent ensemble vers leur cible, leur somme reste donc entre 0 et 1
      let bouge = 0;
      if (av < 1) {
        av = reduit ? 1 : Math.min(1, av + dt / R.duree);
        const k = elan(av);
        for (let i = 0; i < N; i++) w[i] = mel(w0[i], i === actif ? 1 : 0, k);
        bouge = 1;
      }
      let brille = 0; const py = souris.cy - s;
      for (let i = 0; i < N; i++) {
        // l'effet : il suit le survol ; sur la ligne qu'on ouvre, il s'efface au rythme de l'ouverture
        const c = i === survol && i !== actif ? 1 : 0, av1 = eff[i];
        eff[i] = i === actif ? eff0 * (1 - doux(av)) : reduit || Math.abs(c - av1) < 0.006 ? c : av1 + (c - av1) * (1 - Math.exp(-dt * (c ? 9 : 7)));
        // le fond : tant que le pointeur est sur la ligne, fermée ou ouverte
        const d = !reduit && souris.vu && (c || (i === actif && py > Y[i] && py < Y[i + 1])) ? 1 : 0;
        fond[i] = Math.abs(d - fond[i]) < 0.004 ? d : fond[i] + (d - fond[i]) * (1 - Math.exp(-dt * (d ? 6 : 4)));
        // le fond noir : là tant que la ligne est survolée ou ouverte, il se fond dans le papier quand elle a fini de se fermer
        const n = i === actif || c || w[i] > 0.05 ? 1 : 0, n1 = noir[i];
        noir[i] = reduit || Math.abs(n - n1) < 0.006 ? n : n1 + (n - n1) * (1 - Math.exp(-dt * (n ? 14 : 10)));
        if (eff[i] !== av1 || noir[i] !== n1) bouge = 1;
        brille = Math.max(brille, eff[i]);
      }
      const anime = Math.max(...fond);
      // la liste se met en place une fois, à l'arrivée, et n'en bouge plus
      const p = reduit ? 1 : Math.max(entree, borne((v - s) / (0.62 * v)));
      if (bouge || sale || p !== entree) { entree = p; poser(p); }
      if (!m) { sale = false; return; }
      // le pointeur, avec de l'inertie ; sans souris, la lumière se promène
      const cibleX = souris.vu ? souris.tx : souris.x, cibleY = souris.vu ? souris.cy - s : souris.y;
      const kx = 1 - Math.exp(-dt * (souris.vu ? 11 : 3)), dx = (cibleX - souris.x) * kx, dy = (cibleY - souris.y) * kx;
      souris.x += dx; souris.y += dy;
      // un geste vif allonge les traînées et les rayons
      const vl = borne(Math.hypot(dx, dy) / Math.max(dt, 0.004) / 9000, 0, 0.28);
      lampe.vitesse += (vl - lampe.vitesse) * (1 - Math.exp(-dt * 8));
      if ((bouge || sale) && brille > 0) masquer();
      const calme = !bouge && anime === 0 && Math.abs(dx) + Math.abs(dy) < 0.3;
      // machine modeste : si les images traînent pendant l'effet, on le dessine un peu moins fin
      if (Math.max(brille, anime) > 0.3) {
        rythme += (dt - rythme) * 0.06; repos -= dt;
        if (rythme > 0.026 && finesse > 0.5 && repos <= 0) { finesse = Math.max(0.5, finesse * 0.75); repos = 1.2; rythme = 1 / 60; dimensionner(); sale = true; }
      }
      if (sale || !calme || (!reduit && ++image % 2 === 0)) dessiner(reduit ? 0 : t + 20);
      sale = false;
    },
  };
}
