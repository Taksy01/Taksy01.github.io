// La scène de Shape Madness : une petite partie, posée dans la page, avec les dessins et les règles du jeu (Enemy.kt, Ball.kt, Diamond.kt).
// Le canon tire seul. Il suit le pointeur quand il est sur la scène ; sinon, il vise l'ennemi le plus proche.
import { $ } from '../coeur/outils.js';
import { gsap, reduit } from '../coeur/page.js';

// vie, vitesse (en tailles d'ennemi par seconde), durée d'un tour, diamants, place de départ, dessin : hauteur et centre
const TYPES = [
  { nom: 'triangle', vie: 30, vitesse: 0.34, tour: 6, gain: 2, x: 0.14, y: 0.42, h: 0.877, c: 0.667 },
  { nom: 'square', vie: 50, vitesse: 0.21, tour: 10, gain: 4, x: 0.39, y: 0.16, h: 1, c: 0.5, k: 0.88 },
  { nom: 'pentagon', vie: 100, vitesse: 0.14, tour: 16, gain: 7, x: 0.8, y: 0.3, h: 0.948, c: 0.553 },
];
const DEGATS = 10;
const CADENCE = 0.24;
const VITESSE_TIR = 7.5;
const LIMITE = 1.5; // le canon ne tire pas derrière lui, en radians
const RETOUR = 0.8; // secondes avant qu'un ennemi revienne
const borner = (v, a, b) => Math.min(b, Math.max(a, v));
const adoucir = (t) => 1 - (1 - borner(t, 0, 1)) ** 3;
const hasard = (a, b) => a + Math.random() * (b - a);

let ecoute = null;
let arreter = null;

const charger = (src) => {
  const im = new Image();
  im.src = src;
  return im;
};

