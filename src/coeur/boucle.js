// La boucle des scènes. Chaque pièce sait se mesurer (mesurer), rendre la page intacte avant une mesure (lacher) et avancer d'une
// image (maj). Quand une fiche recouvre tout, elles attendent : on ne dessine jamais ce que personne ne voit.
import { ScrollTrigger, estCouverte, gsap, hauteurEcran } from './page.js';
import { battre } from './qualite.js';

export function lancerBoucle(pieces) {
  pieces = pieces.filter(Boolean); let v = innerHeight, t = 0;
  // la position telle que le navigateur l'affiche, calée sur un pixel de l'écran : sinon ce qui est épinglé tremble d'un demi-pixel (Windows à 125 %)
  const position = () => { const k = devicePixelRatio || 1; return Math.round(scrollY * k) / k; };
  const maj = (dt) => { const y = position(); for (const p of pieces) p.maj(y, v, t, dt); };
  const mesurer = () => { v = hauteurEcran(); for (const p of pieces) p.mesurer(v); maj(0); };
  ScrollTrigger.addEventListener('refreshInit', () => pieces.forEach((p) => p.lacher()));
  ScrollTrigger.addEventListener('refresh', mesurer);
  gsap.ticker.add((_, ms) => { if (estCouverte()) return; const dt = Math.min(ms, 50) / 1000; t += dt; maj(dt); });
  gsap.ticker.add((_, ms) => battre(ms));                            // en dernier : toutes les scènes de cette image se sont signalées
  mesurer();
}
