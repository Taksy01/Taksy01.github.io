// Une partition de jazz où le visiteur improvise. Les accords sont écrits d'avance, la mélodie s'écrit au moment où elle est jouée.
// La hauteur de la souris choisit la note, le clic la fait sonner. Le papier avance avec le groupe, ou tant qu'on joue.
// Tout est écrit pour une trompette en si bémol : elle sonne un ton plus bas que ce qu'elle lit.
import { borne, melanger as mix } from '../coeur/outils.js';
import { reduit } from '../coeur/page.js';
import { creerSons, TEMPS } from './sons.js';

// la gamme de blues de la. [place sur la portée (0 = ligne du bas), altération, note écrite, pistons enfoncés, nom]
const GAMME = [[-4, '', 57, '110', 'La'], [-2, '', 60, '000', 'Do'], [-1, '', 62, '101', 'Ré'], [0, 'b', 63, '011', 'Mi bémol'], [0, '', 64, '110', 'Mi'], [2, '', 67, '000', 'Sol'], [3, '', 69, '110', 'La'], [5, '', 72, '000', 'Do'], [6, '', 74, '100', 'Ré'], [7, 'b', 75, '010', 'Mi bémol'], [7, '', 76, '000', 'Mi'], [9, '', 79, '000', 'Sol'], [10, '', 81, '110', 'La']];
const VISEE = GAMME.map(([p, a], i) => p + (GAMME[i + 1]?.[0] === p ? -0.28 : GAMME[i - 1]?.[0] === p ? 0.42 : 0));
const A = ['Dm7', 'G7', 'Cmaj7', 'Fmaj7'], B = ['Bm7♭5', 'E7', 'Am7', 'Am7'], GRILLE = [...A, ...B, ...A, ...B, ...B, ...A, 'Bm7♭5', 'E7', 'Am7 A♭7', 'Gm7 G♭7', 'Fmaj7', 'E7', 'Am7', 'Am7'];
// une première phrase, déjà écrite à l'arrivée : [note, début, durée], en temps
const PHRASE = [[6, 1.5, 0.45], [7, 2, 0.45], [8, 2.5, 0.45], [9, 3, 0.95], [8, 4, 0.45], [7, 4.5, 0.45], [6, 5, 0.45], [5, 5.5, 0.45], [4, 6, 0.45], [2, 6.5, 0.45], [1, 7, 1.7]], DEBUT = 9;
const ROUGE = '#ff6a4e', BLANC = '#f4f6f8', SIGNES = { b: '\ue260', n: '\ue261', '#': '\ue262' };

