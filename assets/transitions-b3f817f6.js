// Passages entre les sections, pilotés par le scroll.
//   entre clair et sombre : la partie suivante monte dans la précédente, annoncée par une trame de points
//     Présentation → Parcours, Projets → Petits projets, Compétences → Passions
//   Parcours → Projets             un mur de LED s'allume en montant ; le titre y est découpé, la vidéo joue dans les lettres, puis se libère
//   Petits projets → Compétences   un dossier à onglet glisse par-dessus
//   Passions → Contact             simple scroll
// Unités : tout est exprimé en « v » = hauteur de l'écran.

export const REGLAGES = {
  // Présentation (à partir de la fin de la plongée)
  texteDebut: -0.45, texteFin: 0.75,     // le texte s'écrit entre ces deux points
  pilesDebut: 0.55, pilesFin: 1.15,      // puis les trois colonnes
  sortieDebut: 0.14, sortieFin: 0.6,     // il s'efface quand la section est montée d'autant
  douceur: 0.4,                          // demi-longueur du démarrage progressif de la page
  // Fond des projets
  pixels: 6, pixelsMobile: 4.5,           // taille d'un pixel de l'écran LED, en px CSS
  glisseTemps: 1.6,                      // défilement pendant lequel le titre et la vidéo sont ralentis, en hauteurs d'écran
  glisseVitesse: 0.25,                   // leur vitesse à l'écran pendant ce temps (1 = comme la page ; 0 = figés)
  murDepasse: 0.34,                      // de combien la peinture dépasse sous la vidéo
  murAdapte: true,                       // baisse un peu la finesse si la machine rame (jamais sous 1 pixel pour 1)
};

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const pose = (el, prop, val) => { if (el.style[prop] !== val) el.style[prop] = val; };
const tr3 = (y) => (y ? `translate3d(0, ${y.toFixed(2)}px, 0)` : '');
// un voile noir sur une section, pour qu'elle s'éteigne en partant
function voiler(section) {
  const i = document.createElement('i');
  i.className = 'voile'; i.setAttribute('aria-hidden', 'true'); section.appendChild(i);
  return (o) => { pose(i, 'opacity', o > 0.002 ? o.toFixed(3) : '0'); pose(i, 'visibility', o > 0.002 ? 'visible' : 'hidden'); };
}

// Section épinglée jusqu'à E, puis relâchée en accélérant doucement entre E-W et E+W (jamais d'à-coup :
// la vitesse passe de 0 à 1 sans saut). Renvoie le décalage à appliquer à sa position naturelle.
export function relachement(y, E, W) {
  if (y >= E + W) return 0;
  if (y <= E - W) return y - E;
  const u = (y - E + W) / (2 * W);
  return y - E - 2 * W * (u * u * u - (u * u * u * u) / 2);
}

/* ------------------------------------------------------------------ WebGL */
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
// Les téléphones n'acceptent que 8 contextes WebGL à la fois : les trames empruntent celui des
// Passions, dessinent dedans, puis recopient l'image dans leur propre canvas.
function moteur(gl, fs, noms) {
  if (!gl) return null;
  const avant = gl.getParameter(gl.CURRENT_PROGRAM);
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t);
    gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error('[transitions]', gl.getShaderInfoLog(sh));
  }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  const u = Object.fromEntries(noms.map((n) => [n, gl.getUniformLocation(pr, n)]));
  return {
    gl, u,
    debut(w, h) {
      const c = gl.canvas;
      if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
      gl.useProgram(pr); gl.viewport(0, 0, w, h);
    },
    fin(c2, w, h, dy = 0) {
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(avant);      // l'autre module retrouve son programme
      c2.globalCompositeOperation = 'copy'; c2.drawImage(gl.canvas, 0, gl.canvas.height - h, w, h, 0, dy, w, h);
    },
  };
}

