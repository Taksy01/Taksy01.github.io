// Les sons de la page Musique : de vraies prises de trompette, avec et sans sourdine, et une piste de piano, de contrebasse et de batterie qui boucle.
// Tout est chargé d'avance, mais rien ne sonne avant un geste du visiteur (les navigateurs l'exigent).
export const BPM = 112, TEMPS = 60 / BPM, TOURS = 128;       // TOURS : la longueur de la boucle, en temps (32 mesures)
import { creerNote, creerSalle, laPlusProche, PRISES } from './voix.js';
const DOSSIER = './musique/', AMORCE = 0.5, SERIE = 'douce';                 // la piste commence une demi-seconde avant la boucle

export function creerSons() {
  let ctx = null, sortie, trompette, groupe, piste = null, coups = [], note = null, mort = false; const tampons = new Map(), decodeur = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
  const charger = (nom) => { if (!tampons.has(nom)) tampons.set(nom, fetch(`${DOSSIER}${nom}.mp3`).then((r) => { if (!r.ok) throw new Error(nom); return r.arrayBuffer(); }).then((a) => new Promise((ok, non) => decodeur.decodeAudioData(a, ok, non))).then((t) => { tampons.get(nom).pret = t; return t; }).catch(() => { tampons.delete(nom); return null; })); return tampons.get(nom); };
  const preparer = () => Promise.all([...PRISES[SERIE].map((m) => charger(`${SERIE}-${m}`)), ...PRISES.sourdine.map((m) => charger(`sourdine-${m}`)), charger('groupe'), charger('compte')]);
  function reveiller() {
    if (mort) return false; if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sortie = ctx.createDynamicsCompressor(); Object.entries({ threshold: -10, knee: 12, ratio: 4, attack: 0.004, release: 0.16 }).forEach(([k, v]) => { sortie[k].value = v; }); sortie.connect(ctx.destination);
      trompette = creerSalle(ctx, sortie); trompette.gain.value = 0.8; groupe = ctx.createGain(); groupe.gain.value = 0; groupe.connect(sortie);
    }
    if (ctx.state !== 'running') ctx.resume(); return true;
  }
  // lie : on passe d'une note à l'autre sans reprendre son souffle
  function souffler(hauteur, sourdine, lie) {
    if (!reveiller()) return null; const nom = sourdine ? 'sourdine' : SERIE, m = laPlusProche(nom, hauteur), t = tampons.get(`${nom}-${m}`)?.pret; if (!t) { preparer(); return null; }
    const ici = ctx.currentTime + 0.004, avant = note; if (avant) avant.finir(ici, lie ? 0.05 : 0.03); note = creerNote(ctx, trompette, t, m, hauteur, ici, lie && avant ? avant.hauteur : null, sourdine); return note;
  }
  // même un clic très bref donne une vraie note
  function taire() { if (!note) return; note.finir(Math.max(ctx.currentTime, note.quand + 0.17), 0.11); note = null; }
  // quatre coups de baguette, puis le groupe part au début de la grille ; rend l'instant du premier coup
  function jouer() {
    if (!reveiller()) return null; const t = tampons.get('groupe')?.pret, c = tampons.get('compte')?.pret; if (!t) return null; arreter(0.02); const depart = ctx.currentTime + 0.12, un = depart + 4 * TEMPS;
    groupe.gain.cancelScheduledValues(depart); groupe.gain.setValueAtTime(0, depart - 0.03); groupe.gain.linearRampToValueAtTime(0.55, depart - 0.01);
    if (c) for (let k = 0; k < 4; k++) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = c; g.gain.value = k ? 0.8 : 1; s.connect(g); g.connect(groupe); s.start(depart + k * TEMPS); coups.push(s); }
    piste = ctx.createBufferSource(); piste.buffer = t; piste.loop = true; piste.loopStart = AMORCE; piste.loopEnd = AMORCE + TOURS * TEMPS; piste.connect(groupe); piste.start(un, AMORCE); return depart;
  }
  function arreter(t = 0.35) { if (!piste) return; const p = piste, ici = ctx.currentTime; piste = null; groupe.gain.cancelScheduledValues(ici); groupe.gain.setValueAtTime(groupe.gain.value, ici); groupe.gain.linearRampToValueAtTime(0, ici + t); p.stop(ici + t + 0.02); coups.splice(0).forEach((s) => s.stop(ici + t)); }
  return { preparer, souffler, taire, jouer, arreter, heure: () => ctx?.currentTime ?? 0, retard: () => ctx?.outputLatency || 0, pret: () => !!tampons.get('groupe')?.pret, etat: () => ({ ctx: ctx?.state, piste: !!piste, note: !!note }), detruire() { mort = true; if (ctx) { taire(); arreter(0.15); const c = ctx; setTimeout(() => c.close(), 260); } } };
}
