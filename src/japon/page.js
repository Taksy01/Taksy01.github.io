// La page Japon : l'estampe, le voyage et son paravent, la langue, la nuit de Sensō-ji.
// Tout est du HTML d'abord. Le WebGL arrive après et se pose par-dessus ; sans lui, la page reste entière.
import { $, $$, borne, melanger as mix } from '../coeur/outils.js';
import { reduit } from '../coeur/page.js';
import { baliser as ech } from '../fiches/outils.js';
import { COTES, TAILLE, VILLES } from './carte.js';
import { ETAPES, PHOTOS } from './donnees.js';
import { KANJIS } from './kanjis.js';
import { creerVisionneuse } from './visionneuse.js';

const TOUTES = ETAPES.flatMap((e) => e.photos.map((p) => ({ ...p, ville: e.ville }))), rang = (nom) => TOUTES.findIndex((p) => p.nom === nom);
const FLECHE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>';
const ETIQ = { tokyo: ['bas', 'Tokyo'], fuji: ['bas', 'Fuji'], kyoto: ['haut', 'Kyoto'], osaka: ['gauche', 'Osaka'], nara: ['bas', 'Nara'] };

const route = ETAPES.map((e, i) => { const [x, y] = VILLES[e.id]; if (!i) return `M${x} ${y}`; const [a, b] = VILLES[ETAPES[i - 1].id], c = Math.min(26, Math.hypot(x - a, y - b) * 0.2); return `Q${((a + x) / 2).toFixed(1)} ${((b + y) / 2 - c).toFixed(1)} ${x} ${y}`; }).join('');
const carte = `<div class="jp__carte" aria-hidden="true"><svg viewBox="0 0 ${TAILLE[0]} ${TAILLE[1]}">
  <g fill="none" stroke-linejoin="round">${[34, 24, 15, 7].map((l, i) => `<path d="${COTES}" stroke="#d9a860" stroke-opacity="${0.05 + i * 0.035}" stroke-width="${l}"/><path d="${COTES}" stroke="var(--nuit)" stroke-width="${l - 1.6}"/>`).join('')}</g>
  <path d="${COTES}" fill="#16203c" stroke="#d9a860" stroke-width="1.1" stroke-linejoin="round"/>
  <path class="jp__route" d="${route}" pathLength="1"/></svg>
  ${ETAPES.map((e) => `<span class="jp__point" data-place="${ETIQ[e.id][0]}" data-point="${e.id}" style="left:${(VILLES[e.id][0] / TAILLE[0] * 100).toFixed(2)}%;top:${(VILLES[e.id][1] / TAILLE[1] * 100).toFixed(2)}%"><i></i><b>${e.ville}</b></span>`).join('')}</div>`;

const signe = (k, i) => `<li class="jp__signe"><button type="button" data-kanji="${i}" aria-label="${k.sens}. Voir la photo">
  <svg viewBox="0 0 109 109" aria-hidden="true"><defs>
    <mask id="jp-m${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="109" height="109"><text x="54.5" y="54.5" dominant-baseline="central" text-anchor="middle" fill="#fff" stroke="#fff" stroke-width="1.4">${k.kanji}</text></mask>
    <mask id="jp-t${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="109" height="109">${k.traits.map(([, d], j) => `<path d="${d}" pathLength="1" style="--j:${j}"/>`).join('')}<rect width="109" height="109" fill="#fff" class="jp__tout"/></mask></defs>
    <text class="jp__fantome" x="54.5" y="54.5" dominant-baseline="central" text-anchor="middle">${k.kanji}</text>
    <g mask="url(#jp-t${i})"><g mask="url(#jp-m${i})"><rect width="109" height="109" fill="#1b1512"/><image data-href="${PHOTOS}${k.photo}-m.webp" x="${-(k.x * 109 * 1.7752 - 54.5).toFixed(1)}" y="0" width="${(109 * 1.7752).toFixed(1)}" height="109" preserveAspectRatio="xMidYMid slice"/></g></g></svg>
  <span class="jp__sens"><b>${k.sens}</b><span>${[k.kun, k.on].filter(Boolean).join(', ')}</span></span></button></li>`;

