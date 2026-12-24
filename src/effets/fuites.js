// Les fuites de lumière au bord des sections claires, qui tournent lentement au scroll.
import { gsap } from '../coeur/page.js';

const FUITES = {
  'leak--a': [
    210,
    [
      [0, 'rgba(255,59,42,0)'],
      [0.17, 'rgba(255,59,42,.85)'],
      [0.34, 'rgba(255,170,100,.8)'],
      [0.5, 'rgba(255,244,230,.9)'],
      [0.67, 'rgba(140,200,255,.75)'],
      [0.84, 'rgba(60,110,255,.6)'],
      [1, 'rgba(255,59,42,0)'],
    ],
  ],
  'leak--b': [
    30,
    [
      [0, 'rgba(90,140,255,0)'],
      [0.2, 'rgba(90,140,255,.75)'],
      [0.4, 'rgba(230,240,255,.9)'],
      [0.6, 'rgba(255,200,140,.7)'],
      [0.8, 'rgba(226,56,42,.8)'],
      [1, 'rgba(90,140,255,0)'],
    ],
  ],
};
const cacheFuites = {};
function imageFuite(e) {
  if (cacheFuites[e]) {
    return cacheFuites[e];
  }
  const t = document.createElement('canvas');
  t.width = t.height = 320;
  const n = t.getContext('2d', { willReadFrequently: true });
  const [r, i] = FUITES[e];
  const a = n.createConicGradient((r * Math.PI) / 180, 160, 160);
  i.forEach(([e, t]) => a.addColorStop(e, t));
  n.fillStyle = a;
  n.beginPath();
  n.arc(160, 160, 100, 0, 7);
  n.fill();
  const o = document.createElement('canvas');
  o.width = o.height = 320;
  const s = o.getContext('2d', { willReadFrequently: true });
  s.filter = 'blur(26px)';
  s.drawImage(t, 0, 0);
  cacheFuites[e] = new Promise((e) => o.toBlob((t) => e(URL.createObjectURL(t))));
  return cacheFuites[e];
}
export function creerFuites() {
  [
    ['#concept', 'leak--a', 'right'],
    ['#dossiers', 'leak--a', 'right'],
    ['#competences', 'leak--b', 'right'],
  ].forEach(([t, n, r]) => {
    const i = document.querySelector(t);
    if (!i) {
      return;
    }
    const a = i.querySelector('.ecrans__pin') || i;
    const o = document.createElement('i');
    o.className = `leak ${n} leak--${r}`;
    o.setAttribute('aria-hidden', 'true');
    a.prepend(o);
    imageFuite(n).then((e) => (o.style.backgroundImage = `url(${e})`));
    const s = r === 'right' ? 1 : -1;
    gsap.fromTo(
      o,
      { xPercent: s * 30, yPercent: 20, rotate: s * -25, scale: 0.8 },
      {
        xPercent: s * -10,
        yPercent: -30,
        rotate: s * 20,
        scale: 1.15,
        ease: 'none',
        scrollTrigger: { trigger: i, start: 'top bottom', end: 'bottom top', scrub: 1.2 },
      },
    );
  });
}
