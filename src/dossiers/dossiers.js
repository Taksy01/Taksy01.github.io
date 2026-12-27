// Les petits projets : des dossiers en papier, découpés à la bonne taille.
import { $, $$ } from '../coeur/outils.js';
import { gsap, reduit, tex } from '../coeur/page.js';
import { apparaitre } from '../effets/apparaitre.js';

const COIN = 18, PENTE = 30;                                         // arrondi des coins, longueur de la pente de l'onglet
// le dos porte l'onglet à droite ; la façade est échancrée à gauche. o : hauteur de l'onglet
const dos = (w, h, o) => { const x = w * 0.56; return `M0 ${o + COIN} Q0 ${o} ${COIN} ${o} L${x - PENTE} ${o} C${x - PENTE / 2} ${o} ${x - PENTE / 2} 0 ${x} 0 L${w - COIN} 0 Q${w} 0 ${w} ${COIN} L${w} ${h - COIN} Q${w} ${h} ${w - COIN} ${h} L${COIN} ${h} Q0 ${h} 0 ${h - COIN} Z`; };
const facade = (w, h, o) => { const x = w * 0.44; return `M0 ${COIN} Q0 0 ${COIN} 0 L${x - PENTE} 0 C${x - PENTE / 2} 0 ${x - PENTE / 2} ${o} ${x} ${o} L${w - COIN} ${o} Q${w} ${o} ${w} ${o + COIN} L${w} ${h - COIN} Q${w} ${h} ${w - COIN} ${h} L${COIN} ${h} Q0 ${h} 0 ${h - COIN} Z`; };

// Le survol : un ressort par dossier. Il garde sa position et sa vitesse quand la souris change d'avis au milieu du mouvement,
// donc rien ne saute, où qu'on l'interrompe. Il part tout de suite, puis se pose en douceur, à l'aller comme au retour. p : l'ouverture, de 0 à 1 (--p dans la feuille de style) ; v : sa vitesse.
const DEPART = 36, ARRIVEE = { ouvrir: 7, refermer: 6.5 };           // plus DEPART est grand, plus le départ est franc ; plus ARRIVEE est petit, plus la fin est longue
const elans = new WeakMap();
// à quelle vitesse le dossier s'ouvre ou se referme en ce moment (part d'ouverture par seconde) : un clic en plein mouvement garde cet élan
export const elanDe = (dossier) => elans.get(dossier)?.() || 0;
function creerSurvol(dossier) {
  let p = 0, v = 0, ecrit = 0, actif = false, calme = false;
  const avancer = (_, ms) => {
    if (dossier.classList.contains('is-flying')) { p = v = ecrit = 0; dossier.classList.remove('is-ouvert'); return; }        // fiches/projet.js a la main ; il le rend fermé
    const but = dossier.matches(':hover') ? 1 : 0, b = but ? ARRIVEE.ouvrir : ARRIVEE.refermer, dt = Math.min(ms, 34) / 1000;
    // un ressort sans rebond, calculé exactement : le résultat ne dépend pas du nombre d'images par seconde
    const x = p - but, B = (v + DEPART * x) / (DEPART - b), A = x - B, ea = Math.exp(-DEPART * dt), eb = Math.exp(-b * dt); p = but + A * ea + B * eb; v = -DEPART * A * ea - b * B * eb;
    if (reduit || (Math.abs(p - but) < 0.0008 && Math.abs(v) < 0.004)) { p = but; v = 0; }
    const n = Math.round(p * 1e4) / 1e4; if (n !== ecrit) { ecrit = n; dossier.style.setProperty('--p', n); dossier.classList.toggle('is-ouvert', n > 0); }
    const pose = p === but && !v; if (pose && !calme) dossier.dispatchEvent(new CustomEvent('repos', { detail: but })); calme = pose;
    if (pose && !but) { gsap.ticker.remove(avancer); actif = false; }
  };
  elans.set(dossier, () => v);
  const reveiller = () => { if (!actif) { actif = true; gsap.ticker.add(avancer); } };
  dossier.addEventListener('pointerenter', reveiller); dossier.addEventListener('pointermove', reveiller, { passive: true });
}

export function monterDossiers({ images }) {
  const souris = matchMedia('(hover: hover)').matches;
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
    dossier.dataset.cursor = 'Ouvrir'; if (souris) creerSurvol(dossier);
  });
}
