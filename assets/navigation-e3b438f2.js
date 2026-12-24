// La navigation : la barre de gauche, et le passage d'une section à l'autre quand on clique.
//   la barre      des icônes, rien d'autre. Au survol (ou au clavier), le nom de celle qu'on vise sort à côté, et glisse de
//                 l'une à l'autre. Une case claire marque là où on est.
//   le passage    un écran noir balaie la page, avec le nom de la section demandée, écrit comme les grands titres.
//                 La page se place pendant qu'il couvre tout, et il ne se rouvre que lorsqu'elle est prête : rien ne saute.
//                 Il va dans le sens du trajet : vers le haut quand on descend dans la page, vers le bas quand on remonte.
// Il est dessiné à part, dans un worker (assets/passage-*.js) : fond, effets et nom ensemble, sans dépendre du travail de la page.
// Sans worker ni WebGL, un simple fondu au noir avec le nom.

export const REGLAGES = {
  fermer: 680, ouvrir: 820,              // durée des deux balayages, en ms
  pause: 260, attenteMax: 900,           // temps plein écran au minimum ; et au maximum, si la section est longue à se préparer
};

/* ------------------------------------------------------------------ la barre */
export function creerRail({ rail }) {
  const liste = rail.querySelector('.rail__liste'), liens = [...liste.querySelectorAll('.rail__i')], menu = rail.querySelector('.rail__menu');
  const ici = menu.querySelector('.rail__ici'), faire = (c) => { const e = document.createElement('span'); e.className = c; e.setAttribute('aria-hidden', 'true'); return e; };
  const cle = faire('rail__cle'), nom = faire('rail__nom'); liste.prepend(cle); rail.append(nom);

  let actif = null, vise = null, attente = 0;
  const poser = () => { if (actif) { cle.style.transform = `translateY(${actif.offsetTop}px)`; cle.style.height = `${actif.offsetHeight}px`; } };

  // le nom : il apparaît sur place, puis glisse tant qu'on reste sur la barre
  const montrer = (a) => {
    clearTimeout(attente);
    if (a === vise) return;
    const y = a.offsetTop + liste.offsetTop + a.offsetHeight / 2, neuf = !vise;
    vise = a; nom.textContent = a.textContent.trim();
    if (neuf) nom.style.transition = 'none';
    nom.style.setProperty('--y', `${y}px`);
    if (neuf) { nom.offsetWidth; nom.style.transition = ''; }
    nom.classList.add('on');
  };
  const cacher = (ms = 0) => { clearTimeout(attente); attente = setTimeout(() => { vise = null; nom.classList.remove('on'); }, ms); };
  for (const a of liens) {
    a.addEventListener('pointerenter', () => montrer(a));
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) montrer(a); });
    a.addEventListener('blur', () => cacher());
  }
  liste.addEventListener('pointerleave', (e) => cacher(e.pointerType === 'mouse' ? 60 : 1200));   // au doigt, le nom reste un instant

  const ouvrir = (o) => { rail.classList.toggle('is-ouvert', o); menu.setAttribute('aria-expanded', o); };
  menu.addEventListener('click', () => ouvrir(!rail.classList.contains('is-ouvert')));
  document.addEventListener('pointerdown', (e) => { if (!rail.contains(e.target)) ouvrir(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && rail.classList.contains('is-ouvert')) { ouvrir(false); menu.focus(); } });
  liens.forEach((a) => a.addEventListener('click', () => ouvrir(false)));
  new ResizeObserver(poser).observe(liste);

  return {
    aller(id) {
      const a = liens.find((l) => l.hash === '#' + id);
      if (!a || a === actif) return;
      actif?.removeAttribute('aria-current');
      actif = a; a.setAttribute('aria-current', 'true');
      ici.textContent = a.textContent.trim();
      poser(); cle.classList.add('on');
    },
    nom: (id) => liens.find((l) => l.hash === '#' + id)?.textContent.trim() || '',
  };
}

/* ------------------------------------------------------------------ l'écran */
// Les noms sont dessinés d'avance, une fois pour toutes, et confiés au worker : au clic, tout est déjà prêt.
function dessinerNom(texte, L, k) {
  const c = document.createElement('canvas').getContext('2d'), etroit = L <= 760, T = Math.min(L * (etroit ? 0.088 : 0.076), 168);
  const regler = () => { c.font = `900 ${T * k}px "Archivo Titre", "Archivo Variable", sans-serif`; if ('letterSpacing' in c) c.letterSpacing = `${-0.035 * T * k}px`; c.textBaseline = 'alphabetic'; };
  regler();
  const mots = texte.toUpperCase(), lignes = c.measureText(mots + '.').width > L * k * 0.9 ? mots.split(' ') : [mots], pas = T * k * 0.95;
  const largeurs = lignes.map((l, i) => c.measureText(l + (i === lignes.length - 1 ? '.' : '')).width), W = Math.ceil(Math.max(...largeurs) + T * k * 0.3), H = Math.ceil(pas * lignes.length + T * k * 0.4);
  c.canvas.width = W; c.canvas.height = H; regler();
  lignes.forEach((l, i) => {
    const x = (W - largeurs[i]) / 2, y = H / 2 + (i - (lignes.length - 1) / 2) * pas + T * k * 0.345;
    c.fillStyle = '#f4f6f8'; c.fillText(l, x, y);
    if (i === lignes.length - 1) { const p = c.measureText(l).width; c.fillStyle = '#ff4a36'; c.fillText('.', x + p, y); }
  });
  return { c: c.canvas, w: W / k, h: H / k };
}

