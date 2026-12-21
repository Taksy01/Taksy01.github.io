// Passages entre les sections, pilotés par le scroll. Volontairement peu nombreux et simples :
//   Présentation → Parcours        simple scroll
//   Parcours → Projets             fondu au noir, puis l'écran arrive de loin, s'allume et prend toute la page
//   Projets → Petits projets       le mur se lève et découvre la section, déjà en place derrière
//   Petits projets → Compétences   un dossier à onglet glisse par-dessus
//   Compétences → Passions         la section sombre glisse par-dessus
//   Passions → Contact             simple scroll
// Unités : tout est exprimé en « v » = hauteur de l'écran.

export const REGLAGES = {
  // Présentation (à partir de la fin de la plongée)
  texteDebut: -0.45, texteFin: 0.75,     // le texte s'écrit entre ces deux points
  pilesDebut: 0.55, pilesFin: 1.15,      // puis les trois colonnes
  sortieDebut: 0.14, sortieFin: 0.6,     // il s'efface quand la section est montée d'autant
  douceur: 0.4,                          // demi-longueur du démarrage progressif de la page
  // Projets : l'écran avance (arrivee), puis reste en grand jusqu'à la fin de .mur__screen (sa hauteur, en CSS)
  arrivee: 1.15,
  // Projets → Petits projets
  noir: 0.7,                             // hauteur de noir sous l'écran avant que le mur se lève
  ouverture: 1.0,                        // scroll nécessaire pour lever le mur
  douceurMur: 0.3,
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
uniform float uAllume, uTube;    // allumage du mur (0 → 1) ; levée du mur (< 0 : pas commencée)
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
  // ---- la sortie : le mur se lève, bord net, et porte une ombre douce sur la section qu'il découvre
  if (uTube > 0.0) {
    float v = uTaille.y, bord = v * (1.0 - uTube), coin = 44.0 * smoothstep(0.0, 0.08, uTube);
    float sd = boite(P - vec2(uTaille.x * 0.5, bord - v), vec2(uTaille.x * 0.5, v), coin);
    col.rgb += 0.10 * smoothstep(-2.0, -0.5, sd);
    vec4 ombre = vec4(0.0, 0.0, 0.0, 0.30 * exp(-max(sd, 0.0) / 38.0) * (1.0 - smoothstep(0.85, 1.0, uTube)));
    col = mix(col, ombre, smoothstep(-0.7, 0.7, sd));
  }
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

export function creerMur({ section, stage, avant, suite, ambiance, tube, gl: contexte, reduit = false }) {
  const boite = document.createElement('div'), cv = document.createElement('canvas');
  boite.className = 'mur__fond'; boite.setAttribute('aria-hidden', 'true'); boite.appendChild(cv);
  const c2 = cv.getContext('2d'), m = moteur(contexte, FS_MUR, ['uTaille', 'uK', 'uT', 'uHs', 'uDef', 'uAllume', 'uTube', 'uEcran', 'uCoin', 'uHaut', 'uBas']);
  if (!m) return null;
  section.prepend(boite); section.classList.add(reduit ? 'mur--fige' : 'mur--vif');
  const tete = section.querySelector('.mur__head'), hud = section.querySelector('.mur__hud'), cadre = stage.parentElement;
  const { gl, u } = m, voile = reduit ? () => {} : voiler(avant), R = REGLAGES;
  let w = 0, h = 0, k = 1, haut = 0, hs = 0, bas = 0, bStage = 0, depart = 0, E = 0, allume = false;
  const lum = { t: [0.2, 0.21, 0.24], b: [0.2, 0.21, 0.24] };
  const suivi = (c, cible, dt) => c.forEach((v, i) => (c[i] += (cible[i] - v) * Math.min(1, dt * 2.6)));
  const couleur = ([r, g, b]) => {               // la teinte de l'image, jamais tout à fait éteinte
    const x = Math.max(r, g, b), f = x < 1 ? 0 : (0.44 * Math.min(1, x / 14) + 0.56 * Math.min(1, x / 150)) / x, n = 0.15 * (1 - Math.min(1, x / 60));
    return [r * f + n, g * f + n, b * f + n * 1.15];
  };
  const debut = (v) => bStage - (1 - R.noir) * v;
  return {
    mesurer(v) {
      hs = 0.55 * v; boite.style.top = `${-hs}px`;
      w = cv.clientWidth; h = cv.clientHeight; k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(26e5 / Math.max(1, w * h)));
      const W = Math.round(w * k), H = Math.round(h * k);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      haut = section.offsetTop; bas = haut + section.offsetHeight;
      bStage = haut + cadre.offsetTop + cadre.offsetHeight;             // bas de l'écran une fois relâché
      depart = bStage - 0.97 * v;                                       // le scroll où il commence à repartir
      E = suite[0].offsetTop;
    },
    lacher() { stage.style.transform = tete.style.transform = ''; suite.forEach((e) => (e.style.transform = '')); },
    maj(y, v, t, dt) {
      if (reduit) y = Math.min(y, bas - 1);
      const y1 = debut(v), p = reduit ? 0 : (y - y1) / (R.ouverture * v), W = R.douceurMur * v;
      // la section suivante attend, en place, derrière le mur, et remonte un peu pendant qu'il se lève
      const tx = !reduit && y > y1 - 0.2 * v ? relachement(y, E, W) : 0, monte = p > 0 && p < 1 ? 0.2 * v * (1 - p) ** 2 : 0;
      suite.forEach((e, i) => pose(e, 'transform', i === 0 ? tr3(tx + monte) : (y > E - W ? tr3(tx) : '')));
      if (!reduit) voile(0.75 * doux((y - haut + v) / (0.8 * v)) * (y < haut ? 1 : 0));
      const actif = y > haut - hs - v && y < bas && p < 1;
      if (!reduit) document.body.classList.toggle('cinema', y > haut + 0.72 * R.arrivee * v && y < depart + 0.16 * v);
      cv.style.visibility = actif ? '' : 'hidden';
      if (!actif) return;
      // l'écran part de loin, sous le titre ; il monte, grandit et s'allume jusqu'à remplir la page
      const q = reduit ? 1 : borne((y - haut) / (R.arrivee * v)), a = q * q * (3 - 2 * q), b = reduit ? 0 : doux((y - depart - 0.1 * v) / (0.75 * v));
      const ech = (0.46 + 0.54 * a) * (1 - 0.07 * b), dy = 0.56 * v * (1 - a) ** 1.25;
      stage.style.transform = a >= 1 && b <= 0 ? '' : `translate3d(0, ${dy.toFixed(1)}px, 0) perspective(1500px) rotateX(${(14 * (1 - a) - 5 * b).toFixed(3)}deg) scale(${ech.toFixed(4)})`;
      const on = borne((q - 0.3) / 0.5);
      if (!reduit) {
        if (tube) { tube.on = on; if (on > 0 !== allume) { allume = on > 0; if (allume) tube.jump(0); } }    // à l'allumage, on repart du premier projet
        pose(hud, 'opacity', borne((q - 0.74) / 0.22).toFixed(3));
        const f = doux((q - 0.22) / 0.4);                                 // le titre s'efface derrière lui
        pose(tete, 'opacity', (1 - f).toFixed(3)); pose(tete, 'visibility', f >= 1 ? 'hidden' : '');
        pose(tete, 'transform', q > 0 ? `translate3d(0, ${(-0.1 * v * a).toFixed(1)}px, 0) scale(${(1 - 0.06 * a).toFixed(4)})` : '');
      }
      const am = ambiance?.();
      if (am) { suivi(lum.t, couleur(am.top), dt); suivi(lum.b, couleur(am.bot), dt); }
      const cy = Math.max(0, haut - hs - y), e = stage.getBoundingClientRect();
      m.debut(cv.width, cv.height);
      gl.uniform2f(u.uTaille, w, cv.height / k); gl.uniform1f(u.uK, k); gl.uniform1f(u.uT, t % 600); gl.uniform1f(u.uHs, hs);
      gl.uniform1f(u.uDef, Math.max(0, y - (haut - hs)));
      gl.uniform1f(u.uAllume, reduit ? 1 : doux((y - haut + 0.75 * v) / (1.3 * v)));
      gl.uniform1f(u.uTube, p > 0 ? p : -1);
      gl.uniform4f(u.uEcran, e.left + e.width / 2, e.top + e.height / 2 - cy, e.width * 0.488, e.height * 0.485);
      gl.uniform1f(u.uCoin, 60); const f = 0.4 + 0.6 * on;
      gl.uniform3fv(u.uHaut, lum.t.map((x) => x * f)); gl.uniform3fv(u.uBas, lum.b.map((x) => x * f));
      m.fin(c2, cv.width, cv.height);
    },
    bascule: (v) => debut(v) + 0.93 * R.ouverture * v,   // l'en-tête passe au clair quand le haut est découvert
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

/* ------------------------------------------------------------------ Compétences → Passions : la carte */
export function creerCarte({ avant, apres }) {
  apres.classList.add('en-carte');
  const voile = voiler(avant);
  let B = 0;
  return {
    mesurer() { B = apres.offsetTop; },
    lacher() { avant.style.translate = ''; },
    maj(y, v) {
      const b = B - y, ici = b > 0 && b < v;
      pose(avant, 'translate', ici ? `0 ${(0.45 * (v - b)).toFixed(1)}px` : '');    // la section qui part ralentit
      voile(ici ? 0.4 * (1 - b / v) : 0);
      apres.style.setProperty('--coin', borne(b / (0.25 * v)).toFixed(3));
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
      pose(suivante, 'transform', y > E - W ? tr3(tx) : '');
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
