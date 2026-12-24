// Le canvas du zoom, par-dessus la page : il tient deux images (avant, après) et les réglages de la plongée.
import { VS_PLEIN, creerProgramme, poserTriangle, reglerTexture } from '../coeur/webgl.js';
import { reglerQualite } from '../coeur/qualite.js';
import { FS_ZOOM } from './zoom.shader.js';

const NUIT = '#0a0b0e';

export function creerZoom(canvas) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false }), p = gl && creerProgramme(gl, VS_PLEIN, FS_ZOOM, 'zoom'); if (!p) return null;
  const { u } = p; gl.useProgram(p.programme); poserTriangle(gl);
  const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); reglerTexture(gl); return t; }, avant = texture(), apres = texture();
  const toile = document.createElement('canvas'), c = toile.getContext('2d');
  // z : grossissement ; T : le pixel visé ; wall : l'écran cliqué (en px de l'image) ; dive : 1 pour la plongée, 0 pour le titre
  const etat = { z: 1, zMax: 200, reveal: 0, title: 0, off: 0, bulge: 0, ca: 0, dive: 0, T: [0, 0], wall: [0, 0, 1, 1], densite: 1 };
  const qualite = reglerQualite('zoom', { poids: 0.8, max: 2 });     // la taille est choisie au début de chaque zoom, jamais pendant

  function dimensionner() {
    const w = Math.min(2600, Math.round(innerWidth * Math.min(devicePixelRatio || 1, 2) * qualite.echelle)), h = Math.round((w * innerHeight) / innerWidth);
    canvas.width = toile.width = w; canvas.height = toile.height = h; etat.densite = w / innerWidth;
    return [w, h];
  }
  const envoyer = (t) => {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, toile); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };
  // peint une image de la taille de l'écran ; « peintre » travaille en px CSS
  const peindre = (peintre) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = NUIT; c.fillRect(0, 0, toile.width, toile.height);
    c.save(); c.scale(etat.densite, etat.densite); peintre(c); c.restore();
  };
  const espacer = (px) => { if ('letterSpacing' in c) c.letterSpacing = `${px}px`; };

  return {
    etat,
    // le titre de la fiche en très grand : on plongera au bord d'une de ses lettres
    preparerTitre(fiche, etiquette) {
      const [w, h] = dimensionner(), d = etat.densite, titre = fiche.title.toUpperCase(), milieu = w / 2; let corps = h * 0.24;
      const police = () => { c.font = `900 ${corps}px "Archivo Variable"`; if ('fontStretch' in c) c.fontStretch = 'ultra-expanded'; };
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = NUIT; c.fillRect(0, 0, w, h);
      police(); corps = Math.min(corps, (w * 0.86 * corps) / c.measureText(titre).width); police();
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      const haut = corps * 0.72, base = h * 0.5 + haut * 0.5, encre = c.createLinearGradient(0, base - haut, 0, base);
      encre.addColorStop(0, '#f4f6f8'); encre.addColorStop(0.42, '#f4f6f8'); encre.addColorStop(1, '#e2382a');
      c.fillStyle = encre; c.fillText(titre, milieu, base);
      c.font = `500 ${Math.round(12 * d)}px "Geist Mono Variable", monospace`; espacer((0.14 * 12 * d).toFixed(1));
      c.fillStyle = '#ff6a4e'; c.fillText(etiquette.toUpperCase(), milieu, base - haut - 34 * d); espacer(0);
      // le bord de lettre le plus proche du milieu
      const y = Math.round(base - haut * 0.22), px = c.getImageData(0, y, w, 1).data; let cible = milieu, ecart = Infinity, plein = false;
      for (let x = 0; x < w; x++) {
        const clair = (px[x * 4] + px[x * 4 + 1] + px[x * 4 + 2]) / 765 > 0.32;
        if (x && clair !== plein && Math.abs(x - milieu) < ecart) { ecart = Math.abs(x - milieu); cible = x; }
        plein = clair;
      }
      etat.T = [cible + 0.5, y + 0.5]; etat.zMax = h / 6.5; envoyer(avant); envoyer(apres);
    },
    reglerPage(peintre) { peindre(peintre); envoyer(apres); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); },
    // point : là où on a cliqué ; mur : l'écran cliqué, en px CSS
    preparerImages(source, page, { point, mur } = {}) {
      const [w, h] = dimensionner(), d = etat.densite; peindre(source); envoyer(avant); this.reglerPage(page);
      const m = mur || { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, vu = [Math.max(0, m.left), Math.max(0, m.top), Math.min(innerWidth, m.right), Math.min(innerHeight, m.bottom)];
      const [x, y] = point || [(vu[0] + vu[2]) / 2, (vu[1] + vu[3]) / 2], centrer = (v, a, b) => Math.floor(Math.max(a, Math.min(b, v)) * d) + 0.5;
      etat.T = [centrer(x, vu[0] + 2, vu[2] - 2), centrer(y, vu[1] + 2, vu[3] - 2)]; etat.wall = [m.left * d, m.top * d, m.right * d, m.bottom * d]; etat.zMax = Math.max(w, h);
    },
    dessiner() {
      const e = etat, { width: w, height: h } = canvas; qualite.active();
      gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, avant); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, apres);
      gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uTex2, 1); gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uT, ...e.T); gl.uniform1f(u.uZ, e.z); gl.uniform1f(u.uZE, e.zMax);
      gl.uniform1f(u.uReveal, e.reveal); gl.uniform1f(u.uTitle, e.title); gl.uniform1f(u.uOff, e.off); gl.uniform1f(u.uBulge, e.bulge); gl.uniform1f(u.uCA, e.ca * e.densite);
      gl.uniform1f(u.uDpr, e.densite); gl.uniform1f(u.uTime, performance.now() / 1000); gl.uniform1f(u.uDive, e.dive); gl.uniform4f(u.uWall, ...e.wall);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