const html = (e) => `
  <section class="jp__papier jp__ouverture"><div class="wrap">
    <div class="jp__texte">
      <p class="jp__intro">${ech(e.intro)}</p>${e.body.map((q) => `<p>${ech(q)}</p>`).join('')}<p>Toutes les photos de cette page viennent de ce voyage. Elles sont plus bas, si vous avez envie de les voir.</p>
      <dl class="jp__meta">${e.meta.map(([a, b]) => `<div><dt>${a}</dt><dd>${ech(b)}</dd></div>`).join('')}</dl>
    </div>
    <div class="jp__cadre"><div class="jp__estampe"><canvas data-jp-estampe role="img" aria-label="Une estampe du mont Fuji au-dessus de la mer, avec un soleil rouge"></canvas></div><span class="jp__cartouche" lang="ja" aria-hidden="true">日本</span><span class="jp__date" lang="ja" aria-hidden="true">令和八年夏</span><span class="jp__sceau" lang="ja" aria-hidden="true">旅</span></div>
  </div></section>
  <section class="jp__nuit" aria-labelledby="jp-voyage"><i class="jp__vagues" aria-hidden="true"></i>
    <div class="wrap jp__entete"><div><h3 id="jp-voyage"><span lang="ja" aria-hidden="true">旅</span>Le voyage</h3><p>Cinq étapes, de Tokyo vers l’ouest. Choisissez une ville, ses photos se déplient sur le paravent.</p></div>${carte}</div>
    <div class="jp__scene" data-jp-scene>
      <canvas data-jp-paravent aria-hidden="true"></canvas>
      <div class="jp__noren" role="tablist" aria-label="Étapes du voyage">${ETAPES.map((s, i) => `<button type="button" role="tab" id="jp-o${i}" aria-controls="jp-ville" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-etape="${i}"><span lang="ja" aria-hidden="true">${s.kanji}</span><b>${s.ville}</b></button>`).join('')}</div>
      <div class="jp__volets" data-jp-volets></div>
    </div>
    <div class="wrap jp__ville" id="jp-ville" role="tabpanel" data-jp-ville></div>
  </section>
  <section class="jp__papier jp__langue" aria-labelledby="jp-langue"><div class="wrap">
    <div class="jp__colonne"><h3 id="jp-langue"><span lang="ja" aria-hidden="true">言葉</span>La langue</h3>
      <p class="jp__intro">J’apprends le japonais seul, un peu tous les jours.</p>
      <p>J’ai commencé par les deux alphabets, puis la grammaire. Aujourd’hui, je connais plus de 800 kanjis. Je les révise avec Anki, une application de mémorisation, et je regarde des vidéos en japonais sans sous-titres.</p>
      <p>Un kanji est un signe qui porte un sens. En voici six, chacun rempli avec une photo du voyage.</p></div>
    <ul class="jp__signes">${KANJIS.map(signe).join('')}</ul>
    <p class="jp__credit">Ordre des traits, <a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG</a>, CC BY-SA 3.0</p>
  </div></section>
  <section class="jp__fin"><img src="${PHOTOS}sensoji-m.webp" data-grande="${PHOTOS}sensoji.webp" alt="Le temple Sensō-ji et sa pagode, éclairés la nuit" loading="lazy" decoding="async"><canvas data-jp-nuit aria-hidden="true"></canvas><p class="wrap"><span lang="ja" aria-hidden="true">夜</span>Sensō-ji, à Tokyo, le 7 août vers 20 heures</p></section>`;

