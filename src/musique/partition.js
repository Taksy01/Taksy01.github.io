// Une partition de jazz où le visiteur improvise. Les accords sont écrits d'avance, la mélodie s'écrit au moment où elle est jouée.
// La hauteur de la souris choisit la note, le clic la fait sonner. Le papier avance avec le groupe, ou tant qu'on joue.
// Tout est écrit pour une trompette en si bémol : elle sonne un ton plus bas que ce qu'elle lit.
import { borne, melanger as mix } from '../coeur/outils.js';
import { creerSons, TEMPS } from './sons.js';

// les pistons enfoncés pour chaque note écrite, du la grave au la aigu
const PISTONS = { 57: '110', 58: '100', 59: '010', 60: '000', 61: '111', 62: '101', 63: '011', 64: '110', 65: '100', 66: '010', 67: '000', 68: '011', 69: '110', 70: '100', 71: '010', 72: '000', 73: '110', 74: '100', 75: '010', 76: '000', 77: '100', 78: '010', 79: '000', 80: '011', 81: '110' };
const LETTRES = 'CDEFGAB', DEMI = [0, 2, 4, 5, 7, 9, 11], NOMS = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
// une gamme, étalée sur deux octaves. p : la place sur la portée (0 = ligne du bas), a : l'altération, h : la hauteur, v : où viser
function etaler(nom, notes) {
  const l = []; for (let o = 3; o < 6; o++) for (const t of notes.split(' ')) { const i = LETTRES.indexOf(t[0]), a = t[1] ?? '', h = 12 * (o + 1) + DEMI[i] + (a === 'b' ? -1 : a ? 1 : 0); if (PISTONS[h]) l.push({ p: (o - 4) * 7 + i - 2, a, h, pistons: PISTONS[h], nom: NOMS[i] + (a === 'b' ? ' bémol' : a ? ' dièse' : '') }); }
  l.sort((x, y) => x.h - y.h).forEach((n, i) => { n.v = n.p + (l[i + 1]?.p === n.p ? -0.28 : l[i - 1]?.p === n.p ? 0.42 : 0); }); return { nom, notes: l };
}
// majeur quand la grille va vers do, mineur sur l'accord qui ramène à la, blues quand elle s'y pose, ré mineur sur le la 7 qui relance vers ré
const MAJ = etaler('do majeur', 'C D E F G A B'), MIN = etaler('la mineur', 'A B C D E F G#'), BLUES = etaler('blues de la', 'A C D Eb E G'), SOL = etaler('blues de sol', 'G Bb C Db D F'), RE = etaler('ré mineur', 'D E F G A Bb C#');
const A = [['Dm7', MAJ], ['G7', MAJ], ['Cmaj7', MAJ], ['Fmaj7', MAJ]], B = [['Bm7♭5', MIN], ['E7', MIN], ['Am7', BLUES], ['Am7', BLUES]], RELANCE = [...B.slice(0, 3), ['A7', RE]];
const GRILLE = [...A, ...RELANCE, ...A, ...B, ...RELANCE, ...A, ['Bm7♭5', MIN], ['E7', MIN], ['Am7 A♭7', BLUES], ['Gm7 G♭7', SOL], ['Fmaj7', MAJ], ['E7', MIN], ['Am7', BLUES], ['A7', RE]];
const ROUGE = '#ff6a4e', BLANC = '#f4f6f8', SIGNES = { b: '\ue260', n: '\ue261', '#': '\ue262' };

