// La page Jeux vidéo : un paysage d'Elden Ring, les six jeux terminés à 100 %, puis les jeux que j'ai faits.
// Tout est du HTML d'abord ; sans WebGL, les images restent fixes et la page entière.
import { $, $$, borne, melanger as mix } from '../coeur/outils.js';
import { reduit } from '../coeur/page.js';
import { DOSSIER, JEUX, MONDE } from './donnees.js';

const total = JEUX.reduce((a, j) => a + j.succes, 0);
const html = () => `
  <section class="jv__monde" aria-labelledby="jv-titre">
    <div class="jv__image"><img src="${DOSSIER}${MONDE}.webp" alt="Un paysage d’Elden Ring, une colline couverte de tombes et un château dans la brume" decoding="async"/><canvas data-jv-monde aria-hidden="true"></canvas></div>
    <div class="jv__lieu"><h3 id="jv-titre">Elden Ring, Sekiro et Dark Souls</h3><i></i>
      <p>Des jeux connus pour leur difficulté, tous créés par le studio japonais FromSoftware. J’en ai terminé six à 100 %, soit ${total} succès.</p>
      <p class="jv__note">Un succès récompense un défi précis, comme battre un boss ou trouver un objet caché. À 100 %, tous les défis du jeu sont réussis.</p></div>
  </section>
  <section class="jv__liste" aria-labelledby="jv-six"><canvas data-jv-fond aria-hidden="true"></canvas>
    <div class="wrap jv__menu">
      <div class="jv__noms"><h3 id="jv-six">Six jeux à 100 %</h3>
        <div role="tablist" aria-orientation="vertical" aria-labelledby="jv-six">${JEUX.map((j, i) => `<button type="button" role="tab" id="jv-o${i}" aria-controls="jv-jeu" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-jeu="${i}">${j.nom}</button>`).join('')}</div></div>
      <div class="jv__details" id="jv-jeu" role="tabpanel" aria-labelledby="jv-o0">${JEUX.map((j, i) => `<div class="jv__jeu${i ? '' : ' la'}" ${i ? 'aria-hidden="true"' : ''}>
        <h4>${j.nom}</h4><p>${j.texte}</p>
        <dl><div><dt>Terminé à 100 % le</dt><dd>${j.date}</dd></div><div><dt>Succès</dt><dd>${j.succes} sur ${j.succes}</dd></div><div><dt>Temps de jeu</dt><dd${j.heures ? `>${j.heures} heures` : ' class="jv__trou">à compléter'}</dd></div></dl>
        ${j.image ? '' : '<span class="jv__trou jv__attente">Emplacement de ta capture</span>'}</div>`).join('')}</div>
    </div>
  </section>
  <section class="jv__fin" aria-labelledby="jv-faits"><canvas data-jv-fin aria-hidden="true"></canvas>
    <div class="wrap"><h3 id="jv-faits">Les jeux que j’ai faits</h3><i></i>
      <p>J’ai conçu trois jeux complets, un jeu de tir sur Android, un jeu de minage en ligne et un jeu de parcours chronométré.</p>
      <p>En Terminale, j’ai programmé CyberShotMan, un jeu de tir en Python. Sa suite, réalisée en équipe à l’IUT, se joue sur Wii.</p>
      <p class="jv__credit">Images d’Elden Ring © Bandai Namco Entertainment, FromSoftware</p></div>
  </section>`;

const PLANS = [...['ciel', 'fond', 'devant'].map((n) => (matchMedia('(max-width: 760px)').matches ? `${n}-m` : n)), 'devant-relief'];
let avance = null;                                          // compilé dès le survol de la carte
export function preparerJeux() {
  avance ??= import('./scenes.js').then((m) => m.creerScenes()).then((w) => { if (w) { PLANS.forEach((n) => w.image(n)); JEUX.forEach((j) => w.image(j.image)); } return w; }).catch(() => null);
  return avance;
}

