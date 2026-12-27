// Le texte de Présentation, écrit au scroll, et effacé à l'envers quand on remonte. Vers le bas, il reste écrit et part avec la page.
import { borne, pose } from '../coeur/outils.js';
import { gsap } from '../coeur/page.js';
import { REGLAGES, relachement, monter } from '../passages/reglages.js';

export function creerPresentation({ section, texte, fin, suivante }) {
  const tete = section.querySelectorAll('.idx, .eyebrow');
  section.classList.add('concept--scroll');
  const entete = gsap.timeline({ paused: true }).fromTo(tete, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.3, ease: 'power2.out' });
  let E = 0;
  return {
    mesurer() { E = section.offsetTop; },
    lacher() { section.style.transform = suivante.style.transform = ''; },
    maj(y, v) {
      const R = REGLAGES, F = fin(), W = R.douceur * v, tx = relachement(y, E, W);
      pose(section, 'transform', monter(tx));
      if (y < E + 2 * v) pose(suivante, 'transform', y > E - W ? monter(tx) : '');   // au-delà, la traversée s'en occupe
      if (y > E + 1.6 * v) return;
      const n = (y - F) / v, t = borne((n - R.texteDebut) / (R.texteFin - R.texteDebut));
      entete.progress(borne((n - R.texteDebut + 0.1) / 0.35));
      texte.avancer(t);
    },
  };
}
