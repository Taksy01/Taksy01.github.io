// L'écran de chargement. La scène vit dans son propre worker (public/chargement.js) ; ici on ne fait que lui parler.
import { $ } from '../coeur/outils.js';
import { gsap, reduit } from '../coeur/page.js';

export function creerEcran() {
  const boot = $('.boot'); if (!boot) return { avancer() {}, depuis: () => 1e9, async ouvrir(fn) { fn(); } };
  const scene = window.__chargement || {}, nombre = $('.boot__num', boot), barre = $('.boot__barre i', boot), t0 = performance.now(); let p = 0;
  if (!scene.actif) boot.classList.add('is-simple'); scene.surEchec = () => boot.classList.add('is-simple');
  return {
    depuis: () => performance.now() - t0,
    avancer(x) { p = Math.max(p, Math.min(1, x)); nombre.textContent = `${(p * 100).toFixed(2).replace('.', ',')}%`; barre.style.transform = `scaleX(${p})`; if (scene.actif) scene.dit({ p }); },
    // surOuverture : dès qu'on voit le hero derrière ; la promesse se tient quand l'écran a disparu
    ouvrir: (surOuverture) => new Promise((ok) => {
      let ouvert = false, fini = false, fond = false;
      // le worker s'arrête bien après le retrait de l'écran : coupé au même instant, son canvas plein écran peut clignoter en blanc
      const ouvre = () => { if (!ouvert) { ouvert = true; surOuverture(); } }, fin = () => { if (!fini) { fini = true; ouvre(); boot.remove(); setTimeout(() => scene.fin?.(), 1500); ok(); } };
      const fondre = () => { if (fond || fini) return; fond = true; boot.classList.remove('is-ouvert'); ouvre(); gsap.to(boot, { opacity: 0, duration: 0.6, ease: 'power1.inOut', onComplete: fin }); };
      if (reduit || !scene.actif) { fondre(); return; }
      scene.surOuvre = ouvre; scene.surFini = fin; scene.surEchec = fondre; boot.classList.add('is-ouvert'); scene.dit({ ouvrir: 1 });
      setTimeout(() => ouvert || fondre(), 3000); setTimeout(fin, 8000);      // un worker muet ne bloque jamais la page
    }),
  };
}
