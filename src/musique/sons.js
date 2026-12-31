// Les sons de la page Musique : une vraie trompette enregistrée note par note en studio, et une piste de piano, de contrebasse et de batterie qui boucle.
// Aucun effet sur la trompette : on entend l'enregistrement, tel quel. Rien ne sonne avant un geste du visiteur (les navigateurs l'exigent).
import { borne } from '../coeur/outils.js';

export const BPM = 112, TEMPS = 60 / BPM, TOURS = 128;       // TOURS : la longueur de la boucle, en temps (32 mesures)
const DOSSIER = './musique/', AMORCE = 0.5;                  // la piste commence une demi-seconde avant la boucle
const GRAVE = 55, AIGU = 79;                                 // une prise par demi-ton

export function creerSons() {
  let ctx = null, sortie, trompette, groupe, piste = null, coups = [], tenus = [], note = null, sonnantes = [], mort = false; const tampons = new Map(), decodeur = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
  const charger = (nom) => { if (!tampons.has(nom)) tampons.set(nom, fetch(`${DOSSIER}${nom}.mp3`).then((r) => { if (!r.ok) throw new Error(nom); return r.arrayBuffer(); }).then((a) => new Promise((ok, non) => decodeur.decodeAudioData(a, ok, non))).then((t) => { tampons.get(nom).pret = t; return t; }).catch(() => { tampons.delete(nom); return null; })); return tampons.get(nom); };
  const preparer = () => Promise.all([...Array.from({ length: AIGU - GRAVE + 1 }, (_, i) => charger(`trompette-${GRAVE + i}`)), charger('groupe'), charger('compte')]);
  function reveiller() {
    if (mort) return false; if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sortie = ctx.createGain(); sortie.connect(ctx.destination);
      trompette = ctx.createGain(); trompette.gain.value = 0.55; trompette.connect(sortie); groupe = ctx.createGain(); groupe.gain.value = 0; groupe.connect(sortie);
    }
    if (ctx.state !== 'running') ctx.resume(); return true;
  }
  // une trompette ne joue qu'une note à la fois : la précédente se tait toujours quand la suivante s'installe
  const COUPE = 0.022, descend = Float32Array.from({ length: 33 }, (_, i) => Math.cos((i / 32) * Math.PI / 2));
  function couper(quand, sauf) { for (const n of sonnantes.splice(0)) { if (!n.vive || n === sauf) continue; n.coupe.gain.setValueCurveAtTime(descend, quand, COUPE); try { n.s.stop(quand + COUPE + 0.005); } catch { /* déjà finie */ } } }
  // où en est la lecture d'une prise, en secondes
  const lue = (n, quand) => n.de + (quand - n.ici) + n.ecart;
  // où entrer dans la nouvelle prise pour que les deux ondes se superposent, et à quel point elles se ressemblent alors. v : la vitesse à laquelle elle est lue au départ
  function raccord(avant, t, quand, v) {
    const x = avant.t.getChannelData(0), y = t.getChannelData(0), r = t.sampleRate, L = Math.round(0.024 * r), i = Math.round(lue(avant, quand) * r), j = Math.round(0.3 * r), P = Math.round(r / 70); if (i + L >= x.length) return [0.3, 0];
    const pareil = (d, saut) => { let c = 0; for (let q = 0; q < L; q += saut) c += x[i + q] * y[j + d + Math.round(q * v)]; return c; };
    let mieux = -Infinity, k = 0, m = 0; for (let d = 0; d < P; d += 4) { const c = pareil(d, 6); if (c > mieux) { mieux = c; m = d; } }
    mieux = -Infinity; for (let d = Math.max(0, m - 5); d <= m + 5; d++) { const c = pareil(d, 3); if (c > mieux) { mieux = c; k = d; } }
    let a = 1e-9, b = 1e-9; for (let q = 0; q < L; q += 3) { a += x[i + q] ** 2; b += y[j + k + Math.round(q * v)] ** 2; } return [(j + k) / r, borne(mieux / Math.sqrt(a * b))];
  }
  // lie : on passe d'une note à l'autre dans le même souffle. Les deux prises glissent ensemble, toujours à la même hauteur, pendant que l'une remplace l'autre
  function souffler(hauteur, lie) {
    if (!reveiller()) return null; const t = tampons.get(`trompette-${hauteur}`)?.pret; if (!t) { preparer(); return null; }
    let ici = ctx.currentTime + (lie ? 0.016 : 0.006); const avant = lie && note?.vive && lue(note, ici) + 0.1 < note.t.duration ? note : null, s = ctx.createBufferSource(), g = ctx.createGain(), coupe = ctx.createGain(), n = { s, g, coupe, t, hauteur, ici, de: 0, ecart: 0, vive: true };
    s.buffer = t; s.connect(g); g.connect(coupe); coupe.connect(trompette); couper(ici, avant);
    if (avant) {
      // un petit intervalle glisse, un grand saute d'un coup, comme sous les doigts
      const ecart = Math.abs(avant.hauteur - hauteur), glisse = ecart < 5, v = glisse ? 2 ** ((avant.hauteur - hauteur) / 12) : 1, T = ecart < 3 ? 0.05 : glisse ? 0.04 : 0.024, [de, proche] = raccord(avant, t, ici, v); n.de = de;
      // si le calcul a pris du retard, on part un peu plus loin dans les deux prises : elles restent superposées
      const retard = ctx.currentTime + 0.008 - ici; if (retard > 0) { ici += retard; n.de += retard * v; } n.ici = ici; const fin = ici + T;
      if (glisse) { n.ecart = (T * (v - 1)) / Math.log(v) - T; s.playbackRate.setValueAtTime(v, ici); s.playbackRate.exponentialRampToValueAtTime(1, fin); avant.s.playbackRate.setValueAtTime(1, ici); avant.s.playbackRate.exponentialRampToValueAtTime(1 / v, fin); }
      // l'échange se fait au milieu du glissé. Le volume reste égal : il se corrige selon la ressemblance des deux ondes
      const N = 65, large = glisse ? 0.4 : 1, entre = new Float32Array(N), sort = new Float32Array(N); for (let i = 0; i < N; i++) { const p = borne((i / (N - 1) - 0.5) / large + 0.5), q = 1 - p, k = 1 / Math.sqrt(p * p + q * q + 2 * p * q * (glisse ? proche : 0)); entre[i] = p * k; sort[i] = q * k; }
      g.gain.setValueCurveAtTime(entre, ici, T); avant.coupe.gain.setValueCurveAtTime(sort, ici, T); avant.s.stop(fin + 0.005);
    }
    s.start(ici, n.de); s.onended = () => { n.vive = false; }; sonnantes.push(n); note = n; return n;
  }
  // même un clic très bref donne une vraie note
  function taire() { if (!note) return; const { s, g, ici } = note, q = Math.max(ctx.currentTime, ici + 0.18); g.gain.setValueAtTime(1, q); g.gain.linearRampToValueAtTime(0, q + 0.12); try { s.stop(q + 0.13); } catch { /* déjà finie */ } note = null; }
  // pos : où l'on en est dans la grille, en temps. De -4 à 0, quatre coups de baguette. Rend l'instant où l'on se trouve à pos
  function jouer(pos) {
    if (!reveiller()) return null; const t = tampons.get('groupe')?.pret, c = tampons.get('compte')?.pret; if (!t) return null; arreter(0.02); const depart = ctx.currentTime + 0.1, ici = Math.max(0, pos);
    groupe.gain.cancelScheduledValues(ctx.currentTime); groupe.gain.setValueAtTime(0, depart - 0.03); groupe.gain.linearRampToValueAtTime(0.62, depart - 0.005);
    if (c) for (let k = 0; k < 4; k++) { if (k - 4 < pos - 0.02) continue; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = c; g.gain.value = k ? 0.8 : 1; s.connect(g); g.connect(groupe); s.start(depart + (k - 4 - pos) * TEMPS); coups.push(s); }
    piste = ctx.createBufferSource(); piste.buffer = t; piste.loop = true; piste.loopStart = AMORCE; piste.loopEnd = AMORCE + TOURS * TEMPS; piste.connect(groupe); piste.start(depart + (ici - pos) * TEMPS, AMORCE + (ici % TOURS) * TEMPS); return depart;
  }
  function arreter(t = 0.06) { if (!piste) return; const p = piste, ici = ctx.currentTime; piste = null; groupe.gain.cancelScheduledValues(ici); groupe.gain.setValueAtTime(groupe.gain.value, ici); groupe.gain.linearRampToValueAtTime(0, ici + t); p.stop(ici + t + 0.02); coups.splice(0).forEach((s) => s.stop(ici + t)); }
  // un accord au piano, dans tant de secondes ; celui d'avant s'éteint quand il arrive. Sans degré : tout s'éteint
  const preparerDegres = (l) => { reveiller(); return Promise.all(l.map((d) => charger(`degre-${d}`))); };
  function accord(d, dans = 0) {
    if (!ctx || mort) return; const quand = ctx.currentTime + 0.012 + dans; if (!d) { for (const { s, g } of tenus.splice(0)) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); s.stop(ctx.currentTime + 0.25); } return; }
    const t = tampons.get(`degre-${d}`)?.pret; if (!t) return; const avant = tenus.at(-1); if (avant) { avant.g.gain.setTargetAtTime(0, quand, 0.05); avant.s.stop(quand + 0.4); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = t; g.gain.value = 1.6; s.connect(g); g.connect(sortie); s.start(quand); const n = { s, g }; tenus.push(n); s.onended = () => { tenus = tenus.filter((x) => x !== n); };
  }
  return { preparer, preparerDegres, accord, souffler, taire, jouer, arreter, heure: () => ctx?.currentTime ?? 0, retard: () => ctx?.outputLatency || 0, pret: () => !!tampons.get('groupe')?.pret, etat: () => ({ ctx: ctx?.state, piste: !!piste, note: !!note }), detruire() { mort = true; if (ctx) { taire(); arreter(0.15); const c = ctx; setTimeout(() => c.close(), 260); } } };
}