function creerEcran({ noms }) {
  const el = document.createElement('div'), cv = document.createElement('canvas'), mot = document.createElement('b');
  el.className = 'passage'; el.setAttribute('aria-hidden', 'true'); mot.className = 'passage__nom'; el.append(cv, mot); document.body.append(el);
  let w = null, pret = false, attendu = null;
  const lacher = () => { w?.terminate(); w = null; pret = false; el.classList.remove('is-worker'); const a = attendu; attendu = null; a?.ok(); };
  const envoyer = (message, reponse) => new Promise((ok) => {
    const secours = setTimeout(lacher, 4000);                      // un worker muet ne bloque jamais la page
    attendu = { reponse, ok: () => { clearTimeout(secours); ok(); } }; w.postMessage(message);
  });
  const mesurer = async () => {
    if (!w) return;
    const L = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(24e5 / (L * H)));
    const images = await Promise.all(noms.map(async (n) => { const d = dessinerNom(n, L, k); return { w: d.w, h: d.h, b: await createImageBitmap(d.c) }; }));
    w?.postMessage({ w: L, h: H, k, noms: images }, images.map((i) => i.b));
  };
  const lancer = async () => {
    if (!cv.transferControlToOffscreen || !window.createImageBitmap) return;
    try {
      await document.fonts.load('900 100px "Archivo Titre"', 'ÉA.').catch(() => {});
      w = new Worker(new URL('./passage-a964d64f.js', import.meta.url));
      w.onerror = lacher;
      w.onmessage = ({ data }) => { if (data === 'pret') { pret = true; el.classList.add('is-worker'); } else if (data === 'echec') lacher(); else if (attendu?.reponse === data) { const a = attendu; attendu = null; a.ok(); } };
      const off = cv.transferControlToOffscreen();
      w.postMessage({ canvas: off, image: new URL('../tex/contact.webp', import.meta.url).href }, [off]);
      await mesurer();
      let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(mesurer, 200); });
    } catch { lacher(); }
  };
  const fondre = (a, b, duration) => el.animate([{ opacity: a }, { opacity: b }], { duration, fill: 'both', easing: 'ease' }).finished;
  let parWorker = false;
  return {
    lancer,
    async fermer(i, sens, reduit) {
      parWorker = pret && !reduit; mot.textContent = noms[i]; el.classList.add('on');
      if (parWorker) await envoyer({ fermer: { i, sens, ms: REGLAGES.fermer } }, 'couvert'); else await fondre(0, 1, reduit ? 160 : 280);
    },
    async ouvrir(reduit) {
      if (parWorker && w) await envoyer({ ouvrir: { ms: REGLAGES.ouvrir } }, 'fini'); else await fondre(1, 0, reduit ? 160 : 420);
    },
    ranger() { el.classList.remove('on'); for (const a of el.getAnimations()) a.cancel(); },
  };
}

/* ------------------------------------------------------------------ le passage */
export function creerSaut({ gsap, ScrollTrigger, lenis, rail, cible, reduit = false }) {
  const R = REGLAGES, sections = [...document.querySelectorAll('main > section')];
  const ecran = creerEcran({ noms: sections.map((s) => rail.nom(s.id)) });
  // une fois le site ouvert, l'écran se prépare en silence
  const guet = setInterval(() => { if (!document.body.classList.contains('is-loading') && !document.querySelector('.boot:not(.is-ouvert)')) { clearInterval(guet); setTimeout(ecran.lancer, 600); } }, 300);
  let occupe = false, suivante = null;

  // où est-on ? la section qui occupe le milieu de l'écran
  const courante = () => { const m = innerHeight * 0.5; return sections.findLast((s) => s.getBoundingClientRect().top <= m) || sections[0]; };
  const focaliser = (s) => { if (!s.hasAttribute('tabindex')) s.setAttribute('tabindex', '-1'); s.focus({ preventScroll: true }); };
  const image = () => new Promise((ok) => requestAnimationFrame(ok));
  const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // la page est prête quand trois images de suite sortent sans traîner
  const prete = async () => {
    const debut = performance.now(); let avant = await image(), bonnes = 0;
    while (bonnes < 3 && performance.now() - debut < R.attenteMax) { const t = await image(); bonnes = t - avant < 40 ? bonnes + 1 : 0; avant = t; }
  };
  async function aller(s, clavier) {
    const d = courante();
    // déjà dans la section : on remonte simplement à son début
    if (d === s) { lenis.scrollTo(cible(s), { duration: 0.9, easing: (x) => 1 - (1 - x) ** 4, force: true }); if (clavier) focaliser(s); return; }
    occupe = true;
    const sens = sections.indexOf(s) > sections.indexOf(d) ? 1 : -1;
    lenis.stop();
    try {
      await ecran.fermer(sections.indexOf(s), sens, reduit);
      // tout est couvert : on se place, on met tout à jour, et on laisse la section se réveiller
      lenis.scrollTo(cible(s), { immediate: true, force: true }); ScrollTrigger.update(); rail.aller(s.id); gsap.ticker.tick();
      await Promise.all([prete(), attendre(reduit ? 0 : R.pause)]);
      lenis.start();
      await ecran.ouvrir(reduit);
    } finally {
      lenis.start(); ecran.ranger();
      occupe = false; if (clavier) focaliser(s);
    }
    if (suivante) { const n = suivante; suivante = null; aller(n, false); }
  }
  // un clic pendant un passage n'est pas perdu : il part juste après
  return (s, e) => { if (occupe) suivante = s; else aller(s, !!e && e.detail === 0); };
}
