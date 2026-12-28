// La visionneuse : une image de la fiche s'envole de sa place, s'affiche en grand, et y retourne à la fermeture.
// Tout le mouvement (vol, zoom, glissé, image suivante) passe par un seul ressort, qui garde sa vitesse : on peut l'interrompre
// à n'importe quel moment sans saut.
// Pour rentrer, l'image quitte l'écran et se pose dans la page (« retour ») : elle défile alors avec elle, sans jamais courir après sa place.
import { $, $$ } from '../coeur/outils.js';
import { gsap, reduit } from '../coeur/page.js';

const ZOOM = 2.5; // agrandissement maximal
const RATIO = 1.6; // toutes les images sont en 1600 × 1000
const DEPART = 34; // plus il est grand, plus le départ est franc
const ARRIVEE = 9; // plus il est petit, plus l'arrivée est douce
const ECART = 1.05; // d'une image à la suivante, en largeurs d'image
const HAUT = 14; // l'image est un peu au-dessus du milieu : la légende est dessous
const borner = (v, a, b) => Math.min(b, Math.max(a, v));
const fleche = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export function creerLoupe(racine) {
  const el = document.createElement('div');
  el.className = 'loupe';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Image agrandie');
  el.setAttribute('data-lenis-prevent', '');
  el.innerHTML = `<div class="loupe__fond"></div><div class="loupe__cadre"></div>
    <p class="loupe__bas"><b></b><span class="mono"></span></p>
    <button class="loupe__bouton loupe__bouton--avant" aria-label="Image précédente">${fleche('M14.5 5.5 8 12l6.5 6.5')}</button>
    <button class="loupe__bouton loupe__bouton--apres" aria-label="Image suivante">${fleche('M9.5 5.5 16 12l-6.5 6.5')}</button>
    <button class="loupe__bouton loupe__bouton--fermer" aria-label="Fermer l’image">${fleche('M6 6l12 12M18 6 6 18')}</button>`;
  document.body.append(el);
  const defile = $('.pv__scroll', racine);
  const retour = document.createElement('div');
  retour.className = 'loupe__retour';
  retour.hidden = true;
  retour.setAttribute('aria-hidden', 'true');
  defile.append(retour);
  const cadre = $('.loupe__cadre', el);
  const fond = $('.loupe__fond', el);
  const bas = $('.loupe__bas', el);
  const boutons = $$('.loupe__bouton', el);
  const [avant, apres, fermeB] = boutons;

  let sources = [];
  let images = [];
  let n = 0;
  let premiere = 0;
  let ouverte = false;
  let active = false;
  // x, y : le centre de l'image, depuis le centre de l'écran ; s : sa taille (1 : elle tient dans l'écran) ; r : l'arrondi ;
  // f : le fond ; p : l'image montrée, en nombre à virgule pendant qu'on passe de l'une à l'autre
  const CLES = ['x', 'y', 's', 'r', 'f', 'p'];
  const etat = { x: 0, y: 0, s: 1, r: 14, f: 0, p: 0 };
  const but = { ...etat };
  const vitesse = { x: 0, y: 0, s: 0, r: 0, f: 0, p: 0 };
  let L = 1;
  let H = 1;

  const mesurer = () => {
    const etroit = innerWidth < 760;
    L = Math.min(innerWidth * (etroit ? 0.94 : 0.86), (innerHeight - (etroit ? 200 : 150)) * RATIO);
    H = L / RATIO;
    // le cadre est posé à sa taille maximale puis réduit : l'image reste nette quand on zoome
    Object.assign(cadre.style, { width: `${L * ZOOM}px`, height: `${H * ZOOM}px`, marginLeft: `${(-L * ZOOM) / 2}px`, marginTop: `${(-H * ZOOM) / 2}px` });
  };
  // la place de l'image dans la fiche, depuis le centre où se tient le cadre
  const placeSource = () => {
    const b = sources[n].getBoundingClientRect();
    return { x: b.left + b.width / 2 - innerWidth / 2, y: b.top + b.height / 2 - innerHeight / 2 + HAUT, s: b.width / L, r: parseFloat(getComputedStyle(sources[n]).borderTopLeftRadius) || 0, f: 0 };
  };
  // le cadre passe de l'écran à la page (ou l'inverse) sans bouger : seul change ce qui le porte
  let pose = 0;
  const poser = (page) => {
    if (page === !retour.hidden) {
      return;
    }
    if (page) {
      pose = defile.scrollTop;
      retour.style.height = `${defile.scrollHeight}px`;
      Object.assign(cadre.style, { top: `${pose + innerHeight / 2 - HAUT}px`, left: `${innerWidth / 2}px` });
      retour.append(fond, cadre);
    } else {
      etat.y += pose - defile.scrollTop;
      Object.assign(cadre.style, { top: '', left: '' });
      el.prepend(fond, cadre);
    }
    retour.hidden = !page;
    racine.classList.toggle('loupe-rentre', page);
  };
  const retenir = () => {
    const mx = Math.max(0, (L * but.s - innerWidth) / 2 + 40);
    const my = Math.max(0, (H * but.s - innerHeight) / 2 + 40);
    but.x = but.s > 1.01 ? borner(but.x, -mx, mx) : 0;
    but.y = but.s > 1.01 ? borner(but.y, -my, my) : 0;
  };
  const dessiner = () => {
    cadre.style.transform = `translate(${etat.x.toFixed(2)}px, ${etat.y.toFixed(2)}px) scale(${(etat.s / ZOOM).toFixed(5)})`;
    cadre.style.borderRadius = `${((etat.r * ZOOM) / Math.max(0.05, etat.s)).toFixed(1)}px`;
    fond.style.opacity = borner(etat.f, 0, 1).toFixed(3);
    images.forEach((im, i) => {
      const d = i - etat.p;
      im.style.visibility = Math.abs(d) < 1 ? 'visible' : 'hidden';
      im.style.transform = `translateX(${(d * ECART * 100).toFixed(3)}%)`;
    });
  };
  const avancer = (_, ms) => {
    const dt = Math.min(ms, 34) / 1000;
    const ea = Math.exp(-DEPART * dt);
    const eb = Math.exp(-ARRIVEE * dt);
    let bouge = false;
    CLES.forEach((c) => {
      const x = etat[c] - but[c];
      const B = (vitesse[c] + DEPART * x) / (DEPART - ARRIVEE);
      const A = x - B;
      const reste = A * ea + B * eb;
      const v = -DEPART * A * ea - ARRIVEE * B * eb;
      const fin = c === 'x' || c === 'y' ? 0.4 : c === 'r' ? 0.1 : 0.0008;
      if (reduit || (Math.abs(reste) < fin && Math.abs(v) < fin * 12)) {
        etat[c] = but[c];
        vitesse[c] = 0;
      } else {
        etat[c] = but[c] + reste;
        vitesse[c] = v;
        bouge = true;
      }
    });
    dessiner();
    if (!bouge && !prise) {
      gsap.ticker.remove(avancer);
      active = false;
      if (!ouverte) {
        ranger();
      }
    }
  };
  const reveiller = () => {
    if (!active) {
      active = true;
      gsap.ticker.add(avancer);
    }
  };
  const ranger = () => {
    poser(false);
    el.classList.remove('is-visible');
    sources.forEach((s) => s.classList.remove('is-partie'));
    cadre.replaceChildren();
    images = [];
  };
  // les images arrivent quand on s'en approche ; la version très détaillée seulement si on zoome
  const charger = (i) => {
    const im = images[i];
    if (im && !im.src) {
      im.src = $('img', sources[i]).src;
    }
  };
  const affiner = async () => {
    const im = images[n];
    const grand = sources[n].dataset.grand;
    if (!im || !grand || im.dataset.fin) {
      return;
    }
    im.dataset.fin = '1';
    const neuve = new Image();
    neuve.src = grand;
    try {
      await neuve.decode();
      im.src = grand;
      await im.decode();
    } catch {
      delete im.dataset.fin;
    }
  };
  const legender = () => {
    $('b', bas).textContent = sources[n].dataset.titre;
    $('span', bas).textContent = `${n + 1} / ${sources.length}`;
    avant.disabled = n === 0;
    apres.disabled = n === sources.length - 1;
  };
  const zoomer = (s, cx = 0, cy = 0) => {
    // le point visé reste sous le pointeur
    const k = borner(s, 1, ZOOM) / but.s;
    but.x = cx - (cx - but.x) * k;
    but.y = cy - (cy - but.y) * k;
    but.s = borner(s, 1, ZOOM);
    retenir();
    el.classList.toggle('is-zoom', but.s > 1.01);
    if (but.s > 1.01) {
      affiner();
    }
    reveiller();
  };
  const aller = (i) => {
    n = borner(i, 0, sources.length - 1);
    sources.forEach((s, k) => s.classList.toggle('is-partie', k === n));
    [n, n + 1, n - 1].forEach(charger);
    legender();
    but.p = n;
    zoomer(1);
  };
  const ouvrir = (source) => {
    if (ouverte) {
      return;
    }
    if (active && source === sources[n]) {
      poser(false); // elle rentrait encore : elle repart d'où elle est
      montrer();
      return;
    }
    if (active) {
      ranger(); // une autre rentrait encore : la nouvelle prend le relais
    }
    sources = $$('[data-loupe]', racine);
    n = sources.indexOf(source);
    images = sources.map((s) => {
      const im = new Image();
      im.alt = s.dataset.titre;
      im.draggable = false;
      im.decoding = 'sync';
      cadre.append(im);
      return im;
    });
    mesurer();
    Object.assign(etat, placeSource(), { p: n });
    CLES.forEach((c) => (vitesse[c] = 0));
    premiere = n;
    montrer();
  };
  const montrer = () => {
    Object.assign(but, { x: 0, y: 0, s: 1, r: innerWidth < 760 ? 10 : 16, f: 1 });
    ouverte = true;
    el.classList.add('is-visible', 'is-ouverte');
    aller(n);
    dessiner();
    racine.inert = true;
    fermeB.focus({ preventScroll: true });
  };
  const fermer = () => {
    if (!ouverte) {
      return;
    }
    ouverte = false;
    prise = null;
    doigts.clear();
    but.p = n;
    el.classList.remove('is-ouverte', 'is-zoom', 'is-prise');
    racine.inert = false;
    // on a changé d'image : on ramène celle-ci à l'écran, pour qu'elle y retourne ; sinon la page ne bouge pas
    const b = sources[n].getBoundingClientRect();
    if (n !== premiere && (b.top < 60 || b.bottom > innerHeight - 20)) {
      defile.scrollTop += b.top + b.height / 2 - innerHeight / 2;
    }
    Object.assign(but, placeSource());
    poser(true);
    sources[n].focus({ preventScroll: true });
    reveiller();
  };

  // sans attendre : la fiche change de contenu, ou la fenêtre de taille
  const finir = () => {
    if (active || ouverte) {
      gsap.ticker.remove(avancer);
      active = ouverte = false;
      prise = null;
      doigts.clear();
      el.classList.remove('is-ouverte', 'is-zoom', 'is-prise');
      racine.inert = false;
      ranger();
    }
  };

  // la souris et les doigts : un clic zoome, un glissé déplace l'image ou passe à la suivante, deux doigts pincent
  const doigts = new Map();
  let prise = null;
  const centre = () => {
    const l = [...doigts.values()];
    const m = [0, 1].map((k) => l.reduce((t, d) => t + d[k], 0) / l.length);
    return { x: m[0] - innerWidth / 2, y: m[1] - innerHeight / 2 + HAUT, e: l.length > 1 ? Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) : 0 };
  };
  const reprendre = () => {
    prise = doigts.size ? { ...centre(), bx: but.x, by: but.y, bs: but.s, bouge: prise?.bouge || doigts.size > 1, t: performance.now() } : null;
  };
  cadre.addEventListener('pointerdown', (e) => {
    if (!ouverte || e.button) {
      return;
    }
    cadre.setPointerCapture(e.pointerId);
    doigts.set(e.pointerId, [e.clientX, e.clientY]);
    prise = doigts.size === 1 ? null : prise;
    reprendre();
  });
  cadre.addEventListener('pointermove', (e) => {
    if (!prise || !doigts.has(e.pointerId)) {
      return;
    }
    doigts.set(e.pointerId, [e.clientX, e.clientY]);
    const c = centre();
    const dx = c.x - prise.x;
    const dy = c.y - prise.y;
    if (!prise.bouge && Math.hypot(dx, dy) < 6) {
      return;
    }
    prise.bouge = true;
    el.classList.add('is-prise');
    if (doigts.size > 1) {
      const k = borner((prise.bs * c.e) / prise.e, 1, ZOOM) / prise.bs;
      but.s = prise.bs * k;
      but.x = c.x - (prise.x - prise.bx) * k;
      but.y = c.y - (prise.y - prise.by) * k;
      el.classList.toggle('is-zoom', but.s > 1.01);
      if (but.s > 1.01) {
        affiner();
      }
    } else if (but.s > 1.01) {
      but.x = prise.bx + dx;
      but.y = prise.by + dy;
      retenir();
    } else if (Math.abs(dx) > Math.abs(dy) || but.p !== n) {
      const bout = (dx > 0 && n === 0) || (dx < 0 && n === sources.length - 1);
      but.p = n - (dx / (L * ECART)) * (bout ? 0.25 : 1);
    } else {
      but.y = dy;
      but.f = 1 - Math.min(0.6, Math.abs(dy) / 500);
    }
    reveiller();
  });
  const lacher = (e) => {
    if (!doigts.delete(e.pointerId) || !prise) {
      return;
    }
    el.classList.remove('is-prise');
    if (doigts.size) {
      reprendre();
      return;
    }
    const { bouge, x, y, t } = prise;
    const dx = e.clientX - innerWidth / 2 - x;
    const dy = e.clientY - innerHeight / 2 + HAUT - y;
    prise = null;
    if (e.type === 'pointercancel') {
      aller(n);
    } else if (!bouge) {
      zoomer(but.s > 1.01 ? 1 : ZOOM * 0.84, x, y);
    } else if (but.s <= 1.01) {
      const vif = performance.now() - t < 300;
      but.f = 1;
      if (but.p !== n) {
        aller(Math.abs(dx) > L * 0.18 || (vif && Math.abs(dx) > 40) ? n - Math.sign(dx) : n);
      } else if (Math.abs(dy) > 110 || (vif && Math.abs(dy) > 60)) {
        fermer();
      } else {
        zoomer(1);
      }
    }
  };
  cadre.addEventListener('pointerup', lacher);
  cadre.addEventListener('pointercancel', lacher);
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (ouverte && !prise) {
        const pas = e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 4 : 1);
        zoomer(but.s * Math.exp(-borner(pas, -240, 240) * 0.0022), e.clientX - innerWidth / 2, e.clientY - innerHeight / 2 + HAUT);
      }
    },
    { passive: false },
  );
  fond.addEventListener('click', fermer);
  fermeB.addEventListener('click', fermer);
  avant.addEventListener('click', () => aller(n - 1));
  apres.addEventListener('click', () => aller(n + 1));
  // avant tout le monde : Échap ferme l'image, pas la fiche
  addEventListener(
    'keydown',
    (e) => {
      if (!ouverte) {
        return;
      }
      const action = { Escape: fermer, ArrowLeft: () => aller(n - 1), ArrowRight: () => aller(n + 1) }[e.key];
      if (action) {
        e.preventDefault();
        e.stopImmediatePropagation();
        action();
      } else if (e.key === 'Tab') {
        const libres = boutons.filter((b) => !b.disabled);
        const i = libres.indexOf(document.activeElement);
        e.preventDefault();
        libres[(i + (e.shiftKey ? -1 : 1) + libres.length) % libres.length].focus();
      }
    },
    { capture: true },
  );
  addEventListener('resize', () => {
    if (!ouverte) {
      finir();
    } else if (images.length) {
      mesurer();
      retenir();
      reveiller();
    }
  });
  racine.addEventListener('click', (e) => {
    const source = e.target.closest('[data-loupe]');
    if (source) {
      ouvrir(source);
    }
  });
  return { fermer, finir };
}
