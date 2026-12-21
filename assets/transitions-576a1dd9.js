// Passages entre les sections, pilotés par le scroll.
//   entre clair et sombre : la partie suivante monte dans la précédente, annoncée par une trame de points
//     Présentation → Parcours, Projets → Petits projets, Compétences → Passions
//   Parcours → Projets             une ligne de lumière coupe la page, qui s'ouvre en deux sur le titre et l'écran
//   Petits projets → Compétences   un dossier à onglet glisse par-dessus
//   Passions → Contact             simple scroll
// Unités : tout est exprimé en « v » = hauteur de l'écran.

export const REGLAGES = {
  // Présentation (à partir de la fin de la plongée)
  texteDebut: -0.45, texteFin: 0.75,     // le texte s'écrit entre ces deux points
  pilesDebut: 0.55, pilesFin: 1.15,      // puis les trois colonnes
  sortieDebut: 0.14, sortieFin: 0.6,     // il s'efface quand la section est montée d'autant
  douceur: 0.4,                          // demi-longueur du démarrage progressif de la page
  // Parcours → Projets : longueur du scroll pour l'ouverture, puis temps d'arrêt avant de repartir
  // (leur somme moins 1 écran = hauteur de .cale dans la feuille de style)
  ouverture: 1.7, arret: 0.4,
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

/* ------------------------------------------------------------------ le mur des projets */
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FS_MUR = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uTaille;            // px CSS
uniform float uK, uT, uHs, uDef; // densité, temps, hauteur du fondu d'entrée, défilement depuis le haut du mur
uniform float uAllume;           // allumage du mur (0 → 1)
uniform vec4 uEcran;             // centre et demi-taille de l'écran, px CSS
uniform float uCoin;
uniform vec3 uHaut, uBas;        // lumière de l'image, en haut et en bas
const mat2 R = mat2(0.7071, -0.7071, 0.7071, 0.7071);
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float boite(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
vec3 lumiere(vec2 P){
  float e = max(boite(P - uEcran.xy, uEcran.zw, uCoin), 0.0), v = uTaille.y;
  float onde = smoothstep(0.0, 0.45, uAllume * 1.9 - e / v);      // la lumière part de l'écran et gagne le mur
  e *= 1.0 + 1.5 * smoothstep(0.0, 90.0, uEcran.y - uEcran.w - P.y);   // moins de lumière derrière le titre : il reste lisible
  vec3 c = mix(uHaut, uBas, smoothstep(-1.0, 1.0, (P.y - uEcran.y) / uEcran.w));
  return c * (exp(-e / (0.085 * v)) * 0.9 + exp(-e / (0.36 * v)) * 0.62) * onde;
}
void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  // ---- une trame de diodes, éclairée par l'écran accroché devant ; elle glisse un peu moins vite que la page
  vec2 g = R * vec2(P.x, P.y + uDef * 0.86) / 9.2, cl = floor(g) + 0.5, dl = g - cl;
  vec2 cW = transpose(R) * cl * 9.2, cP = vec2(cW.x, cW.y - uDef * 0.86);
  vec3 L = lumiere(cP), Lp = lumiere(P);
  float I = dot(L, vec3(0.33)), hd = h12(cl), scint = 0.86 + 0.14 * sin(uT * (0.6 + hd) + hd * 40.0);
  float r = 0.115 + 0.20 * smoothstep(0.0, 0.75, I), a = 0.75 / (9.2 * uK);
  float pt = 1.0 - smoothstep(r - a, r + a, length(dl));
  float om = exp(-max(boite(P - uEcran.xy - vec2(0.0, 40.0), uEcran.zw, uCoin), 0.0) / 34.0);   // ombre de l'écran
  vec3 mur = (vec3(0.012, 0.012, 0.016) + Lp * 0.13) * (1.0 - 0.8 * om);
  mur += (vec3(0.115, 0.12, 0.135) * scint * uAllume + L * 1.25 / (1.0 + 0.9 * I)) * pt * (1.0 - 0.6 * om);
  mur += (h12(gl_FragCoord.xy + floor(uT * 20.0) * 7.3) - 0.5) * 0.012;
  vec4 col = vec4(clamp(mur, 0.0, 1.0), 1.0);
  // ---- l'entrée : un long fondu au noir par-dessus la section précédente
  float f = clamp((P.y + uDef) / uHs, 0.0, 1.0); col *= f * f * (3.0 - 2.0 * f);
  o = col;
}`;

// Les téléphones n'acceptent que 8 contextes WebGL à la fois : le mur emprunte celui des Passions (jamais affiché
// en même temps), dessine dedans, puis recopie l'image dans son propre canvas.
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
    fin(c2, w, h) {
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(avant);      // l'autre module retrouve son programme
      c2.globalCompositeOperation = 'copy'; c2.drawImage(gl.canvas, 0, gl.canvas.height - h, w, h, 0, 0, w, h);
    },
  };
}

export function creerMur({ section, stage, ambiance, tube, gl: contexte, reduit = false }) {
  const boite = document.createElement('div'), cv = document.createElement('canvas');
  boite.className = 'mur__fond'; boite.setAttribute('aria-hidden', 'true'); boite.appendChild(cv);
  const c2 = cv.getContext('2d'), m = moteur(contexte, FS_MUR, ['uTaille', 'uK', 'uT', 'uHs', 'uDef', 'uAllume', 'uEcran', 'uCoin', 'uHaut', 'uBas']);
  if (!m) return null;
  section.prepend(boite); section.classList.add('mur--vif');
  const hud = section.querySelector('.mur__hud');
  const { gl, u } = m;
  let w = 0, h = 0, k = 1, haut = 0, hs = 0, bas = 0, yStage = 0;
  const lum = { t: [0.2, 0.21, 0.24], b: [0.2, 0.21, 0.24] };
  const suivi = (c, cible, dt) => c.forEach((v, i) => (c[i] += (cible[i] - v) * Math.min(1, dt * 2.6)));
  const couleur = ([r, g, b]) => {               // la teinte de l'image, jamais tout à fait éteinte
    const x = Math.max(r, g, b), f = x < 1 ? 0 : (0.44 * Math.min(1, x / 14) + 0.56 * Math.min(1, x / 150)) / x, n = 0.15 * (1 - Math.min(1, x / 60));
    return [r * f + n, g * f + n, b * f + n * 1.15];
  };
  return {
    mesurer(v) {
      hs = reduit ? 0.55 * v : 1; boite.style.top = `${-hs}px`;
      w = cv.clientWidth; h = cv.clientHeight; k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(26e5 / Math.max(1, w * h)));
      const W = Math.round(w * k), H = Math.round(h * k);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      haut = section.offsetTop; bas = haut + section.offsetHeight;
      yStage = haut + stage.parentElement.offsetTop + stage.offsetTop;
    },
    lacher() {},
    maj(y, v, t, dt) {
      y = haut - section.getBoundingClientRect().top;          // position réelle : la section peut être tenue en place
      const actif = y > haut - hs - v && y < bas;
      cv.style.visibility = actif ? '' : 'hidden';
      if (!actif) return;
      if (hud && tube) pose(hud, 'opacity', borne(((tube.on ?? 1) - 0.62) / 0.38).toFixed(3));   // les textes n'apparaissent qu'une fois l'écran allumé
      const am = ambiance?.();
      if (am) { suivi(lum.t, couleur(am.top), dt); suivi(lum.b, couleur(am.bot), dt); }
      const cy = cv.getBoundingClientRect().top, e = stage.getBoundingClientRect();
      m.debut(cv.width, cv.height);
      gl.uniform2f(u.uTaille, w, cv.height / k); gl.uniform1f(u.uK, k); gl.uniform1f(u.uT, t % 600); gl.uniform1f(u.uHs, hs);
      gl.uniform1f(u.uDef, Math.max(0, y - (haut - hs)));
      gl.uniform1f(u.uAllume, reduit ? 1 : doux((y - yStage + 1.05 * v) / (0.8 * v)));
      gl.uniform4f(u.uEcran, e.left + e.width / 2, e.top + e.height / 2 - cy, e.width * 0.488, e.height * 0.485);
      gl.uniform1f(u.uCoin, 60); const f = 0.4 + 0.6 * (tube?.on ?? 1);
      gl.uniform3fv(u.uHaut, lum.t.map((x) => x * f)); gl.uniform3fv(u.uBas, lum.b.map((x) => x * f));
      m.fin(c2, cv.width, cv.height);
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

/* ------------------------------------------------------------------ Parcours → Projets : la page s'ouvre en deux */
// La page qu'on lisait est tenue en place ; une ligne de lumière la coupe, et ses deux moitiés s'écartent comme des
// portes. Derrière, le titre et l'écran sont déjà en place, à leur taille. Les moitiés sont deux copies de la section,
// faites au moment où l'ouverture commence. Sur ordinateur la coupe passe entre les deux colonnes ; sur téléphone
// elle est horizontale.
export function creerPortes({ avant, apres }) {
  const cale = document.createElement('div'), boite = document.createElement('div');
  cale.className = 'cale'; cale.setAttribute('aria-hidden', 'true'); apres.before(cale);
  boite.className = 'portes'; boite.setAttribute('aria-hidden', 'true'); boite.inert = true;
  boite.innerHTML = '<div class="porte"><div></div><b></b><i></i></div><div class="porte"><div></div><b></b><i></i></div><i class="fente"></i>';
  avant.parentElement.appendChild(boite);
  const portes = [...boite.querySelectorAll('.porte')], fente = boite.querySelector('.fente'), voile = voiler(apres), R = REGLAGES;
  let E0 = 0, E1 = 0, H = 0, debout = true, coupe = 0, pret = false;
  const copier = (v) => {
    const tete = avant.querySelector('.sec__head'), cadre = tete.parentElement, st = getComputedStyle(tete);
    // le titre collant : sa position au moment où la page s'arrête
    const haut0 = cadre.offsetTop, bas0 = haut0 + cadre.offsetHeight - tete.offsetHeight;
    const decal = st.position === 'sticky' ? Math.min(Math.max(haut0, H - v + (parseFloat(st.top) || 0)), bas0) - haut0 : 0;
    const vus = avant.querySelectorAll('canvas');
    portes.forEach((p) => {
      const c = avant.cloneNode(true), t = c.querySelector('.sec__head');
      c.removeAttribute('style'); c.classList.remove('is-off'); c.querySelector('.trame')?.remove();
      Object.assign(c.style, { position: 'absolute', left: 0, right: 0, top: `${v - H}px`, height: `${H}px` });
      if (st.position === 'sticky') Object.assign(t.style, { position: 'relative', top: `${decal}px` });
      // les copies montrent la page posée, même si des textes étaient encore en train d'apparaître
      c.querySelectorAll('[style]').forEach((e) => { if (!e.matches('.tl__fill, .tl__dot, .bloom__glow')) ['opacity', 'transform', 'translate', 'filter', 'text-shadow'].forEach((n) => e.style.removeProperty(n)); });
      const copies = c.querySelectorAll('canvas'), src = [...vus].filter((x) => !x.classList.contains('trame'));
      copies.forEach((d, i) => { const o = src[i]; if (o?.width && o.height) { d.width = o.width; d.height = o.height; try { d.getContext('2d').drawImage(o, 0, 0); } catch { /* canvas illisible : on garde le fond */ } } });
      p.firstElementChild.replaceChildren(c);
    });
    pret = true;
  };
  return {
    mesurer(v) {
      H = avant.offsetHeight; E0 = avant.offsetTop + H - v; E1 = apres.offsetTop; debout = innerWidth >= 1100; pret = false;
      const tl = avant.querySelector('.tl')?.getBoundingClientRect(), tt = avant.querySelector('.sec__head .title')?.getBoundingClientRect();
      coupe = debout ? Math.round(tl && tt ? tl.left - 26 : innerWidth / 2) : Math.round(v / 2);
      boite.classList.toggle('portes--h', !debout); boite.style.setProperty('--coupe', `${coupe}px`);
    },
    lacher() { apres.style.transform = avant.style.visibility = ''; },
    maj(y, v) {
      const p = (y - E0) / (R.ouverture * v), vif = p > 0 && p < 1;
      pose(apres, 'transform', y > E0 ? tr3(relachement(y, E1, 0.18 * v)) : '');
      if (vif && !pret) copier(v);
      if (!vif && p < 0) pret = false;                         // la page a pu changer : on refera les copies
      pose(boite, 'visibility', vif ? 'visible' : 'hidden');
      pose(avant, 'visibility', p > 0 ? 'hidden' : '');
      if (!vif) { voile(0); return; }
      const trait = doux(p / 0.2), u = borne((p - 0.2) / 0.74), o = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
      pose(fente, 'transform', debout ? `scaleY(${trait.toFixed(4)})` : `scaleX(${trait.toFixed(4)})`);
      pose(fente, 'opacity', (borne(p / 0.02) * (1 - borne(u / 0.10))).toFixed(3));
      const lueur = (trait * (1 - 0.75 * o)).toFixed(3);
      const course = debout ? [coupe, innerWidth - coupe] : [coupe, v - coupe];
      portes.forEach((d, i) => {
        const s = i ? 1 : -1, x = s * o * (course[i] * 1.04 + 40), a = s * 16 * Math.sin(o * Math.PI * 0.5);
        d.style.transform = debout ? `perspective(1800px) translate3d(${x.toFixed(2)}px, 0, 0) rotateY(${(-a).toFixed(3)}deg)` : `perspective(1400px) translate3d(0, ${x.toFixed(2)}px, 0) rotateX(${(a * 0.7).toFixed(3)}deg)`;
        d.style.setProperty('--lueur', u > 0 ? lueur : '0'); d.style.setProperty('--ombre', (0.62 * o).toFixed(3));
      });
      voile(0.8 * (1 - doux(u / 0.75)));                       // derrière, la lumière monte pendant l'ouverture
    },
  };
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