export function monterPartition(hote, { groupe, debut, racine, repere }) {
  const toile = document.createElement('canvas'), c = toile.getContext('2d'), sons = creerSons(); hote.append(toile);
  const notes = []; let W = 0, H = 0, e = 14, bas = 0, plume = 0, pas = 90, gauche = 0, temps = 0, elan = 0, tenue = null, gamme = MAJ, vise = MAJ.notes.find((n) => n.h === 69), attend = false, present = 0, dessus = false, doigt = null, clavier = false, avecGroupe = false, depart = 0, base = 0, pos = -4, parti = false, vu = false, image = 0, passe = 0, dernier = 0, saut = 0, libre = null, grilles = [[0, true]], mort = false, pret = false;
  const y = (p) => bas - (p * e) / 2, x = (q) => plume + (q - temps) * pas;

  // la grille repart du début à chaque départ du groupe : [mesure de départ, accords écrits ou mesure de décompte]
  const accords = (m) => { const g = grilles.findLast(([d]) => d <= m); return g?.[1] ? GRILLE[(m - g[0]) % GRILLE.length] : null; };
  function mesurer() {
    const z = Math.min(devicePixelRatio || 1, 2); W = hote.clientWidth; H = hote.clientHeight; toile.width = Math.round(W * z); toile.height = Math.round(H * z); c.setTransform(z, 0, 0, z, 0, 0);
    e = borne(Math.min(H / 16.6, W / (W < 760 ? 24 : 30)), 13, 30); bas = Math.round(H * 0.5 + e * 1.9); gauche = repere.getBoundingClientRect().left - hote.getBoundingClientRect().left; plume = Math.round(W * (W < 760 ? 0.5 : 0.46)); pas = e * (W < 760 ? 4 : 5);
  }
  const signe = (s, X, Y, k = 1) => { c.font = `${e * 4 * k}px Partition`; c.fillText(s, X, Y); };
  // une tête de note, avec son altération, sa hampe et ses lignes supplémentaires
  function tete(n, X, coul, k = 1, hampe = true, croche = false, becarre = false) {
    const { p } = n, a = n.a || (becarre ? 'n' : ''), Y = y(p), l = e * 1.18 * k; c.fillStyle = c.strokeStyle = coul;
    c.lineWidth = Math.max(1, e * 0.13); for (let q = p < 0 ? -2 : 10; p < 0 ? q >= p : q <= p; q += p < 0 ? -2 : 2) { c.beginPath(); c.moveTo(X - l * 0.95, y(q)); c.lineTo(X + l * 0.95, y(q)); c.stroke(); }
    c.textAlign = 'left'; signe('\ue0a4', X - l / 2, Y, k); if (a) signe(SIGNES[a], X - l / 2 - e * (a === '#' ? 1.28 : a === 'n' ? 1 : 1.12) * k, Y, k * 0.96);
    if (hampe) { const haut = p < 4, d = haut ? 1 : -1; c.lineWidth = Math.max(1, e * 0.12); c.beginPath(); c.moveTo(X + d * (l / 2 - c.lineWidth / 2), Y - d * e * 0.16); c.lineTo(X + d * (l / 2 - c.lineWidth / 2), Y - d * e * 3.3); c.stroke(); if (croche) signe(haut ? '\ue240' : '\ue241', X + d * (l / 2) - (haut ? c.lineWidth : 0), Y - d * e * 3.3); }
  }
  function pistons(n, X, Y, r, coul, plein) { [...n.pistons].forEach((v, k) => { c.beginPath(); c.arc(X, Y + (k - 1) * r * 2.75, r, 0, 7); if (v === '1') { c.fillStyle = plein; c.fill(); } else { c.lineWidth = Math.max(1, r * 0.26); c.strokeStyle = coul; c.stroke(); } }); }

  function dessiner() {
    c.clearRect(0, 0, W, H); const cle = gauche + e * 3.1, fin = W; c.textBaseline = 'alphabetic';
    // la portée, puis les mesures et leurs accords
    c.strokeStyle = 'rgba(244,246,248,.40)'; c.lineWidth = 1; for (let k = 0; k < 5; k++) { const Y = Math.round(y(k * 2)) + 0.5; c.beginPath(); c.moveTo(0, Y); c.lineTo(fin, Y); c.stroke(); }
    const m0 = Math.max(-1, Math.floor((temps - plume / pas) / 4) - 1), m1 = Math.ceil((temps + (W - plume) / pas) / 4); c.textAlign = 'left';
    for (let m = m0; m <= m1; m++) {
      const X = x(m * 4), la = temps >= m * 4 && temps < m * 4 + 4; c.lineWidth = 1.4; c.strokeStyle = `rgba(244,246,248,${0.5 * borne((X - cle) / e)})`; { c.beginPath(); c.moveTo(X - e * 1.5, y(0)); c.lineTo(X - e * 1.5, y(8)); c.stroke(); }
      c.font = `${e * 2.15}px "Partition Texte"`; const pose = (s, U) => { const v = borne((U - gauche + e) / (e * 2)); if (v <= 0) return; c.globalAlpha = v * (la ? 1 : 0.5); c.fillStyle = la ? BLANC : '#a9b5c4'; c.fillText(s, U, y(8) - e * 4.1); c.globalAlpha = 1; };
      const ici = accords(m); if (!ici) continue; ici[0].split(' ').forEach((s, k) => pose(s, X - e * 0.9 + k * pas * 2));
      // le nom de la gamme, là où elle change
      if (accords(m - 1)?.[1] !== ici[1]) { const U = X - e * 0.8, v = borne((U - gauche + e) / (e * 2)); if (v > 0) { c.globalAlpha = v * (la ? 0.85 : 0.45); c.fillStyle = BLANC; c.font = `500 ${borne(e * 0.8, 13, 17)}px "Geist Variable", sans-serif`; c.fillText(ici[1].nom, U, y(8) - e * 2.75); c.globalAlpha = 1; } }
    }
    // la mélodie déjà écrite
    for (const n of notes) {
      const X = x(n.a), b = Math.min(n.b ?? temps, Math.max(temps, n.a + 0.4)), B = x(b); if (B < cle - e * 2) continue; const vive = n === tenue, brève = b - n.a < 0.2 && !vive, v = borne((X - cle - e * 0.6) / (e * 1.6)); const Y = y(n.n.p);
      if (b - n.a > 0.7 || vive) { const A = Math.max(X + e * 0.75, cle + e * 0.6); if (B > A) { c.globalAlpha = vive ? 0.95 : 0.6 * borne((B - cle) / (e * 2)); c.strokeStyle = ROUGE; c.lineCap = 'round'; c.lineWidth = e * 0.24; c.beginPath(); c.moveTo(A, Y); c.lineTo(B, Y); c.stroke(); } }
      if (v <= 0) { c.globalAlpha = 1; continue; } c.globalAlpha = v; tete(n.n, X, vive ? ROUGE : BLANC, brève ? 0.62 : 1, !brève, !vive && n.b - n.a < 0.7, n.becarre); if (!brève) pistons(n.n, X, y(-2) + e * 3.7, e * 0.27, 'rgba(244,246,248,.55)', ROUGE); c.globalAlpha = 1;
    }
    // la clé, toujours en place
    c.fillStyle = BLANC; c.textAlign = 'left'; signe('\ue050', gauche - e * 0.1, y(2));
    // le décompte avant de partir : 1, 2, 3, 4
    const d = avecGroupe ? temps - base : 0; if (d < 0 && d >= -4.05) { const k = borne(Math.floor(d + 4.001), 0, 3), f = borne(d + 4 - k); c.globalAlpha = 1 - 0.55 * f; c.fillStyle = ROUGE; c.textAlign = 'center'; c.font = `${e * (3.5 - 0.5 * Math.min(1, f * 4))}px "Partition Texte"`; c.fillText(String(k + 1), plume, y(8) - e * 2.6); c.textAlign = 'left'; c.globalAlpha = 1; }
    // là où la prochaine note s'écrira
    c.strokeStyle = 'rgba(255,106,78,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(plume, y(10) - e * 0.9); c.lineTo(plume, y(-4) + e * 0.9); c.stroke();
    if (!tenue && present > 0.01) {
      const i = vise, X = plume; c.globalAlpha = present * (dessus || clavier ? 0.95 : 0.6); tete(i, X, ROUGE, 1, false); c.globalAlpha = present;
      pistons(i, X, y(-2) + e * 3.7, e * 0.27, 'rgba(244,246,248,.7)', ROUGE); c.globalAlpha = 1;
    }
    if (present > 0.01) { c.globalAlpha = present; c.fillStyle = BLANC; c.textAlign = 'left'; c.font = `550 ${borne(e * 0.95, 14, 20)}px "Geist Variable", sans-serif`; const n = tenue?.n ?? vise; c.fillText(n.nom, plume + e * 1.7, y(n.p) + e * 0.32); c.globalAlpha = 1; }
  }

  const voisine = (p) => gamme.notes.reduce((x, n) => (Math.abs(n.v - p) < Math.abs(x.v - p) ? n : x)), plusProche = (Y) => voisine(((bas - Y) * 2) / e);
  // une note sans altération, juste après la même altérée dans la mesure, se marque d'un bécarre
  const mettre = (t) => { t.becarre = !t.n.a && !!notes.findLast((o) => Math.floor(o.a / 4) === Math.floor(t.a / 4) && o.n.p === t.n.p)?.n.a; notes.push(t); if (notes.length > 240) notes.splice(0, 60); };
  function attaquer(n) { if (!tenue && !avecGroupe) surDepart(); const s = sons.souffler(n.h - 2, !!tenue); if (tenue) tenue.b = temps; attend = false; tenue = { n, a: temps, b: null, s }; if (!s) { tenue = null; return; } mettre(tenue); libre = temps + 0.62; dernier = performance.now(); vise = n; }
  function finir() { if (!tenue) return; tenue.b = Math.max(temps, tenue.a + 0.4); tenue = null; sons.taire(); }
  // à la limite entre deux notes, on reste sur celle qu'on joue tant que la souris n'est pas franchement passée à l'autre
  const retenue = (Y) => { const n = plusProche(Y), de = tenue?.n; if (!de || n === de || !gamme.notes.includes(de)) return n; const p = ((bas - Y) * 2) / e, l = gamme.notes, voisin = Math.abs(l.indexOf(n) - l.indexOf(de)) === 1; return voisin && Math.abs(p - de.v) < Math.abs(n.v - de.v) * 0.72 ? de : n; };
  // en glissant, on ne change pas de note plus vite qu'un trompettiste
  function viser(n) { if (n === vise && (!tenue || tenue.n === n)) { attend = false; return; } if (tenue || doigt !== null) { if (performance.now() - dernier < 125) { attend = true; return; } attaquer(n); } vise = n; }
  // la gamme suit la grille ; une note déjà tenue reste où elle est
  function accorder() { const m = Math.floor((temps + 0.12) / 4), g = (accords(m) ?? accords(m + 1) ?? GRILLE[0])[1]; if (g === gamme) return; gamme = g; if (!tenue) vise = dessus ? plusProche(Yv) : voisine(vise.v); }

  const relever = (ev) => ev.clientY - toile.getBoundingClientRect().top; let Yv = 0;
  hote.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') { dessus = true; Yv = relever(ev); vise = plusProche(Yv); } });
  hote.addEventListener('pointerleave', () => { dessus = false; });
  hote.addEventListener('pointerdown', (ev) => { if (ev.button || doigt !== null) return; ev.preventDefault(); hote.classList.add('pointe'); hote.focus({ preventScroll: true }); clavier = false; doigt = ev.pointerId; hote.setPointerCapture(ev.pointerId); Yv = relever(ev); accorder(); attaquer(plusProche(Yv)); });
  hote.addEventListener('pointermove', (ev) => { if (doigt !== null && ev.pointerId !== doigt) return; clavier = false; Yv = relever(ev); viser(retenue(Yv)); });
  const lacher = (ev) => { if (ev.pointerId !== doigt) return; doigt = null; finir(); }; hote.addEventListener('pointerup', lacher); hote.addEventListener('pointercancel', lacher); hote.addEventListener('lostpointercapture', lacher);
  hote.addEventListener('keydown', (ev) => { hote.classList.remove('pointe'); const d = { ArrowUp: 1, ArrowDown: -1 }[ev.key]; if (d) { ev.preventDefault(); clavier = true; const l = gamme.notes, i = l.reduce((x, n, k) => (Math.abs(n.h - vise.h) < Math.abs(l[x].h - vise.h) ? k : x), 0), n = l[borne(i + d, 0, l.length - 1)]; if (tenue && n !== tenue.n) attaquer(n); vise = n; } else if (ev.key === ' ') { ev.preventDefault(); clavier = true; if (!ev.repeat) attaquer(vise); } });
  hote.addEventListener('keyup', (ev) => { if (ev.key === ' ') { ev.preventDefault(); finir(); } }); hote.addEventListener('blur', () => { if (doigt === null) finir(); clavier = false; });

  // au premier départ, le groupe compte quatre temps puis part au début de la grille. Ensuite, le bouton met en pause et reprend au même endroit
  let surDepart = () => {};
  function lancer(oui) {
    if (oui) {
      surDepart();
      if (!parti) { base = notes.length && temps > 0 ? Math.ceil(temps / 4 - 0.02) * 4 + 4 : 0; if (!base) temps = -4; grilles = [...grilles.filter(([m]) => m < base / 4 - 1), [base / 4 - 1, false], [base / 4, true]]; }
      pos = parti ? temps - base : -4; const d = sons.jouer(pos); if (d === null) return; depart = d; saut = base + pos - temps; parti = true;
    } else { sons.arreter(); libre = null; elan = 0; }
    avecGroupe = oui; groupe.setAttribute('aria-pressed', oui);
  }
  groupe.addEventListener('click', async () => { if (avecGroupe) { lancer(false); return; } groupe.classList.add('attend'); await sons.preparer(); groupe.classList.remove('attend'); if (!mort) lancer(true); });
  // tout s'efface et on reprend à la première mesure ; si le groupe joue, il repart avec nous
  debut.addEventListener('click', () => { finir(); notes.length = 0; elan = saut = 0; temps = avecGroupe ? -4 : 0; libre = null; parti = false; grilles = [[0, true]]; if (avecGroupe) lancer(true); });

  const tourner = (m) => {
    image = vu && !mort ? requestAnimationFrame(tourner) : 0; const dt = Math.min(0.05, (m - passe) / 1000); passe = m; if (!pret) return;
    if (tenue && !tenue.s.vive) finir();                                                       // au bout du souffle
    if (avecGroupe) { saut *= Math.exp(-dt * 7); const q = base + pos + (sons.heure() - sons.retard() - depart) / TEMPS - saut; temps = Math.max(temps, q); }
    else { elan = mix(elan, tenue || doigt !== null || (libre !== null && temps < libre) ? 1 : 0, 1 - Math.exp(-dt * (tenue ? 14 : 7))); if (elan > 0.002) temps += (elan * dt) / TEMPS; }
    present = mix(present, 1, 1 - Math.exp(-dt * 5));
    accorder(); if (attend && doigt !== null) viser(retenue(Yv));                              // la dernière note visée finit toujours par sonner
    dessiner();
  };
  const oeil = new IntersectionObserver(([v]) => { vu = v.isIntersecting; if (vu) { if (!image) { passe = performance.now(); image = requestAnimationFrame(tourner); } } else if (avecGroupe) lancer(false); }, { root: racine, threshold: 0.25 }); oeil.observe(hote);
  const cache = () => { if (document.hidden) { finir(); if (avecGroupe) lancer(false); } }; document.addEventListener('visibilitychange', cache);
  const taille = new ResizeObserver(mesurer); taille.observe(hote);
  Promise.all([document.fonts.load('40px Partition', '\ue050\ue0a4\ue240\ue260'), document.fonts.load('30px "Partition Texte"', 'C7♯')]).finally(() => { pret = true; }); sons.preparer();
  const pause = () => { finir(); if (avecGroupe) lancer(false); };
  return { accord: sons.accord, preparer: sons.preparerDegres, pause, surDepart: (f) => { surDepart = f; }, etat: () => ({ temps, notes: notes.length, tenue: tenue?.n.nom ?? null, h: tenue?.n.h, vise: vise.nom, gamme: gamme.nom, avecGroupe, sons: sons.etat() }), detruire() { mort = true; cancelAnimationFrame(image); oeil.disconnect(); taille.disconnect(); document.removeEventListener('visibilitychange', cache); sons.detruire(); } };
}
