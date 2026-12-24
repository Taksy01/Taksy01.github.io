// Pose les textures des fonds dans des variables CSS. Dessinées dans un worker, ou ici si le navigateur n'en veut pas.
import { dessinerTextures } from './textures.dessin.js';

const poser = (nom, blob) => document.documentElement.style.setProperty(nom, `url(${URL.createObjectURL(blob)})`);
export function creerTextures() {
  if (typeof OffscreenCanvas > 'u' || typeof Worker > 'u') return dessinerTextures(poser);
  return new Promise((ok) => {
    let w = null; const secours = () => { w?.terminate(); dessinerTextures(poser).then(ok, ok); };
    try { w = new Worker(new URL('./textures.worker.js', import.meta.url), { type: 'module' }); } catch { secours(); return; }
    w.onerror = secours;
    w.onmessage = ({ data }) => { if (data.erreur) secours(); else if (data.fini) { w.terminate(); ok(); } else poser(data.nom, data.blob); };
  });
}

// le grain qui bouge sur toute la page
export function creerGrain() {
  const N = 384, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d', { willReadFrequently: true }), image = c.createImageData(N, N), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const t = Math.round(Math.max(0, Math.min(255, 128 + (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 150))) - 128;
    d[i] = d[i + 1] = d[i + 2] = t > 0 ? 255 : 0; d[i + 3] = Math.min(255, (Math.abs(t) / 128) * 255);
  }
  c.putImageData(image, 0, 0); document.documentElement.style.setProperty('--grain', `url(${cv.toDataURL()})`);
}
