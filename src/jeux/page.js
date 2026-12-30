// La page Jeux vidéo : une grande illustration par jeu, l'une après l'autre, puis les jeux qu'Alexandre a faits.
// Tout est du HTML d'abord ; sans WebGL, les images restent fixes et la page entière.
import { $, $$, melanger as mix } from '../coeur/outils.js';
import { VIDEO, reduit } from '../coeur/page.js';
import { DOSSIER, JEUX, LES_MIENS, PROFIL } from './donnees.js';

const steam = '<i class="jv__steam" aria-hidden="true"></i>';
const html = () => `${JEUX.map((j, i) => `
  <section class="jv__jeu${i ? '' : ' jv__jeu--grand'}" data-jeu="${i}" aria-label="${j.nom}"><img src="${DOSSIER}${j.image}.webp" alt="L’illustration officielle de ${j.nom}" ${i ? 'loading="lazy"' : ''} decoding="async"/><canvas aria-hidden="true"></canvas>
    ${i ? '' : `<a class="jv__profil" href="${PROFIL.lien}" target="_blank" rel="noopener"><img src="${DOSSIER}${PROFIL.image}.webp" alt="" width="44" height="44"/><span><b>${PROFIL.nom}</b><span>${steam}Mon profil Steam</span></span></a>`}
    <p class="jv__succes${j.enHaut ? ' jv__succes--haut' : ''}">${steam}<b>${j.succes} succès sur ${j.succes}</b>${j.heures ? `<span>${j.heures} heures de jeu</span>` : ''}</p>
  </section>`).join('')}
  <section class="jv__miens" aria-labelledby="jv-miens"><h3 id="jv-miens">Et ceux que je développe</h3>
    <div>${LES_MIENS.map(([nom, v]) => `<figure><video muted loop playsinline preload="none" poster="${VIDEO}${v}.jpg" src="${VIDEO}${v}.mp4" aria-hidden="true"></video><figcaption>${nom}</figcaption></figure>`).join('')}</div>
    <p class="jv__credit">Illustrations © FromSoftware, Bandai Namco Entertainment, Activision</p></section>`;

const petit = () => matchMedia('(max-width: 760px)').matches, fichier = (j) => (j.plan && petit() ? `${j.image}-m` : j.image);
let avance = null;                                          // compilé dès le survol de la carte
export function preparerJeux() {
  avance ??= Promise.all([import('./scenes.js').then((m) => m.creerScenes()), document.fonts.load('900 100px "Archivo Titre"', 'ÉA').catch(() => {})]).then(([w]) => { if (w) { w.image(fichier(JEUX[0])); w.image(JEUX[0].plan); } return w; }).catch(() => null);
  return avance;
}

export function monterJeux(hote, e, { racine }) {
  const boite = document.createElement('div'); boite.className = 'jv'; boite.innerHTML = html(); hote.classList.add('fp__page--jeux'); hote.prepend(boite);
  const bandes = $$('[data-jeu]', boite).map((s, i) => ({ s, c: $('canvas', s), x: $('canvas', s).getContext('2d'), jeu: JEUX[i], i, p: reduit ? 1 : 0, vue: false, lance: reduit, souris: [0, 0], oeil: [0, 0] }));
  let W3 = null, vivant = true, lance = false, temps = 20, passe = 0, sale = true, fin = 1, lent = 12;

  for (const q of bandes) { q.s.addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'mouse') return; const b = q.s.getBoundingClientRect(); q.souris = [(ev.clientX - b.left) / b.width * 2 - 1, (ev.clientY - b.top) / b.height * 2 - 1]; }); q.s.addEventListener('pointerleave', () => { q.souris = [0, 0]; }); }
  const trouver = (el) => bandes.find((q) => q.s === el);
  const proche = new IntersectionObserver((l) => { for (const x of l) trouver(x.target).vue = x.isIntersecting; sale = true; }, { root: racine, rootMargin: '25% 0px' });
  const arrive = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { trouver(x.target).lance = true; x.target.classList.add('vu'); arrive.unobserve(x.target); } }, { root: racine, threshold: 0.22 }); bandes.forEach((q) => { proche.observe(q.s); arrive.observe(q.s); });
  const films = new IntersectionObserver((l) => { for (const x of l) { if (x.isIntersecting && !reduit) x.target.play().catch(() => {}); else x.target.pause(); } }, { root: racine, threshold: 0.2 }); $$('video', boite).forEach((v) => films.observe(v));

  function dessiner(q, dt) {
    const img = W3.image(fichier(q.jeu)), plan = W3.image(q.jeu.plan); if (!img.la || (plan && !plan.la)) return;
    const w = q.c.clientWidth, h = q.c.clientHeight, k = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2.1e6 * fin / (w * h))), a = Math.round(w * k), b = Math.round(h * k); if (q.c.width !== a || q.c.height !== b) { q.c.width = a; q.c.height = b; }
    if (q.lance && q.p < 1) q.p = Math.min(1, q.p + dt / (q.i ? 1.5 : 2)); const v = 1 - Math.exp(-dt * 2.4), doux = 1 - (1 - q.p) ** 1.6;
    if (!reduit) q.oeil = q.oeil.map((o, i) => mix(o, (q.souris[i] * 0.8 + (i ? 0 : Math.sin(temps * 0.14 + q.i) * 0.2)) * (i ? -0.010 : -0.016), v));
    W3.dessiner(q.x, a, b, temps + q.i * 13, q.jeu, img, plan, { p: doux, pas: Math.max(5, Math.min(9, w / 130)) * k, oeil: q.oeil, haut: q.i ? 1 : 0, enPile: h > w, grains: reduit ? 0 : petit() ? 0.5 : 1 }); q.s.classList.add('pret');
  }
  const image = (t) => {
    if (!vivant) return; requestAnimationFrame(image); const ms = t - passe, dt = Math.min(0.05, ms / 1000); passe = t; if (!W3 || document.hidden) return; if (W3.perdu()) { sansWebgl(); return; }
    const vues = bandes.filter((q) => q.vue); if (vues.length && ms < 200) { lent = mix(lent, ms, 0.03); if (lent > 24 && fin > 0.35) { fin *= 0.7; lent = 10; } }      // si la machine peine, l'image s'allège d'un cran
    if (reduit && !sale && vues.every((q) => q.s.classList.contains('pret'))) return; sale = false; if (!reduit) temps += dt; vues.forEach((q) => dessiner(q, dt));
  };
  function sansWebgl() { W3?.detruire(); W3 = null; avance = null; boite.classList.remove('jv--gl'); boite.classList.add('jv--fixe'); }
  requestAnimationFrame(image); const surTaille = () => { sale = true; }; addEventListener('resize', surTaille);
  return {
    async eclairer() { if (lance) return; lance = true; const w = await preparerJeux(); if (!vivant) return; if (!w) { sansWebgl(); return; } W3 = w; sale = true; boite.classList.add('jv--gl'); },
    detruire() { vivant = false; [proche, arrive, films].forEach((o) => o.disconnect()); removeEventListener('resize', surTaille); if (W3) { W3.detruire(); avance = null; } W3 = null; },
  };
}
