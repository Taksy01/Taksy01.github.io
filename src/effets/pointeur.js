// Le point qui suit la souris et son étiquette (« Ouvrir », « Glisser »…), et la grille (touche G).
import { $ } from '../coeur/outils.js';
import { gsap } from '../coeur/page.js';

export function creerPointeur() {
  const point = $('.cursor'), nom = $('.cursor__label'), x = gsap.quickTo(point, 'x', { duration: 0.35, ease: 'power3.out' }), y = gsap.quickTo(point, 'y', { duration: 0.35, ease: 'power3.out' });
  addEventListener('pointermove', (e) => { x(e.clientX); y(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', ({ target: t }) => {
    point.classList.toggle('is-hover', !!t.closest('a, button, input, [data-folder]') && !t.closest('.hero'));
    const texte = t.closest('[data-cursor]')?.dataset.cursor; point.classList.toggle('has-label', !!texte); if (texte) nom.textContent = texte;
  });
}
export const creerGrille = () => addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'g' && !e.target.closest('input, textarea')) document.body.classList.toggle('show-grid'); });
