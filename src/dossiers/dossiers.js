// Les petits projets : des dossiers en papier, découpés à la bonne taille.
import { $, $$ } from '../coeur/outils.js';
import { tex } from '../coeur/page.js';
import { apparaitre } from '../effets/apparaitre.js';

const COIN = 18, PENTE = 30;                                         // arrondi des coins, longueur de la pente de l'onglet
// le dos porte l'onglet à droite ; la façade est échancrée à gauche. o : hauteur de l'onglet
const dos = (w, h, o) => { const x = w * 0.56; return `M0 ${o + COIN} Q0 ${o} ${COIN} ${o} L${x - PENTE} ${o} C${x - PENTE / 2} ${o} ${x - PENTE / 2} 0 ${x} 0 L${w - COIN} 0 Q${w} 0 ${w} ${COIN} L${w} ${h - COIN} Q${w} ${h} ${w - COIN} ${h} L${COIN} ${h} Q0 ${h} 0 ${h - COIN} Z`; };
const facade = (w, h, o) => { const x = w * 0.44; return `M0 ${COIN} Q0 0 ${COIN} 0 L${x - PENTE} 0 C${x - PENTE / 2} 0 ${x - PENTE / 2} ${o} ${x} ${o} L${w - COIN} ${o} Q${w} ${o} ${w} ${o + COIN} L${w} ${h - COIN} Q${w} ${h} ${w - COIN} ${h} L${COIN} ${h} Q0 ${h} 0 ${h - COIN} Z`; };

export function monterDossiers({ images }) {
  $$('[data-folder]').forEach((dossier, i) => {
    const dedans = document.createElement('div'); dedans.className = 'folder__in'; dedans.append(...dossier.childNodes); dossier.append(dedans);
    const [arriere, peinture, avant, arete] = ['back', 'tex', 'front', 'edge'].map((n) => $(`.folder__${n}`, dossier));
    const decouper = () => {
      const w = dossier.offsetWidth, h = dossier.offsetHeight, o = Math.round(h * 0.075), hp = peinture.offsetHeight, ha = avant.offsetHeight, trace = facade(w, ha, Math.round(ha * 0.1));
      arriere.style.clipPath = `path('${dos(w, h, o)}')`; peinture.style.clipPath = `path('${dos(w, hp, o)}')`; avant.style.clipPath = `path('${trace}')`;
      arete.setAttribute('viewBox', `0 0 ${w} ${ha}`); $('path', arete).setAttribute('d', trace);
    };
    decouper(); new ResizeObserver(decouper).observe(dossier);
    apparaitre(images?.ajouter(peinture, tex(`dossier-${dossier.dataset.palette}-vignette`), { hote: dossier, pas: 6 }), dossier, i * 0.05);
    dossier.dataset.cursor = 'Ouvrir';
  });
}