export function monterJapon(hote, e, { racine, fp }) {
  const boite = document.createElement('div'); boite.className = 'jp'; boite.innerHTML = html(e); hote.classList.add('fp__page--japon'); hote.prepend(boite);
  const q = (n) => $(`[data-jp-${n}]`, boite), cEst = q('estampe'), cPar = q('paravent'), cNuit = q('nuit'), scene = q('scene'), volets = q('volets'), ville = q('ville'), onglets = $$('[data-etape]', boite);
  const ctx = new Map([cEst, cPar, cNuit].map((c) => [c, c.getContext('2d')]));
  let W3 = null, vivant = true, lance = false, voulu = 0, etape = -1, actif = -1, ouv = reduit ? 1 : 0, cible = 1, larg = [], boutons = [], lampe = [0.2, 0.3], but = [0.2, 0.3], temps = 0, passe = 0, dernEst = -1, sale = true;
  const vus = new Set(), visio = creerVisionneuse(fp, TOUTES, () => W3);

  /* ---- les étapes */
  function choisir(n, direct) {
    voulu = n; onglets.forEach((b, i) => { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1; }); $$('[data-point]', boite).forEach((p, i) => p.classList.toggle('ici', i === n)); boite.style.setProperty('--etape', n);
    const s = ETAPES[n]; ville.setAttribute('aria-labelledby', `jp-o${n}`);
    ville.innerHTML = `<h4>${s.ville}<span>${s.dates}</span></h4><p>${s.texte}</p><button type="button" class="jp__voir">${s.photos.length > 1 ? 'Voir les photos' : 'Voir la photo'}${FLECHE}</button>`;
    $('.jp__voir', ville).addEventListener('click', (ev) => visio.ouvrir(rang(s.photos[0].nom), ev));
    if (direct || !W3 || reduit) { deplier(n); ouv = 1; cible = 1; sale = true; } else if (n !== etape) cible = 0; else cible = 1;
  }
  function deplier(n) {
    etape = n; actif = matchMedia('(hover: none)').matches && ETAPES[n].photos.length > 1 ? 0 : -1; larg = [];
    volets.replaceChildren(...ETAPES[n].photos.map((p, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${p.titre}. Agrandir`); b.style.setProperty('--plis', p.plis || 1); b.innerHTML = `<span>${p.titre}</span>`;
      if (!W3) { b.style.backgroundImage = `url(${PHOTOS}${p.nom}-m.webp)`; b.style.backgroundPosition = `${p.x * 100}% 50%`; }
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) viser(i); }); return b;
    })); boutons = $$('button', volets); boutons.forEach((b, i) => b.classList.toggle('ici', i === actif));
  }
  const viser = (i) => { if (i === actif) return; actif = i; sale = true; boutons.forEach((b, k) => b.classList.toggle('ici', k === i)); };
  onglets.forEach((b, i) => { b.addEventListener('click', () => choisir(i)); b.addEventListener('keydown', (ev) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!d) return; ev.preventDefault(); const n = (i + d + 5) % 5; choisir(n); onglets[n].focus(); }); });
  // à la souris, survoler déplie et cliquer agrandit ; au doigt, glisser déplie, toucher la photo dépliée l'agrandit
  let doigt = null;
  const sous = (ev) => { const x = ev.clientX; return boutons.findIndex((b) => { const r = b.getBoundingClientRect(); return x >= r.left && x < r.right; }); };
  scene.addEventListener('pointermove', (ev) => { const r = scene.getBoundingClientRect(); but = [(ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2]; if (ev.pointerType === 'mouse') viser(boutons.findIndex((b) => b.contains(ev.target))); else if (doigt && Math.abs(ev.clientX - doigt.x) > 8) { doigt.glisse = true; const n = sous(ev); if (n >= 0) viser(n); } });
  scene.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') viser(-1); but = [0.2, 0.3]; });
  volets.addEventListener('pointerdown', (ev) => { doigt = { x: ev.clientX, avant: actif, glisse: false, type: ev.pointerType }; });
  volets.addEventListener('click', (ev) => { const i = boutons.indexOf(ev.target.closest('button')); if (i < 0) return; const d = doigt; doigt = null; if (d?.glisse) return; if (d && d.type !== 'mouse' && d.avant !== i) { viser(i); return; } visio.ouvrir(rang(ETAPES[etape].photos[i].nom), ev); });

  /* ---- la langue : le signe se trace quand il arrive, et se retrace au survol */
  const signes = $$('[data-kanji]', boite), tracer = (b) => { if (reduit) return; b.classList.remove('trace'); void b.offsetWidth; b.classList.add('trace'); };
  signes.forEach((b, i) => { b.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse' && b.classList.contains('pose')) { b.classList.remove('pose'); tracer(b); } }); b.addEventListener('animationend', (ev) => { if (ev.animationName === 'jp-tout') b.classList.add('pose'); }); b.addEventListener('click', (ev) => visio.ouvrir(rang(KANJIS[i].photo), ev)); });
  const fin = $('.jp__fin img', boite);

  /* ---- ce qu'on voit, ce qu'on charge */
  const oeil = new IntersectionObserver((l) => { for (const x of l) { if (x.isIntersecting) vus.add(x.target); else vus.delete(x.target); } sale = true; }, { root: racine, rootMargin: '10% 0px' }); [cEst, cPar, cNuit].forEach((c) => oeil.observe(c));
  const arrive = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { arrive.unobserve(x.target); if (x.target.matches('[data-kanji]')) { const im = $('image', x.target); im.setAttribute('href', im.dataset.href); const n = signes.indexOf(x.target); setTimeout(() => tracer(x.target), 120 * (n % 3)); } else x.target.classList.add('vu'); } }, { root: racine, threshold: 0.35 });
  signes.forEach((b) => { if (reduit) b.classList.add('pose'); arrive.observe(b); }); arrive.observe($('.jp__carte', boite));

  /* ---- le paravent : des panneaux en zigzag, chaque charnière à sa profondeur */
  const finesse = (w, h, max) => Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(max / (w * h)));
  function toile(c, max) { const w = c.clientWidth, h = c.clientHeight, k = finesse(w, h, max), a = Math.round(w * k), b = Math.round(h * k); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } return [a, b, k, w, h]; }
  function dessinerParavent(dt) {
    const [w, h, , W, H] = toile(cPar, 2.1e6), s = ETAPES[etape], ph = H * 0.56, sol = H * 0.815, tot = Math.min(W * (W < 700 ? 0.95 : 0.92), ph * (s.id === 'fuji' ? 2.25 : 1.05 * s.photos.reduce((a, p) => a + p.r, 0)));
    const plis = s.photos.map((p) => p.plis || 1), somme = plis.reduce((a, b) => a + b, 0), v = reduit ? 1 : 1 - Math.exp(-dt * 7.5);
    const seul = actif >= 0 ? Math.max(Math.min(ph * s.photos[actif].r, tot * (W < 700 ? 0.64 : 0.6)), tot * plis[actif] / somme) : 0, reste = somme - (actif >= 0 ? plis[actif] : 0);
    plis.forEach((n, i) => { const c = actif < 0 ? tot * n / somme : i === actif ? (reste ? seul : tot) : (tot - seul) * n / reste; larg[i] = larg[i] === undefined ? c : mix(larg[i], c, v); });
    const o = ouv * ouv * (3 - 2 * ouv), serre = mix(0.14, 1, o), prof = ph * mix(0.42, 0.15, o), D = ph * 3.4, yh = sol - ph * 0.5, somL = larg.reduce((a, b) => a + b, 0) * serre, gr = [], pts = [], ref = []; let x = -somL / 2, j = 0;
    const pt = (X, u, z, iu, iv, a, r, miroir, hautBas) => { const e = D / (D + z), base = yh + (sol - yh) * e, y = hautBas ? base : miroir ? base + ph * e : base - ph * e; return [(W / 2 + X * e) / W * 2 - 1, 1 - y / H * 2, 0, 1 / e, u, hautBas ? 1 : 0, iu, iv, a, r]; };
    s.photos.forEach((p, i) => {
      const lw = larg[i] * serre, asp = lw / ph, k = Math.min(1, asp / p.r), kv = Math.min(1, p.r / asp), u0 = borne(p.x - k / 2, 0, 1 - k), v0 = (1 - kv) * 0.45, de = pts.length;
      for (let n = 0; n < plis[i]; n++, j++) {
        const l = lw / plis[i], z0 = (j % 2) * prof, z1 = ((j + 1) % 2) * prof, a = Math.atan2(z1 - z0, l), r = Math.hypot(l, prof) / ph, ua = u0 + k * n / plis[i], ub = u0 + k * (n + 1) / plis[i], xa = x + l * n, xb = xa + l;
        for (const m of [0, 1]) { const A = pt(xa, 0, z0, ua, v0, a, r, m, 0), B = pt(xb, 1, z1, ub, v0, a, r, m, 0), C = pt(xa, 0, z0, ua, v0 + kv, a, r, m, 1), E = pt(xb, 1, z1, ub, v0 + kv, a, r, m, 1); (m ? ref : pts).push(A, C, B, B, C, E); }
      }
      gr.push({ de, n: pts.length - de, photo: W3.photo(`${p.nom}-m`), vif: mix(0.12, actif >= 0 && actif !== i ? 0.74 : 1, o) });
      const b = boutons[i], g = W / 2 + x; Object.assign(b.style, { left: `${g.toFixed(1)}px`, width: `${lw.toFixed(1)}px`, top: `${(sol - ph).toFixed(1)}px`, height: `${ph.toFixed(1)}px` }); x += lw;
    });
    lampe = lampe.map((a, i) => mix(a, but[i], reduit ? 1 : 1 - Math.exp(-dt * 4)));
    W3.paravent(ctx.get(cPar), w, h, { lune: [w * (W < 700 ? 0.5 : 0.74), h * 0.42], sol: h * 0.80, ech: h, lampe, sommets: new Float32Array([...pts, ...ref].flat()), total: pts.length, groupes: gr });
  }
  const image = (t) => {
    if (!vivant) return; requestAnimationFrame(image); const dt = Math.min(0.05, (t - passe) / 1000); passe = t; if (!W3 || document.hidden) return;
    if (W3.perdu()) { sansWebgl(); return; }
    W3.recevoir(dt); visio.dessiner(dt); if (visio.couvre()) return;
    if (!reduit) temps += dt; W3.avancer(temps); if (reduit && !sale && !W3.occupe()) return; sale = false;
    if (vus.has(cPar)) { if (ouv !== cible) { ouv = borne(ouv + Math.sign(cible - ouv) * dt / (cible ? 0.95 : 0.42)); if (!ouv && !cible) { deplier(voulu); cible = 1; } } dessinerParavent(dt); }
    if (vus.has(cEst) && (dernEst < 0 || temps - dernEst > 0.07)) { dernEst = temps; const [w, h] = toile(cEst, 1.1e6); W3.estampe(ctx.get(cEst), w, h); cEst.classList.add('pret'); }
    if (vus.has(cNuit)) { const p = W3.photo('sensoji'), [w, h] = toile(cNuit, 1.8e6); if (p.la) { W3.nuit(ctx.get(cNuit), w, h, p, [0.5 + 0.18 * Math.sin(temps * 0.21), 0.45]); cNuit.classList.add('pret'); } }
  };
  function sansWebgl() { W3 = null; boite.classList.remove('jp--gl'); boite.classList.add('jp--css'); boutons.forEach((b) => b.removeAttribute('style')); deplier(voulu); fin.src = fin.dataset.grande; }
  choisir(0, true); requestAnimationFrame(image);
  const surTaille = () => { sale = true; dernEst = -1; }; addEventListener('resize', surTaille);
  return {
    // appelé quand l'ouverture de la fiche est finie : la compilation ne gêne plus rien
    async eclairer() { if (lance) return; lance = true; const w = await import('./scenes.js').then((m) => m.creerScenes(() => vivant)).catch(() => null); if (!vivant) { w?.detruire(); return; } if (!w) { sansWebgl(); return; } W3 = w; ouv = reduit ? 1 : 0; cible = 1; boite.classList.add('jp--gl'); deplier(voulu); sale = true; dernEst = -1; },
    detruire() { vivant = false; oeil.disconnect(); arrive.disconnect(); removeEventListener('resize', surTaille); visio.detruire(); W3?.detruire(); W3 = null; },
  };
}
