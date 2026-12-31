// La voix de la trompette : une prise de son réelle, douce et sans vibrato, jouée comme le ferait un trompettiste.
// L'attaque monte vers la note, le son s'éclaircit avec le souffle, le vibrato n'arrive que si la note dure, et une liaison glisse d'une note à l'autre.
// « claire », « cuivree » et « ronde » sont des essais : leurs fichiers se refont avec outils/musique/trompette.py
export const PRISES = { douce: [53, 57, 60, 63, 67, 70, 74, 77, 81], claire: [57, 60, 63, 67, 70, 74, 77], cuivree: [57, 60, 63, 67, 70, 74, 77], ronde: [57, 58, 63, 65, 67, 74, 77], sourdine: [58, 60, 63, 68, 70, 74, 77] };
export const laPlusProche = (serie, h) => PRISES[serie].reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a));

// le timbre commun et la salle : un peu de corps, moins de mordant, l'écho d'un petit club
export function creerSalle(ctx, sortie) {
  const entree = ctx.createGain(), corps = ctx.createBiquadFilter(), mord = ctx.createBiquadFilter(), n = Math.round(ctx.sampleRate * 1.9), t = ctx.createBuffer(2, n, ctx.sampleRate);
  Object.assign(corps, { type: 'peaking' }); corps.frequency.value = 420; corps.Q.value = 0.7; corps.gain.value = 2.5; Object.assign(mord, { type: 'peaking' }); mord.frequency.value = 3100; mord.Q.value = 0.8; mord.gain.value = -2.5;
  for (let c = 0; c < 2; c++) { const d = t.getChannelData(c), avance = Math.round(ctx.sampleRate * 0.018); let b = 0; for (let i = avance; i < n; i++) { const s = (i - avance) / ctx.sampleRate; b += (Math.random() * 2 - 1 - b) * (0.12 + 0.30 * Math.exp(-s * 5)); d[i] = b * Math.exp(-s / 0.36); } }
  const salle = ctx.createConvolver(), g = ctx.createGain(); salle.buffer = t; g.gain.value = 0.42; entree.connect(corps); corps.connect(mord); mord.connect(sortie); mord.connect(salle); salle.connect(g); g.connect(sortie); return entree;
}

// quand : l'instant de l'attaque. depuis : la hauteur de la note d'avant si elles sont liées, sinon null
export function creerNote(ctx, entree, tampon, prise, hauteur, quand, depuis = null, sourdine = false) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), v = ctx.createOscillator(), vh = ctx.createGain(), vf = ctx.createGain(), r = 2 ** ((hauteur - prise) / 12), lie = depuis !== null, p = s.playbackRate, a = g.gain, o = f.frequency, haut = sourdine ? 1.9 : 1;
  s.buffer = tampon; f.type = 'lowpass'; f.Q.value = 0.4; s.connect(f); f.connect(g); g.connect(entree); v.connect(vh); v.connect(vf); vh.connect(p); vf.connect(a); v.frequency.value = 5.1 + Math.random() * 0.5;
  // la hauteur : par en dessous quand on attaque, en glissant depuis la note d'avant quand on lie
  p.setValueAtTime(lie ? r * 2 ** (Math.max(-2, Math.min(2, depuis - hauteur)) / 12) : r * 2 ** (-0.38 / 12), quand); p.exponentialRampToValueAtTime(r, quand + (lie ? 0.055 : 0.075));
  // le souffle : un petit appui, puis la note s'ouvre lentement
  a.setValueAtTime(lie ? 0.35 : 0.0001, quand); a.linearRampToValueAtTime(lie ? 0.9 : 1, quand + (lie ? 0.04 : 0.022)); a.linearRampToValueAtTime(0.80, quand + 0.2); a.linearRampToValueAtTime(0.98, quand + 1.3);
  o.setValueAtTime((lie ? 2200 : 900) * haut, quand); o.exponentialRampToValueAtTime((lie ? 3600 : 5200) * haut, quand + 0.05); o.exponentialRampToValueAtTime(3200 * haut, quand + 0.24); o.exponentialRampToValueAtTime(5000 * haut, quand + 1.8);
  // le vibrato arrive tard et grandit
  vh.gain.setValueAtTime(0, quand + 0.4); vh.gain.linearRampToValueAtTime(r * 0.0062, quand + 1.15); vf.gain.setValueAtTime(0, quand + 0.4); vf.gain.linearRampToValueAtTime(0.06, quand + 1.15);
  s.start(quand, lie ? 0.22 : 0); v.start(quand); const n = { s, quand, hauteur, vive: true }; s.onended = () => { n.vive = false; v.stop(); };
  // t : le temps que met la note à s'éteindre
  n.finir = (ici, t = 0.09) => { const q = Math.max(ici, quand + 0.02); for (const x of [a, p]) { if (x.cancelAndHoldAtTime) x.cancelAndHoldAtTime(q); else { const w = x === p ? r : 0.85; x.cancelScheduledValues(q); x.setValueAtTime(w, q); } } a.setTargetAtTime(0, q, t / 3); if (t > 0.06) p.setTargetAtTime(r * 2 ** (-0.35 / 12), q, t); vf.gain.cancelScheduledValues(q); vf.gain.setTargetAtTime(0, q, 0.02); try { s.stop(q + t * 2.4); v.stop(q + t * 2.4); } catch { /* déjà finie */ } };
  return n;
}
