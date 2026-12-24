// Le parcours : la ligne du temps qui se remplit, et les étapes qui arrivent.
import { $, $$ } from '../coeur/outils.js';
import { ScrollTrigger, gsap, tex } from '../coeur/page.js';
import { apparaitre } from '../effets/apparaitre.js';

export function monterParcours({ images }) {
  const liste = $('[data-tl]'), rail = $('.tl__rail', liste), suivi = { trigger: liste, start: 'top 70%', end: 'bottom 60%', scrub: true };
  gsap.fromTo('.tl__fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: suivi });
  gsap.fromTo('.tl__dot', { y: 0 }, { y: () => rail.offsetHeight, ease: 'none', scrollTrigger: { ...suivi, invalidateOnRefresh: true } });
  for (const etape of $$('.tl__item', liste)) {
    const cv = $('.tl__thumb canvas', etape); $('.tl__row', etape).dataset.cursor = 'Ouvrir';
    apparaitre(images?.ajouter(cv, tex(cv.dataset.tex), { hote: $('.tl__thumb', etape), pas: 6 }), etape, 0.1);
    ScrollTrigger.create({ trigger: etape, start: 'top 62%', end: 'bottom 62%', onToggle: (e) => etape.classList.toggle('is-here', e.isActive) });
    gsap.from($$('.tl__date, .tl__main > *, .tl__cadre', etape), { y: 30, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity', scrollTrigger: { trigger: etape, start: 'top 85%' } });
  }
}
