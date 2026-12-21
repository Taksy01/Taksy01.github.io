// Transitions entre les sections, pilotées par le scroll.
//   creerMur        le mur de LED derrière l'écran des projets, puis sa dissolution sur « Petits projets »
//   creerRelais     le front de pastilles qui fait entrer une section par-dessus la précédente
//   creerPresentation  le texte de « Présentation » écrit (et effacé) par le scroll
//   demarrer        la boucle : une seule lecture du scroll par image pour tout ce qui précède
// Unités : tout est exprimé en « v » = hauteur de l'écran.

export const REGLAGES = {
  // Présentation (à partir de la fin de la plongée)
  texteDebut: -0.45, texteFin: 0.75,     // le texte s'écrit entre ces deux points
  pilesDebut: 0.55, pilesFin: 1.15,      // puis les trois colonnes
  sortieDebut: 0.14, sortieFin: 0.6,     // il s'efface quand la section est montée d'autant
  douceur: 0.4,                          // demi-longueur du démarrage progressif de la page
  // Projets → Petits projets
  noir: 0.55,                            // marge noire visible sous l'écran avant que la lumière monte
  dissolution: 1.0,                      // scroll nécessaire pour dissoudre le mur
  douceurMur: 0.3,
  // Entrée des autres sections
  relaisHaut: 0.5, relaisFront: 0.17, relaisAvance: 0.26,
  recul: 0.16,                           // la section qui part ralentit d'autant
};

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };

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

