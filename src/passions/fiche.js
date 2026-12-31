// La fiche d'une passion : la carte s'ouvre en plein écran, son nom grandit et devient le titre, la page glisse par-dessus.
// Une seule toile, de la carte à la fiche : rien n'est remplacé à l'arrivée. Une règle : chaque chose part d'où elle est,
// va dans un seul sens et reste où elle arrive. En bas de page, le nom de la passion suivante monte et sa scène s'éclaire.
import { $, $$, borne, melanger as mix } from '../coeur/outils.js';
import { couvrir } from '../coeur/page.js';
import { geler } from '../coeur/qualite.js';
import { baliser as ech } from '../fiches/outils.js';
import { monterJapon, preparerJapon } from '../japon/page.js';
import { monterJeux, preparerJeux } from '../jeux/page.js';
import { monterMusique, preparerMusique } from '../musique/page.js';

const PAGES = { musique: [monterMusique, preparerMusique], japon: [monterJapon, preparerJapon], jeux: [monterJeux, preparerJeux] };      // les passions qui ont leur propre décor
const pas = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// passions : l'atelier, partagé avec le carrousel (sujets, temps, arret, aller) ; fiches : le contenu des trois fiches
export function creerFichePassion({ gsap, lenis, passions, fiches, reduit = false }) {
  const fp = $('.fp'), cartes = $$('[data-shot]'), P = passions?.sujets; if (!fp || !P || fiches.length !== 3) return null;
  const f = (n) => $(`[data-fp-${n}]`, fp), sujets = P;
  const ctxs = new Map(), peindre = (n, el, vue) => { if (!ctxs.has(el)) ctxs.set(el, el.getContext('2d')); sujets[n].dessiner(el, ctxs.get(el), passions.temps(), vue); };
  let avantFocus = null, vitrine = null;

  fiches.forEach((e, i) => { for (const n of ['pointerenter', 'focusin']) if (PAGES[e.id]) cartes[i]?.addEventListener(n, PAGES[e.id][1]); });

  /* ---- la fiche d'une passion : la scène en plein écran, le nom devant, puis la page qui passe par-dessus */
  const defile = f('defile'), lieu = f('scene'), toile = f('fond'), titre = f('titre'), avantP = f('avant'), voile = f('voile'), bas = f('bas'), fermeB = f('close');
  const PLACE = [{ y: 0.265, y2: 0.20 }, { y: 0.235, y2: 0.13 }, { y: 0.275, y2: 0.17 }];      // hauteur du nom : en paysage, en portrait
  function page(n) {
    const e = fiches[n], s = fiches[(n + 1) % 3], p = document.createElement('article'); p.className = 'fp__page';
    const corps = PAGES[e.id] ? '' : `<div class="wrap fp__corps">
      <dl class="pv__meta">${e.meta.map(([a, b]) => `<div><dt class="mono">${a}</dt><dd>${ech(b)}</dd></div>`).join('')}</dl>
      <p class="pv__intro">${ech(e.intro)}</p>
      ${e.body.length || e.points.length ? `<div class="pv__cols${e.points.length ? '' : ' pv__cols--une'}"><div class="pv__text">${e.body.map((q) => `<p>${ech(q)}</p>`).join('')}</div><ul class="pv__points">${e.points.map((q) => `<li>${ech(q)}</li>`).join('')}</ul></div>` : ''}
      ${e.figure.length ? `<figure class="pv__fig"><div class="pv__flow">${e.figure.map((q, i) => `${i ? '<i class="pv__arrow"></i>' : ''}<span class="pv__node mono">${ech(q)}</span>`).join('')}</div><figcaption class="mono">${ech(e.figCap)}</figcaption></figure>` : ''}</div>`;
    p.innerHTML = `${corps}
      <button type="button" class="fp__suite" style="--suite: ${['#ff6a4e', '#74d3e6', '#ffb54d'][(n + 1) % 3]}"><span class="mono">Passion suivante</span><b>${ech(s.title)}</b></button>`;
    $('.fp__suite', p).addEventListener('click', () => suivante($('.fp__suite b', p))); if (PAGES[s.id]) $('.fp__suite', p).addEventListener('pointerenter', PAGES[s.id][1]);
    vitrine?.detruire(); vitrine = PAGES[e.id]?.[0](p, e, { racine: defile, fp, versPage }) ?? null;
    return p;
  }
  let P1 = null, ouverte = null, t = 0, sens = 0, S = null, apres = false, rejoint = false, pousse = false;
  function remplir(n) {
    const e = fiches[n]; f('n').textContent = e.kind; f('pitch').innerHTML = ech(e.pitch);
    titre.innerHTML = e.title.split(' ').map((m) => `<span class="fp__mot">${ech(m)}</span>`).join(' ');
    P1?.remove(); P1 = page(n); defile.append(P1); defile.scrollTop = 0; fp.style.setProperty('--teinte', ['#ff6a4e', '#74d3e6', '#ffb54d'][n]); caler(n);
  }
  // le nom prend toute la largeur ; en portrait, un mot par ligne
  function caler(n) {
    const L = lieu.clientWidth, H = lieu.clientHeight, haut = H > L * 1.05; titre.classList.toggle('en-pile', haut); titre.style.fontSize = '100px';
    const w = Math.max(...(haut ? $$('.fp__mot', titre) : [titre]).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; }));
    const T = Math.min((L * (haut ? 0.90 : 0.90)) / w * 100, H * (haut ? 0.2 : 0.29)); titre.style.fontSize = `${T}px`; titre.style.top = `${PLACE[n][haut ? 'y2' : 'y'] * H}px`;
  }
  const boite = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });
  const entre = (a, b, p) => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), w: mix(a.w, b.w, p), h: mix(a.h, b.h, p) });
  const pose = (x) => 1 - (1 - borne(x)) ** 3.2;                                                  // part franchement, se pose longuement
  // Le mouvement : chaque plan est tenu par son propre ressort. Il prend de l'élan, ralentit de lui-même et se pose sans arrêt net ;
  // si on ferme en pleine ouverture, il garde sa vitesse. [vivacité, frein] : plus vif = plus rapide, frein < 1 = un rien de souplesse à l'arrivée
  const RESSORTS = { cadre: [9, 0.94], hauteur: [8, 0.94], objet: [8.8, 0.82], nom: [9.6, 0.88], nom2: [8.2, 0.88], page: [9, 0.95] }, RETOUR = 1.3;
  const FONDU = { aller: 900, retour: 380 };                                                     // les apparitions, en millisecondes
  const depart = (x) => Object.fromEntries(Object.keys(RESSORTS).map((n) => [n, { x, v: 0, but: x }]));
  function avancer(ms) {                                                                          // rend vrai quand tout est posé
    const cible = sens > 0 ? 1 : 0; t = borne(t + sens * ms / (sens > 0 ? FONDU.aller : FONDU.retour)); let calme = t === cible;
    for (const n in RESSORTS) {
      const c = S.r[n], w = RESSORTS[n][0] * (sens > 0 ? 1 : RETOUR), a = RESSORTS[n][1], fin = n === 'page' && sens > 0 && t < 0.16 ? 0 : cible;
      for (let reste = ms / 1000; reste > 0; reste -= 0.004) { const d = Math.min(0.004, reste); c.but += (fin - c.but) * (1 - Math.exp(-d * 15)); c.v += (w * w * (c.but - c.x) - 2 * a * w * c.v) * d; c.x += c.v * d; }
      if (Math.abs(c.x - cible) > 0.0012 || Math.abs(c.v) > 0.03) calme = false;
    }
    if (calme) S.r = depart(cible);
    return calme;
  }
  // un zoom régulier pour l'œil : la taille est multipliée, pas additionnée
  const zoom = (x, k) => (Math.abs(k - 1) < 0.01 ? x : (k ** x - 1) / (k - 1));

  const motsDe = (el) => { const l = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange(); let n;
    while ((n = w.nextNode())) for (const m of n.data.matchAll(/\S+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = r.getBoundingClientRect(); l.push({ x: q.left, y: q.top + q.height / 2, w: q.width }); } return l; };
  // carte : l'élément d'où l'on part (une carte du carrousel, ou celle en bas de la fiche précédente)
  function preparer(carte, nomSeul, x = 0) {
    const L = lieu.clientWidth, H = lieu.clientHeight, plein = { x: L / 2, y: H / 2, w: L, h: H }, nom = nomSeul || $('.shot__cap b', carte), cv = nomSeul ? null : $('canvas', carte);
    const loin = !nomSeul && Math.abs(carte.getBoundingClientRect().top) > 2 * H;      // lien direct : la carte est ailleurs dans la page, on part du plein écran
    const c0 = nomSeul || loin ? plein : boite($('.shot__img', carte).getBoundingClientRect()), i0 = nomSeul || loin ? plein : boite(cv.getBoundingClientRect());
    const mots = $$('.fp__mot', titre); titre.style.transform = '';        // sans le décalage du défilement, sinon le nom saute au départ
    mots.forEach((e) => { e.style.transform = ''; e.style.fontWeight = 850; });
    const z0 = motsDe(titre); mots.forEach((e) => { e.style.fontWeight = 900; });       // le nom est centré : changer de graisse le décale un peu, on en tient compte
    // la toile déborde de l'écran juste assez pour contenir la carte entière : sa lumière est la même qu'avant le clic
    const g = Math.ceil(Math.max(0, i0.w / 2 - i0.x)), h = Math.ceil(Math.max(0, i0.h / 2 - i0.y)), d = Math.ceil(Math.max(0, i0.x + i0.w / 2 - L)), b = Math.ceil(Math.max(0, i0.y + i0.h / 2 - H));
    Object.assign(toile.style, { left: `${-g}px`, top: `${-h}px`, width: `${L + g + d}px`, height: `${H + h + b}px` });
    S = { r: depart(x), age: x && S ? S.age : 0, carte, o: [g, h], c0, i0, plein, H, vu: H - P1.offsetTop, nuit: !!nomSeul, voileNom: nomSeul ? +(/[\d.]+(?=\)$)/.exec(getComputedStyle(nom).color.startsWith('rgba') ? getComputedStyle(nom).color : '') || [1])[0] : 1, mots, a: motsDe(nom), z0, z: motsDe(titre), k0: motsDe(nom)[0].w / z0[0].w, densite: sujets[ouverte.n].densite(L, H), legendes: nomSeul ? [] : $$('.shot__cap .mono', carte) };
    f('legendes').replaceChildren(...S.legendes.map((l) => { const e = l.cloneNode(true), q = l.getBoundingClientRect(), o = getComputedStyle(l); e.className = 'mono'; e.dataset.o = o.opacity * getComputedStyle(l.parentNode).opacity;
      Object.assign(e.style, { left: `${q.left}px`, top: `${q.top}px`, color: o.color, transform: `scale(${q.width / l.offsetWidth})` }); return e; }));
    S.croise = S.z.some((q) => Math.abs(q.y - S.z[0].y) > 4) && !S.a.some((q) => Math.abs(q.y - S.a[0].y) > 4);
  }
  function poser() {
    const n = ouverte.n, H = S.H, R = S.r, ici = borne(R.cadre.x), sc = borne(defile.scrollTop / (H - S.vu)), s = sc * ici, kc = S.plein.w / S.c0.w;
    // le cadre s'ouvre d'abord en largeur, la hauteur suit de peu ; l'objet a son propre élan
    const p = zoom(R.cadre.x, kc), ph = zoom(Math.min(R.cadre.x, R.hauteur.x), kc), po = zoom(R.objet.x, kc), im = entre(S.i0, S.plein, p), ob = entre(S.i0, S.plein, po), large = entre(S.c0, S.plein, p), hautC = entre(S.c0, S.plein, ph);
    // une fois ouverte, la scène continue d'avancer tout doucement : elle ne se fige jamais
    const z = (1 + 0.10 * s) * (1 + 0.045 * (1 - Math.exp(-S.age / 5)) * ici) * (S.nuit ? mix(0.88, 1, R.objet.x) : 1); ob.w *= z; ob.h *= z; ob.y -= H * 0.05 * s;
    const dans = (r) => ({ ...r, x: r.x + S.o[0], y: r.y + S.o[1] });
    peindre(n, toile, { carte: { ...dans(!sens ? { ...S.plein, w: S.plein.w + 60, h: S.plein.h + 60 } : { x: large.x, w: large.w, y: hautC.y, h: hautC.h }), rayon: 4 * (1 - ici) + 22 * Math.sin(Math.PI * ici) }, image: dans(im), objet: dans(ob), densite: S.densite, lumiere: (1 - 0.8 * pas(0.1, 0.95, s)) * (S.nuit ? pas(0.04, 0.85, t) : 1) });
    toile.style.opacity = S.nuit ? pas(0, 0.4, t) : 1;      // vers la passion suivante : pas de carte, la scène s'éclaire autour du nom
    if (S.nuit && avantP.firstChild) avantP.firstChild.style.opacity = 1 - pas(0, 0.28, t);
    S.mots.forEach((e, i) => { const q = zoom((S.croise && i ? R.nom2 : R.nom).x, 1 / S.k0), a = S.a[i], b = S.z0[i], u = mix(S.k0, 1, q); e.style.fontWeight = Math.round(mix(850, 900, borne(q))); e.style.opacity = mix(S.voileNom, 1, pas(0, 0.25, t)); e.style.transform = !sens ? '' : `translate(${mix(a.x - b.x, 0, q)}px, ${mix(a.y - b.y, 0, q)}px) scale(${u})`; });
    titre.style.transform = s ? `translateY(${-H * 0.03 * s}px)` : '';
    for (const e of f('legendes').children) e.style.opacity = e.dataset.o * (1 - Math.max(pas(0, 0.16, t), pas(0.004, 0.05, R.nom.x)));     // jamais sous le nom qui passe
    voile.style.opacity = 0.7 * ici;
    const part = sens < 0 ? pas(S.t0 * 0.55, S.t0, t) : 1;                                       // à la fermeture, les petits textes s'en vont les premiers
    [...bas.children].forEach((e, i) => { const q = pose((t - 0.42 - i * 0.07) / 0.44); e.style.opacity = q * (1 - pas(0.02, 0.35, sc)) * part; e.style.transform = `translateY(${(1 - q) * 18}px)`; });
    fermeB.style.opacity = pas(0.4, 0.7, t) * part;
    // le haut de la page dépasse en bas de l'écran : on voit tout de suite qu'il y a une suite
    const q = R.page.x; P1.style.transform = sens ? `translateY(${(1 - q) * (S.vu + 50)}px)` : ''; P1.style.setProperty('--ombre', borne(q));
    P1.style.opacity = sens < 0 ? pas(S.t0 * 0.45, S.t0, t) : 1;
  }
  const cacher = (c, o) => { $('.shot__img', c).style.visibility = $('.shot__cap', c).style.visibility = o ? 'hidden' : ''; };
  let viser = false;                                       // le clavier va à la fiche dès qu'elle est visible (pas avant : le navigateur refuse)
  const arriver = () => { t = 1; sens = 0; S.r = depart(1); poser(); viser = true; vitrine?.eclairer(); };
  function ouvrir(n, direct) {
    if (ouverte) return; ouverte = { n }; fp.classList.add('ouverte'); fp.setAttribute('aria-hidden', 'false'); lenis.stop(); passions.arret = true; remplir(n); preparer(cartes[n]); if (reduit || direct) { cacher(cartes[n], 1); arriver(); return; }
    t = 0; sens = 1; poser(); cacher(cartes[n], 1);
  }
  function suivante(nom) {
    if (!ouverte || sens) return; const n = (ouverte.n + 1) % 3, r = P1.getBoundingClientRect();
    // la page qu'on quitte reste où elle est et s'efface autour du nom
    cacher(cartes[ouverte.n], 0); ouverte.n = n; passions.aller?.(n); cacher(cartes[n], 1); history.replaceState({ pv: fiches[n].id }, '', `#${fiches[n].id}`);
    const vieille = P1; P1 = null; Object.assign(vieille.style, { position: 'absolute', margin: 0, left: 0, right: 0, top: `${r.top}px` }); avantP.replaceChildren(vieille);
    remplir(n); preparer(null, nom); if (reduit) { avantP.replaceChildren(); arriver(); return; }
    t = 0; sens = 1; poser(); nom.style.visibility = 'hidden';
  }
  f('suite').addEventListener('click', () => defile.scrollTo({ top: S.H * 0.9 - S.vu, behavior: reduit ? 'auto' : 'smooth' }));
  // ailleurs dans la page (lien direct) : on se place d'abord sur la carte, cachée par la fiche
  async function rejoindre() {
    const r = cartes[ouverte.n].getBoundingClientRect(); if (r.top > -r.height * 0.4 && r.bottom < innerHeight + r.height * 0.6 && Math.abs(r.left + r.width / 2 - innerWidth / 2) < innerWidth * 0.2) return;
    const c = $('[data-drag]'); lenis.scrollTo(c, { immediate: true, force: true, offset: -(innerHeight - c.offsetHeight) / 2 }); passions.aller?.(ouverte.n);
    for (let i = 0; i < 4; i++) await new Promise((f) => requestAnimationFrame(f));
  }
  async function fermer() {
    if (!ouverte || sens < 0 || rejoint) return; if (sens && avantP.firstChild) { apres = true; return; }
    if (!sens) { rejoint = true; await rejoindre(); rejoint = false; }
    if (reduit) return fini();
    if (!sens) { S.mots.forEach((e) => { e.style.transform = ''; }); titre.style.transform = ''; preparer(cartes[ouverte.n], null, 1); }
    S.t0 = Math.max(t, 0.01); sens = -1;
  }
  function fini() { viser = false; fp.classList.remove('ouverte'); fp.setAttribute('aria-hidden', 'true'); cacher(cartes[ouverte.n], 0); ouverte = null; sens = 0; P1.style.opacity = ''; vitrine?.detruire(); vitrine = null; pousse = false; passions.arret = false;
    if (fiches.some((e) => '#' + e.id === location.hash)) history.replaceState(null, '', location.pathname + location.search);
    lenis.start(); if (avantFocus?.isConnected) avantFocus.focus({ preventScroll: true }); }

  // un lien de la fiche vers une section du site : on ferme d'un fondu, sans repasser par la carte
  async function versPage(cible) {
    if (!ouverte || sens || rejoint) return; rejoint = true; const f = fp.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduit ? 0 : 420, easing: 'ease-out', fill: 'forwards' });
    lenis.start(); lenis.scrollTo(cible, { immediate: true, force: true }); await f.finished; rejoint = false; avantFocus = null; fini(); f.cancel();
  }
  // le bouton, Échap et le retour du navigateur font la même chose
  const demander = () => { if (!ouverte) return; if (pousse && history.state?.pv) { pousse = false; history.back(); } else fermer(); };
  fermeB.addEventListener('click', demander); addEventListener('keydown', (e) => { if (e.key === 'Escape') demander(); });
  addEventListener('popstate', () => { if (ouverte && !fiches.some((e) => '#' + e.id === location.hash)) fermer(); });
  let large = innerWidth; addEventListener('resize', () => { if (innerWidth === large && matchMedia('(hover: none)').matches) return; large = innerWidth; if (ouverte && !sens) { caler(ouverte.n); preparer(cartes[ouverte.n], null, 1); arriver(); } });      // la barre d'adresse du téléphone ne compte pas

  gsap.ticker.add((_, ms) => {
    couvrir('passion', !!ouverte && !sens && !rejoint); if (!ouverte) return; if (sens) geler();      // pas de changement de finesse en plein mouvement
    const dt = Math.min(ms, 64); S.age += dt / 1000;
    if (viser && !sens) { if (!fp.contains(document.activeElement)) defile.focus({ preventScroll: true }); viser = !fp.contains(document.activeElement); }
    if (sens) {
      const fini1 = avancer(dt), ouvre = sens > 0; if (fini1 && ouvre) sens = 0; poser();
      if (fini1 && ouvre) { avantP.replaceChildren(); defile.focus({ preventScroll: true }); vitrine?.eclairer(); if (apres) { apres = false; fermer(); } }
      else if (fini1) { peindre(ouverte.n, $('canvas', cartes[ouverte.n])); fini(); }
    } else if (defile.scrollTop < S.H) poser();                            // la scène vit tant qu'on la voit
  });
  return {
    ouvrir(id, historique, direct) {
      const n = fiches.findIndex((e) => e.id === id); if (n < 0 || ouverte) return; avantFocus = document.activeElement; pousse = historique;
      if (historique) history.pushState({ pv: id }, '', `#${id}`); if (direct) passions.aller?.(n); ouvrir(n, direct);
    },
    // un dessin plein écran pendant le chargement : la première ouverture ne saccade pas
    prechauffer() { const c = { x: innerWidth / 2, y: innerHeight / 2, w: innerWidth, h: innerHeight }; Object.assign(toile.style, { left: 0, top: 0, width: '100%', height: '100%' }); peindre(0, toile, { carte: { ...c, rayon: 0 }, image: c, objet: c, densite: sujets[0].densite(c.w, c.h) }); },
    etat: () => ({ n: ouverte?.n ?? null, t, sens, r: S && Object.fromEntries(Object.entries(S.r).map(([k, c]) => [k, c.x])) }),
  };
}
