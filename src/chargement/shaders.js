// Compile d'avance tous les programmes du site, en parallèle et en arrière-plan. Quand chaque effet crée le sien, le navigateur
// le retrouve déjà prêt. Avant, la moitié de cette liste ne servait plus, et les plus lourds n'y étaient pas.
import { VS_PLEIN } from '../coeur/webgl.js';
import { FS_NOM, FS_VITESSE } from '../hero/shaders.js';
import { FS_MANIFESTE } from '../presentation/manifeste.shader.js';
import { FS_IMAGE, VS_IMAGE } from '../effets/images.shader.js';
import { FS_TITRES } from '../effets/titres.shader.js';
import { FS_COULEURS, FS_MUR, VS_MUR } from '../projets/shaders.js';
import { FS_TRAME } from '../passages/trame.js';
import { FS_COMPETENCES } from '../competences/shaders.js';
import { FS_AMBIANCE } from '../passions/ambiance.js';
import * as passions from '../passions/shaders.js';
import { SUJETS } from '../passions/sujets.js';
import * as contact from '../contact/shaders.js';
import { FS_LUMIERE, VS_LUMIERE } from '../contact/eclairage.js';
import { FS_ZOOM } from '../fiches/zoom.shader.js';

const PROGRAMMES = [
  [VS_PLEIN, FS_NOM], [VS_PLEIN, FS_VITESSE], [VS_IMAGE, FS_IMAGE], [VS_PLEIN, FS_MANIFESTE], [VS_MUR, FS_MUR], [VS_PLEIN, FS_COMPETENCES],
  ...Object.values(SUJETS).map((s) => [VS_PLEIN, passions.FS_SCENE(s)]), ...['FS_RAYONS', 'FS_BAS', 'FS_HAUT', 'FS_FIN'].map((n) => [VS_PLEIN, passions[n]]), [VS_PLEIN, FS_AMBIANCE],
  [contact.VS, contact.FS_VAGUES], [contact.VS, contact.FS_SCENE], [contact.VS_GOUTTES, contact.FS_GOUTTES], ...['FS_BAS', 'FS_HAUT', 'FS_OPTIQUE'].map((n) => [contact.VS, contact[n]]), [VS_LUMIERE, FS_LUMIERE],
  [VS_PLEIN, FS_TITRES], [VS_PLEIN, FS_TRAME], [VS_PLEIN, FS_ZOOM], [VS_PLEIN, FS_COULEURS],
];
export const NB_PROGRAMMES = PROGRAMMES.length;

export function precompiler(surChacun, delai = 20000) {
  const gl = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('webgl2', { antialias: false, depth: false });
  if (!gl) { PROGRAMMES.forEach(surChacun); return Promise.resolve(); }
  const parallele = gl.getExtension('KHR_parallel_shader_compile'), debut = performance.now();
  const reste = new Set(PROGRAMMES.map((sources) => {
    const p = gl.createProgram(); sources.forEach((source, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s); });
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p;
  }));
  return new Promise((ok) => {
    const finir = () => { gl.getExtension('WEBGL_lose_context')?.loseContext(); ok(); };
    (function verifier() {
      for (const p of reste) {
        if (parallele && !gl.getProgramParameter(p, parallele.COMPLETION_STATUS_KHR)) continue;
        gl.getProgramParameter(p, gl.LINK_STATUS); reste.delete(p); surChacun(); if (!parallele) break;      // sans l'extension, un seul par passage : la page respire
      }
      if (!reste.size || performance.now() - debut > delai) finir(); else setTimeout(verifier, parallele ? 30 : 0);
    })();
  });
}