export function animerScene(el, fiche) {
  ecoute?.abort(); // la fiche d'avant
  arreter?.();
  if (!el) {
    return;
  }
  ecoute = new AbortController();
  const { signal } = ecoute;
  const toile = $('canvas', el);
  const g = toile.getContext('2d');
  const compteur = $('.scene__gain b', el);
  const images = Object.fromEntries(['triangle', 'square', 'pentagon', 'ball', 'diamond'].map((n) => [n, charger(`./jeu/${n}.webp`)]));
  images.canon = charger('./canons/base.webp');

  let L = 0;
  let H = 0;
  let T = 100; // la taille d'un ennemi
  let canon = { x: 0, y: 0 };
  let angle = 0.6;
  let recul = 0;
  let touche = 0;
  let recharge = 0.3;
  let gain = 0;
  let tirs = [];
  let diamants = [];
  let vise = null; // le point visé par le pointeur, dans la scène
  let lacher = 0;

  const naitre = (e, premier) => {
    // de retour en haut de la scène, loin des autres
    let x = e.type.x;
    let y = e.type.y;
    for (let k = 0; !premier && k < 12; k++) {
      x = hasard(0.08, 0.92);
      y = hasard(0.14, 0.34);
      if (ennemis.every((o) => o === e || o.mort || Math.hypot((o.x - x) * L, (o.y - y) * H) > T * 1.7)) {
        break;
      }
    }
    Object.assign(e, { x, y, vie: e.type.vie, barre: 1, vue: 0, mort: 0, age: premier ? 1 : 0, coup: 0, r: premier ? e.type.r0 : Math.random() * 6 });
  };
  const ennemis = TYPES.map((type, i) => ({ type: { ...type, r0: [-0.25, 0.3, 0.16][i] }, mort: 0 }));
  ennemis.forEach((e) => naitre(e, true));

  const tuer = (e, butin) => {
    e.mort = 0.0001;
    for (let k = 0; butin && k < e.type.gain; k++) {
      const a = hasard(0, Math.PI * 2);
      const d = hasard(0.4, 1.05) * T;
      diamants.push({ x: e.x * L, y: e.y * H, dx: Math.cos(a) * d, dy: Math.sin(a) * d, t: -hasard(0, 0.25) });
    }
  };
  const cible = () => {
    let mieux = null;
    let loin = Infinity;
    ennemis.forEach((e) => {
      const d = Math.hypot(e.x * L - canon.x, e.y * H - canon.y);
      if (!e.mort && e.age > 0.4 && d < loin) {
        mieux = e;
        loin = d;
      }
    });
    return mieux && [mieux.x * L, mieux.y * H];
  };

  const avancer = (dt) => {
    // le canon
    if (vise && lacher) {
      lacher -= dt;
      if (lacher <= 0) {
        vise = null;
        lacher = 0;
      }
    }
    const but = vise ? [vise[0] * L, vise[1] * H] : cible();
    if (but) {
      const a = borner(Math.atan2(but[0] - canon.x, canon.y - but[1]), -LIMITE, LIMITE);
      angle += (a - angle) * (1 - Math.exp(-(vise ? 18 : 7) * dt));
    }
    recul = Math.max(0, recul - dt * 7);
    touche = Math.max(0, touche - dt * 2.2);
    recharge -= dt;
    if (recharge <= 0) {
      recharge += CADENCE;
      recul = 1;
      tirs.push({ x: canon.x + Math.sin(angle) * T * 0.66, y: canon.y - Math.cos(angle) * T * 0.66, a: angle });
    }
    // les tirs
    tirs = tirs.filter((b) => {
      b.x += Math.sin(b.a) * VITESSE_TIR * T * dt;
      b.y -= Math.cos(b.a) * VITESSE_TIR * T * dt;
      const e = ennemis.find((o) => !o.mort && Math.hypot(o.x * L - b.x, o.y * H - b.y) < T * 0.52 * (o.type.k || 1));
      if (e) {
        e.vie -= DEGATS;
        e.vue = 1;
        e.coup = 1;
        if (e.vie <= 0) {
          tuer(e, true);
        }
        return false;
      }
      return b.x > -T && b.x < L + T && b.y > -T;
    });
    // les ennemis
    ennemis.forEach((e) => {
      if (e.mort) {
        e.mort += dt;
        if (e.mort > 0.3 + RETOUR) {
          naitre(e);
        }
        return;
      }
      e.age += dt * 2;
      e.r += (dt * Math.PI * 2) / e.type.tour;
      e.coup = Math.max(0, e.coup - dt * 6);
      e.barre += (e.vie / e.type.vie - e.barre) * (1 - Math.exp(-14 * dt));
      const dx = canon.x - e.x * L;
      const dy = canon.y - e.y * H;
      const d = Math.hypot(dx, dy);
      if (d < T * 0.8) {
        touche = 1;
        tuer(e, false);
        return;
      }
      e.x += ((dx / d) * e.type.vitesse * T * dt) / L;
      e.y += ((dy / d) * e.type.vitesse * T * dt) / H;
    });
    // les diamants : ils tombent, attendent, puis filent vers le compteur
    diamants = diamants.filter((d) => {
      d.t += dt;
      if (d.t > 1.35) {
        gain += 1;
        compteur.textContent = gain;
        if (!reduit) {
          gsap.fromTo(compteur.parentNode, { scale: 1.12 }, { scale: 1, duration: 0.25, overwrite: true });
        }
        return false;
      }
      return true;
    });
  };

  const poser = (im, x, y, l, h, r = 0, alpha = 1) => {
    if (!im.naturalWidth || alpha <= 0) {
      return;
    }
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);
    g.rotate(r);
    g.drawImage(im, -l / 2, -h / 2, l, h);
    g.restore();
  };
  const dessiner = () => {
    g.clearRect(0, 0, L, H);
    ennemis.forEach((e) => {
      const { type } = e;
      const fin = borner(e.mort / 0.3, 0, 1);
      if (fin >= 1) {
        return;
      }
      const s = adoucir(e.age) * (1 + 0.5 * adoucir(fin)) * (1 - 0.07 * e.coup) * (type.k || 1);
      const x = e.x * L;
      const y = e.y * H;
      const l = T * s;
      const h = l * type.h;
      g.save();
      g.globalAlpha = (1 - fin) * borner(e.age * 2, 0, 1);
      g.translate(x, y);
      g.rotate(e.r);
      if (images[type.nom].naturalWidth) {
        g.drawImage(images[type.nom], -l / 2, -h * type.c, l, h);
      }
      g.restore();
      // la barre de vie : blanche, la vie qui reste en bleu nuit
      if (e.vue && !e.mort) {
        const bl = T;
        const bh = T * 0.2;
        const m = T * 0.042;
        const by = y + T * 0.78;
        g.fillStyle = '#fff';
        g.beginPath();
        g.roundRect(x - bl / 2, by, bl, bh, bh / 2);
        g.fill();
        const reste = Math.max(bh - 2 * m, (bl - 2 * m) * e.barre);
        g.fillStyle = '#1e222e';
        g.beginPath();
        g.roundRect(x - bl / 2 + m, by + m, reste, bh - 2 * m, bh / 2);
        g.fill();
      }
    });
    tirs.forEach((b) => {
      // ils s'effacent avant de sortir de la scène
      const bord = Math.min(b.x, L - b.x, b.y);
      poser(images.ball, b.x, b.y, T * 0.32, T * 0.32, 0, borner(bord / (T * 0.45), 0, 1));
    });
    // le canon : le centre de sa boule est un peu sous celui de son dessin
    const cl = T * 0.72;
    const ch = (cl * 193) / 109;
    g.save();
    g.translate(canon.x + Math.sin(touche * 34) * touche * T * 0.05, canon.y);
    g.rotate(angle);
    g.translate(0, recul * T * 0.05);
    if (touche) {
      g.filter = `sepia(${touche}) saturate(${1 + touche * 5}) hue-rotate(${-45 * touche}deg)`;
    }
    if (images.canon.naturalWidth) {
      g.drawImage(images.canon, -cl / 2, -cl * 0.904, cl, ch);
    }
    g.restore();
    const [cx, cy] = [T * 0.2, H - T * 0.2];
    diamants.forEach((d) => {
      if (d.t < 0) {
        return;
      }
      const a = adoucir(d.t / 0.45);
      const v = borner((d.t - 0.75) / 0.6, 0, 1) ** 2;
      const x = d.x + d.dx * a;
      const y = d.y + d.dy * a;
      const l = T * 0.3 * a * (1 - 0.35 * v);
      poser(images.diamond, x + (cx - x) * v, y + (cy - y) * v, l, l * 0.907, 0, 1 - 0.3 * v);
    });
  };

  const mesurer = () => {
    L = el.offsetWidth;
    H = el.offsetHeight;
    if (!L) {
      return;
    }
    const net = Math.min(devicePixelRatio || 1, 2);
    toile.width = Math.round(L * net);
    toile.height = Math.round(H * net);
    g.setTransform(net, 0, 0, net, 0, 0);
    T = borner(L * 0.092, 58, 128);
    canon = { x: L / 2, y: H - T * 0.5 };
    dessiner();
  };
  const taille = new ResizeObserver(mesurer);
  taille.observe(el);
  Object.values(images).forEach((im) => im.addEventListener('load', dessiner, { once: true }));

  // le pointeur : la scène et ses abords
  const suivre = (ev, marge) => {
    const b = el.getBoundingClientRect();
    if (!b.width) {
      return;
    }
    const x = (ev.clientX - b.left) / b.width;
    const y = (ev.clientY - b.top) / b.height;
    if (ev.clientY < b.top - marge || ev.clientY > b.bottom + marge) {
      if (vise && !lacher) {
        lacher = 0.6;
      }
      return;
    }
    vise = [x, y];
    lacher = 0;
    if (reduit) {
      angle = borner(Math.atan2(x * L - canon.x, canon.y - y * H), -LIMITE, LIMITE);
      dessiner();
    }
  };
  fiche.addEventListener('pointermove', (ev) => ev.pointerType === 'mouse' && suivre(ev, 90), { signal });
  el.addEventListener('pointerdown', (ev) => suivre(ev, 0), { signal });
  el.addEventListener('pointermove', (ev) => ev.pointerType !== 'mouse' && suivre(ev, 0), { signal });
  ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, (ev) => { if (ev.pointerType !== 'mouse') { lacher = 1.6; } }, { signal }));
  fiche.addEventListener('pointerleave', () => { lacher = vise ? 0.6 : 0; }, { signal });

  // la partie ne tourne que lorsqu'on la voit
  let tourne = false;
  const image = (_, ms) => {
    avancer(Math.min(ms, 40) / 1000);
    dessiner();
  };
  const voir = new IntersectionObserver(([v]) => {
    const oui = v.isIntersecting && !reduit;
    if (oui !== tourne) {
      tourne = oui;
      gsap.ticker[oui ? 'add' : 'remove'](image);
    }
  });
  voir.observe(el);
  arreter = () => {
    gsap.ticker.remove(image);
    voir.disconnect();
    taille.disconnect();
  };
}
