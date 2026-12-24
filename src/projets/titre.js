import { borne, hautDansPage } from '../coeur/outils.js';
import { REGLAGES } from '../passages/reglages.js';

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
  const N = lettres.length, etat = new Array(N).fill(-1); let haut = 0, pose = false;
  return {
    mesurer() { haut = hautDansPage(bandeau); },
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
      const la = etat.every((q) => q === 0);
      if (la !== pose) { pose = la; titre.matierePrete?.(la); }                    // lettres en place : l'effet à la souris peut jouer (titres-*.js)
    },
  };
}
