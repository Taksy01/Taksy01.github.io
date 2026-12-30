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
const ETIQ = { tokyo: ['bas', 'Tokyo'], otsu: ['haut', 'Otsu'], kyoto: ['gauche', 'Kyoto'], osaka: ['gauche', 'Osaka'], nara: ['bas', 'Nara'] };

const route = ETAPES.map((e, i) => { const [x, y] = VILLES[e.id]; if (!i) return `M${x} ${y}`; const [a, b] = VILLES[ETAPES[i - 1].id], c = Math.min(26, Math.hypot(x - a, y - b) * 0.2); return `Q${((a + x) / 2).toFixed(1)} ${((b + y) / 2 - c).toFixed(1)} ${x} ${y}`; }).join('');
const carte = `<div class="jp__carte" aria-hidden="true"><svg viewBox="0 0 ${TAILLE[0]} ${TAILLE[1]}">
  <g fill="none" stroke-linejoin="round">${[34, 24, 15, 7].map((l, i) => `<path d="${COTES}" stroke="#d9a860" stroke-opacity="${0.05 + i * 0.035}" stroke-width="${l}"/><path d="${COTES}" stroke="var(--nuit)" stroke-width="${l - 1.6}"/>`).join('')}</g>
  <path d="${COTES}" fill="#16203c" stroke="#d9a860" stroke-width="1.1" stroke-linejoin="round"/>
  <path class="jp__route" d="${route}" pathLength="1"/></svg>
  ${ETAPES.map((e) => `<span class="jp__point" data-place="${ETIQ[e.id][0]}" data-point="${e.id}" style="left:${(VILLES[e.id][0] / TAILLE[0] * 100).toFixed(2)}%;top:${(VILLES[e.id][1] / TAILLE[1] * 100).toFixed(2)}%"><i></i><b>${e.ville}</b></span>`).join('')}</div>`;

// le SVG sert sans WebGL ; sinon le pinceau est dessiné dans le canvas
const signe = (k, i) => `<li class="jp__signe" data-kanji="${i}"><div class="jp__feuille">
  <svg viewBox="0 0 109 109" role="img" aria-label="Le kanji ${k.kanji}"><defs>
    <mask id="jp-t${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="109" height="109">${k.traits.map((d, j) => `<path d="${d}" pathLength="1" style="--j:${j}"/>`).join('')}<rect width="109" height="109" fill="#fff" class="jp__tout"/></mask></defs>
    <text x="54.5" y="54.5" dominant-baseline="central" text-anchor="middle" mask="url(#jp-t${i})">${k.kanji}</text></svg><canvas aria-hidden="true"></canvas></div>
  <span class="jp__sens"><b>${k.sens}</b><span>${[k.kun, k.on].filter(Boolean).join(', ')}</span></span></li>`;
// le rythme de la main : chaque trait dure selon sa longueur, avec un court temps entre deux
const RYTHMES = KANJIS.map((k) => { const debut = new Float32Array(12), duree = new Float32Array(12), long = new Float32Array(12); let t = 0; k.longs.forEach((l, i) => { debut[i] = t; duree[i] = 0.16 + l * 0.0068; long[i] = l; t += duree[i] + 0.09; }); return { debut, duree, long, fin: t }; });

