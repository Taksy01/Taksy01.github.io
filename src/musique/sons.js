// Les sons de la page Musique : une vraie trompette enregistrée note par note en studio, et une piste de piano, de contrebasse et de batterie qui boucle.
// Aucun effet sur la trompette : on entend l'enregistrement, tel quel. Rien ne sonne avant un geste du visiteur (les navigateurs l'exigent).
export const BPM = 112, TEMPS = 60 / BPM, TOURS = 128;       // TOURS : la longueur de la boucle, en temps (32 mesures)
const DOSSIER = './musique/', AMORCE = 0.5;                  // la piste commence une demi-seconde avant la boucle
const GRAVE = 55, AIGU = 79;                                 // une prise par demi-ton

export function creerSons() {
  let ctx = null, sortie, trompette, groupe, piste = null, coups = [], note = null, mort = false; const tampons = new Map(), decodeur = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
  const charger = (nom) => { if (!tampons.has(nom)) tampons.set(nom, fetch(`${DOSSIER}${nom}.mp3`).then((r) => { if (!r.ok) throw new Error(nom); return r.arrayBuffer(); }).then((a) => new Promise((ok, non) => decodeur.decodeAudioData(a, ok, non))).then((t) => { tampons.get(nom).pret = t; return t; }).catch(() => { tampons.delete(nom); return null; })); return tampons.get(nom); };
  const preparer = () => Promise.all([...Array.from({ length: AIGU - GRAVE + 1 }, (_, i) => charger(`trompette-${GRAVE + i}`)), charger('groupe'), charger('compte')]);
  function reveiller() {
    if (mort) return false; if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sortie = ctx.createGain(); sortie.connect(ctx.destination);
      trompette = ctx.createGain(); trompette.gain.value = 0.55; trompette.connect(sortie); groupe = ctx.createGain(); groupe.gain.value = 0; groupe.connect(sortie);
    }
    if (ctx.state !== 'running') ctx.resume(); return true;
  }
  // lie : on glisse depuis la note d'avant. Les deux se fondent, sans nouveau coup de langue
  function souffler(hauteur, lie) {
    if (!reveiller()) return null; const t = tampons.get(`trompette-${hauteur}`)?.pret; if (!t) { preparer(); return null; }
    const ici = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(); eteindre(ici, lie ? 0.07 : 0.05); s.buffer = t; s.connect(g); g.connect(trompette); if (lie) { g.gain.setValueAtTime(0, ici); g.gain.linearRampToValueAtTime(1, ici + 0.06); } s.start(ici, lie ? 0.16 : 0); const n = { s, g, ici, vive: true }; s.onended = () => { n.vive = false; }; note = n; return n;
  }
  function eteindre(quand, t) { if (!note) return; const { s, g } = note; if (quand - note.ici > 0.06) g.gain.setValueAtTime(1, quand); g.gain.linearRampToValueAtTime(0, quand + t); try { s.stop(quand + t + 0.01); } catch { /* déjà finie */ } note = null; }
  // même un clic très bref donne une vraie note
  const taire = () => { if (note) eteindre(Math.max(ctx.currentTime, note.ici + 0.2), 0.14); };
  // pos : où l'on en est dans la grille, en temps. De -4 à 0, quatre coups de baguette. Rend l'instant où l'on se trouve à pos
  function jouer(pos) {
    if (!reveiller()) return null; const t = tampons.get('groupe')?.pret, c = tampons.get('compte')?.pret; if (!t) return null; arreter(0.02); const depart = ctx.currentTime + 0.1, ici = Math.max(0, pos);
    groupe.gain.cancelScheduledValues(ctx.currentTime); groupe.gain.setValueAtTime(0, depart - 0.03); groupe.gain.linearRampToValueAtTime(0.62, depart - 0.005);
    if (c) for (let k = 0; k < 4; k++) { if (k - 4 < pos - 0.02) continue; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = c; g.gain.value = k ? 0.8 : 1; s.connect(g); g.connect(groupe); s.start(depart + (k - 4 - pos) * TEMPS); coups.push(s); }
    piste = ctx.createBufferSource(); piste.buffer = t; piste.loop = true; piste.loopStart = AMORCE; piste.loopEnd = AMORCE + TOURS * TEMPS; piste.connect(groupe); piste.start(depart + (ici - pos) * TEMPS, AMORCE + (ici % TOURS) * TEMPS); return depart;
  }
  function arreter(t = 0.06) { if (!piste) return; const p = piste, ici = ctx.currentTime; piste = null; groupe.gain.cancelScheduledValues(ici); groupe.gain.setValueAtTime(groupe.gain.value, ici); groupe.gain.linearRampToValueAtTime(0, ici + t); p.stop(ici + t + 0.02); coups.splice(0).forEach((s) => s.stop(ici + t)); }
  return { preparer, souffler, taire, jouer, arreter, heure: () => ctx?.currentTime ?? 0, retard: () => ctx?.outputLatency || 0, pret: () => !!tampons.get('groupe')?.pret, etat: () => ({ ctx: ctx?.state, piste: !!piste, note: !!note }), detruire() { mort = true; if (ctx) { taire(); arreter(0.15); const c = ctx; setTimeout(() => c.close(), 260); } } };
}
