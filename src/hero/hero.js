// Place le hero dans la page et relie la plongée au scroll.
import { $ } from '../coeur/outils.js';
import { ScrollTrigger, gsap, lenis, reduit, tex } from '../coeur/page.js';
import { REGLAGES } from '../passages/reglages.js';
import { VOL_FIN, creerHero } from './scene.js';

// Rend { hero, fin } ; fin() : la position du scroll où la plongée se termine (0 s'il n'y en a pas)
export function monterHero({ manifeste }) {
  const section = $('.hero'), canvas = document.createElement('canvas'), suivante = section.nextElementSibling, rail = $('.rail'); canvas.setAttribute('aria-hidden', 'true');
  $('.hero__canvas').append(canvas); section.classList.toggle('hero--door', !reduit);
  const hero = creerHero(canvas, { gsap, ScrollTrigger, section, src: tex('hero-fluide') }), plongee = hero.ok && !reduit; section.classList.toggle('hero--door', plongee);
  const reste = document.createElement('div'); reste.className = 'hero__hold'; section.append(reste);
  const longueur = () => Math.max(1, section.offsetHeight - innerHeight - reste.offsetHeight);
  const dedans = (oui) => { document.body.classList.toggle('in-hero', oui); rail.classList.toggle('is-on', !oui); };
  ScrollTrigger.create({ trigger: section, start: 'top top', end: plongee ? () => `+=${longueur() - REGLAGES.menu * innerHeight}` : '65% top', onLeave: () => dedans(false), onEnterBack: () => dedans(true), onRefresh: (e) => dedans(e.progress < 1) });
  dedans(true);
  gsap.to('.hero__corners', { opacity: 0, y: -20, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: plongee ? '8% top' : '20% top', scrub: true } });
  if (!plongee) {
    ScrollTrigger.create({ trigger: '[data-flip]', start: 'top 78%', once: true, onEnter: () => manifeste.jouer() });
    gsap.to('.hero__canvas', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true } });
    return { hero, plongee, fin: () => 0 };
  }
  let trajet = null;
  const suivre = () => { if (!trajet) return; const p = Math.min(1, Math.max(0, (scrollY - trajet.start) / longueur())); hero.voler(p * VOL_FIN); section.classList.toggle('is-open', p * VOL_FIN > 0.44); section.classList.toggle('is-through', p >= 1); };
  trajet = ScrollTrigger.create({ trigger: section, start: 'top top', end: () => `+=${section.offsetHeight - innerHeight}`, onUpdate: suivre });
  ScrollTrigger.addEventListener('refreshInit', () => { suivante.style.transform = ''; }); ScrollTrigger.addEventListener('refresh', suivre); hero.vue.onchange = suivre; suivre();
  const fin = () => trajet.start + longueur();
  // un clic sur le hero fait tout le voyage
  $('.hero__stage').addEventListener('click', (e) => { e.preventDefault(); if (scrollY < fin() - 1) lenis.scrollTo(fin() + innerHeight * 0.6, { duration: 9, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2) }); });
  return { hero, plongee, fin };
}
