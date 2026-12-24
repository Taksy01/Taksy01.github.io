// Le titre du parcours s'arrête en douceur, puis repart de la même façon.
import { borne, hautDansPage, pose } from '../coeur/outils.js';
import { REGLAGES, relachement, monter } from './reglages.js';

// Le CSS le garde collé (position: sticky), donc il est parfaitement stable une fois posé. Ici on n'ajoute que l'écart
// entre cet arrêt net et une vitesse qui descend de 1 à 0 sans saut ; même chose, à l'envers, quand il repart.
export function creerArret({ tete, suivante, reduit = false }) {
  if (reduit) return null;
  const cadre = tete.parentElement;
  let S = 0, M = 0, W1 = 1, W2 = 1, fin = 0;                                 // point d'arrêt, distance où il reste collé, demi-longueurs du freinage et de la reprise
  const frein = (y, a, W) => y - a - relachement(y, a, W);          // 0 avant, y - a après
  return {
    mesurer(v) {
      const st = getComputedStyle(tete); M = 0;
      if (st.position !== 'sticky') { tete.style.transform = ''; return; }
      S = hautDansPage(cadre) - parseFloat(st.top); fin = suivante.getBoundingClientRect().top + scrollY;
      M = Math.max(0, cadre.offsetHeight - tete.offsetHeight);
      W1 = Math.max(1, Math.min(REGLAGES.arret * v, M * 0.42)); W2 = Math.max(1, Math.min(REGLAGES.reprise * v, M * 0.2));
    },
    lacher() { tete.style.transform = ''; },
    maj(y, v) {
      if (!M) return;
      // quand la section suivante monte, celle-ci défile deux fois moins vite (creerOnglet) : le titre, lui, ne doit pas bouger
      const b = fin - y, vu = b > 0 && b < v ? y - 0.5 * (v - b) : y;
      const d = frein(vu, S, W1) - frein(vu, S + M, W2) - borne(y - S, 0, M);
      pose(tete, 'transform', Math.abs(d) < 0.01 ? '' : monter(d));
    },
  };
}
