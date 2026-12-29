// Une photo en grand. L'encre part de l'endroit cliqué, gagne l'écran, et la photo apparaît dedans. Flèches, Échap et glissé du doigt.
import { $, borne } from '../coeur/outils.js';
import { reduit } from '../coeur/page.js';
import { PHOTOS } from './donnees.js';

const ico = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export function creerVisionneuse(fp, photos, scenes) {
  const v = document.createElement('div'); v.className = 'jpv'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Photos du voyage'); v.hidden = true;
  v.innerHTML = `<canvas aria-hidden="true"></canvas><img alt="" draggable="false"><div class="jpv__bas"><p aria-live="polite"><b></b><span></span></p><div><button type="button" data-v="-1" aria-label="Photo précédente">${ico('M20 12H4M10 6l-6 6 6 6')}</button><button type="button" data-v="1" aria-label="Photo suivante">${ico('M4 12h16M14 6l6 6-6 6')}</button></div></div><button type="button" class="jpv__fermer" aria-label="Fermer la photo">${ico('M6 6l12 12M18 6 6 18')}</button>`;
  fp.append(v);
  const c = $('canvas', v), c2 = c.getContext('2d'), im = $('img', v), nom = $('b', v), det = $('.jpv__bas span', v);
  let n = -1, t = 1, a = null, b = null, origine = [0, 0], focus = null, ferme = false, fini = true, attente = 0, k = 1;
  const rect = (p) => { const W = v.clientWidth, H = v.clientHeight, mob = W < 760, L = W - (mob ? 0 : 128), l = H - (mob ? 190 : 132), e = Math.min(L / p.r, l), w = e * p.r; return [(W - w) / 2, (mob ? 70 : 30) + (l - e) / 2, w, e]; };
  const placer = (p) => { const [x, y, w, h] = rect(p); Object.assign(im.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }); };
  const reel = (p) => (p.nom === 'fuji' ? { ...p, r: 0.563 } : p);                       // sur le paravent, le Fuji est recadré ; ici on le montre entier
  function montrer(i, ev) {
    const p = photos[i], W3 = reduit ? null : scenes(), avant = n; n = i; const r = v.getBoundingClientRect();
    origine = ev?.clientX ? [ev.clientX - r.left, ev.clientY - r.top] : [v.clientWidth / 2, v.clientHeight / 2];
    nom.textContent = p.titre; det.textContent = `${p.lieu ?? p.ville}, ${p.date}`; im.classList.remove('la'); placer(reel(p)); im.alt = p.titre;
    const moi = i; const g = new Image(); g.src = `${PHOTOS}${p.nom}.webp`; g.decode().catch(() => {}).then(() => { if (n !== moi) return; im.src = g.src; attente = 1; if (fini) im.classList.add('la'); });
    attente = 0; for (const d of [1, -1]) new Image().src = `${PHOTOS}${photos[(i + d + photos.length) % photos.length].nom}${W3 ? '-m' : ''}.webp`;
    if (!W3) { fini = true; return; }
    const cle = (q) => W3.photo(q.nom === 'fuji' ? 'fuji' : `${q.nom}-m`);
    a = avant < 0 ? { photo: null, p: null, fond: 0 } : { photo: cle(photos[avant]), p: reel(photos[avant]), fond: 1 }; b = { photo: cle(p), p: reel(p), fond: 1, depuis: performance.now() }; t = 0; fini = false;
  }
  function ouvrir(i, ev) { if (!v.hidden) return; focus = document.activeElement; ferme = false; n = -1; v.hidden = false; c2.clearRect(0, 0, c.width, c.height); v.classList.toggle('jpv--css', reduit || !scenes()); requestAnimationFrame(() => v.classList.add('ouverte')); if (reduit || !scenes()) v.classList.add('sue'); montrer(i, ev?.detail === 0 ? null : ev); $('.jpv__fermer', v).focus({ preventScroll: true }); }
  const aller = (d, ev) => { if (ferme || v.hidden) return; montrer((n + d + photos.length) % photos.length, ev?.detail === 0 ? { clientX: d > 0 ? innerWidth * 0.85 : innerWidth * 0.15, clientY: innerHeight / 2 } : ev); };
  const cacher = () => { v.hidden = true; ferme = false; n = -1; im.removeAttribute('src'); if (focus?.isConnected) focus.focus({ preventScroll: true }); };
  function fermer() {
    if (v.hidden || ferme) return; ferme = true; v.classList.remove('ouverte', 'sue'); const W3 = reduit ? null : scenes(); im.classList.remove('la');
    if (!W3) { setTimeout(cacher, reduit ? 0 : 260); return; }
    const p = photos[n]; a = { photo: W3.photo(p.nom === 'fuji' ? 'fuji' : `${p.nom}-m`), p: reel(p), fond: 1 }; b = { photo: null, p: null, fond: 0 }; t = 0; fini = false; origine = [v.clientWidth / 2, v.clientHeight / 2];
  }
  $('.jpv__fermer', v).addEventListener('click', fermer); v.querySelectorAll('[data-v]').forEach((e) => e.addEventListener('click', (ev) => aller(+e.dataset.v, ev)));
  let d0 = null; v.addEventListener('pointerdown', (e) => { d0 = e.target.closest('button') ? null : [e.clientX, e.clientY]; });
  v.addEventListener('pointerup', (e) => { if (!d0) return; const x = e.clientX - d0[0], y = e.clientY - d0[1]; d0 = null; if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) aller(x < 0 ? 1 : -1, e); else if (Math.hypot(x, y) < 8 && e.target !== im && !e.target.closest('.jpv__bas')) fermer(); });
  // avant la fiche : Échap ferme la photo d'abord
  const clavier = (e) => {
    if (v.hidden) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); fermer(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); aller(e.key === 'ArrowRight' ? 1 : -1, { detail: 0 }); }
    else if (e.key === 'Tab') { const l = [...v.querySelectorAll('button')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
  };
  addEventListener('keydown', clavier, true); const taille = () => { if (!v.hidden && n >= 0) { placer(reel(photos[n])); if (fini) fini = false; } }; addEventListener('resize', taille);
  return {
    ouvrir,
    couvre: () => !v.hidden && !ferme && fini,
    dessiner(dt) {
      const W3 = scenes(); if (v.hidden || fini || !W3 || !b) return;
      if (b.photo && !b.photo.la && performance.now() - b.depuis < 1500) return;                          // l'encre attend la photo, pas trop longtemps
      t = borne(t + dt / (ferme ? 0.7 : a.fond ? 0.95 : 1.15)); const W = v.clientWidth, H = v.clientHeight; k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.9e6 / (W * H))); const w = Math.round(W * k), h = Math.round(H * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const cote = (s) => ({ photo: s.photo, fond: s.fond, rect: s.p ? rect(s.p).map((x) => x * k) : [0, 0, 1, 1] });
      W3.encre(c2, w, h, { a: cote(a), b: cote(b), t: 1 - (1 - t) ** 1.7 + (t === 1 ? 0.3 : 0), origine: origine.map((x) => x * k) });
      if (t > 0.6 && !ferme) v.classList.add('sue');                                               // les textes attendent que l'encre soit passée dessous
      if (t === 1) { fini = true; if (ferme) cacher(); else if (attente) im.classList.add('la'); }
    },
    detruire() { removeEventListener('keydown', clavier, true); removeEventListener('resize', taille); v.remove(); },
  };
}
