// Les textures de papier et les trames de points des fonds clairs, dessinées une fois au chargement.
function creerBruit(graine) {
  const table = new Float32Array(65536); let n = graine * 9301 + 49297;
  for (let i = 0; i < table.length; i++) { n = (n * 9301 + 49297) % 233280; table[i] = n / 233280; }
  const lire = (x, y) => table[(y & 255) * 256 + (x & 255)], lisse = (t) => t * t * (3 - t * 2);
  const interpoler = (x, y, tour) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = lisse(x - xi), fy = lisse(y - yi), m = tour ? (v) => ((v % tour) + tour) % tour : (v) => v;
    const a = lire(m(xi), m(yi)), b = lire(m(xi + 1), m(yi)), c = lire(m(xi), m(yi + 1)), d = lire(m(xi + 1), m(yi + 1));
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return {
    fractal(x, y, octaves) {
      let somme = 0, force = 0.5, echelle = 1, total = 0;
      for (let i = 0; i < octaves; i++) { somme += force * interpoler(x * echelle + i * 17.3, y * echelle + i * 7.1); total += force; force *= 0.5; echelle *= 2.03; }
      return somme / total;
    },
    // la même chose, mais qui se raccorde bord à bord
    carreau(x, y, maille, octaves) {
      let somme = 0, force = 0.5, total = 0;
      for (let i = 0; i < octaves; i++) { somme += force * interpoler(x * maille, y * maille, maille); total += force; force *= 0.5; maille *= 2; }
      return somme / total;
    },
  };
}
const nouvelleToile = (w, h) => (typeof OffscreenCanvas < 'u' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
const enPng = (cv) => (cv.convertToBlob ? cv.convertToBlob({ type: 'image/png' }) : new Promise((ok) => cv.toBlob(ok, 'image/png')));
const hasard = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

function papier(sombre, clair, eclat, graine) {
  const N = 512, cv = nouvelleToile(N, N), c = cv.getContext('2d'), image = c.createImageData(N, N), bruit = creerBruit(graine);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const large = bruit.carreau(x / N, y / N, 6, 3), fin = bruit.carreau(x / N, y / N, 64, 2), o = (y * N + x) * 4, g = hasard() * 14;
    const t = Math.max(0, Math.min(1, (large - 0.35) * 1.6 + (fin - 0.5) * 0.35));
    for (let i = 0; i < 3; i++) image.data[o + i] = sombre[i] + (clair[i] - sombre[i]) * t + g;
    image.data[o + 3] = 255;
  }
  c.putImageData(image, 0, 0); c.fillStyle = `rgb(${eclat})`;
  for (let i = 0; i < 520; i++) {
    const x = Math.random() * N, y = Math.random() * N, r = Math.random() < 0.9 ? 0.5 + Math.random() * 0.9 : 1.2 + Math.random() * 1.6;
    c.globalAlpha = 0.25 + Math.random() * 0.55; c.beginPath(); c.ellipse(x, y, r * (1 + Math.random()), r, Math.random() * 3, 0, 7); c.fill();
  }
  return cv;
}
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
// seulement celles que la page affiche : trois autres étaient calculées pour rien
export const TEXTURES = {
  '--tx-dark': () => papier([12, 13, 17], [44, 52, 64], [150, 160, 174], 5),
  '--tx-red': () => papier([230, 58, 42], [168, 28, 20], [255, 150, 128], 7),
  '--ht-l': () => trameDePoints([28, 36, 48], 0.09, false, 11),
  '--ht-l2': () => trameDePoints([28, 36, 48], 0.08, true, 13),
};
export async function dessinerTextures(recevoir) { for (const nom in TEXTURES) recevoir(nom, await enPng(TEXTURES[nom]())); }
