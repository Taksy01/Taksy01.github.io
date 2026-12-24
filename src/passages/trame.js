import { creerPasse } from '../coeur/webgl.js';
import { borne, hautDansPage } from '../coeur/outils.js';

// Un dégradé tramé, comme à l'impression : des points de la couleur d'arrivée qui grossissent, un damier, puis des points
// de la couleur de départ qui rétrécissent. Il avance plus vite que le scroll : la section suivante remonte dans la
// précédente et la recouvre.
export const FS_TRAME = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uTaille; uniform float uK, uLimite, uFront, uEtendue, uPas;   // limite des sections et front, en px CSS
uniform vec3 uA, uB;                                        // couleur de la section qui part, de celle qui arrive
void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  float d = P.y - uLimite, f = (P.y - uFront) / uEtendue;   // distances à la limite réelle, et au front
  float x = 1.0 - pow(1.0 - clamp(abs(f), 0.0, 1.0), 1.35);
  vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * vec2(P.x - uTaille.x * 0.5, d) * 6.28318 / uPas;
  float c = 0.5 + 0.25 * (cos(g.x) + cos(g.y)), w = 3.14159 / (uPas * uK);
  float t = 0.5 + 0.5 * sign(f) * x;
  float s = smoothstep(-w, w, c - (1.0 - t));
  s = mix(s, step(0.5, t), smoothstep(0.16, 0.0, 0.5 - abs(t - 0.5)));   // les dernières rangées s'effacent
  // chaque section garde son propre fond ; il rejoint la couleur unie de la trame en approchant de la limite
  float fonte = 1.0 - smoothstep(0.0, uTaille.y * 0.2, abs(d));
  float a = 1.0 - s, b = s;
  if (abs(d) > 1.6) { if (d < 0.0) a *= fonte; else b *= fonte; }        // opaque sur la limite : aucune couture
  o = vec4(uA, 1.0) * a + vec4(uB, 1.0) * b;
}`;
export function creerTrame({ apres, gl: contexte, de, vers, depart = 0.17 }) {
  const cv = document.createElement('canvas'), c2 = cv.getContext('2d');
  const m = creerPasse(contexte, FS_TRAME, 'trame');
  if (!m) return null;
  cv.className = 'trame'; cv.setAttribute('aria-hidden', 'true');
  apres.prepend(cv); apres.classList.add('sous-trame');
  const { gl, u } = m, rvb = (c) => c.match(/\w\w/g).map((n) => parseInt(n, 16) / 255), A = rvb(de), C = rvb(vers);
  let w = 0, h = 0, k = 1, B = 0, L = 0, fait = 1e9;
  return {
    mesurer(v) {
      B = hautDansPage(apres);
      w = cv.clientWidth; h = cv.clientHeight; L = -cv.offsetTop;
      k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(26e5 / Math.max(1, w * h)));
      cv.width = Math.round(w * k); cv.height = Math.round(h * k); fait = 1e9;
    },
    lacher() {},
    maj(y, v) {
      const b = B - y;
      if (b < -(h - L) || b > v + L) return;
      // le front part sous la limite, puis la dépasse et monte dans la section précédente
      const avance = Math.round((depart - 0.72 * borne(1 - b / v, 0, 0.72)) * v * 2) / 2;
      if (avance === fait) return;
      fait = avance;
      m.debut(cv.width, cv.height);
      gl.uniform2f(u.uTaille, cv.width / k, cv.height / k); gl.uniform1f(u.uK, k); gl.uniform1f(u.uLimite, L);
      gl.uniform1f(u.uFront, L + avance); gl.uniform1f(u.uEtendue, 0.21 * v); gl.uniform1f(u.uPas, innerWidth < 760 ? 12 : 15);
      gl.uniform3fv(u.uA, A); gl.uniform3fv(u.uB, C);
      m.fin(c2, cv.width, cv.height);
    },
  };
}
