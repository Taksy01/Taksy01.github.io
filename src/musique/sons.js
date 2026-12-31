// Les sons de la page Musique : de vraies prises de trompette, avec et sans sourdine, et une piste de piano, de contrebasse et de batterie qui boucle.
// Tout est chargé d'avance, mais rien ne sonne avant un geste du visiteur (les navigateurs l'exigent).
export const BPM = 112, TEMPS = 60 / BPM, TOURS = 128;       // TOURS : la longueur de la boucle, en temps (32 mesures)
const DOSSIER = './musique/', AMORCE = 0.5;                 // la piste commence une demi-seconde avant la boucle
const PRISES = { ouverte: [57, 60, 63, 65, 67, 70, 74, 77], sourdine: [58, 60, 63, 68, 70, 74, 77] };

export function creerSons() {
  let ctx = null, sortie, trompette, groupe, piste = null, coups = [], note = null, mort = false; const tampons = new Map(), decodeur = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
  const charger = (nom) => { if (!tampons.has(nom)) tampons.set(nom, fetch(`${DOSSIER}${nom}.mp3`).then((r) => { if (!r.ok) throw new Error(nom); return r.arrayBuffer(); }).then((a) => new Promise((ok, non) => decodeur.decodeAudioData(a, ok, non))).then((t) => { tampons.get(nom).pret = t; return t; }).catch(() => { tampons.delete(nom); return null; })); return tampons.get(nom); };
  const preparer = () => Promise.all([...PRISES.ouverte.map((m) => charger(`ouverte-${m}`)), ...PRISES.sourdine.map((m) => charger(`sourdine-${m}`)), charger('groupe'), charger('compte')]);
  // une petite salle : un écho court et sombre
  function salle() { const n = Math.round(ctx.sampleRate * 1.3), t = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = t.getChannelData(c); let b = 0; for (let i = 0; i < n; i++) { b += ((Math.random() * 2 - 1) - b) * 0.32; d[i] = b * Math.exp(-i / ctx.sampleRate / 0.24) * Math.min(1, i / 500); } } const r = ctx.createConvolver(); r.buffer = t; return r; }
  function reveiller() {
    if (mort) return false; if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); sortie = ctx.createDynamicsCompressor(); Object.entries({ threshold: -10, knee: 12, ratio: 4, attack: 0.004, release: 0.16 }).forEach(([k, v]) => { sortie[k].value = v; }); sortie.connect(ctx.destination);
      trompette = ctx.createGain(); trompette.gain.value = 0.95; trompette.connect(sortie); const s = salle(), g = ctx.createGain(); g.gain.value = 0.30; trompette.connect(s); s.connect(g); g.connect(sortie); groupe = ctx.createGain(); groupe.gain.value = 0; groupe.connect(sortie);
    }
    if (ctx.state !== 'running') ctx.resume(); return true;
  }
  // une note : la prise la plus proche, à peine accélérée ou ralentie. lie : on passe d'une note à l'autre sans reprendre son souffle
  function souffler(hauteur, sourdine, lie) {
    if (!reveiller()) return null; const nom = sourdine ? 'sourdine' : 'ouverte', m = PRISES[nom].reduce((a, b) => (Math.abs(b - hauteur) < Math.abs(a - hauteur) ? b : a)), t = tampons.get(`${nom}-${m}`)?.pret; if (!t) { preparer(); return null; }
    const ici = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = t; s.playbackRate.value = 2 ** ((hauteur - m) / 12); s.connect(g); g.connect(trompette);
    g.gain.setValueAtTime(0.0001, ici); g.gain.linearRampToValueAtTime(1, ici + (lie ? 0.035 : 0.006)); s.start(ici, lie ? 0.13 : 0); taire(lie ? 0.045 : 0.03); const n = { s, g, ici, vive: true }; s.onended = () => { n.vive = false; }; note = n; return n;
  }
  function taire(t = 0.09) { if (!note) return; const { s, g } = note, ici = Math.max(ctx.currentTime, t < 0.05 ? 0 : note.ici + 0.16);      // même un clic très bref donne une vraie note
    g.gain.cancelScheduledValues(ici); if (t < 0.05) g.gain.setValueAtTime(g.gain.value, ici); g.gain.setTargetAtTime(0, ici, t / 3); try { s.stop(ici + t * 2.2); } catch { /* déjà finie */ } note = null; }
  // quatre coups de baguette, puis le groupe part au début de la grille ; rend l'instant du premier coup
  function jouer() {
    if (!reveiller()) return null; const t = tampons.get('groupe')?.pret, c = tampons.get('compte')?.pret; if (!t) return null; arreter(0.02); const depart = ctx.currentTime + 0.12, un = depart + 4 * TEMPS;
    groupe.gain.cancelScheduledValues(depart); groupe.gain.setValueAtTime(0, depart - 0.03); groupe.gain.linearRampToValueAtTime(0.55, depart - 0.01);
    if (c) for (let k = 0; k < 4; k++) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = c; g.gain.value = k ? 0.8 : 1; s.connect(g); g.connect(groupe); s.start(depart + k * TEMPS); coups.push(s); }
    piste = ctx.createBufferSource(); piste.buffer = t; piste.loop = true; piste.loopStart = AMORCE; piste.loopEnd = AMORCE + TOURS * TEMPS; piste.connect(groupe); piste.start(un, AMORCE); return depart;
  }
  function arreter(t = 0.35) { if (!piste) return; const p = piste, ici = ctx.currentTime; piste = null; groupe.gain.cancelScheduledValues(ici); groupe.gain.setValueAtTime(groupe.gain.value, ici); groupe.gain.linearRampToValueAtTime(0, ici + t); p.stop(ici + t + 0.02); coups.splice(0).forEach((s) => s.stop(ici + t)); }
  return { preparer, souffler, taire, jouer, arreter, heure: () => ctx?.currentTime ?? 0, retard: () => ctx?.outputLatency || 0, pret: () => !!tampons.get('groupe')?.pret, etat: () => ({ ctx: ctx?.state, piste: !!piste, note: !!note }), detruire() { mort = true; if (ctx) { taire(0.05); arreter(0.15); const c = ctx; setTimeout(() => c.close(), 260); } } };
}
