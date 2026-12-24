// La peinture derrière les fentes : un seul canvas pour les six lignes.
import { VS_PLEIN, creerProgramme, poserTriangle } from '../coeur/webgl.js';
import { FS_COMPETENCES } from './shaders.js';

export function peinture(cv, images) {
  const gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const p = creerProgramme(gl, VS_PLEIN, FS_COMPETENCES, 'compétences'); if (!p) return null;
  const { u } = p; gl.useProgram(p.programme); poserTriangle(gl);
  images.forEach((src, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([12, 13, 17, 255]));
    const im = new Image();
    im.onload = async () => {
      try { await im.decode(); } catch {}
      const c = document.createElement('canvas'); c.width = 2048; c.height = 1152;      // assez pour l'écran, quatre fois moins lourd
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    };
    im.src = src;
  });
  gl.uniform1i(u.uRouge, 0); gl.uniform1i(u.uBleu, 1); gl.uniform1i(u.uMasque, 2);
  const tm = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tm);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  const masque = (c) => { gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); };
  return { gl, u, masque };
}
