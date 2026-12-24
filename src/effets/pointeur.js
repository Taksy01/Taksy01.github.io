// Le point qui suit la souris et son étiquette (« Ouvrir », « Glisser »…), l'horloge du haut, et la grille (touche G).
import { $, deuxChiffres } from '../coeur/outils.js';
import { gsap } from '../coeur/page.js';

export function creerPointeur() {
  const point = $('.cursor'), nom = $('.cursor__label'), x = gsap.quickTo(point, 'x', { duration: 0.35, ease: 'power3.out' }), y = gsap.quickTo(point, 'y', { duration: 0.35, ease: 'power3.out' });
  addEventListener('pointermove', (e) => { x(e.clientX); y(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', ({ target: t }) => {
    point.classList.toggle('is-hover', !!t.closest('a, button, input, [data-folder]') && !t.closest('.hero'));
    const texte = t.closest('[data-cursor]')?.dataset.cursor; point.classList.toggle('has-label', !!texte); if (texte) nom.textContent = texte;
  });
}
export function creerHorloge() {
  const el = $('[data-clock]'); let vu = '';
  setInterval(() => { const d = new Date(), t = `Laval — ${[d.getHours(), d.getMinutes(), d.getSeconds()].map(deuxChiffres).join(':')}`; if (t !== vu) el.textContent = vu = t; }, 250);
}
export const creerGrille = () => addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'g' && !e.target.closest('input, textarea')) document.body.classList.toggle('show-grid'); });
