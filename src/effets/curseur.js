// L'anneau autour du curseur.
//   en mouvement   un cercle, toujours : il s'étire à peine dans le sens du geste
//   posé           quand la souris ralentit sur un bouton, l'anneau l'encadre exactement ; il glisse d'un bouton à l'autre
// Un passage rapide au-dessus de plusieurs boutons ne déclenche rien : c'est la vitesse qui décide.

import { poseur } from '../coeur/outils.js';

export const REGLAGES = {
  taille: 34, marge: 5,                 // diamètre du cercle ; espace entre l'anneau et le bouton encadré
  vitesse: 750, attente: 0.09,          // au-dessus de cette vitesse (px/s) on n'encadre pas ; temps passé dessus avant d'encadrer quand même
  boutons: '.btn, .chip, .rail a, .mail, .links a',
  sauf: '#contact .links a',            // ces lignes ont déjà leur propre survol
  chauds: 'a, button, input, [data-folder], [data-shot]',
};

export function creerCurseur({ gsap, el }) {
  const R = REGLAGES, doux = (x) => x * x * (3 - 2 * x), vers = (dt, tau) => 1 - Math.exp(-dt / tau), mel = (a, b, t) => a + (b - a) * t;
  const poser = poseur(el);
  let px = innerWidth / 2, py = innerHeight / 2, ax = px, ay = py, x = px, y = py, vit = 0, vu = false;
  let survol = null, depuis = 0, pris = null, k = 0, g = 1, avant = null, rect = null, etire = 0, angle = 0;
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!vu) { vu = true; x = ax = px; y = ay = py; el.classList.add('on'); } }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    el.classList.toggle('hot', !!e.target.closest(R.chauds));
    const b = e.target.closest(R.boutons), n = b && !b.matches(R.sauf) ? b : null;
    if (n !== survol) { survol = n; depuis = 0; }
  });
  const lire = (b) => { const r = b.getBoundingClientRect(), m = b.closest('.rail') ? 0 : R.marge, h = r.height + 2 * m; return [r.left + r.width / 2, r.top + r.height / 2, r.width + 2 * m, h, Math.min(h / 2, (parseFloat(getComputedStyle(b).borderTopLeftRadius) || 8) + m)]; };
  gsap.ticker.add((_, ms) => {
    const dt = Math.min(ms, 50) / 1000; if (!vu || !dt) return;
    vit += (Math.hypot(px - ax, py - ay) / dt - vit) * vers(dt, 0.045); ax = px; ay = py; depuis += dt;
    if (survol && !survol.isConnected) survol = null;
    // qui encadrer ?
    const veut = survol && (vit < R.vitesse || (survol === pris) || depuis > R.attente) ? survol : null;
    if (veut !== pris) {
      if (veut) { avant = k > 0.35 && rect ? rect : null; g = avant ? 0 : 1; }
      pris = veut; el.classList.toggle('stuck', !!pris);
    }
    k += ((pris ? 1 : 0) - k) * vers(dt, pris ? 0.055 : 0.04); if (k < 0.004) k = 0; if (k > 0.996) k = 1;
    if (pris) { const r = lire(pris); g = Math.min(1, g + dt / 0.2); rect = avant && g < 1 ? r.map((v, i) => mel(avant[i], v, doux(g))) : r; }
    // le cercle suit la souris
    const f = vers(dt, 0.075), dx = px - x, dy = py - y; x += dx * f; y += dy * f;
    const but = k ? 0 : Math.min(Math.hypot(px - x, py - y) / 260, 0.28); etire += (but - etire) * vers(dt, 0.05); if (etire > 0.02) angle = Math.atan2(py - y, px - x);
    const c = [x, y, R.taille, R.taille, R.taille / 2], o = k && rect ? c.map((v, i) => mel(v, rect[i], k)) : c;
    poser('width', o[2].toFixed(1) + 'px'); poser('height', o[3].toFixed(1) + 'px'); poser('borderRadius', Math.min(o[4], o[3] / 2).toFixed(1) + 'px');
    poser('transform', `translate3d(${o[0].toFixed(1)}px,${o[1].toFixed(1)}px,0) translate(-50%,-50%)` + (etire > 0.01 && !k ? ` rotate(${angle.toFixed(3)}rad) scale(${(1 + etire).toFixed(3)},${(1 - etire * 0.4).toFixed(3)})` : ''));
  });
}
