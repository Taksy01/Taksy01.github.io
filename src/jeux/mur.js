// Les autres jeux : un mur de jaquettes courbé, vu de l'intérieur, qui tourne lentement et qu'on fait glisser à la main.
import { borne, melanger as mix } from '../coeur/outils.js';
import { reduit } from '../coeur/page.js';

const VITESSE = 2.6;                                        // degrés par seconde, au repos
export function monterMur(mur, racine) {
  const anneau = mur.firstElementChild, faces = [...anneau.children], n = faces.length, pas = 360 / n; let angle = 0, elan = reduit ? 0 : -VITESSE, pose = 1, vu = false, tient = null, survole = false, passe = 0, image = 0;
  faces.forEach((f, i) => f.style.setProperty('--a', `${i * pas}deg`));
  function placer() { anneau.style.setProperty('--tour', `${angle}deg`); faces.forEach((f, i) => { const a = Math.abs((((i * pas + angle) % 360) + 540) % 360 - 180), cache = a > 82; if (f.cache !== cache) { f.cache = cache; f.style.visibility = cache ? 'hidden' : ''; } }); }
  // un pixel de souris fait avancer le mur d'un pixel, là où il est le plus proche
  const parPixel = () => pas / (faces[0].offsetWidth * 1.06);
  mur.addEventListener('pointerdown', (e) => { if (e.button) return; tient = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), v: 0, glisse: e.pointerType === 'mouse' }; if (tient.glisse) { mur.setPointerCapture(e.pointerId); mur.classList.add('tenu'); } });
  mur.addEventListener('pointermove', (e) => {
    if (!tient || e.pointerId !== tient.id) return; const dx = e.clientX - tient.x; if (!tient.glisse) { if (Math.abs(dx) < 8) return; tient.glisse = true; mur.setPointerCapture(e.pointerId); }
    const t = performance.now(), d = dx * parPixel(); angle += d; tient.v = mix(tient.v, d / Math.max(0.004, (t - tient.t) / 1000), 0.35); tient.x = e.clientX; tient.t = t; placer();
  });
  const lacher = (e) => { if (!tient || e.pointerId !== tient.id) return; if (performance.now() - tient.t < 90) elan = borne(tient.v, -160, 160); tient = null; mur.classList.remove('tenu'); };
  mur.addEventListener('pointerup', lacher); mur.addEventListener('pointercancel', lacher);
  mur.addEventListener('pointerenter', (e) => { survole = e.pointerType === 'mouse'; }); mur.addEventListener('pointerleave', () => { survole = false; });
  mur.addEventListener('keydown', (e) => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return; e.preventDefault(); elan = d * pas * 1.7; });
  const tourner = (t) => { image = vu ? requestAnimationFrame(tourner) : 0; const dt = Math.min(0.05, (t - passe) / 1000); passe = t; if (tient?.glisse) return; const but = reduit || survole ? 0 : -VITESSE; elan = mix(but, elan, Math.exp(-dt * 1.7)); if (Math.abs(elan) < 0.02) return; angle += elan * dt; placer(); };
  const oeil = new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu && !image) { passe = performance.now(); image = requestAnimationFrame(tourner); } }, { root: racine, rootMargin: '10% 0px' }); oeil.observe(mur); placer();
  return () => { vu = false; cancelAnimationFrame(image); oeil.disconnect(); };
}
