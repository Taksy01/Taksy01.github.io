// Les effets posés sur toute la page : la vitesse du scroll, la barre d'avancement, l'arrivée des textes, les fondus entre sections.
import { $, $$, borne } from '../coeur/outils.js';
import { ScrollTrigger, gsap, lenis, mobile, reduit } from '../coeur/page.js';
import { brouiller, couperMots } from './texte.js';
import { creerCurseur } from './curseur.js';
import { creerFuites } from './fuites.js';
import { creerHalo } from './halo.js';

function creerVitesse(debut) {
  const calque = document.createElement('div'); calque.className = 'pfx'; calque.setAttribute('aria-hidden', 'true');
  calque.innerHTML = '<i class="pfx__vig"></i><i class="pfx__scan"></i><i class="pfx__fr pfx__fr--l"></i><i class="pfx__fr pfx__fr--r"></i><i class="pfx__bar"></i>'; document.body.append(calque);
  const barre = $('.pfx__bar', calque), grain = $('.grain'); let vitesse = 0, force = 0, pose = -1;
  const avancer = (y = lenis.scroll, fin = lenis.limit) => { const a = borne(debut() || 0, 0, fin - 1); barre.style.transform = `scaleX(${borne((y - a) / Math.max(1, fin - a)).toFixed(4)})`; };
  lenis.on('scroll', (e) => { vitesse = e.velocity || 0; avancer(e.scroll, e.limit); }); ScrollTrigger.addEventListener('refresh', () => avancer());
  gsap.ticker.add(() => {
    force += (Math.min(1, Math.abs(vitesse) / 45) - force) * 0.12; vitesse *= 0.92;
    const v = Math.round(force * 25) / 25; if (v === pose) return;
    pose = v; calque.style.setProperty('--v', v); calque.classList.toggle('is-moving', v > 0.04); if (grain) grain.style.opacity = ((0.065 + v * 0.09) * 0.38).toFixed(4);
  });
}

// entre deux sections de fonds différents, un fondu en haut de la seconde
function creerFondus() {
  const sections = $$('main > section');
  sections.forEach((s, i) => {
    const avant = sections[i - 1]; if (i < 2 || !s.classList.contains('sec') || avant.dataset.theme === s.dataset.theme || avant.classList.contains('mur')) return;
    const f = document.createElement('i'); f.className = `dissolve dissolve--${avant.dataset.theme}`; f.setAttribute('aria-hidden', 'true'); s.prepend(f); f.style.setProperty('--p', 1);
    ScrollTrigger.create({ trigger: s, start: 'top 98%', end: 'top 40%', scrub: true, onUpdate: (e) => f.style.setProperty('--p', (Math.round((1 - e.progress) * 40) / 40).toFixed(3)) });
  });
}

function animerTextes() {
  for (const tete of $$('.sec__head, .ecrans__head')) {
    if (tete.closest('.concept--scroll')) continue;                  // Présentation est pilotée par le scroll
    for (const el of $$('.idx, .eyebrow', tete)) ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => brouiller(el, { duration: 0.9 }) });
  }
  for (const p of $$('.sec__lede, .ecrans__lede')) gsap.from(couperMots(p), { opacity: 0, yPercent: 60, duration: 0.8, ease: 'power3.out', stagger: 0.018, scrollTrigger: { trigger: p, start: 'top 88%' } });
  for (const a of $$('.links a, .chip')) {
    const cible = [...a.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ? a : $('span:not(.btn__ic)', a);
    if (cible) a.addEventListener('pointerenter', () => brouiller(cible, { duration: 0.45 }));
  }
}

// debut : la position du scroll où commence vraiment la page (la fin de la plongée du hero)
export function creerEffetsPage({ debut }) {
  ScrollTrigger.create({ start: 80, end: 'max', onToggle: (e) => document.body.classList.toggle('scrolled', e.isActive) });
  if (!reduit) creerFuites();
  for (const titre of $$('section[data-theme="dark"] .title, .ecrans__title, .contact__big')) if (!titre.closest('.mur')) gsap.to(creerHalo(titre), { v: 0.6, duration: 1.6, ease: 'power2.out', delay: 0.6, scrollTrigger: { trigger: titre, start: 'top 75%' } });
  // les sections loin de l'écran : leurs animations CSS sont en pause
  const guet = new IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting)), { rootMargin: '200px 0px' }); for (const s of $$('main > section, .foot')) guet.observe(s);
  creerVitesse(debut); creerFondus(); animerTextes();
  if (!mobile && !reduit) { const anneau = document.createElement('div'); anneau.className = 'cring'; anneau.setAttribute('aria-hidden', 'true'); document.body.append(anneau); creerCurseur({ gsap, el: anneau }); }
}
