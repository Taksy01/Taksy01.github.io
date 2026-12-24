// Le nom du hero : placé, écrit en grand dans un canvas, puis confié au worker qui en fait un champ de distance.
export function creerNom({ lignes, recu }) {
  const travailleur = new Worker(new URL('./sdf.worker.js', import.meta.url), { type: 'module' });
  const toile = document.createElement('canvas'), c = toile.getContext('2d', { willReadFrequently: true });
  let numero = 0, attente = null;
  // seule la dernière demande compte : on peut redimensionner la fenêtre plusieurs fois de suite
  travailleur.onmessage = ({ data }) => { if (data.id === numero && attente) { recu(attente, data); attente = null; } };

  const police = (taille) => {
    c.font = `900 ${taille}px "Archivo Variable", "Archivo", sans-serif`;
    if ('fontStretch' in c) c.fontStretch = 'expanded';
    if ('letterSpacing' in c) c.letterSpacing = `${(taille * -0.035).toFixed(2)}px`;
  };
  const mesure = (texte) => { const m = c.measureText(texte); return { g: m.actualBoundingBoxLeft, d: m.actualBoundingBoxRight, haut: m.actualBoundingBoxAscent, bas: m.actualBoundingBoxDescent }; };

  // L, H : la taille du canvas du hero ; densite : ses pixels par pixel CSS. Dans le monde du hero, y va vers le haut.
  return function ecrire(L, H, densite) {
    police(100);
    const essai = mesure(lignes[0]), corps = ((L - Math.max(32, (L / densite) * 0.035) * 2 * densite) * 100) / (essai.g + essai.d);
    police(corps);
    const a = mesure(lignes[0]), b = mesure(lignes[1]), interligne = corps * 0.84;
    const ya = (H - (a.haut + interligne + b.bas)) / 2 + a.haut, yb = ya + interligne;
    const xa = (L - (a.g + a.d)) / 2 + a.g, xb = (L - (b.g + b.d)) / 2 + b.g, jeu = corps * 0.06;
    const boite = (x, y, m) => [x - m.g - jeu, H - (y + m.bas + jeu), x + m.d + jeu, H - (y - m.haut - jeu)];
    const L1 = boite(xa, ya, a), L2 = boite(xb, yb, b), sousA = H - (ya + a.bas), surB = H - (yb - b.haut);
    // la zone couverte par le champ, avec de la marge autour des lettres
    const marge = corps * 0.35, x0 = Math.min(L1[0], L2[0]) - marge, x1 = Math.max(L1[2], L2[2]) + marge, y0 = Math.min(L1[1], L2[1]) - marge, y1 = Math.max(L1[3], L2[3]) + marge;
    const finesse = Math.min(4, 3072 / (x1 - x0)), w = Math.ceil((x1 - x0) * finesse), h = Math.ceil((y1 - y0) * finesse), haut = H - y1;
    toile.width = w; toile.height = h; police(corps * finesse); c.textBaseline = 'alphabetic'; c.clearRect(0, 0, w, h);
    // une ligne dans le rouge, l'autre dans le vert
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#f00'; c.fillText(lignes[0], (xa - x0) * finesse, (ya - haut) * finesse);
    c.fillStyle = '#0f0'; c.fillText(lignes[1], (xb - x0) * finesse, (yb - haut) * finesse);
    c.globalCompositeOperation = 'source-over';
    const px = c.getImageData(0, 0, w, h).data, ma = new Uint8ClampedArray(w * h), mb = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++) { ma[i] = px[i * 4]; mb[i] = px[i * 4 + 1]; }
    toile.width = toile.height = 1;                                  // une dizaine de Mo rendus tout de suite
    attente = { L1, L2, R: [x0, y0, x1, y1], pad: marge * 0.9, mid: (sousA + surB) / 2, halfGap: (sousA - surB) / 2, corps };
    travailleur.postMessage({ id: ++numero, w, h, a: ma, b: mb, scale: finesse }, [ma.buffer, mb.buffer]);
  };
}
