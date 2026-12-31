// « 100 % » : le nombre monte de 0 à 100 pendant qu'un trait se remplit au-dessus des affiches, d'un bord à l'autre de l'écran.
// Joué une fois, quand le titre arrive à l'écran. Sans animation, tout est déjà plein.
import { reduit } from '../coeur/page.js';

const DUREE = 1900, adoucir = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
export function monterCent(nombre, trait, racine) {
  if (reduit) return () => {};
  let image = 0, debut = 0; const montrer = (p) => { nombre.textContent = `${Math.round(p * 100)}\u00a0%`; trait.style.setProperty('--plein', p); };
  const avancer = (t) => { debut ||= t; const p = Math.min(1, (t - debut) / DUREE); montrer(adoucir(p)); if (p < 1) image = requestAnimationFrame(avancer); else trait.classList.add('plein'); };
  const oeil = new IntersectionObserver(([x]) => { if (x.isIntersecting) { oeil.disconnect(); image = requestAnimationFrame(avancer); } }, { root: racine, rootMargin: '0px 0px -30% 0px' });
  montrer(0); oeil.observe(trait); return () => { oeil.disconnect(); cancelAnimationFrame(image); };
}
