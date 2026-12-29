// Compétences : un index de six lignes, toutes fermées au départ. Un clic ouvre une ligne et referme l'autre ; un clic sur son titre ou sa croix la referme.
//   Tout fermé, les lignes sont plus hautes et se partagent la place : la scène garde toujours la même hauteur.
//   Chaque ligne a une ouverture w, de 0 à 1. Tout le reste en découle : hauteurs, titre, logos, fente.
//   La somme des w reste à 1 : la liste garde toujours la même hauteur, la page ne bouge pas.
//   Derrière la fente, chaque domaine a sa matière. Elle ne se déplace jamais : la ligne qui s'ouvre en montre seulement plus.
//   Au survol, deux post-effets :
//     fond : net autour du pointeur, il s'étire plus loin en traînées décomposées par un prisme. Il vaut pour la ligne
//       fermée comme pour la ligne ouverte : rien ne change au clic, l'effet suit seulement la présence du pointeur ;
//     eff : le titre et les logos découpent la lumière du pointeur. Réservé à la ligne fermée, il s'éteint pendant l'ouverture.

import { borne, doux, hautDansPage, melanger as mel } from '../coeur/outils.js';
import { reglerQualite } from '../coeur/qualite.js';
import { peinture } from './peinture.js';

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


export function creerCompetences({ section, lenis, images, hauteur = () => innerHeight, reduit = false }) {
  const cx = section.querySelector('[data-cx]'), scene = cx.querySelector('.cx__scene'), liste = cx.querySelector('.cx__liste');
  const cv = cx.querySelector('.cx__marbre'), R = REGLAGES;
  const lignes = [...cx.querySelectorAll('.cx__ligne')].map((el) => ({
    el, n: el.querySelector('.cx__n'), nom: el.querySelector('.cx__nom'), plus: el.querySelector('.cx__plus'),
    tech: [...el.querySelectorAll('.cx__sk > li')].map((li) => { const im = li.querySelector('img'); return { li, im, g: parseFloat(im?.style.getPropertyValue('--g')) || 1 }; }),
  }));
  const N = lignes.length, fin = document.createElement('i');
  fin.className = 'cx__fin'; liste.append(fin);
  const w = new Float32Array(N), w0 = new Float32Array(N), Y = new Float32Array(N + 1), fentes = new Float32Array(N * 4);
  let actif = -2, survol = -1, G = null, haut = 0, entree = 0, sale = true, image = 0, av = 1, eff0 = 0;      // avancement de l'ouverture en cours ; effet au moment du clic
  const noir = new Float32Array(N), eff = new Float32Array(N), fond = new Float32Array(N), mats = new Float32Array(N), voiles = new Float32Array(N);   // bande visible ; rayons ; effet du fond
  const souris = { x: 0, y: 0, tx: 0, cy: 0, vu: false }, lampe = { vitesse: 0 };
  const qualite = reglerQualite('competences', { poids: 1.6, change: () => { if (G && m) { dimensionner(); sale = true; } } });
  let vide = false;                                        // le canvas est déjà transparent : rien à redessiner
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
      if (i !== actif || e.target.closest('.cx__nom, .cx__plus')) choisir(i);
    });
  });

  // la plus large des technos, pour une police de 1 px : de quoi savoir d'avance combien il en tient par rangée
  const large = Math.max(...lignes.flatMap((l) => l.tech.map(({ li }) => { li.style.fontSize = '100px'; return li.offsetWidth / 100; }))), nMax = Math.max(...lignes.map((l) => l.tech.length));
  const margeDe = (L, mob) => (mob ? 0 : borne(L * 0.055, 48, 84)), padDe = (o, mob) => (mob ? [22, 24] : [Math.max(26, o * 0.1), Math.max(32, o * 0.115)]);
  const emTitre = Math.max(...lignes.map((l) => { l.nom.style.fontSize = '100px'; return l.nom.offsetWidth / 100; }));
  const titreDe = (o, L, mob) => Math.min(mob ? 46 : o * 0.24, (mob ? L - 40 : 0.86 * (L - margeDe(L, mob))) / emTitre, 128);
  const ecartRangs = (o, mob) => (mob ? 16 : borne(o * 0.05, 12, 22));
  // les technos d'une ligne ouverte, à la taille t : combien de rangées, et la hauteur qu'il faut pour que rien ne se touche
  function besoin(o, t, L, mob) {
    const cols = borne(Math.floor((L - margeDe(L, mob)) / ((large * t) / 2.3 + 10)), 2, 5), rangs = Math.ceil(nMax / cols), [haut, bas] = padDe(o, mob);
    return { rangs, h: haut + titreDe(o, L, mob) + (mob ? 30 : Math.max(24, o * 0.09)) + rangs * t + (rangs - 1) * ecartRangs(o, mob) + bas };
  }
  // la place occupée ne dépend que de la fenêtre : elle est fixée avant que la page calcule ses positions
  function gabarit() {
    const v = hauteur() || innerHeight, W = scene.clientWidth, L = liste.clientWidth, mob = innerWidth <= 760, zone = Math.max(mob ? 520 : 440, v - (mob ? 156 : 104));
    const f = mob ? borne(zone * 0.078, 46, 60) : borne(zone * 0.098, 44, 100), y0 = mob ? 40 : 56;
    let o = Math.min(zone - f * (N - 1), mob ? 330 : 440), t = mob ? 38 : borne(o * 0.145, 46, 74);
    if (!mob) {
      // une ligne ouverte ne dépasse jamais un peu plus de la moitié de l'écran : dans une petite fenêtre, ce sont les logos qui rapetissent
      const max = Math.max(o, Math.min(440, v * 0.56)), t0 = t;
      while (t > 40 && besoin(max, t, L, mob).rangs > 2) t -= 1;
      if (besoin(max, t, L, mob).rangs > 2) t = t0;
      while (t > 32 && besoin(max, t, L, mob).h > max) t -= 1;
      o = Math.max(o, Math.min(max, besoin(max, t, L, mob).h));
    }
    while (o < besoin(o, t, L, mob).h) o += 4;
    scene.style.height = `${Math.round(y0 + f * (N - 1) + o + 24)}px`;
    return { v, W, mob, f, o, y0, t0: t };
  }
  gabarit();

  function dimensionner() {
    const { W, H } = G, k = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(18e5 / Math.max(1, W * H))) * qualite.echelle;
    cv.width = Math.round(W * k); cv.height = Math.round(H * k); G.k = k; vide = false;
    m.gl.viewport(0, 0, cv.width, cv.height);
  }
  function mesurer() {
    haut = hautDansPage(cx); vue = innerHeight; place = liste.clientWidth;
    const { W, mob, f, o, y0, t0 } = gabarit(), H = scene.offsetHeight;
    const L = liste.clientWidth, marge = margeDe(L, mob), pp = mob ? 26 : 54;      // pp : la place du +
    // tailles naturelles
    lignes.forEach((l) => { l.nom.style.fontSize = '100px'; });
    const em = lignes.map((l) => l.nom.offsetWidth / 100);
    let t, ts;                                                                         // touche, et taille du nom de la techno
    const tailler = (x) => {
      t = x; ts = t / 2.3;
      lignes.forEach((l) => l.tech.forEach(({ li }) => { li.style.fontSize = `${ts}px`; }));
      lignes.forEach((l) => l.tech.forEach((k) => {
        k.L = k.li.offsetWidth; k.H = k.li.offsetHeight;
        const e = k.li.querySelector('.cx__txt');
        k.N = e.offsetLeft + e.firstElementChild.offsetWidth;
      }));
    };
    tailler(t0);
    // et dans tous les cas, deux de front sans se toucher
    for (let k = 0; k < 14 && Math.max(...lignes.flatMap((l) => l.tech.map((q) => q.L))) + 12 > (L - marge) / 2; k++) tailler(t * 0.97);
    const tf0 = mob ? Math.min(24, f * 0.46) : Math.min(34, f * 0.42); let tf = tf0, s0 = tf / t; const ecart = mob ? 5 : 20;
    const largeur = (l, noms) => l.tech.reduce((a, k) => a + (noms ? k.N * s0 : tf), 0) + ecart * (l.tech.length - 1);
    let fs0 = f * 0.47, noms = !mob;
    const tient = (taille) => lignes.every((l, i) => marge + em[i] * taille + 36 + largeur(l, true) + pp <= L);
    // titres un peu plus petits, puis logos un peu plus petits : les noms ne disparaissent qu'en dernier
    if (noms && !tient(fs0)) {
      fs0 = f * 0.38;
      while (!tient(fs0) && tf > Math.max(26, tf0 * 0.76)) { tf -= 1; s0 = tf / t; }
      noms = tient(fs0); if (!noms) { fs0 = f * 0.47; tf = tf0; s0 = tf / t; }
    }
    if (!noms) {
      const place0 = () => Math.min(...lignes.map((l, i) => (L - marge - 12 - pp - largeur(l, false)) / em[i]));
      // écran moyen : les logos cèdent aussi de la place, sinon les titres deviennent minuscules à côté d'eux
      while (!mob && place0() < f * 0.36 && tf > 22) { tf -= 1; s0 = tf / t; }
      fs0 = Math.min(fs0, place0());
    }
    const fs1 = titreDe(o, L, mob);
    const pasY = t + ecartRangs(o, mob), dispo = L - marge;
    const [padH, padB] = padDe(o, mob);
    lignes.forEach((l) => {
      l.nom.style.fontSize = `${fs1}px`;
      // une seule rangée tant qu'elle tient, sur la même grille de cinq colonnes
      const col = Math.max(...l.tech.map((k) => k.L)) + 10, tient5 = borne(Math.floor(dispo / col), 2, 5), rangs = Math.ceil(l.tech.length / tient5);
      // plusieurs rangées : aussi pleines l'une que l'autre, jamais un logo tout seul en dessous
      const cols = rangs > 1 ? Math.ceil(l.tech.length / rangs) : tient5, pasX = dispo / cols;
      let x = L - pp - largeur(l, noms);
      l.tech.forEach((k, j) => {
        k.x0 = x; k.y0 = (f - k.H * s0) / 2; x += (noms ? k.N * s0 : tf) + ecart;
        k.x1 = marge + (j % cols) * pasX; k.y1 = o - padB - t - (rangs - 1 - Math.floor(j / cols)) * pasY + (t - k.H) / 2;
      });
    });
    // tout fermé : la même hauteur en six parts égales, et des titres et logos agrandis d'autant que la largeur le permet
    const F = (f * (N - 1) + o) / N, plein = Math.max(...lignes.map((l, i) => em[i] * fs0 + largeur(l, noms))), grand = borne((L - marge - pp - (mob ? 14 : 48)) / plein, 1, mob ? 1.25 : noms ? 1.42 : Math.max(1, (f * 0.47) / fs0));      // sans les noms, il reste beaucoup de place : les titres ne grossissent pas d'un coup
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
    // tout est placé tout de suite : sans cela, les titres restaient à leur taille naturelle, énormes, jusqu'à l'arrivée sur la section
    poser(entree); sale = true;
  }

  // la fenêtre change de taille : la section suit dans la même image, sans attendre la mesure de toute la page
  let vue = 0, place = 0, dernier = 0;
  new ResizeObserver(() => {
    if (!G || (liste.clientWidth === place && (innerHeight === vue || matchMedia('(hover: none)').matches))) return;
    mesurer(); piece.maj(scrollY, innerHeight, dernier, 0);
  }).observe(liste);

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
      const n = l.tech.length;
      l.tech.forEach((k, j) => {
        const b = doux(w[i] * 1.45 - (j / Math.max(1, n - 1)) * 0.45), sc = mel(G.s0 * g, 1, b);
        const kx = mel(G.droite - (G.droite - k.x0) * g, k.x1, b ** 2), ky = mel((fr - k.H * G.s0 * g) / 2, h - G.o + k.y1, 1 - (1 - b) ** 1.8);      // ils descendent d'abord, puis vont à leur place : jamais sur le titre
        k.t = [kx, y + ky, sc];
        k.li.style.transform = `translate(${kx.toFixed(2)}px, ${ky.toFixed(2)}px) scale(${sc.toFixed(4)})`;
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
        if (k.im?.complete && k.im.naturalWidth) { m2.globalAlpha = e; const c0 = t * 0.565 * k.g, r = Math.min(c0 / k.im.naturalWidth, c0 / k.im.naturalHeight), a0 = k.im.naturalWidth * r, b0 = k.im.naturalHeight * r; m2.drawImage(k.im, (t - a0) / 2, (t - b0) / 2, a0, b0); }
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
  const piece = {
    choisir, etat: () => ({ niveau: qualite.niveau, actif, survol, w: [...w], G, haut }),
    mesurer,
    lacher() { gabarit(); },
    maj(y, v, t, dt) {
      if (!G) return;
      dernier = t;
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
      // tout est fermé et rien n'est survolé : la peinture est invisible, on ne la calcule plus
      const visible = voiles.some((x) => x >= 0.002);
      if (visible) qualite.active();
      if (visible ? sale || !calme || (!reduit && ++image % (2 * qualite.cadence) === 0) : !vide) { dessiner(reduit ? 0 : t + 20); vide = !visible; }
      sale = false;
    },
  };
  return piece;
}
