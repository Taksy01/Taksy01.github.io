import { hautDansPage } from '../coeur/outils.js';
import { REGLAGES } from '../passages/reglages.js';

// Comme derrière une télé : on lit les couleurs de la vidéo, colonne par colonne, et on les projette sur le fond noir,
// au-dessus et en dessous. Tout est calculé sur de toutes petites images, le navigateur les agrandit en douceur.
export function creerLueur({ bandeau, mur, reduit = false }) {
  const R = REGLAGES, N = 24, LV = 14, W = 64, H = 32;              // colonnes et lignes lues, taille des images de lumière
  if (!mur) return null;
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
  let haut = 0, B = 1, L = 1, attente = 0, instant = -1, pret = false;
  const lire = (p) => {                                              // p : N × LV couleurs, déjà recadrées comme le bandeau (voir mur.js)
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
    mesurer() { haut = hautDansPage(bandeau); B = bandeau.offsetHeight || 1; L = bandeau.offsetWidth || 1; },
    lacher() {},
    maj(y, v, t, dt) {
      if (y < haut - 1.6 * v || y > haut + B + 0.5 * v) return;
      attente += dt;
      const lu = mur.recevoirCouleurs(); if (lu) lire(lu);
      const i = mur.instant();
      if (attente > 0.06 && i >= 0 && i !== instant) { mur.demanderCouleurs(N, LV, L / B); attente = 0; instant = i; }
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