/* ------------------------------------------------------------------ la trame de points */
// Un dégradé tramé, comme à l'impression : des points de la couleur d'arrivée qui grossissent, un damier, puis des points
// de la couleur de départ qui rétrécissent. Il avance plus vite que le scroll : la section suivante remonte dans la
// précédente et la recouvre.
const FS_TRAME = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uTaille; uniform float uK, uLimite, uFront, uEtendue, uPas;   // limite des sections et front, en px CSS
uniform vec3 uA, uB;                                        // couleur de la section qui part, de celle qui arrive
void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  float d = P.y - uLimite, f = (P.y - uFront) / uEtendue;   // distances à la limite réelle, et au front
  float x = 1.0 - pow(1.0 - clamp(abs(f), 0.0, 1.0), 1.35);
  vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * vec2(P.x - uTaille.x * 0.5, d) * 6.28318 / uPas;
  float c = 0.5 + 0.25 * (cos(g.x) + cos(g.y)), w = 3.14159 / (uPas * uK);
  float t = 0.5 + 0.5 * sign(f) * x;
  float s = smoothstep(-w, w, c - (1.0 - t));
  s = mix(s, step(0.5, t), smoothstep(0.16, 0.0, 0.5 - abs(t - 0.5)));   // les dernières rangées s'effacent
  // chaque section garde son propre fond ; il rejoint la couleur unie de la trame en approchant de la limite
  float fonte = 1.0 - smoothstep(0.0, uTaille.y * 0.2, abs(d));
  float a = 1.0 - s, b = s;
  if (abs(d) > 1.6) { if (d < 0.0) a *= fonte; else b *= fonte; }        // opaque sur la limite : aucune couture
  o = vec4(uA, 1.0) * a + vec4(uB, 1.0) * b;
}`;
export function creerTrame({ apres, gl: contexte, de, vers, depart = 0.17 }) {
  const cv = document.createElement('canvas'), c2 = cv.getContext('2d');
  const m = moteur(contexte, FS_TRAME, ['uTaille', 'uK', 'uLimite', 'uFront', 'uEtendue', 'uPas', 'uA', 'uB']);
  if (!m) return null;
  cv.className = 'trame'; cv.setAttribute('aria-hidden', 'true');
  apres.prepend(cv); apres.classList.add('sous-trame');
  const { gl, u } = m, rvb = (c) => c.match(/\w\w/g).map((n) => parseInt(n, 16) / 255), A = rvb(de), C = rvb(vers);
  let w = 0, h = 0, k = 1, B = 0, L = 0, fait = 1e9;
  return {
    mesurer(v) {
      B = 0; for (let e = apres; e && e !== document.body; e = e.offsetParent) B += e.offsetTop;
      w = cv.clientWidth; h = cv.clientHeight; L = -cv.offsetTop;
      k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(26e5 / Math.max(1, w * h)));
      cv.width = Math.round(w * k); cv.height = Math.round(h * k); fait = 1e9;
    },
    lacher() {},
    maj(y, v) {
      const b = B - y;
      if (b < -(h - L) || b > v + L) return;
      // le front part sous la limite, puis la dépasse et monte dans la section précédente
      const avance = Math.round((depart - 0.72 * borne(1 - b / v, 0, 0.72)) * v * 2) / 2;
      if (avance === fait) return;
      fait = avance;
      m.debut(cv.width, cv.height);
      gl.uniform2f(u.uTaille, cv.width / k, cv.height / k); gl.uniform1f(u.uK, k); gl.uniform1f(u.uLimite, L);
      gl.uniform1f(u.uFront, L + avance); gl.uniform1f(u.uEtendue, 0.21 * v); gl.uniform1f(u.uPas, innerWidth < 760 ? 12 : 15);
      gl.uniform3fv(u.uA, A); gl.uniform3fv(u.uB, C);
      m.fin(c2, cv.width, cv.height);
    },
  };
}

/* ------------------------------------------------------------------ le mur des projets */
// Un mur de LED à pixels carrés, avec une peinture bleue qui coule. Trois temps, tous pilotés par le scroll :
//   1. ses pixels grossissent en montant et recouvrent la chronologie ;
//   2. il couvre le haut de la vidéo, sauf dans les lettres géantes du titre : elle joue à travers, et continue dessous ;
//   3. la page défile toujours ; le titre et la vidéo glissent dedans, plus lentement qu'elle, pendant que le bord du mur
//      remonte à travers les lettres : la vidéo se libère.
const FS_MUR = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uImg, uTitre;               // la peinture ; les lettres du titre
uniform vec2 uTaille, uImage, uLampe;         // le mur en px de rendu, la peinture, la lumière (-1..1)
uniform float uPas, uOrig, uHaut;             // taille d'un pixel, début de la tranche dessinée, sa hauteur
uniform float uLimite, uFront, uV;            // haut de la section, front d'allumage, hauteur d'écran
uniform vec2 uCache;                          // haut et bas de la vidéo
uniform vec2 uRepere;                         // les mêmes, à leur place finale : la grille, elle, suit la page
uniform float uEcran, uLag;                   // haut de l'écran ; retard de la peinture sur la page
uniform vec4 uTitreR;                         // le cadre du titre (x, y, largeur, hauteur)
uniform float uOuvre;                         // 0 : le titre est découpé dans le mur ; 1 : la vidéo est libre
uniform float uT, uDefil, uVu;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float brume(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
vec2 coule(vec2 u){
  float t = uT * 0.10;
  vec2 w = vec2(sin(u.y * 4.2 + t * 1.7 + sin(u.x * 2.3 - t)), cos(u.x * 3.6 - t * 1.4 + cos(u.y * 2.7 + t * 0.8)));
  u += w * 0.022;
  u += 0.009 * vec2(sin(u.y * 11.0 - t * 2.6 + u.x * 5.0), cos(u.x * 10.0 + t * 2.2 - u.y * 6.0));
  u += 0.0035 * vec2(sin(u.y * 27.0 + t * 3.4), cos(u.x * 25.0 - t * 3.0));
  return u;
}
const vec3 Y = vec3(0.30, 0.55, 0.15);
float lum(vec2 u, float l){ return dot(textureLod(uImg, u, l).rgb, Y); }
void main(){
  // la grille part de la place finale de la vidéo : une rangée entière la touche
  float yp = uOrig + uHaut - gl_FragCoord.y;
  vec2 P = vec2(gl_FragCoord.x, uRepere.x - yp), num = floor(P / uPas), dans = P / uPas - num - 0.5;
  vec2 C = (num + 0.5) * uPas; C.y = uRepere.x - C.y;             // centre du pixel
  bool devant = yp > uCache.x && yp < uCache.y, dessous = yp >= uCache.y;
  float r2 = h12(num + 71.7);
  // la peinture couvre toute la section d'un seul tenant
  vec2 T = vec2(uTaille.x, 2.56 * uV), uv = vec2(C.x, C.y - uLag - uLimite + 0.55 * uV) / T;
  float sa = T.x / T.y, ia = uImage.x / uImage.y;
  vec2 s = sa > ia ? vec2(1.0, ia / sa) : vec2(sa / ia, 1.0);
  vec2 u = (uv - 0.5) * s * 0.92 + 0.5;
  u += vec2(-0.035, -0.075) * (uDefil - 0.5);
  u = coule(u);
  float niv = max(0.0, log2(uPas * s.x * 0.92 * uImage.x / T.x) - 0.6);
  vec3 col = textureLod(uImg, u, niv).rgb, halo = textureLod(uImg, u, niv + 2.5).rgb;
  float l = dot(col, Y);
  // les pixels grossissent en montant
  float q = clamp((C.y - uFront) / (0.34 * uV) + 0.5, 0.0, 1.0);
  // et rétrécissent sous la vidéo, jusqu'au noir
  if (dessous) q = clamp((uTaille.y - C.y) / (uTaille.y - uRepere.y) * 1.12, 0.0, 1.0);
  // devant la vidéo : le bord du mur est sous le titre, puis il remonte et libère l'image. Il n'est jamais droit : de grandes
  // vagues irrégulières, et des pixels isolés qui partent avant ou après les autres.
  float fondu = 0.10 * uV, vif = mix(0.80, 0.34, uOuvre);
  vec2 pv = C / uV;
  float hasard = (brume(vec2(pv.x * 4.2, pv.y * 2.6) + 3.7) - 0.5) * 0.30 + (brume(pv * vec2(13.0, 9.0) + 11.0) - 0.5) * 0.14 + (r2 - 0.5) * 0.15;
  float bord = mix(uTitreR.y + uTitreR.w + 0.235 * uV, uCache.x - 0.13 * uV, uOuvre) + hasard * vif * uV;
  float couvre = devant ? clamp((bord - C.y) / fondu, 0.0, 1.0) : 1.0;
  q = min(q, couvre);
  // les lettres : de simples trous dans le mur, la vidéo y est strictement identique
  vec2 lt = (vec2(gl_FragCoord.x, yp) - uTitreR.xy) / uTitreR.zw;
  float lettre = all(greaterThan(lt, vec2(0.0))) && all(lessThan(lt, vec2(1.0))) ? texture(uTitre, lt).r : 0.0;
  if (q <= 0.0) { o = vec4(0.0); return; }
  // relief de peinture fraîche
  vec2 e = vec2(0.0018, 0.0018 * ia), f = vec2(0.0090, 0.0090 * ia);
  vec2 g = vec2(lum(u + vec2(e.x, 0.0), 1.0) - lum(u - vec2(e.x, 0.0), 1.0), lum(u + vec2(0.0, e.y), 1.0) - lum(u - vec2(0.0, e.y), 1.0)) * 1.4
         + vec2(lum(u + vec2(f.x, 0.0), 3.0) - lum(u - vec2(f.x, 0.0), 3.0), lum(u + vec2(0.0, f.y), 3.0) - lum(u - vec2(0.0, f.y), 3.0)) * 1.7;
  vec3 n = normalize(vec3(-g * 2.6, 1.0));
  vec3 L = normalize(vec3(uLampe - (vec2(C.x / uTaille.x, (C.y - uEcran) / uV) * 2.0 - 1.0) * vec2(1.0, 0.8), 0.85)), H = normalize(L + vec3(0.0, 0.0, 1.0));
  float dif = max(dot(n, L), 0.0), spe = pow(max(dot(n, H), 0.0), 70.0), large = pow(max(dot(n, H), 0.0), 14.0);
  col = pow(col, vec3(0.98)) * (0.80 + 1.05 * dif);
  col += vec3(0.72, 0.86, 1.0) * (spe * 0.42 + large * 0.07) * smoothstep(0.03, 0.30, l);
  col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 1.16) * uVu; halo *= uVu;
  // le mur s'éclaire doucement autour du titre : même quand la vidéo est sombre, les lettres se détachent sans être retouchées
  vec2 loin = (C - uTitreR.xy - 0.5 * uTitreR.zw) / (0.5 * uTitreR.zw + vec2(0.75, 0.36) * uV);
  float lueur = exp(-1.5 * dot(loin, loin)) * (1.0 - uOuvre) * uVu;
  col = mix(col, col * 0.36 + vec3(0.042, 0.185, 0.250) * (0.75 + 0.5 * r2), min(1.0, 1.25 * lueur)); halo = mix(halo, halo * 0.4 + vec3(0.03, 0.15, 0.21), lueur);
  col *= 1.0 + 0.05 * (r2 - 0.5);
  float ouvre = smoothstep(0.0, 0.9, q), coin = 0.09;
  float cote = max(0.02, mix(0.33, 0.43, smoothstep(0.02, 0.45, dot(col, Y))) * ouvre); coin = min(coin, cote);
  vec2 b = abs(dans) - (cote - coin);
  float led = clamp(0.5 - (length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - coin) * uPas, 0.0, 1.0);
  float a = ouvre >= 1.0 ? 1.0 : clamp(0.5 - (max(abs(dans.x), abs(dans.y)) - 0.5 * ouvre) * uPas, 0.0, 1.0);   // la dalle noire du pixel
  vec3 c = col * 1.42 * led * (1.0 - 0.88 * dot(dans, dans)) + (halo * 0.13 + col * 0.05) * (1.0 - led);
  o = vec4(max(c, 0.0) * a, a);
  o *= 1.0 - lettre;
}`;
export function creerMur({ section, scene, bandeau, titre, tete, textes, image, gl: contexte, reduit = false }) {
  const noms = ['uRepere', 'uEcran', 'uLag', 'uTitre', 'uTitreR', 'uOuvre', 'uImg', 'uTaille', 'uImage', 'uLampe', 'uPas', 'uOrig', 'uHaut', 'uLimite', 'uFront', 'uV', 'uCache', 'uT', 'uDefil', 'uVu'];
  const m = moteur(contexte, FS_MUR, noms);
  if (!m) return null;
  const { gl, u } = m, cv = document.createElement('canvas'), c2 = cv.getContext('2d'), img = new Image();
  cv.className = 'mur__led'; cv.setAttribute('aria-hidden', 'true'); scene.prepend(cv); section.classList.add('a-mur');
  const texture = () => {
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([6, 7, 9, 255]));
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.MIRRORED_REPEAT);
    return x;
  };
  const tex = texture(), texT = texture(), ct = document.createElement('canvas'), x2 = ct.getContext('2d');
  let cadre = [0, 0, 1, 1], M = 0, decale = 0;             // M : de combien ils démarrent plus haut que leur place finale ; decale : où ils en sont
  // les lettres du titre, dessinées là où la page les place (une par une : même espacement, mêmes retours à la ligne)
  const lettres = () => {
    const o = cv.getBoundingClientRect(), b = titre.getBoundingClientRect(), marge = 8, r = document.createRange(), marche = document.createTreeWalker(titre, NodeFilter.SHOW_TEXT);
    cadre = [b.left - o.left - marge, b.top - o.top - decale - marge, b.width + 2 * marge, b.height + 2 * marge];
    ct.width = Math.max(1, Math.round(cadre[2] * k)); ct.height = Math.max(1, Math.round(cadre[3] * k));
    x2.fillStyle = '#000'; x2.fillRect(0, 0, ct.width, ct.height); x2.scale(k, k); x2.textBaseline = 'alphabetic';
    for (let n = marche.nextNode(); n; n = marche.nextNode()) {
      const s = getComputedStyle(n.parentElement); x2.font = `${s.fontWeight} expanded ${s.fontSize} ${s.fontFamily}`;
      x2.fillStyle = '#fff';
      [...n.data].forEach((c, i) => {
        if (!c.trim()) return; r.setStart(n, i); r.setEnd(n, i + 1);
        const e = r.getBoundingClientRect(), z = s.textTransform === 'uppercase' ? c.toUpperCase() : c;
        x2.fillText(z, e.left - o.left - cadre[0], e.top - o.top - decale - cadre[1] + x2.measureText(z).fontBoundingBoxAscent);
      });
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ct); gl.activeTexture(gl.TEXTURE0);
  };
  let pret = false, demande = false, vu = 0, V = 1, A = 0, H = 0, B = 0, D = 0, L = 1, haut = 0, avance = 0, k = 1, vieux = null, iw = 1, ih = 1;
  let finesse = 1, lent = 0, vus = 0;                       // 1 = la vraie résolution de l'écran, jusqu'à la 4K
  const charger = async () => {                              // après le reste de la page, et décodée hors du fil principal
    demande = true;
    img.src = image; await img.decode();
    let src = img; try { src = await createImageBitmap(img); } catch { /* vieux navigateur : l'image directement */ }
    iw = img.naturalWidth; ih = img.naturalHeight;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); src.close?.();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    pret = true; vieux = null;
  };
  const vise = [0.35, -0.45], lampe = [0.35, -0.45];
  if (!reduit) addEventListener('pointermove', (e) => { vise[0] = (e.clientX / innerWidth) * 2 - 1; vise[1] = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  const piece = {
    mesurer(v = V) {
      V = v; haut = section.offsetTop; H = 0;
      for (let e = bandeau; e && e !== scene; e = e.offsetParent) H += e.offsetTop;
      A = Math.round((reduit ? 0.12 : 0.62) * v);
      M = reduit ? 0 : REGLAGES.glisseTemps * (1 - REGLAGES.glisseVitesse) * v;
      L = cv.clientWidth || innerWidth;
      B = bandeau.offsetHeight; D = Math.round(REGLAGES.murDepasse * v);      // la vidéo, puis ce qui dépasse dessous
      const max = Math.min(devicePixelRatio || 1, 2, Math.sqrt((3840 * 2160) / (L * v)), Math.sqrt(16e6 / (L * (A + H + B + D))));
      k = Math.max(Math.min(1, max), max * finesse);
      cv.style.top = `${-A}px`; cv.style.height = `${A + H + B + D}px`;
      cv.width = Math.round(L * k); cv.height = Math.round((A + H + B + D) * k); vieux = null; lettres();
    },
    pas: () => Math.max(3, Math.round((innerWidth < 760 ? REGLAGES.pixelsMobile : REGLAGES.pixels) * k)),
    lacher() { decale = 0; bandeau.style.transform = tete.style.transform = bandeau.style.clipPath = ''; },
    maj(y, v, t, dt) {
      if (!demande && document.readyState === 'complete') charger().catch(() => { pret = true; });
      if (y < haut - 1.15 * v || y > haut + H + B + D) {
        if (pret) vu = 1; vieux = null;
        avance = y > haut ? 1 : 0;
        return;
      }
      if (reduit && vieux === y) return;
      // s : où en est le haut de la section, en hauteurs d'écran (1 : en bas de l'écran ; 0 : en place)
      const s = (haut - y) / v;
      // le glissement : comme la page, puis ralenti, puis de nouveau comme la page, sans à-coup
      const x = 0.32 - s, w = 0.16, Z = REGLAGES.glisseTemps, dx = (a) => (a <= -w ? 0 : a >= w ? a : ((a + w) * (a + w)) / (4 * w));
      decale = reduit ? 0 : Math.round((-M + (1 - REGLAGES.glisseVitesse) * (dx(x) - dx(x - Z)) * v) * 2) / 2;
      pose(bandeau, 'transform', tr3(decale)); pose(tete, 'transform', tr3(decale));
      const but = reduit ? +(s < -0.08) : borne((x - 0.36) / (Z - 0.44));
      avance = reduit ? but : avance + (but - avance) * (1 - Math.exp(-dt / 0.12));      // en arrondissant les crans de molette
      if (Math.abs(but - avance) < 0.0005) avance = but;
      const yr = y - haut;
      const y0 = Math.max(0, Math.floor((yr + A - 0.12 * v) * k)), y1 = Math.min(cv.height, Math.ceil((yr + A + 1.12 * v) * k)), h = y1 - y0;
      if (h < 2) return;
      const ouvre = avance, o = Math.round(ouvre * 200) / 200;
      const front = reduit ? -0.12 * v : (0.30 - 0.62 * (1 - borne(s, 0, 1.1))) * v, nu = Math.max(0, Math.round(front + 0.17 * v - H - decale));
      pose(bandeau, 'clipPath', nu > 0 ? `inset(${nu}px 0 0 0)` : '');      // la vidéo ne se montre jamais avant le mur
      pose(tete, 'opacity', String(borne(1 - o * 2.6))); pose(textes, 'opacity', String(borne((o - 0.36) / 0.14)));
      pose(textes.firstElementChild, 'opacity', String(borne(o * 4 - 3)));      // le compteur, en haut, attend que le titre soit parti
      m.debut(cv.width, h);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texT); gl.uniform1i(u.uTitre, 1);
      gl.uniform4f(u.uTitreR, cadre[0] * k, (cadre[1] + decale) * k, cadre[2] * k, cadre[3] * k); gl.uniform1f(u.uOuvre, ouvre);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uImg, 0);
      gl.uniform2f(u.uTaille, cv.width, cv.height); gl.uniform2f(u.uImage, iw, ih); gl.uniform2f(u.uLampe, lampe[0], lampe[1]);
      gl.uniform1f(u.uPas, piece.pas()); gl.uniform1f(u.uOrig, y0); gl.uniform1f(u.uHaut, h);
      gl.uniform1f(u.uLimite, A * k); gl.uniform1f(u.uFront, (A + front) * k); gl.uniform1f(u.uV, v * k); gl.uniform2f(u.uRepere, Math.round((A + H) * k), Math.round((A + H + B) * k)); gl.uniform2f(u.uCache, Math.round((A + H + decale) * k), Math.round((A + H + B + decale) * k));
      gl.uniform1f(u.uEcran, (yr + A) * k); gl.uniform1f(u.uLag, reduit ? 0 : 0.35 * yr * k);
      gl.uniform1f(u.uT, reduit ? 20 : (t % 3600) + 20); gl.uniform1f(u.uDefil, (yr + v) / (H + B + D + v)); gl.uniform1f(u.uVu, doux(vu));
      m.fin(c2, cv.width, h, y0);
    },
  };
  document.fonts?.ready.then(() => { if (haut) lettres(); });
  return piece;
}

