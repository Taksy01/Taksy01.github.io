import { ScrollTrigger, gsap } from '../coeur/page.js';

// une peinture s'allume pastille par pastille quand son bloc entre dans l'écran
export const apparaitre = (vue, bloc, delay = 0) => vue && ScrollTrigger.create({
  trigger: bloc, start: 'top 98%', once: true, onEnter: () => vue.quandPrete(() => gsap.to(vue, { reveal: 1, duration: 0.85, delay, ease: 'power2.out' })),
});
