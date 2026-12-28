// La scène de Shape Madness : trois ennemis, le canon et ses tirs, figés. Le canon se tourne vers le pointeur ; l'ennemi visé réagit.
import { $, $$ } from '../coeur/outils.js';
import { gsap, reduit } from '../coeur/page.js';

const LIMITE = 84; // le canon ne tire pas derrière lui, en degrés
const TIRS = 9;

export function animerScene(el) {
  if (!el) {
    return;
  }
  const canon = $('.scene__canon', el);
  const tirs = $('.scene__tirs', canon);
  tirs.innerHTML = Array.from({ length: TIRS }, () => '<img src="./jeu/ball.webp" alt="" draggable="false" />').join('');
  const balles = [...tirs.children];
  const ennemis = $$('.scene__ennemi', el);
  const etat = { a: 0 };
  let vise = null;

  const centre = (e) => [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2];
  const angle = (x, y) => {
    const [cx, cy] = centre(canon);
    return Math.max(-LIMITE, Math.min(LIMITE, (Math.atan2(x - cx, cy - y) * 180) / Math.PI));
  };
  const poser = () => {
    const [cx, cy] = centre(canon);
    const r = (etat.a * Math.PI) / 180;
    const dir = [Math.sin(r), -Math.cos(r)];
    let touche = null;
    let fin = Infinity;
    ennemis.forEach((e) => {
      const [x, y] = centre(e);
      const loin = (x - cx) * dir[0] + (y - cy) * dir[1];
      const ecart = Math.abs((x - cx) * dir[1] - (y - cy) * dir[0]);
      const rayon = e.offsetWidth * 0.42;
      if (loin > 0 && ecart < rayon && loin < fin) {
        fin = loin - Math.sqrt(rayon * rayon - ecart * ecart);
        touche = e;
      }
    });
    canon.style.transform = `rotate(${etat.a.toFixed(2)}deg)`;
    // les tirs s'arrêtent sur l'ennemi
    const pas = canon.offsetWidth * 0.78;
    balles.forEach((b, i) => {
      const d = canon.offsetWidth * 1.12 + i * pas;
      b.style.transform = `translate(-50%, ${(-d).toFixed(1)}px)`;
      b.style.opacity = d < fin ? 1 : 0;
    });
    ennemis.forEach((e) => e.classList.toggle('est-vise', e === touche));
  };
  const tourner = (a, vite) => gsap.to(etat, { a, duration: reduit || vite ? 0 : 0.45, ease: 'power3.out', overwrite: true, onUpdate: poser });
  const suivre = (ev) => {
    const b = el.getBoundingClientRect();
    const k = el.offsetWidth / b.width;
    vise = [((ev.clientX - b.left) * k) / el.offsetWidth, ((ev.clientY - b.top) * k) / el.offsetHeight];
    tourner(angle(vise[0] * el.offsetWidth, vise[1] * el.offsetHeight));
  };
  el.addEventListener('pointermove', suivre);
  el.addEventListener('pointerdown', suivre);
  // au départ, et quand la taille change : le pentagone, ou le dernier point visé
  new ResizeObserver(() => {
    if (el.offsetWidth) {
      tourner(vise ? angle(vise[0] * el.offsetWidth, vise[1] * el.offsetHeight) : angle(...centre(ennemis[2])), true);
      poser();
    }
  }).observe(el);
}
