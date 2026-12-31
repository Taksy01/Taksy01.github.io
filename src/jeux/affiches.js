// Les jeux terminés : six affiches côte à côte sur toute la largeur, coupées en biais. Celle qu'on vise s'ouvre, les autres se serrent.
// Tout est calculé à partir de cinq frontières, chacune tenue par un ressort : les coupes restent jointes pendant le mouvement.
import { borne, melanger as mix } from '../coeur/outils.js';
import { reduit } from '../coeur/page.js';

const RAIDEUR = 74, FREIN = 2 * Math.sqrt(RAIDEUR), REPOS = 4.8;      // ressort sans rebond ; secondes avant de passer à l'affiche suivante
// infos : pour chaque affiche { r: largeur sur hauteur, ferme: ce qu'on garde au centre quand elle est serrée, ouvre: quand elle est ouverte }
export function monterAffiches(hote, infos, racine) {
  const cases = [...hote.children], n = cases.length, images = cases.map((c) => c.firstElementChild), debout = matchMedia('(max-width: 760px)'); let ouverte = 0, W = 0, H = 0, biais = 0, serre = 0, vu = false, tenu = false, attend = REPOS, passe = 0, image = 0;
  const bords = Array.from({ length: n - 1 }, () => ({ x: 0, v: 0 }));
  const cible = (i) => (i + 1) * serre + (i >= ouverte ? W - n * serre : 0);
  function mesurer() { W = hote.clientWidth; H = hote.clientHeight; biais = H * 0.17; serre = W * 0.066; bords.forEach((b, i) => { b.x = cible(i); b.v = 0; }); poser(); }
  function poser() {
    if (debout.matches) { cases.forEach((c, i) => { c.style.clipPath = images[i].style.transform = images[i].style.width = ''; }); return; }
    const large = W - (n - 1) * serre;
    cases.forEach((c, i) => {
      const g = i ? bords[i - 1].x + 2 : -biais, d = i < n - 1 ? bords[i].x - 2 : W + biais, s = biais / 2, o = borne((d - g - serre) / (large - serre)), f = infos[i], w = Math.max(H * f.r, (large + biais) * 1.002);
      // le biais penche comme « / » : le haut part à droite, le bas à gauche
      c.style.clipPath = `polygon(${i ? g + s : 0}px 0, ${i < n - 1 ? d + s : W}px 0, ${i < n - 1 ? d - s : W}px 100%, ${i ? g - s : 0}px 100%)`;
      const a = Math.max(0, g - s), b = Math.min(W, d + s), x = borne((Math.max(0, g) + Math.min(W, d)) / 2 - w * mix(f.ferme, f.ouvre, o), b - w, a);
      images[i].style.width = `${w}px`; images[i].style.transform = `translate3d(${x}px, -50%, 0)`;
    });
  }
  const tourner = (t) => {
    image = vu ? requestAnimationFrame(tourner) : 0; const dt = Math.min(0.033, (t - passe) / 1000); passe = t; if (debout.matches) return;
    if (!tenu && !reduit && !document.hidden && (attend -= dt) <= 0) ouvrir((ouverte + 1) % n);
    let bouge = false; bords.forEach((b, i) => { const c = cible(i); if (Math.abs(c - b.x) < 0.1 && Math.abs(b.v) < 1) { if (b.x !== c) { b.x = c; b.v = 0; bouge = true; } return; } bouge = true; if (reduit) { b.x = c; return; } b.v += ((c - b.x) * RAIDEUR - b.v * FREIN) * dt; b.x += b.v * dt; }); if (bouge) poser();
  };
  function ouvrir(i) { attend = REPOS; if (i === ouverte) return; ouverte = i; cases.forEach((c, k) => { c.classList.toggle('ouverte', k === i); c.setAttribute('aria-pressed', k === i); }); }
  cases.forEach((c, i) => { c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { tenu = true; ouvrir(i); } }); c.addEventListener('click', () => ouvrir(i)); c.addEventListener('focus', () => { if (c.matches(':focus-visible')) { tenu = true; ouvrir(i); } }); c.addEventListener('blur', () => { tenu = false; }); });
  hote.addEventListener('pointerleave', () => { tenu = false; attend = REPOS; });
  const oeil = new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu && !image) { passe = performance.now(); image = requestAnimationFrame(tourner); } }, { root: racine }); oeil.observe(hote);
  const taille = new ResizeObserver(mesurer); taille.observe(hote);
  return () => { vu = false; cancelAnimationFrame(image); oeil.disconnect(); taille.disconnect(); };
}
