// Les trames de points des fonds clairs, dessinées une fois au chargement.
function creerBruit(graine) {
  const table = new Float32Array(65536); let n = graine * 9301 + 49297;
  for (let i = 0; i < table.length; i++) { n = (n * 9301 + 49297) % 233280; table[i] = n / 233280; }
  const lire = (x, y) => table[(y & 255) * 256 + (x & 255)], lisse = (t) => t * t * (3 - t * 2);
  const interpoler = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = lisse(x - xi), fy = lisse(y - yi);
    const a = lire(xi, yi), b = lire(xi + 1, yi), c = lire(xi, yi + 1), d = lire(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return {
    fractal(x, y, octaves) {
      let somme = 0, force = 0.5, echelle = 1, total = 0;
      for (let i = 0; i < octaves; i++) { somme += force * interpoler(x * echelle + i * 17.3, y * echelle + i * 7.1); total += force; force *= 0.5; echelle *= 2.03; }
      return somme / total;
    },
  };
}
const nouvelleToile = (w, h) => (typeof OffscreenCanvas < 'u' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
const enPng = (cv) => (cv.convertToBlob ? cv.convertToBlob({ type: 'image/png' }) : new Promise((ok) => cv.toBlob(ok, 'image/png')));

function trameDePoints(couleur, opacite, miroir, graine) {
  const W = 1600, H = 1000, PAS = 13, cv = nouvelleToile(W, H), c = cv.getContext('2d'), bruit = creerBruit(graine);
  c.fillStyle = `rgba(${couleur},${opacite})`; c.beginPath();
  for (let j = 0; j < H / PAS; j++) for (let i = 0; i < W / PAS; i++) {
    const x = (i * PAS) / W, y = (j * PAS) / H, u = miroir ? 1 - x : x, d = (y - (0.95 - u * 0.85)) / 0.28;
    const r = Math.min(5.98, Math.exp(-d * d) * (0.55 + 0.9 * bruit.fractal(x * 5, y * 4, 3)) * Math.min(1, u * 2.2) * PAS * 0.5);
    if (r < 0.35) continue;
    const px = i * PAS + 6.5, py = j * PAS + 6.5; c.moveTo(px + r, py); c.arc(px, py, r, 0, 7);
  }
  c.fill();
  return cv;
}
export const TEXTURES = {
  '--ht-l': () => trameDePoints([28, 36, 48], 0.09, false, 11),
  '--ht-l2': () => trameDePoints([28, 36, 48], 0.08, true, 13),
};
export async function dessinerTextures(recevoir) { for (const nom in TEXTURES) recevoir(nom, await enPng(TEXTURES[nom]())); }