const html = (e) => `
  <section class="jp__papier jp__ouverture"><div class="wrap">
    <div class="jp__texte">
      <p class="jp__intro">${ech(e.intro)}</p>${e.body.map((q) => `<p>${ech(q)}</p>`).join('')}
      <dl class="jp__meta">${e.meta.map(([a, b]) => `<div><dt>${a}</dt><dd>${ech(b)}</dd></div>`).join('')}</dl>
    </div>
    <div class="jp__cadre"><div class="jp__estampe"><canvas data-jp-estampe role="img" aria-label="Une estampe du mont Fuji au-dessus de la mer, avec un soleil rouge"></canvas></div><span class="jp__cartouche" lang="ja" aria-hidden="true">日本</span><span class="jp__date" lang="ja" aria-hidden="true">令和八年夏</span><span class="jp__sceau" lang="ja" aria-hidden="true">旅</span></div>
  </div></section>
  <section class="jp__nuit" aria-labelledby="jp-voyage"><i class="jp__vagues" aria-hidden="true"></i>
    <div class="wrap jp__entete"><div><h3 id="jp-voyage"><span lang="ja" aria-hidden="true">旅</span>Le voyage</h3><p>Les photos que j’ai prises sur place.</p></div>${carte}</div>
    <div class="jp__villes" role="tablist" aria-label="Choisir une ville">${ETAPES.map((s, i) => `<button type="button" role="tab" id="jp-o${i}" aria-controls="jp-ville" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-etape="${i}"><b>${s.ville}</b><span lang="ja" aria-hidden="true">${s.kanji}</span></button>`).join('')}</div>
    <div class="jp__scene" data-jp-scene>
      <canvas data-jp-paravent aria-hidden="true"></canvas>
      <div class="jp__volets" data-jp-volets></div>
      <p class="jp__titre" data-jp-titre aria-hidden="true"></p>
    </div>
    <div class="wrap jp__textes" id="jp-ville" role="tabpanel" data-jp-ville>${ETAPES.map((s) => `<div class="jp__ville"><h4>${s.ville}<span>${s.dates}</span></h4><p>${s.texte}</p></div>`).join('')}</div>
  </section>
  <section class="jp__papier jp__langue" aria-labelledby="jp-langue"><div class="wrap">
    <div class="jp__colonne"><h3 id="jp-langue"><span lang="ja" aria-hidden="true">言葉</span>La langue</h3>
      <p class="jp__intro">J’apprends le japonais seul, un peu tous les jours.</p>
      <p>J’ai commencé par les deux alphabets, puis la grammaire. Aujourd’hui, je connais plus de 800 kanjis. Je les révise avec Anki, une application de mémorisation, et je regarde des vidéos en japonais sans sous-titres.</p></div>
    <ul class="jp__signes">${KANJIS.map(signe).join('')}</ul>
    <p class="jp__credit">Ordre des traits, <a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG</a>, CC BY-SA 3.0</p>
  </div></section>
  <section class="jp__fin" role="img" aria-label="Un temple et sa pagode au bout d’un jardin japonais, au soleil couchant"><img src="${PHOTOS}paysage-encre.webp" alt="" decoding="async"><canvas data-jp-paysage aria-hidden="true"></canvas></section>`;