export function monterPartition(hote, { groupe, sourdine, debut, racine, repere }) {
  const toile = document.createElement('canvas'), c = toile.getContext('2d'), sons = creerSons(); hote.append(toile);
  const notes = []; let W = 0, H = 0, e = 14, bas = 0, plume = 0, pas = 90, gauche = 0, temps = reduit ? DEBUT : 0, elan = 0, ecrit = 0, tenue = null, vise = 6, visee = VISEE[6], present = 0, dessus = false, doigt = null, clavier = false, avecGroupe = false, muet = false, depart = 0, base = 0, vu = false, image = 0, passe = 0, dernier = 0, saut = 0, libre = null, accueil = true, grilles = [[0, true]], t = 0, mort = false, pret = false;
  const y = (p) => bas - (p * e) / 2, x = (q) => plume + (q - temps) * pas;

  // la grille repart du début à chaque départ du groupe : [mesure de départ, accords écrits ou mesure de décompte]
  const accords = (m) => { const g = grilles.findLast(([d]) => d <= m); return g?.[1] ? GRILLE[(m - g[0]) % GRILLE.length] : ''; };
  function mesurer() {
    const z = Math.min(devicePixelRatio || 1, 2); W = hote.clientWidth; H = hote.clientHeight; toile.width = Math.round(W * z); toile.height = Math.round(H * z); c.setTransform(z, 0, 0, z, 0, 0);
    e = borne(Math.min(H / 16.6, W / (W < 760 ? 24 : 30)), 13, 30); bas = Math.round(H * 0.5 + e * 1.9); gauche = repere.getBoundingClientRect().left - hote.getBoundingClientRect().left; plume = Math.round(W * (W < 760 ? 0.62 : 0.66)); pas = e * (W < 760 ? 4 : 5);
  }
  const signe = (s, X, Y, k = 1) => { c.font = `${e * 4 * k}px Partition`; c.fillText(s, X, Y); };
  // une tête de note, avec son altération, sa hampe et ses lignes supplémentaires
  function tete(i, X, coul, k = 1, hampe = true, croche = false, becarre = false) {
    const [p] = GAMME[i], a = GAMME[i][1] || (becarre ? 'n' : ''), Y = y(p), l = e * 1.18 * k; c.fillStyle = c.strokeStyle = coul;
    c.lineWidth = Math.max(1, e * 0.13); for (let q = p < 0 ? -2 : 10; p < 0 ? q >= p : q <= p; q += p < 0 ? -2 : 2) { c.beginPath(); c.moveTo(X - l * 0.95, y(q)); c.lineTo(X + l * 0.95, y(q)); c.stroke(); }
    c.textAlign = 'left'; signe('\ue0a4', X - l / 2, Y, k); if (a) signe(SIGNES[a], X - l / 2 - e * (a === '#' ? 1.28 : a === 'n' ? 1 : 1.12) * k, Y, k * 0.96);
    if (hampe) { const haut = p < 4, d = haut ? 1 : -1; c.lineWidth = Math.max(1, e * 0.12); c.beginPath(); c.moveTo(X + d * (l / 2 - c.lineWidth / 2), Y - d * e * 0.16); c.lineTo(X + d * (l / 2 - c.lineWidth / 2), Y - d * e * 3.3); c.stroke(); if (croche) signe(haut ? '\ue240' : '\ue241', X + d * (l / 2) - (haut ? c.lineWidth : 0), Y - d * e * 3.3); }
  }
  function pistons(i, X, Y, r, coul, plein) { [...GAMME[i][3]].forEach((v, k) => { c.beginPath(); c.arc(X, Y + (k - 1) * r * 2.75, r, 0, 7); if (v === '1') { c.fillStyle = plein; c.fill(); } else { c.lineWidth = Math.max(1, r * 0.26); c.strokeStyle = coul; c.stroke(); } }); }

  function dessiner() {
    c.clearRect(0, 0, W, H); const cle = gauche + e * 3.1, fin = W; c.textBaseline = 'alphabetic';
    // la portée, puis les mesures et leurs accords
    c.strokeStyle = 'rgba(244,246,248,.40)'; c.lineWidth = 1; for (let k = 0; k < 5; k++) { const Y = Math.round(y(k * 2)) + 0.5; c.beginPath(); c.moveTo(0, Y); c.lineTo(fin, Y); c.stroke(); }
    const m0 = Math.max(-1, Math.floor((temps - plume / pas) / 4) - 1), m1 = Math.ceil((temps + (W - plume) / pas) / 4); c.textAlign = 'left';
    for (let m = m0; m <= m1; m++) {
      const X = x(m * 4), la = temps >= m * 4 && temps < m * 4 + 4; c.lineWidth = 1.4; c.strokeStyle = `rgba(244,246,248,${0.5 * borne((X - cle) / e)})`; if (m || !accueil) { c.beginPath(); c.moveTo(X - e * 1.5, y(0)); c.lineTo(X - e * 1.5, y(8)); c.stroke(); }
      c.font = `${e * 2.15}px "Partition Texte"`; const pose = (s, U) => { const v = borne((U - gauche + e) / (e * 2)); if (v <= 0) return; c.globalAlpha = v * (la ? 1 : 0.5); c.fillStyle = la ? BLANC : '#a9b5c4'; c.fillText(s, U, y(8) - e * 4.1); c.globalAlpha = 1; };
      accords(m).split(' ').forEach((s, k) => pose(s, X - e * 0.9 + k * pas * 2));
    }
    // la mélodie déjà écrite
    for (const n of notes) {
      const X = x(n.a), b = Math.min(n.b ?? temps, Math.max(temps, n.a + 0.4)), B = x(b); if (B < cle - e * 2) continue; const vive = n === tenue, brève = b - n.a < 0.2 && !vive, v = borne((X - cle - e * 0.6) / (e * 1.6)); const Y = y(GAMME[n.i][0]);
      if (b - n.a > 0.7 || vive) { const A = Math.max(X + e * 0.75, cle + e * 0.6); if (B > A) { c.globalAlpha = vive ? 0.95 : 0.6 * borne((B - cle) / (e * 2)); c.strokeStyle = ROUGE; c.lineCap = 'round'; c.lineWidth = e * 0.24; c.beginPath(); c.moveTo(A, Y); c.lineTo(B, Y); c.stroke(); } }
      if (v <= 0) { c.globalAlpha = 1; continue; } c.globalAlpha = v; tete(n.i, X, vive ? ROUGE : BLANC, brève ? 0.62 : 1, !brève, !vive && n.b - n.a < 0.7, n.becarre); if (!brève) pistons(n.i, X, y(-2) + e * 3.7, e * 0.27, 'rgba(244,246,248,.55)', ROUGE); c.globalAlpha = 1;
    }
    // la clé, toujours en place
    c.fillStyle = BLANC; c.textAlign = 'left'; signe('\ue050', gauche - e * 0.1, y(2));
    // le décompte avant de partir : 1, 2, 3, 4
    const d = avecGroupe ? temps - base : 0; if (d < 0 && d >= -4.05) { const k = borne(Math.floor(d + 4.001), 0, 3), f = borne(d + 4 - k); c.globalAlpha = 1 - 0.55 * f; c.fillStyle = ROUGE; c.textAlign = 'center'; c.font = `${e * (3.5 - 0.5 * Math.min(1, f * 4))}px "Partition Texte"`; c.fillText(String(k + 1), plume, y(8) - e * 2.6); c.textAlign = 'left'; c.globalAlpha = 1; }
    // là où la prochaine note s'écrira
    c.strokeStyle = 'rgba(255,106,78,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(plume, y(10) - e * 0.9); c.lineTo(plume, y(-4) + e * 0.9); c.stroke();
    if (!tenue && present > 0.01) {
      const i = vise, X = plume; c.globalAlpha = present * (dessus || clavier ? 0.95 : 0.55 + 0.2 * Math.sin(t * 2.4)); tete(i, X, ROUGE, 1, false); c.globalAlpha = present;
      pistons(i, X, y(-2) + e * 3.7, e * 0.27, 'rgba(244,246,248,.7)', ROUGE); c.globalAlpha = 1;
    }
    if (present > 0.01) { c.globalAlpha = present; c.fillStyle = BLANC; c.textAlign = 'left'; c.font = `550 ${borne(e * 0.95, 14, 20)}px "Geist Variable", sans-serif`; c.fillText(GAMME[tenue ? tenue.i : vise][4], plume + e * 1.7, y(GAMME[tenue ? tenue.i : vise][0]) + e * 0.32); c.globalAlpha = 1; }
  }

  const plusProche = (Y) => { const p = ((bas - Y) * 2) / e; let i = 0; VISEE.forEach((v, k) => { if (Math.abs(v - p) < Math.abs(VISEE[i] - p)) i = k; }); return i; };
  // un mi après un mi bémol, dans la même mesure et à la même place, se marque d'un bécarre
  const mettre = (n) => { const [p, a] = GAMME[n.i]; n.becarre = !a && GAMME[(notes.findLast((o) => Math.floor(o.a / 4) === Math.floor(n.a / 4) && GAMME[o.i][0] === p) ?? n).i][1] === 'b'; notes.push(n); if (notes.length > 240) notes.splice(0, 60); };
  function attaquer(i, lie) { const s = sons.souffler(GAMME[i][2] - 2, muet, lie); if (tenue) tenue.b = temps; tenue = { i, a: temps, b: null, s }; if (!s) { tenue = null; return; } mettre(tenue); libre = temps + 0.62; dernier = performance.now(); vise = i; }
  function finir() { if (!tenue) return; tenue.b = Math.max(temps, tenue.a + 0.4); tenue = null; sons.taire(); }
  function viser(i) { if (i === vise && (!tenue || tenue.i === i)) return; if (tenue || doigt !== null) { if (performance.now() - dernier < 62) return; attaquer(i, !!tenue); } vise = i; }

  const relever = (ev) => ev.clientY - toile.getBoundingClientRect().top; let Yv = 0;
  hote.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') { dessus = true; Yv = relever(ev); vise = plusProche(Yv); } });
  hote.addEventListener('pointerleave', () => { dessus = false; });
  hote.addEventListener('pointerdown', (ev) => { if (ev.button || doigt !== null) return; ev.preventDefault(); hote.classList.add('pointe'); hote.focus({ preventScroll: true }); clavier = false; doigt = ev.pointerId; hote.setPointerCapture(ev.pointerId); Yv = relever(ev); attaquer(plusProche(Yv), false); });
  hote.addEventListener('pointermove', (ev) => { if (doigt !== null && ev.pointerId !== doigt) return; clavier = false; Yv = relever(ev); viser(plusProche(Yv)); });
  const lacher = (ev) => { if (ev.pointerId !== doigt) return; doigt = null; finir(); }; hote.addEventListener('pointerup', lacher); hote.addEventListener('pointercancel', lacher); hote.addEventListener('lostpointercapture', lacher);
  hote.addEventListener('keydown', (ev) => { hote.classList.remove('pointe'); const d = { ArrowUp: 1, ArrowDown: -1 }[ev.key]; if (d) { ev.preventDefault(); clavier = true; const i = borne(vise + d, 0, GAMME.length - 1); if (tenue && i !== tenue.i) attaquer(i, true); vise = i; } else if (ev.key === ' ') { ev.preventDefault(); clavier = true; if (!ev.repeat) attaquer(vise, false); } });
  hote.addEventListener('keyup', (ev) => { if (ev.key === ' ') { ev.preventDefault(); finir(); } }); hote.addEventListener('blur', () => { if (doigt === null) finir(); clavier = false; });

  function lancer(oui) {
    if (oui) {
      const d = sons.jouer(); if (d === null) return; depart = d; base = temps <= -4 ? 0 : Math.ceil(temps / 4 - 0.02) * 4 + 4; saut = base - 4 - temps; accueil = false;
      grilles = [...grilles.filter(([m]) => m < base / 4 - 1), [base / 4 - 1, false], [base / 4, true]].slice(-8);
    }
    else sons.arreter(); avecGroupe = oui; groupe.setAttribute('aria-pressed', oui);
  }
  // le groupe compte quatre temps puis part au début de la grille : le papier rattrape l'écart en douceur
  groupe.addEventListener('click', async () => { if (avecGroupe) { lancer(false); return; } groupe.classList.add('attend'); await sons.preparer(); groupe.classList.remove('attend'); if (!mort) lancer(true); });
  // tout s'efface et on reprend à la première mesure ; si le groupe joue, il repart avec nous
  debut.addEventListener('click', () => { finir(); accueil = false; notes.length = 0; elan = saut = 0; temps = avecGroupe ? -4 : 0; libre = null; grilles = [[0, true]]; if (avecGroupe) lancer(true); });
  sourdine.addEventListener('click', () => { muet = !muet; sourdine.setAttribute('aria-pressed', muet); if (tenue) attaquer(tenue.i, true); });

  const tourner = (m) => {
    image = vu && !mort ? requestAnimationFrame(tourner) : 0; const dt = Math.min(0.05, (m - passe) / 1000); passe = m; t += dt; if (!pret) return;
    if (tenue && !tenue.s.vive) finir();                                                       // au bout du souffle
    if (avecGroupe) { saut *= Math.exp(-dt * 7); const q = base - 4 + (sons.heure() - sons.retard() - depart) / TEMPS - saut; temps = Math.max(temps, q); }
    else { const ouverture = accueil && temps < DEBUT; elan = mix(elan, tenue || doigt !== null || (libre !== null && temps < libre) ? 1 : ouverture && !reduit ? 1.35 : 0, 1 - Math.exp(-dt * (tenue ? 14 : 7))); if (elan > 0.002) temps += (elan * dt) / TEMPS; }
    while (accueil && ecrit < PHRASE.length && (temps >= PHRASE[ecrit][1])) { const [i, a, d] = PHRASE[ecrit++]; mettre({ i, a, b: a + d }); }
    present = mix(present, !accueil || temps >= DEBUT - 0.6 ? 1 : 0, 1 - Math.exp(-dt * 5)); if (!dessus && !clavier && doigt === null && !tenue && !avecGroupe) vise = [6, 7, 6, 5, 4, 5][Math.floor(t / 1.1) % 6];
    if (dessus && doigt !== null && tenue && plusProche(Yv) !== tenue.i) viser(plusProche(Yv));      // la dernière note visée finit toujours par sonner
    dessiner();
  };
  const oeil = new IntersectionObserver(([v]) => { vu = v.isIntersecting; if (vu) { if (!image) { passe = performance.now(); image = requestAnimationFrame(tourner); } } else if (avecGroupe) lancer(false); }, { root: racine, threshold: 0.25 }); oeil.observe(hote);
  const cache = () => { if (document.hidden) { finir(); if (avecGroupe) lancer(false); } }; document.addEventListener('visibilitychange', cache);
  const taille = new ResizeObserver(mesurer); taille.observe(hote);
  Promise.all([document.fonts.load('40px Partition', '\ue050\ue0a4\ue240\ue260'), document.fonts.load('30px "Partition Texte"', 'C7♯')]).finally(() => { pret = true; }); sons.preparer();
  return { etat: () => ({ temps, notes: notes.length, tenue: tenue?.i ?? null, vise, avecGroupe, sons: sons.etat() }), detruire() { mort = true; cancelAnimationFrame(image); oeil.disconnect(); taille.disconnect(); document.removeEventListener('visibilitychange', cache); sons.detruire(); } };
}
