// Où commence chaque section, et ce que font les liens internes.
import { $, $$ } from '../coeur/outils.js';
import { ScrollTrigger, gsap, hauteurEcran as v, lenis, reduit } from '../coeur/page.js';
import { REGLAGES } from '../passages/reglages.js';
import { creerRail } from './barre.js';
import { creerSaut } from './passage.js';

// là où l'on arrive quand on clique sur une section ; pour Projets, le bandeau entier doit tenir à l'écran
const cibleDe = (s) => s.offsetTop + (s.id === 'projets' ? Math.max(0, $('.mur__stage').getBoundingClientRect().bottom - s.getBoundingClientRect().top - v() * 0.95) : 0);

export function monterNavigation({ finPlongee }) {
  const sections = $$('main > section'), barre = creerRail({ rail: $('.rail') });
  // la position du scroll à partir de laquelle on considère qu'on est dans la section
  const seuil = (s) => {
    if (s.id === 'concept' && finPlongee()) return finPlongee() - v() * (REGLAGES.menu + 0.05);
    if (!reduit && ['parcours', 'dossiers', 'passions'].includes(s.id)) return s.offsetTop - v() * 0.36;
    return s.id === 'projets' ? s.offsetTop - v() * 0.24 : Math.max(0, s.offsetTop - 64);
  };
  sections.forEach((s, i) => ScrollTrigger.create({
    trigger: s, start: () => seuil(s), end: () => (sections[i + 1] ? seuil(sections[i + 1]) : s.offsetTop + s.offsetHeight - 64),
    onToggle: (e) => { if (e.isActive) { document.body.classList.toggle('on-light', s.dataset.theme === 'light'); barre.aller(s.id); } },
  }));
  const sauter = creerSaut({ gsap, ScrollTrigger, lenis, rail: barre, cible: cibleDe, reduit });
  for (const lien of $$('a[href^="#"]')) lien.addEventListener('click', (e) => {
    const s = $(lien.getAttribute('href')); if (!s) return; e.preventDefault();
    if (document.body.classList.contains('in-hero')) lenis.scrollTo(cibleDe(s), { duration: 1.6, easing: (t) => 1 - (1 - t) ** 4 }); else sauter(s, e);
  });
}
