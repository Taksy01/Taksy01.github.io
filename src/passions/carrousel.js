// Le carrousel des passions : on glisse, on clique sur les côtés, ou on se sert des flèches.
import { $, $$, borne, poseur } from '../coeur/outils.js';
import { ScrollTrigger, estCouverte, gsap } from '../coeur/page.js';

export function creerCarrousel({ section, atelier }) {
  const zone = $('[data-drag]', section), bande = $('[data-reel]', section), cartes = $$('[data-shot]', bande), N = cartes.length;
  const nav = $('.pnav', section), fleches = $$('[data-car]', section), traits = $$('[data-aller]', section);
  const vues = cartes.map((c) => { const el = $('canvas', c); return { el, c2: el.getContext('2d') }; });
  const poserBande = poseur(bande), poserCarte = cartes.map(poseur), poserTrait = traits.map(poseur);

  let gauche = [], large = [], pas = 1;
  const mesurer = () => { gauche = cartes.map((c) => c.offsetLeft); large = cartes.map((c) => c.offsetWidth); pas = N > 1 ? gauche[1] - gauche[0] : innerWidth; };
  mesurer(); addEventListener('resize', mesurer); new ResizeObserver(mesurer).observe(bande);

  let pos = 0, but = 0, vitesse = 0, actif = false, choisie = -1, prise = null, glisse = 0, image = 0;      // pos : 0 pour la première carte, 1 pour la deuxième…
  const aller = (n) => { but = borne(n, 0, N - 1); };
  atelier.aller = (n) => { but = pos = n; vitesse = 0; };
  ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onToggle: (e) => { actif = e.isActive; } });

  /* ---- la main, les flèches, le clavier */
  fleches.forEach((f) => f.addEventListener('click', () => aller(Math.round(but) + +f.dataset.car)));
  traits.forEach((t, n) => t.addEventListener('click', () => aller(n)));
  zone.addEventListener('pointerdown', (e) => { if (e.button === 0) { prise = { x: e.clientX, pos, t: performance.now(), v: 0 }; glisse = 0; section.classList.add('is-grab'); } });
  zone.addEventListener('pointermove', (e) => {
    if (!prise) return;
    const dx = e.clientX - prise.x; if (glisse <= 6 && Math.abs(dx) > 6) zone.setPointerCapture(e.pointerId); glisse = Math.max(glisse, Math.abs(dx));
    const t = performance.now(), p = prise.pos - dx / pas; prise.v = ((p - but) / Math.max(1, t - prise.t)) * 16; prise.t = t;
    but = p < 0 ? p * 0.35 : p > N - 1 ? N - 1 + (p - N + 1) * 0.35 : p;                    // aux deux bouts, ça résiste
  });
  const lacher = () => { if (prise) { aller(Math.round(but + prise.v * 6)); prise = null; section.classList.remove('is-grab'); } };
  zone.addEventListener('pointerup', lacher); zone.addEventListener('pointercancel', lacher);
  // un clic sur une carte de côté l'amène au centre ; seule celle du centre s'ouvre
  cartes.forEach((c, n) => c.addEventListener('click', (e) => { const cote = n !== Math.round(pos); if (glisse > 6 || cote) { e.stopPropagation(); e.preventDefault(); } if (glisse <= 6 && cote) aller(n); }, true));
  zone.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') aller(Math.round(but) + 1); if (e.key === 'ArrowLeft') aller(Math.round(but) - 1); });
  zone.tabIndex = 0; zone.dataset.cursor = 'Glisser'; for (const c of cartes) c.dataset.cursor = 'Ouvrir';

  gsap.from('#passions .pnav__rond, #passions .pnav__nom, #passions .pnav__pas', { y: 16, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, clearProps: 'all', scrollTrigger: { trigger: section, start: 'top 60%' } });

  function choisir(n) {
    choisie = n; nav.dataset.n = n; cartes.forEach((c, i) => c.classList.toggle('on', i === n));
    traits.forEach((t, i) => { if (i === n) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    for (const f of fleches) {
      const c = cartes[n + +f.dataset.car]; f.disabled = !c; if (!c) continue;
      $('.pnav__nom', f).textContent = c.dataset.name; f.setAttribute('aria-label', (f.dataset.car < 0 ? 'Passion précédente : ' : 'Passion suivante : ') + c.dataset.name);
    }
  }
  // La carte du centre est dessinée à chaque image. Celles des côtés, sombres et de biais, à tour de rôle : avant, elles tombaient
  // toutes les deux sur la même image, une sur deux, et le carrousel saccadait.
  function dessiner() {
    const { sujets, qualite } = atelier, t = atelier.temps(), bouge = Math.abs(but - pos) > 0.01 || !!prise, tour = qualite.niveau >= 2 && !bouge ? 4 : 2; image++;
    cartes.forEach((_, n) => {
      const d = Math.abs(n - pos), oui = d < 0.5 ? bouge || image % qualite.cadence === 0 : d < 1.3 && image % tour === (n >> 1) % tour;
      if (oui) sujets[n].dessiner(vues[n].el, vues[n].c2, t);
    });
  }
  gsap.ticker.add(() => {
    if (!actif || estCouverte()) return;
    const avant = pos; pos += (but - pos) * (prise ? 0.25 : 0.075); if (Math.abs(but - pos) < 1e-4) pos = but; vitesse += ((pos - avant) * 60 - vitesse) * 0.1;
    const x = innerWidth / 2 - gauche[0] - large[0] / 2 - pos * pas; poserBande('transform', `translate3d(${x.toFixed(1)}px,0,0) skewX(${(-vitesse * 2.2).toFixed(2)}deg)`);
    let proche = 0, ecart = 1e9;
    cartes.forEach((_, n) => {
      const d = (gauche[n] + x + large[n] / 2 - innerWidth / 2) / innerWidth, a = Math.abs(d), p = poserCarte[n]; if (a < ecart) { ecart = a; proche = n; }
      p('transform', `translateZ(${(-a * 520).toFixed(1)}px) rotateY(${(-d * 38).toFixed(2)}deg)`); p('--px', `${(d * -14).toFixed(2)}%`); p('--f', Math.max(0, 1 - a * 1.6).toFixed(3));
    });
    if (!atelier.arret) dessiner();
    traits.forEach((_, n) => poserTrait[n]('--p', Math.min(atelier.arret ? 0.98 : 1, Math.max(0, 1 - Math.abs(pos - n))).toFixed(2)));
    if (proche !== choisie) choisir(proche);
  });
}
