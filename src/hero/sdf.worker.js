// Le nom du hero en champ de distance : pour chaque pixel, à combien est le bord de la lettre (négatif à l'intérieur).
// Transformée de distance euclidienne exacte (Felzenszwalb & Huttenlocher), puis deux flous légers pour arrondir les marches.
const LOIN = 1e20;

function ligne(champ, debut, pas, n, f, v, z) {
  v[0] = 0; z[0] = -LOIN; z[1] = LOIN;
  for (let i = 0; i < n; i++) f[i] = champ[debut + i * pas];
  for (let q = 1, k = 0, s = 0; q < n; q++) {
    do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = LOIN;
  }
  for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k], d = q - r; champ[debut + q * pas] = f[r] + d * d; }
}
function distances(champ, w, h, f, v, z) {
  for (let x = 0; x < w; x++) ligne(champ, x, w, h, f, v, z);
  for (let y = 0; y < h; y++) ligne(champ, y * w, 1, w, f, v, z);
}
// flou 1-4-6-4-1, en largeur puis en hauteur
function adoucir(champ, tampon, w, h) {
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = 0; x < w; x++) {
      const a = o + Math.max(0, x - 2), b = o + Math.max(0, x - 1), c = o + Math.min(w - 1, x + 1), d = o + Math.min(w - 1, x + 2);
      tampon[o + x] = (champ[a] + 4 * (champ[b] + champ[c]) + 6 * champ[o + x] + champ[d]) * 0.0625;
    }
  }
  for (let y = 0; y < h; y++) {
    const a = Math.max(0, y - 2) * w, b = Math.max(0, y - 1) * w, c = Math.min(h - 1, y + 1) * w, d = Math.min(h - 1, y + 2) * w, o = y * w;
    for (let x = 0; x < w; x++) champ[o + x] = (tampon[a + x] + 4 * (tampon[b + x] + tampon[c + x]) + 6 * tampon[o + x] + tampon[d + x]) * 0.0625;
  }
}

self.onmessage = ({ data: { id, w, h, a, b, scale } }) => {
  const n = w * h, m = Math.max(w, h), sortie = new Float32Array(n * 2), dehors = new Float64Array(n), dedans = new Float64Array(n);
  const f = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  [a, b].forEach((masque, canal) => {
    for (let i = 0; i < n; i++) {
      const c = masque[i] / 255;
      if (c >= 1) { dehors[i] = 0; dedans[i] = LOIN; } else if (c <= 0) { dehors[i] = LOIN; dedans[i] = 0; }
      else { const e = 0.5 - c; dehors[i] = e > 0 ? e * e : 0; dedans[i] = e < 0 ? e * e : 0; }
    }
    distances(dehors, w, h, f, v, z); distances(dedans, w, h, f, v, z);
    for (let i = 0; i < n; i++) dehors[i] = Math.sqrt(dehors[i]) - Math.sqrt(dedans[i]);
    adoucir(dehors, dedans, w, h); adoucir(dehors, dedans, w, h);
    for (let i = 0; i < n; i++) sortie[i * 2 + canal] = dehors[i] / scale;
  });
  self.postMessage({ id, w, h, out: sortie }, [sortie.buffer]);
};