/* ------------------------------------------------------------------ Petits projets → Compétences : le dossier */
export function creerOnglet({ avant, apres }) {
  const el = document.createElement('div'), voile = voiler(avant), idx = apres.querySelector('.idx'), nom = apres.querySelector('.eyebrow');
  el.className = 'onglet'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div><svg viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M0 0H100V60H0Z"/></svg><svg viewBox="0 0 90 60" preserveAspectRatio="none"><path d="M0 0C44 0 36 60 90 60H0Z"/></svg><p class="mono"><b>${idx.textContent}</b>${nom.textContent}</p></div>`;
  apres.before(el); apres.classList.add('sur-dossier');
  return {
    el,
    mesurer() {},
    lacher() { avant.style.translate = ''; },
    maj(y, v) {
      const b = apres.getBoundingClientRect().top, ici = b > 0 && b < v;
      pose(avant, 'translate', ici ? `0 ${(0.5 * (v - b)).toFixed(1)}px` : '');
      voile(ici ? 0.32 * (1 - b / v) : 0);
    },
  };
}

/* ------------------------------------------------------------------ le texte de Présentation */
export function creerPresentation({ gsap, section, texte, fin, suivante }) {
  const piles = [...section.querySelectorAll('.pillar')], tete = section.querySelectorAll('.idx, .eyebrow');
  section.classList.add('concept--scroll');
  const anim = piles.map((p) => gsap.timeline({ paused: true })
    .fromTo(p, { '--trait': 0 }, { '--trait': 1, duration: 0.7, ease: 'power2.inOut' }, 0)
    .fromTo(p.children, { y: 38, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out', stagger: 0.14 }, 0.12));
  const entete = gsap.timeline({ paused: true }).fromTo(tete, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.3, ease: 'power2.out' });
  let E = 0, pos = [], pin = [];
  return {
    mesurer(v) {
      E = section.offsetTop;
      pos = piles.map((p) => { let y = 0, e = p; while (e && e !== section) { y += e.offsetTop; e = e.offsetParent; } return y; });
      pin = piles.map((p, i) => pos[i] + p.offsetHeight * 0.6 < v);    // visible pendant que la page est tenue ?
    },
    lacher() { section.style.transform = suivante.style.transform = ''; },
    maj(y, v) {
      const R = REGLAGES, F = fin(), W = R.douceur * v, tx = relachement(y, E, W);
      pose(section, 'transform', tr3(tx));
      if (y < E + 2 * v) pose(suivante, 'transform', y > E - W ? tr3(tx) : '');   // au-delà, la traversée s'en occupe
      if (y > E + 1.6 * v) return;
      const monte = borne((y - E - tx) / v, 0, 9), n = (y - F) / v;
      entete.progress(borne((n - R.texteDebut + 0.1) / 0.35));
      texte.scrub(Math.min(borne((n - R.texteDebut) / (R.texteFin - R.texteDebut)), 1 - borne((monte - R.sortieDebut) / (R.sortieFin - R.sortieDebut))));
      const P = borne((n - R.pilesDebut) / (R.pilesFin - R.pilesDebut));
      anim.forEach((a, i) => a.progress(pin[i] ? borne(P * 1.5 - i * 0.25) : borne((1 - pos[i] / v + monte) / 0.38)));
    },
  };
}

/* ------------------------------------------------------------------ la boucle */
export function demarrer({ gsap, ScrollTrigger, pieces, hauteur }) {
  pieces = pieces.filter(Boolean);
  let v = innerHeight, t = 0;
  const maj = (dt) => { const y = scrollY; for (const p of pieces) p.maj(y, v, t, dt); };
  const mesurer = () => { v = hauteur() || innerHeight; for (const p of pieces) p.mesurer(v); maj(0); };
  ScrollTrigger.addEventListener('refreshInit', () => pieces.forEach((p) => p.lacher()));
  ScrollTrigger.addEventListener('refresh', mesurer);
  gsap.ticker.add((_, ms) => { const dt = Math.min(ms, 50) / 1000; t += dt; maj(dt); });
  mesurer();
  return { hauteur: () => v };
}
