// Passages entre les sections, pilotés par le scroll.
//   entre clair et sombre : la partie suivante monte dans la précédente, annoncée par une trame de points
//     Présentation → Parcours, Projets → Petits projets, Compétences → Passions
//   Parcours → Projets             un dossier noir à onglet glisse par-dessus ; les lettres du titre montent une à une
//   Petits projets → Compétences   le même dossier, en clair
//   Passions → Contact             simple scroll
// Unités : tout est exprimé en « v » = hauteur de l'écran.

export const REGLAGES = {
  // Présentation (à partir de la fin de la plongée)
  texteDebut: -0.45, texteFin: 0.75,     // le texte s'écrit entre ces deux points
  pilesDebut: 0.55, pilesFin: 1.15,      // puis les trois colonnes
  sortieDebut: 0.14, sortieFin: 0.6,     // il s'efface quand la section est montée d'autant
  douceur: 0.4,                          // demi-longueur du démarrage progressif de la page
  // Titre des projets : hauteur du haut du bandeau dans l'écran (1 = en bas, 0 = en haut) au début et à la fin
  titreDebut: 0.94, titreFin: 0.44, titreVague: 0.9,       // vague : décalage entre la première et la dernière lettre
  // Rétroéclairage du bandeau vidéo
  lueurForce: 1.3, lueurCouleur: 1.75, lueurTemps: 0.16,   // puissance, saturation, temps de réaction en secondes
};

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const pose = (el, prop, val) => { if (prop[0] === '-') el.style.setProperty(prop, val); else if (el.style[prop] !== val) el.style[prop] = val; };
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

/* ------------------------------------------------------------------ le titre des projets */
// Au scroll, ses lettres montent à leur place l'une après l'autre, derrière une ligne invisible.
export function creerTitre({ bandeau, titre, reduit = false }) {
  if (reduit) return null;
  titre.setAttribute('aria-label', titre.textContent.replace(/\s+/g, ' ').trim());
  const lettres = [], decouper = (n) => {
    for (const e of [...n.childNodes]) {
      if (e.nodeType === 1) { decouper(e); continue; }
      const f = document.createDocumentFragment();
      for (const c of e.textContent) {
        if (!c.trim()) { f.append(c); continue; }
        const s = document.createElement('span'); s.className = 'lettre'; s.setAttribute('aria-hidden', 'true'); const l = document.createElement('i'); l.textContent = c; s.append(l); f.append(s); lettres.push(l);
      }
      e.replaceWith(f);
    }
  };
  decouper(titre); titre.classList.add('titre--lettres');
  const N = lettres.length, etat = new Array(N).fill(-1); let haut = 0;
  return {
    mesurer() { haut = 0; for (let e = bandeau; e && e !== document.body; e = e.offsetParent) haut += e.offsetTop; },
    lacher() {},
    maj(y, v) {
      // du moment où le titre entre par le bas, jusqu'au milieu de l'écran
      const R = REGLAGES, p = borne((R.titreDebut - (haut - y) / v) / (R.titreDebut - R.titreFin));
      for (let i = 0; i < N; i++) {
        const x = 1 - borne(p * (1 + R.titreVague) - (i / (N - 1)) * R.titreVague), q = Math.round(x * x * x * 2000) / 2000;
        if (q === etat[i]) continue;
        etat[i] = q;
        lettres[i].style.transform = q ? `translate3d(0, ${(q * 112).toFixed(2)}%, 0)` : 'none';
      }
    },
  };
}