const COMMUN = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uTaille;            // px CSS
uniform float uK, uT, uPas, uFront, uZone, uHs;
const mat2 R = mat2(0.7071, -0.7071, 0.7071, 0.7071);
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float disque(vec2 d, float r, float ax){ float a = 1.0 / (uPas * uK); return r <= 0.0 ? 0.0 : 1.0 - smoothstep(-a, a, length(vec2(d.x / max(ax, 0.06), d.y)) - r); }
float houle(float x){ return 0.5 * sin(x * 5.1 + uT * 0.35) + 0.3 * sin(x * 11.7 - uT * 0.5) + 0.2 * sin(x * 23.0 + uT * 0.8); }
// avancement du front n° q pour la pastille de centre c : 0 = pas encore, 1 = tout est passé (défini plus bas)
float front(int q, vec2 c);
float etat(int q, vec2 cel){ return clamp(front(q, transpose(R) * cel * uPas) * 1.4 - 0.4 * h12(cel), 0.0, 1.0); }
float ouverture(float s){ return 0.80 * smoothstep(0.42, 1.0, s); }
// Le passage de A à B (couleurs prémultipliées) au point P. Chaque pastille s'allume en rouge, se retourne,
// pâlit, puis s'ouvre jusqu'à rejoindre ses voisines.
vec4 bascule(vec4 A, vec4 B, int q, vec2 P){
  vec2 g = R * P / uPas, cel = floor(g) + 0.5, d = g - cel;
  float s = etat(q, cel);
  vec2 vx = vec2(d.x < 0.0 ? -1.0 : 1.0, 0.0), vy = vec2(0.0, d.y < 0.0 ? -1.0 : 1.0);
  float sx = etat(q, cel + vx), sy = etat(q, cel + vy);
  if (max(s, max(sx, sy)) <= 0.0) return A;
  if (min(s, min(sx, sy)) >= 1.0) return B;
  float vif = 0.9 + 0.1 * sin(uT * 3.0 + h12(cel) * 40.0);
  float th = 3.14159 * smoothstep(0.12, 0.6, s);
  vec3 braise = mix(vec3(0.886, 0.18, 0.12), vec3(1.0, 0.80, 0.70), smoothstep(0.3, 0.62, s));
  vec4 c = mix(A, vec4(braise, 1.0), disque(transpose(R) * d, 0.36 * smoothstep(0.0, 0.3, s) * vif, abs(cos(th))));
  // l'ouverture déborde sur les cases voisines : les disques restent ronds jusqu'à se toucher
  float o1 = max(disque(d, ouverture(s), 1.0), max(disque(d - vx, ouverture(sx), 1.0), disque(d - vy, ouverture(sy), 1.0)));
  return mix(c, B, o1);
}
`;

const FS_RELAIS = COMMUN + `
uniform vec3 uB; uniform float uFondu;
float avancee(float x){ return min(uFront + (houle(x / uTaille.x) + 1.0) * 0.22 * uZone, uHs - uPas * 2.0); }
float front(int q, vec2 c){ return (avancee(c.x) + c.y - uHs) / uZone; }
void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  vec4 col = bascule(vec4(0.0), vec4(uB, 1.0), 0, P);
  float F = avancee(P.x);
  float g = (F + P.y - uHs) / uZone;                       // lueur chaude juste devant le front
  float halo = exp(-pow((g - 0.05) * 2.6, 2.0)) * 0.13 * (1.0 - col.a) * smoothstep(0.0, uPas * 8.0, P.y);
  col += vec4(vec3(1.0, 0.30, 0.20) * halo, halo * 0.6);
  o = col * (1.0 - smoothstep(uHs, uHs + uFondu, P.y));
}`;

const FS_MUR = COMMUN + `
uniform float uDef, uSortie;     // défilement depuis le haut du mur ; front de sortie (< 0 : pas commencé)
uniform vec4 uEcran;             // centre et demi-taille de l'écran, px CSS
uniform float uCoin;
uniform vec3 uHaut, uBas;        // lumière de l'image, en haut et en bas
float boite(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
vec3 lumiere(vec2 P, out float proche){
  float e = max(boite(P - uEcran.xy, uEcran.zw, uCoin), 0.0), v = uTaille.y;
  e *= 1.0 + 1.5 * smoothstep(0.0, 90.0, uEcran.y - uEcran.w - P.y);   // moins de lumière derrière le titre : il reste lisible
  proche = exp(-e / (0.085 * v));
  float loin = exp(-e / (0.36 * v));
  vec3 c = mix(uHaut, uBas, smoothstep(-1.0, 1.0, (P.y - uEcran.y) / uEcran.w));
  return c * (proche * 0.9 + loin * 0.62);
}
float entree(float x){ return min(uFront + (houle(x / uTaille.x) + 1.0) * 0.22 * uZone, uHs - uPas * 2.0); }
float sortie(float x){ x = x / uTaille.x; return uSortie - (x - 0.5) * (x - 0.5) * 0.7 * uTaille.y + (houle(x) - 1.0) * 0.05 * uTaille.y; }
float front(int q, vec2 c){ return q == 0 ? (entree(c.x) + c.y - uHs) / uZone : (sortie(c.x) - uTaille.y + c.y) / (0.34 * uTaille.y); }
void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  vec2 M = vec2(P.x, P.y + uDef);                          // point du mur, attaché à la page
  // ---- le mur : une trame de diodes, éclairée par l'écran accroché devant
  float pr, pr0;
  vec2 W = vec2(P.x, P.y + uDef * 0.86);                   // il glisse un peu moins vite : il est derrière
  vec2 g = R * W / 9.2, cl = floor(g) + 0.5, dl = g - cl;
  vec2 cW = transpose(R) * cl * 9.2; vec2 cP = vec2(cW.x, cW.y - uDef * 0.86);
  vec3 L = lumiere(cP, pr), Lp = lumiere(P, pr0);
  float I = dot(L, vec3(0.33));
  float hd = h12(cl), scint = 0.86 + 0.14 * sin(uT * (0.6 + hd) + hd * 40.0);
  float r = 0.115 + 0.20 * smoothstep(0.0, 0.75, I);
  float a = 0.75 / (9.2 * uK);
  float dot_ = 1.0 - smoothstep(r - a, r + a, length(dl));
  vec3 mur = vec3(0.012, 0.012, 0.016) + Lp * 0.13;
  // ombre de l'écran sur le mur, décalée vers le bas
  float om = exp(-max(boite(P - uEcran.xy - vec2(0.0, 34.0), uEcran.zw, uCoin), 0.0) / 26.0);
  mur *= 1.0 - 0.75 * om;
  mur += (vec3(0.115, 0.12, 0.135) * scint + L * 1.15) * dot_ * (1.0 - 0.45 * om);
  mur += (h12(gl_FragCoord.xy + floor(uT * 20.0) * 7.3) - 0.5) * 0.012;
  vec4 col = vec4(clamp(mur, 0.0, 1.0), 1.0);
  // ---- l'entrée : le mur s'installe par-dessus la section précédente
  if (uDef < uHs * 2.0) col = bascule(vec4(0.0), col, 0, M);
  // ---- la sortie : la lumière monte du sol, pastille par pastille, et découvre la section suivante
  if (uSortie > 0.0) {
    float gl = (sortie(P.x) - uTaille.y + P.y) / (0.34 * uTaille.y);
    col.rgb += vec3(1.0, 0.32, 0.20) * exp(-pow((gl + 0.02) * 3.2, 2.0)) * 0.16 * col.a;
    col = bascule(col, vec4(0.0), 1, P);
  }
  o = col;
}`;

function moteur(canvas, fs, noms) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, depth: false });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t);
    gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error('[transitions]', gl.getShaderInfoLog(sh));
  }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(pr);
  const u = Object.fromEntries(noms.map((n) => [n, gl.getUniformLocation(pr, n)]));
  return { gl, u, trace: () => gl.drawArrays(gl.TRIANGLES, 0, 3) };
}
const COMMUNS = ['uTaille', 'uK', 'uT', 'uPas', 'uFront', 'uZone', 'uHs'];
const densite = (w, h) => Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(26e5 / Math.max(1, w * h)));
const pas = () => (innerWidth < 760 ? 13 : 17);

/* ------------------------------------------------------------------ le mur des projets */
export function creerMur({ section, stage, suite, ambiance, reduit = false }) {
  const boite = document.createElement('div'), cv = document.createElement('canvas');
  boite.className = 'mur__fond'; boite.setAttribute('aria-hidden', 'true');
  boite.appendChild(cv);
  const m = moteur(cv, FS_MUR, [...COMMUNS, 'uDef', 'uSortie', 'uEcran', 'uCoin', 'uHaut', 'uBas']);
  if (!m) return null;
  section.prepend(boite); section.classList.add(reduit ? 'mur--fige' : 'mur--vif');
  const { gl, u } = m;
  let w = 0, h = 0, k = 1, haut = 0, hs = 0, bas = 0, yStage = 0, hStage = 0, bStage = 0, E = 0, coin = 40;
  const lum = { t: [0.2, 0.21, 0.24], b: [0.2, 0.21, 0.24] };
  const suivi = (c, cible, dt) => c.forEach((v, i) => (c[i] += (cible[i] - v) * Math.min(1, dt * 2.6)));
  const couleur = ([r, g, b]) => {               // la teinte de l'image, jamais tout à fait éteinte
    const x = Math.max(r, g, b), f = x < 1 ? 0 : (0.44 * Math.min(1, x / 14) + 0.56 * Math.min(1, x / 150)) / x, n = 0.15 * (1 - Math.min(1, x / 60));
    return [r * f + n, g * f + n, b * f + n * 1.15];
  };
  return {
    mesurer(v) {
      const s = section.offsetTop;
      hs = REGLAGES.relaisHaut * v; boite.style.top = `${-hs}px`;
      w = cv.clientWidth; h = cv.clientHeight; k = densite(w, h);
      const W = Math.round(w * k), H = Math.round(h * k);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      haut = s; bas = s + section.offsetHeight;
      yStage = s + stage.parentElement.offsetTop + stage.offsetTop; hStage = stage.offsetHeight;
      bStage = yStage + hStage; E = suite[0].offsetTop;
      coin = parseFloat(getComputedStyle(stage).borderTopLeftRadius) || 0;
    },
    lacher() { stage.style.transform = ''; suite.forEach((e) => (e.style.transform = '')); },
    maj(y, v, t, dt) {
      if (reduit) y = Math.min(y, bas - 1);
      const y1 = bStage - (1 - REGLAGES.noir) * v, p = reduit ? 0 : (y - y1) / (REGLAGES.dissolution * v), W = REGLAGES.douceurMur * v;
      // la section suivante attend, en place, derrière le mur
      const tx = !reduit && y > y1 - 0.2 * v ? relachement(y, E, W) : 0, tr = tx ? `translate3d(0, ${tx.toFixed(2)}px, 0)` : '';
      suite.forEach((e, i) => { const s = i === 0 || y > E - W ? tr : ''; if (e.style.transform !== s) e.style.transform = s; });
      const actif = y > haut - hs - v && y < bas && p < 1;
      cv.style.visibility = actif ? '' : 'hidden';
      if (!actif) return;
      // l'écran s'avance vers nous en arrivant, puis recule en partant
      const a = 1 - (1 - borne((yStage + 0.06 * v < y ? 1 : (y - (yStage - v)) / (0.86 * v)))) ** 3, b = doux((y - yStage - 0.16 * v) / (0.8 * v));
      const ech = (0.84 + 0.16 * a) * (1 - 0.07 * b), rot = 15 * (1 - a) - 7 * b;
      stage.style.transform = reduit || (a >= 1 && b <= 0) ? '' : `perspective(1500px) rotateX(${rot.toFixed(3)}deg) scale(${ech.toFixed(4)})`;
      const am = ambiance?.();
      if (am) { suivi(lum.t, couleur(am.top), dt); suivi(lum.b, couleur(am.bot), dt); }
      const cy = Math.max(0, haut - hs - y);      // position du canvas dans la fenêtre (collé en haut ensuite)
      const e = stage.getBoundingClientRect();
      gl.uniform2f(u.uTaille, w, h); gl.uniform1f(u.uK, k); gl.uniform1f(u.uT, t % 600);
      gl.uniform1f(u.uPas, pas()); gl.uniform1f(u.uHs, hs); gl.uniform1f(u.uZone, REGLAGES.relaisFront * v);
      gl.uniform1f(u.uFront, (REGLAGES.relaisFront + borne(1 - (haut - y) / v) * REGLAGES.relaisAvance) * v);
      gl.uniform1f(u.uDef, Math.max(0, y - (haut - hs)));
      gl.uniform1f(u.uSortie, p > 0 ? p * 1.62 * h : -1);
      gl.uniform4f(u.uEcran, e.left + e.width / 2, e.top + e.height / 2 - cy, e.width / 2, e.height / 2);
      gl.uniform1f(u.uCoin, coin); gl.uniform3fv(u.uHaut, lum.t); gl.uniform3fv(u.uBas, lum.b);
      m.trace();
    },
    // le moment où la section suivante a pris la place (pour l'en-tête clair / sombre)
    bascule: (v) => bStage - (1 - REGLAGES.noir) * v + 0.86 * REGLAGES.dissolution * v,
  };
}

/* ------------------------------------------------------------------ les autres passages de section */
let partage = null;
export function creerRelais({ avant, apres, couleur }) {
  partage ??= moteur(document.createElement('canvas'), FS_RELAIS, [...COMMUNS, 'uB', 'uFondu']);
  if (!partage) return null;
  const el = document.createElement('div'), cv = document.createElement('canvas'), c2 = cv.getContext('2d');
  el.className = 'relais'; el.setAttribute('aria-hidden', 'true');
  el.style.zIndex = (+getComputedStyle(apres).zIndex || 0) + 1;
  el.appendChild(cv); apres.before(el);
  const B = couleur.match(/\w\w/g).map((x) => parseInt(x, 16) / 255), fondu = 130;
  let w = 0, h = 0, k = 1, hs = 0, haut = 0, vu = true;
  return {
    el,
    mesurer(v) {
      hs = Math.round(REGLAGES.relaisHaut * v); w = el.clientWidth; h = hs + fondu; k = densite(w, h);
      cv.style.top = `${-hs}px`; cv.style.height = `${h}px`;
      cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      haut = apres.offsetTop;
    },
    lacher() { avant.style.translate = ''; },
    maj(y, v, t) {
      const b = haut - y, actif = b > -fondu && b < v + hs;
      if (actif !== vu) { vu = actif; cv.style.visibility = actif ? '' : 'hidden'; }
      const recul = b > 0 && b < v ? `0 ${(REGLAGES.recul * (v - b)).toFixed(1)}px` : '';
      if (avant.style.translate !== recul) avant.style.translate = recul;
      if (!actif) return;
      const { gl, u } = partage, g = gl.canvas, W = cv.width, H = cv.height;
      if (g.width < W || g.height < H) { g.width = Math.max(g.width, W); g.height = Math.max(g.height, H); }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.uTaille, w, H / k); gl.uniform1f(u.uK, k); gl.uniform1f(u.uT, t % 600);
      gl.uniform1f(u.uPas, pas()); gl.uniform1f(u.uHs, hs); gl.uniform1f(u.uZone, REGLAGES.relaisFront * v);
      gl.uniform1f(u.uFront, (REGLAGES.relaisFront + borne(1 - b / v) * REGLAGES.relaisAvance) * v);
      gl.uniform3fv(u.uB, B); gl.uniform1f(u.uFondu, fondu);
      partage.trace();
      c2.clearRect(0, 0, W, H); c2.drawImage(g, 0, g.height - H, W, H, 0, 0, W, H);
    },
  };
}

/* ------------------------------------------------------------------ le texte de Présentation */
export function creerPresentation({ gsap, section, texte, fin, suite }) {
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
    lacher() { [section, ...suite].forEach((e) => (e.style.transform = '')); },
    maj(y, v) {
      const R = REGLAGES, F = fin(), W = R.douceur * v, tx = relachement(y, E, W), tr = tx ? `translate3d(0, ${tx.toFixed(2)}px, 0)` : '';
      if (section.style.transform !== tr) section.style.transform = tr;
      suite.forEach((e) => { const s = y > E - W ? tr : ''; if (e.style.transform !== s) e.style.transform = s; });
      if (y > E + 1.6 * v) return;
      const monte = (y - E - tx) / v, n = (y - F) / v;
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
