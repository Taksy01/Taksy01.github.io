// L'ouverture de la page Jeux vidéo : la même image refaite comme sur une console portable à quatre verts, puis en seize couleurs,
// puis en couleurs tramées, avant de laisser voir la vraie. Elle se remplace carré par carré, une seule fois, à l'arrivée.
import { borne } from '../coeur/outils.js';

const FORMAT = 3840 / 1240, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const hexa = (l) => l.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const VERTS = hexa(['#0f2f14', '#2c5f30', '#7a9c2a', '#d3e272']);
const SEIZE = hexa(['#0a0b0e', '#10201f', '#17403d', '#2b635a', '#5a9080', '#a4c2ae', '#f4f6f8', '#5b6268', '#24150e', '#54301a', '#94501f', '#d07c30', '#f2b04c', '#ffe69a', '#1c2f4c', '#345c3a']);
const proche = (r, g, b) => { let d = 1e9, n = 0; SEIZE.forEach((c, i) => { const e = (c[0] - r) ** 2 * 0.3 + (c[1] - g) ** 2 * 0.59 + (c[2] - b) ** 2 * 0.11; if (e < d) { d = e; n = i; } }); return SEIZE[n]; };
const ENCRES = [
  (r, g, b, t) => VERTS[Math.round(borne(((r * 0.34 + g * 0.50 + b * 0.16) / 255) ** 1.05 * 4.1 - 0.42 + t * 0.62, 0, 3))],
  (r, g, b, t) => proche(r * 1.12 + t * 34, g * 1.12 + t * 34, b * 1.12 + t * 34),
  (r, g, b, t) => [r, g, b].map((v) => Math.round(borne(v / 255 * 9.4 + t, 0, 9)) * 255 / 9),
];
const TEMPS = [[0.9, 0.75], [0.65, 0.75], [0.5, 0.95]];      // pour chaque époque : combien elle reste, puis combien dure le passage à la suivante

export function creerGenerations(tete) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'jv__pixels'; c.setAttribute('aria-hidden', 'true'); tete.append(c);
  const [fond, chevalier] = tete.querySelectorAll('img'), titre = tete.querySelector('h3'); let W, H, P, vues = [], cases = [], mort = false, image = 0;
  const toile = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  function composer() {                                     // la vraie ouverture, dessinée une fois pour servir de modèle
    const t = toile(W, H), d = t.getContext('2d', { willReadFrequently: true }), w = Math.max(W, H * FORMAT), h = w / FORMAT, g = (W - w) / 2, b = tete.getBoundingClientRect(), s = getComputedStyle(titre), T = parseFloat(s.fontSize);
    d.drawImage(fond, g, 0, w, h); d.font = `900 ${T}px "Archivo Titre", "Archivo Variable", sans-serif`; if ('letterSpacing' in d) d.letterSpacing = s.letterSpacing; d.fillStyle = '#f4f6f8';
    for (const m of titre.children) { const z = document.createRange(); z.selectNodeContents(m); const r = z.getBoundingClientRect(), k = d.measureText('E'); d.fillText(m.textContent.toUpperCase(), r.left - b.left, r.top - b.top + (r.height + k.fontBoundingBoxAscent - k.fontBoundingBoxDescent) / 2); }
    d.drawImage(chevalier, g + w * 0.385417, h * 0.612903, w * 0.229167, h * 0.387097); const n = d.createLinearGradient(0, H * 0.84, 0, H); n.addColorStop(0, 'rgb(10 11 14 / 0)'); n.addColorStop(1, 'rgb(10 11 14)'); d.fillStyle = n; d.fillRect(0, H * 0.84, W, H); return t;
  }
  function vieillir(modele, p, encre) {
    const w = Math.ceil(W / p), h = Math.ceil(H / p), t = toile(w, h), d = t.getContext('2d', { willReadFrequently: true }); d.imageSmoothingQuality = 'high'; d.drawImage(modele, 0, 0, W, H, 0, 0, W / p, H / p); const z = d.getImageData(0, 0, w, h), a = z.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, q = encre(a[k], a[k + 1], a[k + 2], BAYER[(j & 3) * 4 + (i & 3)]); a[k] = q[0]; a[k + 1] = q[1]; a[k + 2] = q[2]; a[k + 3] = 255; }
    d.putImageData(z, 0, 0); const o = toile(W, H), e = o.getContext('2d'); e.imageSmoothingEnabled = false; e.drawImage(t, 0, 0, w * p, h * p); return o;
  }
  const finir = () => { cancelAnimationFrame(image); mort = true; c.remove(); vues = []; };
  return {
    async preparer() {
      await Promise.all([fond.decode(), chevalier.decode(), document.fonts.load('900 100px "Archivo Titre"', 'DEPUIS')]).catch(() => {}); if (mort || !fond.naturalWidth) { finir(); return false; }
      W = tete.clientWidth; H = tete.clientHeight; P = Math.max(2, Math.round(W / (W < 700 ? 300 : 520))) * 4; c.width = W; c.height = H; const m = composer(); vues = [P, P / 2, P / 4].map((p, i) => vieillir(m, p, ENCRES[i])); x.drawImage(vues[0], 0, 0);
      const R = Math.hypot(W, H) * 0.6; for (let j = 0; j < H / P; j++) for (let i = 0; i < W / P; i++) cases.push([i * P, j * P, borne(Math.hypot(i * P - W / 2, j * P - H * 0.42) / R) * 0.72 + Math.random() * 0.28]); cases.sort((a, b) => a[2] - b[2]); return true;
    },
    jouer() {
      let etape = 0, fait = 0, debut = performance.now();
      const pas = (t) => {
        const [tient, passe] = TEMPS[etape], k = ((t - debut) / 1000 - tient) / passe;
        if (k > 0) { const vers = vues[etape + 1]; while (fait < cases.length && cases[fait][2] <= k) { const [a, b] = cases[fait++]; if (vers) x.drawImage(vers, a, b, P, P, a, b, P, P); else x.clearRect(a, b, P, P); } }
        if (k >= 1) { etape++; fait = 0; debut = t; if (etape === TEMPS.length) { finir(); return; } } image = requestAnimationFrame(pas);
      }; image = requestAnimationFrame(pas);
    },
    finir,
  };
}