/* ------------------------------------------------------------------ le rétroéclairage du bandeau */
// Comme derrière une télé : on lit les couleurs de la vidéo, colonne par colonne, et on les projette sur le fond noir,
// au-dessus et en dessous. Tout est calculé sur de toutes petites images, le navigateur les agrandit en douceur.
export function creerLumiere({ bandeau, source, reduit = false }) {
  const R = REGLAGES, N = 24, LV = 14, W = 64, H = 32;              // colonnes et lignes lues, taille des images de lumière
  const petit = document.createElement('canvas'); petit.width = N; petit.height = LV;
  const lu = petit.getContext('2d', { willReadFrequently: true });
  const faire = (nom) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = `lueur lueur--${nom}`; cv.setAttribute('aria-hidden', 'true');
    bandeau.before(cv);
    const c2 = cv.getContext('2d');
    return { c2, image: c2.createImageData(W, H), vise: new Float32Array(N * 3), ici: new Float32Array(N * 3), bas: nom === 'bas' };
  };
  const cotes = [faire('haut'), faire('bas')];
  // plus on s'éloigne du bandeau, plus la lumière s'étale et faiblit
  const etale = new Float32Array(H * W * N), force = new Float32Array(H);
  for (let y = 0; y < H; y++) {
    const d = (y + 0.5) / H, s = 0.045 + 0.17 * d;
    force[y] = Math.exp(-2.7 * d) * (1 - d) ** 1.3;
    for (let x = 0; x < W; x++) {
      let somme = 0; const o = (y * W + x) * N;
      for (let i = 0; i < N; i++) somme += etale[o + i] = Math.exp(-(((x + 0.5) / W - (i + 0.5) / N) ** 2) / (2 * s * s));
      for (let i = 0; i < N; i++) etale[o + i] /= somme;
    }
  }
  let haut = 0, B = 1, L = 1, attente = 0, instant = -1, pret = false, coupe = false;
  const lire = (v) => {
    // le même recadrage que le bandeau
    const a = L / B, b = v.videoWidth / v.videoHeight, sw = a > b ? v.videoWidth : v.videoHeight * a, sh = a > b ? v.videoWidth / a : v.videoHeight;
    lu.imageSmoothingQuality = 'medium';
    lu.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, N, LV);
    const p = lu.getImageData(0, 0, N, LV).data;
    for (const c of cotes) for (let i = 0; i < N; i++) {
      let r = 0, g = 0, bl = 0, n = 0;
      for (let j = 0; j < LV; j++) {                              // le bord de l'image, presque rien du centre ; les pixels colorés comptent plus que les gris
        const k = ((c.bas ? LV - 1 - j : j) * N + i) * 4, poids = Math.exp(-0.75 * j), fort = Math.max(p[k], p[k + 1], p[k + 2]);
        const l = 0.03 + 0.12 * fort / 255 + 2.2 * (fort - Math.min(p[k], p[k + 1], p[k + 2])) / 255;
        r += p[k] * poids * l; g += p[k + 1] * poids * l; bl += p[k + 2] * poids * l; n += poids * l;
      }
      r /= n * 255; g /= n * 255; bl /= n * 255;
      const gris = 0.3 * r + 0.59 * g + 0.11 * bl, sat = R.lueurCouleur;
      r = Math.max(0, gris + (r - gris) * sat); g = Math.max(0, gris + (g - gris) * sat); bl = Math.max(0, gris + (bl - gris) * sat);
      // les couleurs éclairent franchement, le blanc et le gris restent discrets
      const m = Math.max(r, g, bl, 0.001), vif = (m - Math.min(r, g, bl)) / m, f = (R.lueurForce * (vif * m / (m + 0.22) + (1 - vif) * 0.34 * m)) / m;
      c.vise[i * 3] = r * f; c.vise[i * 3 + 1] = g * f; c.vise[i * 3 + 2] = bl * f;
    }
    pret = true;
  };
  const peindre = (c) => {
    const px = c.image.data, q = c.ici;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * N; let r = 0, g = 0, b = 0;
      for (let i = 0; i < N; i++) { const e = etale[o + i]; r += q[i * 3] * e; g += q[i * 3 + 1] * e; b += q[i * 3 + 2] * e; }
      const m = Math.max(r, g, b, 0.0001), k = ((c.bas ? y : H - 1 - y) * W + x) * 4;
      px[k] = (r / m) * 255; px[k + 1] = (g / m) * 255; px[k + 2] = (b / m) * 255; px[k + 3] = Math.min(1, m * force[y]) * 255;
    }
    c.c2.putImageData(c.image, 0, 0);
  };
  return {
    mesurer() { haut = 0; for (let e = bandeau; e && e !== document.body; e = e.offsetParent) haut += e.offsetTop; B = bandeau.offsetHeight || 1; L = bandeau.offsetWidth || 1; },
    lacher() {},
    maj(y, v, t, dt) {
      if (coupe || y < haut - 1.6 * v || y > haut + B + 0.5 * v) return;
      attente += dt;
      const s = source();
      if (attente > 0.06 && s && s.currentTime !== instant) {
        try { lire(s); } catch { coupe = true; return; }
        attente = 0; instant = s.currentTime;
      }
      if (!pret) return;
      const pas = 1 - Math.exp(-dt / (reduit ? 1.6 : R.lueurTemps));
      for (const c of cotes) {
        let bouge = 0;
        for (let i = 0; i < N * 3; i++) { const e = c.vise[i] - c.ici[i]; c.ici[i] += e * pas; bouge = Math.max(bouge, Math.abs(e)); }
        if (bouge > 0.002) peindre(c);
      }
    },
  };
}

/* ------------------------------------------------------------------ le dossier à onglet : Parcours → Projets (noir), Petits projets → Compétences (clair) */
export function creerOnglet({ avant, apres, noir = false }) {
  const el = document.createElement('div'), voile = voiler(avant), idx = apres.querySelector('.idx'), nom = apres.querySelector('.eyebrow');
  el.className = noir ? 'onglet onglet--noir' : 'onglet'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div><svg viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M0 0H100V60H0Z"/><path class="arete" d="M0 0H100"/></svg><svg viewBox="0 0 90 60" preserveAspectRatio="none"><path d="M0 0C44 0 36 60 90 60H0Z"/><path class="arete" d="M0 0C44 0 36 60 90 60"/></svg><p class="mono"><b>${idx.textContent}</b>${nom.textContent}</p></div>`;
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