export function monterJeux(hote, e, { racine }) {
  const boite = document.createElement('div'); boite.className = 'jv'; boite.innerHTML = html(); hote.classList.add('fp__page--jeux'); hote.prepend(boite);
  const q = (n) => $(`[data-jv-${n}]`, boite), cMonde = q('monde'), cFond = q('fond'), cFin = q('fin'), ctx = new Map([cMonde, cFond, cFin].map((c) => [c, c.getContext('2d')]));
  const onglets = $$('[data-jeu]', boite), fiches = $$('.jv__jeu', boite), details = $('.jv__details', boite), petit = matchMedia('(max-width: 760px)').matches;
  let W3 = null, vivant = true, lance = false, temps = 20, passe = 0, sale = true, voulu = 0, de = 0, vers = 0, p = 1, fin = 1, lent = 12, souris = [0, 0], oeil = [0, 0]; const vus = new Set();

  /* ---- la liste */
  function choisir(n) {
    if (n === voulu) return; voulu = n; sale = true; onglets.forEach((b, i) => { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1; }); details.setAttribute('aria-labelledby', `jv-o${n}`);
    fiches.forEach((f, i) => { f.classList.toggle('la', i === n); f.toggleAttribute('aria-hidden', false); if (i !== n) f.setAttribute('aria-hidden', 'true'); });
  }
  onglets.forEach((b, i) => {
    b.addEventListener('click', () => choisir(i)); b.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') choisir(i); });
    b.addEventListener('keydown', (ev) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key], n = ev.key === 'Home' ? 0 : ev.key === 'End' ? JEUX.length - 1 : d ? (i + d + JEUX.length) % JEUX.length : -1; if (n < 0) return; ev.preventDefault(); choisir(n); onglets[n].focus({ preventScroll: true }); });
  });

  /* ---- la souris déplace un peu le regard */
  const monde = $('.jv__monde', boite); monde.addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'mouse') return; const b = monde.getBoundingClientRect(); souris = [(ev.clientX - b.left) / b.width * 2 - 1, (ev.clientY - b.top) / b.height * 2 - 1]; }); monde.addEventListener('pointerleave', () => { souris = [0, 0]; });

  /* ---- ce qu'on voit */
  const oeilleton = new IntersectionObserver((l) => { for (const x of l) { if (x.isIntersecting) vus.add(x.target); else vus.delete(x.target); } sale = true; }, { root: racine, rootMargin: '10% 0px' }); [cMonde, cFond, cFin].forEach((c) => oeilleton.observe(c));
  const arrive = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { arrive.unobserve(x.target); x.target.classList.add('vu'); } }, { root: racine, threshold: 0.35 }); $$('.jv__lieu, .jv__fin .wrap', boite).forEach((x) => arrive.observe(x));

  /* ---- le dessin */
  function toile(c, max) { const w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(max * fin / (w * h))), a = Math.max(1, Math.round(w * k)), b = Math.max(1, Math.round(h * k)); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } return [a, b]; }
  function dessiner(dt) {
    const k = (v) => (reduit ? 1 : 1 - Math.exp(-dt * v)), n = petit ? 0.45 : 1;
    if (vus.has(cMonde)) {
      const plans = PLANS.map((n) => W3.image(n)), seul = [Math.sin(temps * 0.13) * 0.25, 0]; oeil = oeil.map((a, i) => mix(a, reduit ? 0 : (souris[i] * 0.75 + seul[i]) * (i ? -0.012 : -0.024), k(2.2)));
      if (plans.every((x) => x.la)) { const [w, h] = toile(cMonde, 1.9e6); W3.monde(ctx.get(cMonde), w, h, temps, { plans, vue: [mix(0.36, 0.5, borne((w / h - 0.6) / 0.9)), 0.5, 0.965], oeil, nombre: Math.round(90 * n) }); cMonde.classList.add('pret'); }
    }
    if (p < 1) { p = reduit ? 1 : Math.min(1, p + dt / 1.4); if (p === 1) de = vers; }
    if (p === 1 && voulu !== vers) { de = vers; vers = voulu; p = reduit ? 1 : 0; }
    if (vus.has(cFond)) { const [w, h] = toile(cFond, 1.5e6), x = p * p * (3 - 2 * p); W3.jeux(ctx.get(cFond), w, h, temps, { de: JEUX[de], vers: JEUX[vers], p: x, large: cFond.clientWidth > 760, nombre: Math.round(46 * n) }); }
    if (vus.has(cFin)) { const [w, h] = toile(cFin, 9e5); W3.fin(ctx.get(cFin), w, h, temps, Math.round(80 * n)); }
  }
  const image = (t) => {
    if (!vivant) return; requestAnimationFrame(image); const ms = t - passe, dt = Math.min(0.05, ms / 1000); passe = t; if (!W3 || document.hidden) return; if (W3.perdu()) { sansWebgl(); return; }
    if (vus.size && ms < 200) { lent = mix(lent, ms, 0.03); if (lent > 24 && fin > 0.35) { fin *= 0.7; lent = 10; } }      // si la machine peine, l'image s'allège d'un cran
    if (!reduit) temps += dt; else if (!sale && $('img', monde).complete && cMonde.classList.contains('pret')) return; sale = false; dessiner(dt);
  };
  function sansWebgl() { W3?.detruire(); W3 = null; avance = null; boite.classList.add('jv--fixe'); }
  requestAnimationFrame(image); const surTaille = () => { sale = true; }; addEventListener('resize', surTaille);
  return {
    async eclairer() { if (lance) return; lance = true; const w = await preparerJeux(); if (!vivant) return; if (!w) { sansWebgl(); return; } W3 = w; sale = true; boite.classList.add('jv--gl'); },
    detruire() { vivant = false; oeilleton.disconnect(); arrive.disconnect(); removeEventListener('resize', surTaille); if (W3) { W3.detruire(); avance = null; } W3 = null; },
  };
}