// Le WebGL se prépare dès qu'on approche de la carte : à l'ouverture, tout est déjà là. Un seul exemplaire à la fois.
const petit = matchMedia('(max-width: 760px)').matches;
const CALQUES = { feuilles: ['feuilles', true], jardin: [`paysage-jardin${petit ? '-m' : ''}`, true], jardinN: ['paysage-jardin-relief'], temple: [`paysage-temple${petit ? '-m' : ''}`, true], templeN: ['paysage-temple-relief'], fond: ['paysage-fond', true], fondN: ['paysage-fond-relief'], ciel: ['paysage-ciel'] };
let avance = null;
export function preparerJapon() {
  avance ??= import('./scenes.js').then((m) => m.creerScenes()).then((w) => { if (w) { ETAPES[0].photos.forEach((p) => w.photo(`${p.nom}-m`)); Object.values(CALQUES).forEach((a) => w.photo(...a)); w.photo('encre'); } return w; }).catch(() => null);
  return avance;
}
export function monterJapon(hote, e, { racine, fp }) {
  const boite = document.createElement('div'); boite.className = 'jp'; boite.innerHTML = html(e); hote.classList.add('fp__page--japon'); hote.prepend(boite);
  const q = (n) => $(`[data-jp-${n}]`, boite), cEst = q('estampe'), cPar = q('paravent'), cNuit = q('paysage'), scene = q('scene'), volets = q('volets'), ville = q('ville'), onglets = $$('[data-etape]', boite);
  const ctx = new Map([cEst, cPar, cNuit].map((c) => [c, c.getContext('2d')]));
  let W3 = null, vivant = true, lance = false, voulu = 0, etape = -1, actif = -1, ouv = reduit ? 1 : 0, larg = [], dec = 0, decBut = 0, marge = 0, base = 0, sortant = null, pass = 1, sensP = 1, attend = 0, eclats = [], boutons = [], lampe = [0.2, 0.3], but = [0.2, 0.3], temps = 0, passe = 0, dernEst = -1, sale = true;
  const titre = q('titre'), fin2 = new AbortController(), vus = new Set(), visio = creerVisionneuse(fp, TOUTES, () => (W3?.pret('encre') ? W3 : null));

  /* ---- les étapes */
  function choisir(n, direct) {
    voulu = n; onglets.forEach((b, i) => { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1; }); $$('[data-point]', boite).forEach((p, i) => p.classList.toggle('ici', i === n)); boite.style.setProperty('--etape', n);
    ville.setAttribute('aria-labelledby', `jp-o${n}`); [...ville.children].forEach((e, i) => e.classList.toggle('ici', i === n)); attend = 0; sale = true;
    if (direct || !W3 || reduit) { deplier(n); if (reduit) ouv = 1; }
  }
  function deplier(n) {
    etape = n; actif = -1; larg = []; eclats = []; decBut = 1e6; titre.classList.remove('ici');
    volets.replaceChildren(...ETAPES[n].photos.map((p, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${p.titre}. Agrandir`);
      if (!W3) { b.style.backgroundImage = `url(${PHOTOS}${p.nom}-m.webp)`; b.style.backgroundPosition = `${p.x * 100}% 50%`; }
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) viser(i); }); return b;
    })); boutons = $$('button', volets); 
  }
  // survoler éclaire une photo et montre son nom ; rien ne bouge ni ne change de taille
  const viser = (i) => {
    if (i === actif) return; actif = i; sale = true; titre.classList.toggle('ici', i >= 0); if (i < 0) return;
    titre.textContent = ETAPES[etape].photos[i].titre; const r = boutons[i].getBoundingClientRect(), c = scene.getBoundingClientRect(), l = titre.offsetWidth / 2 + 14; titre.style.left = `${borne(r.left + r.width / 2 - c.left, l, c.width - l)}px`;
  };
  onglets.forEach((b, i) => { b.addEventListener('click', () => choisir(i)); b.addEventListener('keydown', (ev) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!d) return; ev.preventDefault(); const n = (i + d + ETAPES.length) % ETAPES.length; choisir(n); onglets[n].focus(); }); });
  // au doigt, on fait défiler le paravent de côté quand il est plus large que l'écran
  let doigt = null;
  scene.addEventListener('pointermove', (ev) => { const r = scene.getBoundingClientRect(); but = [(ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2]; if (ev.pointerType === 'mouse') viser(boutons.findIndex((b) => b.contains(ev.target))); else if (doigt && (doigt.glisse || Math.abs(ev.clientX - doigt.x) > 8)) { doigt.glisse = true; decBut = borne(doigt.dec + (ev.clientX - doigt.x) * 1.25, -marge, marge); } });
  scene.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') viser(-1); but = [0.2, 0.3]; });
  volets.addEventListener('pointerdown', (ev) => { doigt = { x: ev.clientX, dec: borne(decBut, -marge, marge), glisse: false }; });
  addEventListener('pointerup', () => setTimeout(() => { doigt = null; }), { signal: fin2.signal });
  volets.addEventListener('click', (ev) => { const i = boutons.indexOf(ev.target.closest('button')); if (i < 0 || doigt?.glisse) return; visio.ouvrir(rang(ETAPES[etape].photos[i].nom), ev); });

  /* ---- la langue : le signe se trace une fois, quand il arrive */
  const signes = $$('[data-kanji]', boite), tracer = (b) => { if (reduit) return; b.classList.remove('trace'); void b.offsetWidth; b.classList.add('trace'); };
  signes.forEach((b) => b.addEventListener('animationend', (ev) => { if (ev.animationName === 'jp-tout') b.classList.add('pose'); }));

  /* ---- ce qu'on voit, ce qu'on charge */
  const oeil = new IntersectionObserver((l) => { for (const x of l) { if (x.isIntersecting) vus.add(x.target); else vus.delete(x.target); } sale = true; }, { root: racine, rootMargin: '10% 0px' }); [cEst, cPar, cNuit].forEach((c) => oeil.observe(c));
  let dernier = 0;                                         // chacun attend que le précédent soit bien lancé
  const arrive = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { arrive.unobserve(x.target); const n = signes.indexOf(x.target); if (n < 0) { x.target.classList.add('vu'); continue; } const t = performance.now() / 1000; dernier = Math.max(dernier + 0.7, t + 0.15); ecrits[n].age = t - dernier; if (!W3 && boite.classList.contains('jp--css')) tracer(x.target); } }, { root: racine, threshold: 0.35 });
  signes.forEach((b) => { if (reduit) b.classList.add('pose'); arrive.observe(b); }); arrive.observe($('.jp__carte', boite));

  /* ---- le paravent : des panneaux en zigzag, chaque charnière à sa profondeur */
  const finesse = (w, h, max) => Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(max / (w * h)));
  function toile(c, max) { const w = c.clientWidth, h = c.clientHeight, k = finesse(w, h, max), a = Math.round(w * k), b = Math.round(h * k); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } return [a, b, k, w, h]; }
  const photosDe = (n) => ETAPES[n].photos.map((p) => W3.photo(`${p.nom}-m`));
  // tous les panneaux d'une ville ont la même largeur ; sur un téléphone, ils débordent et on les fait défiler
  const largeur = (photos, W, ph) => { const n = photos.length, l = Math.min(W * (W < 700 ? 0.95 : 0.92) / n, ph * 1.6); return W < 700 && n > 2 ? Math.max(l, 128) : l; };
  const creux = (n) => mix(0.15, 0.27, borne((9 - n) / 7)), passage = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  // changer de ville : la nouvelle se déplie d'un côté pendant que l'ancienne se replie de l'autre, d'un seul geste
  function avancerParavent(dt) {
    if (ouv < 1) { if (ouv || photosDe(etape).every((p) => p.pret === 1) || (attend += dt) > 2.5) ouv = Math.min(1, ouv + dt / 1.1); return; }
    if (pass < 1) { pass = Math.min(1, pass + dt / (voulu === etape ? 1.05 : 0.55)); if (pass === 1) sortant = null; return; }
    if (voulu === etape) return; if (!photosDe(voulu).every((p) => p.pret === 1) && (attend += dt) < 2.5) return;
    const n0 = ETAPES[etape].photos.length, n1 = ETAPES[voulu].photos.length; sensP = voulu > etape ? 1 : -1; sortant = { photos: ETAPES[etape].photos, larg: [...larg], base }; base += sensP > 0 ? n0 : -n1; attend = 0; pass = 0; deplier(voulu);
  }
  function dessinerParavent(dt) {
    const [w, h, , W, H] = toile(cPar, 2.1e6), s = ETAPES[etape], ph = H * 0.66, sol = H * 0.79, v = reduit ? 1 : 1 - Math.exp(-dt * 7.5), e = passage(pass), o = passage(ouv);
    larg = s.photos.map(() => largeur(s.photos, W, ph)); s.photos.forEach((p, i) => { eclats[i] = mix(eclats[i] ?? 1, actif < 0 ? 1 : i === actif ? 1.02 : 0.62, v); });
    marge = Math.max(0, (larg.length * larg[0] - W * 0.95) / 2); decBut = borne(decBut, -marge, marge); dec = reduit ? decBut : mix(dec, decBut, doigt?.glisse ? 1 - Math.exp(-dt * 26) : v);
    const serre = mix(0.10, 1, o), prof = ph * mix(0.34, sortant ? mix(creux(sortant.photos.length), creux(s.photos.length), e) + 0.05 * Math.sin(Math.PI * e) : creux(s.photos.length), o), D = ph * 5.5, yh = sol - ph * 0.5, gr = [], pts = [], ref = [];
    const neufs = s.photos.map((p, i) => ({ p, l: larg[i] * e * serre, j: base + i, b: boutons[i], vif: eclats[i] })), vieux = sortant ? sortant.photos.map((p, i) => ({ p, l: sortant.larg[i] * (1 - e), j: sortant.base + i, vif: 1 })) : [], suite = sensP > 0 ? [...vieux, ...neufs] : [...neufs, ...vieux];
    let x = dec - suite.reduce((a, q) => a + q.l, 0) / 2;
    const pt = (X, u, z, iu, iv, a, r, miroir, hautBas) => { const f = D / (D + z), bas = yh + (sol - yh) * f, y = hautBas ? bas : miroir ? bas + ph * f : bas - ph * f; return [(W / 2 + X) / W * 2 - 1, 1 - y / H * 2, 0, 1 / f, u, hautBas ? 1 : 0, iu, iv, a, r]; };
    for (const { p, l, j, b, vif } of suite) {
      if (l > 0.3) {
        const asp = l / ph, k = Math.min(1, asp / p.r), kv = Math.min(1, p.r / asp), u0 = borne(p.x - k / 2, 0, 1 - k), v0 = (1 - kv) * 0.45, de = pts.length, pair = Math.abs(j) % 2, z0 = pair * prof, z1 = (1 - pair) * prof, a = Math.atan2(z1 - z0, l), r = Math.hypot(l, prof) / ph;
        for (const m of [0, 1]) { const A = pt(x, 0, z0, u0, v0, a, r, m, 0), B = pt(x + l, 1, z1, u0 + k, v0, a, r, m, 0), C = pt(x, 0, z0, u0, v0 + kv, a, r, m, 1), E = pt(x + l, 1, z1, u0 + k, v0 + kv, a, r, m, 1); (m ? ref : pts).push(A, C, B, B, C, E); }
        gr.push({ de, n: 6, photo: W3.photo(`${p.nom}-m`), vif: vif * mix(0.2, 1, o) });
      }
      if (b) Object.assign(b.style, { left: `${(W / 2 + x).toFixed(1)}px`, width: `${l.toFixed(1)}px`, top: `${(sol - ph).toFixed(1)}px`, height: `${ph.toFixed(1)}px` }); x += l;
    }
    volets.classList.toggle('bouge', pass < 1 || ouv < 1); lampe = lampe.map((a, i) => mix(a, but[i], reduit ? 1 : 1 - Math.exp(-dt * 4)));
    W3.paravent(ctx.get(cPar), w, h, { lune: [w * (W < 700 ? 0.5 : 0.74), h * 0.42], sol: h * 0.775, ech: h, lampe, sommets: new Float32Array([...pts, ...ref].flat()), total: pts.length, groupes: gr });
  }

  /* ---- les kanjis : une fois vus, ils s'écrivent l'un après l'autre, puis l'encre sèche et on n'y touche plus */
  const ecrits = signes.map((b) => ({ c: $('canvas', b), x: $('canvas', b).getContext('2d'), age: null, fini: false }));
  function ecrire(dt) {
    if (!ecrits.some((q) => q.age !== null && !q.fini)) return; const carte = W3.photo('encre'); if (!carte.la || !W3.pret('pinceau')) return;
    ecrits.forEach((q, i) => { if (q.age === null || q.fini) return; q.age += dt; const fin = RYTHMES[i].fin + 3; if (reduit || q.age > fin) { q.age = fin; q.fini = true; } if (q.age > 0) { const [w, h] = toile(q.c, 4e5); W3.pinceau(q.x, w, h, carte, i, q.age, RYTHMES[i]); } });
  }
  /* ---- le paysage : la souris pose la couleur, déplace un peu le regard et sert de lumière */
  const vue = { oeil: [0, 0], pinceau: [0.4, 0.5], lampe: [-0.75, 0.42], but: -0.75, vent: [0, 0], elan: [0, 0], souris: null, avant: null, eau: 0, duree: 0, pret: 0, fin: 1, lent: 0 }; let calques = null;
  const zone = cNuit.parentNode; zone.addEventListener('pointermove', (ev) => { const b = zone.getBoundingClientRect(); vue.eau = 5; vue.souris = [(ev.clientX - b.left) / b.width - 0.5, (ev.clientY - b.top) / b.height - 0.5]; }); zone.addEventListener('pointerleave', () => { vue.souris = null; vue.avant = null; });
  function dessinerPaysage(dt) {
    calques ??= Object.fromEntries(Object.entries(CALQUES).map(([n, a]) => [n, W3.photo(...a)])); if (!Object.values(calques).every((c) => c.la)) return;
    vue.duree = Math.min(0.1, vue.duree + dt); vue.eau -= dt; if (petit) vue.eau = 1; dt = vue.duree;
    const [w, h] = toile(cNuit, 1.35e6 * vue.fin), A = w / h, F = 16 / 9, z = 0.975, large = A < F ? [z * A / F, z] : [z, z * F / A], cadre = [mix(0.5, 0.415, borne((F - A) / 0.9)), mix(0.5, 0.51, borne((A - F) / 0.4)), ...large], m = vue.souris, k = (v) => (reduit ? 1 : 1 - Math.exp(-dt * v));
    vue.lent = vue.pret === 1 ? mix(vue.lent, dt * 1000, 0.04) : 12; if (vue.lent > 20 && vue.fin > 0.35) { vue.fin *= 0.70; vue.lent = 8; }      // si la machine peine, l'image s'allège d'un cran
    const regard = m ? [m[0] * 2, m[1] * 2] : [0, 0]; vue.oeil = vue.oeil.map((a, i) => mix(a, reduit ? 0 : regard[i], k(2.2))); vue.pret = 1;
    // la lumière suit la souris de gauche à droite ; sans elle, elle revient à sa place d'origine, en haut à gauche
    // deux lissages à la suite : elle part et s'arrête en douceur, même si la souris est vive
    vue.but = mix(vue.but, m ? (cadre[0] + m[0] * large[0] - 0.5) * F : -0.75, k(m ? 7 : 1.6)); vue.lampe[0] = mix(vue.lampe[0], vue.but, k(5));
    // le pinceau suit la souris ; sur un téléphone, il peint aussi tout seul en flânant
    vue.pinceau = [0.5 + 0.30 * Math.sin(temps * 0.31 + 2.6), 0.50 + 0.20 * Math.sin(temps * 0.47)]; const lib = vue.pinceau, bout = m ? [m[0] + 0.5, m[1] + 0.5] : lib, de = vue.avant ?? bout, peint = m || petit; vue.avant = peint ? bout : null;
    // la souris remue un peu l'air : la poussière et les feuilles sont emportées, puis ralentissent
    if (!reduit) for (const i of [0, 1]) { const v = m && vue.avant ? borne((bout[i] - de[i]) / Math.max(dt, 0.004), -2, 2) : 0; vue.elan[i] = mix(vue.elan[i], v * 0.035, k(v ? 3 : 0.9)); vue.vent[i] += vue.elan[i] * dt; }
    W3.paysage(ctx.get(cNuit), w, h, calques, { cadre, oeil: vue.oeil, lampe: vue.lampe, pret: vue.pret, trait: [...de, ...bout], force: peint ? 1 : 0, rayon: petit ? 0.095 : 0.105, pas: vue.eau > 0 ? vue.duree : 0, vent: vue.vent, grains: petit ? 75 : 170, feuilles: petit ? 8 : 15 }); vue.duree = 0; cNuit.classList.add('pret');
  }
  const image = (t) => {
    if (!vivant) return; requestAnimationFrame(image); const dt = Math.min(0.05, (t - passe) / 1000); passe = t; if (!W3 || document.hidden) return;
    if (W3.perdu()) { sansWebgl(); return; }
    W3.recevoir(dt); visio.dessiner(dt); if (visio.couvre()) return;
    if (!reduit) temps += dt; W3.avancer(temps); if (reduit && !sale && !W3.occupe()) return; sale = false;
    if (vus.has(cPar) && W3.pret('fond', 'panneau', 'clair', 'flou', 'final', 'lucioles')) { avancerParavent(dt); dessinerParavent(dt); if (!petit && ouv === 1 && pass === 1) for (let i = 0; i < ETAPES.length; i++) photosDe(i); }      // les autres villes se préparent, on n'attend plus au clic
    ecrire(dt);
    if (vus.has(cEst) && W3.pret('estampe') && (dernEst < 0 || temps - dernEst > 0.07)) { dernEst = temps; const [w, h] = toile(cEst, 1.1e6); W3.estampe(ctx.get(cEst), w, h); cEst.classList.add('pret'); }
    if (vus.has(cNuit) && W3.pret('paysage', 'tirage', 'peint', 'bruit', 'papier')) dessinerPaysage(dt);
  };
  function sansWebgl() { W3?.detruire(); W3 = null; avance = null; $('.jp__fin img', boite).src = `${PHOTOS}paysage.webp`; boite.classList.remove('jp--gl'); boite.classList.add('jp--css'); boutons.forEach((b) => b.removeAttribute('style')); deplier(voulu); ecrits.forEach((q, i) => { if (q.age !== null) signes[i].classList.add('pose'); }); }
  choisir(0, true); requestAnimationFrame(image);
  const surTaille = () => { sale = true; dernEst = -1; ecrits.forEach((q) => { if (q.fini) q.fini = false; }); }; addEventListener('resize', surTaille);
  return {
    // appelé quand l'ouverture de la fiche est finie : la compilation ne gêne plus rien
    async eclairer() { if (lance) return; lance = true; const w = await preparerJapon(); if (!vivant) return; if (!w) { sansWebgl(); return; } W3 = w; ouv = reduit ? 1 : 0; pass = 1; sortant = null; boite.classList.add('jp--gl'); deplier(voulu); sale = true; dernEst = -1; },
    detruire() { vivant = false; fin2.abort(); oeil.disconnect(); arrive.disconnect(); removeEventListener('resize', surTaille); visio.detruire(); W3?.detruire(); if (W3) avance = null; W3 = null; },
  };
}
