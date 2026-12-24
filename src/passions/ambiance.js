import { hautDansPage } from '../coeur/outils.js';
import { creerPasse } from '../coeur/webgl.js';
import { reglerQualite } from '../coeur/qualite.js';

// L'image déborde de son cadre : sa lumière, une brume qui dérive, la trame de points du site qui la capte, et la poussière.
// La couleur suit la passion affichée, les points réagissent à la souris, tout glisse un peu quand le carrousel avance.
export const FS_AMBIANCE = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uTaille, uSouris; uniform vec4 uCadre;          // en px CSS, origine en haut à gauche ; cadre : centre et demi-taille
uniform vec3 uCouleur; uniform float uK, uT, uForce, uGlisse, uPas, uPlein;
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ return vec2(h12(p), h12(p + 71.7)); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.), f.x), f.y); }
float brume(vec2 p){ return .55 * bruit(p) + .3 * bruit(p * 2.1 + 7.) + .15 * bruit(p * 4.3 + 19.); }
float cadre(vec2 P){ vec2 d = abs(P - uCadre.xy) - uCadre.zw; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
// la lumière reçue en un point du fond
vec3 lumiere(vec2 P){
  float d = max(cadre(P), 0.), h = uTaille.y;
  vec2 q = vec2(P.x + uGlisse * .35, P.y) / 330.;
  float b = brume(q + vec2(uT * .035, -uT * .05) + .8 * brume(q * .7 - uT * .03));
  b = smoothstep(.22, .82, b);
  vec3 l = uCouleur * exp(-d / (h * .15)) * (.09 + .66 * b);                                         // l'image éclaire la brume
  l += uCouleur * .20 * exp(-pow(length((P - vec2(uTaille.x * .03, h * .30)) / vec2(uTaille.x * .30, h * .42)), 2.)) * (.45 + .8 * b);
  l += vec3(.38, .46, .60) * .20 * exp(-pow(length((P - vec2(uTaille.x * 1.0, h * .52)) / vec2(uTaille.x * .30, h * .55)), 2.)) * (.45 + .8 * b);   // le contre-jour bleu de Parcours
  l *= mix(.42, 1., smoothstep(uCadre.y - uCadre.w - h * .20, uCadre.y - uCadre.w + 20., P.y));                  // plus calme derrière le titre
  float m = length(P - uSouris);
  return l + (uCouleur * .8 + .12) * uForce * exp(-m * m / 24000.) * .34;
}
void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  if (uPlein < .5 && cadre(P) < -14.) { o = vec4(0.); return; }                                                     // caché par l'image, tant que le carrousel est à l'arrêt
  float bords = smoothstep(0., .16, P.y / uTaille.y) * smoothstep(1., .86, P.y / uTaille.y);         // rien ne coupe net en haut ni en bas
  vec3 col = lumiere(P) * .30;
  // la trame : c'est la taille du point qui fait la lumière ; un léger décalage rouge / bleu sur ses bords
  mat2 R = mat2(.7071, -.7071, .7071, .7071);
  vec2 g = R * P / uPas, c = floor(g) + .5, v = g - c; vec2 centre = transpose(R) * c * uPas;
  vec3 lc = lumiere(centre); float ton = clamp(max(lc.r, max(lc.g, lc.b)) * 1.05 - .035, 0., 1.);
  float r = .40 * sqrt(ton), w = .75 / (uPas * uK); vec2 dec = normalize(centre - uTaille * .5) * .055;
  vec3 pt = smoothstep(r + w, r - w, vec3(length(v - R * dec), length(v), length(v + R * dec))) * step(.0015, ton);
  col += pt * (lc * .80 + .05 * ton);
  // la poussière, sur trois profondeurs, comme dans les images
  for (int i = 0; i < 3; i++) {
    float f = float(i), s = 210. - 45. * f;
    vec2 p = vec2(P.x + uGlisse * (.55 - .15 * f) + 14. * sin(uT * .3 + f * 2.), P.y + uT * (7. + 5. * f)) / s, id = floor(p); vec2 h = h22(id + f * 37.);
    float dd = length(fract(p) - .15 - .7 * h) * s, t = 1.0 + 1.7 * h12(id + 5. + f);
    float sc = .55 + .45 * sin(uT * (1. + h.x * 1.6) + h.y * 6.3);
    col += (mix(uCouleur, vec3(1.), .45)) * smoothstep(t + .8, t - .8, dd) * sc * (.16 + 1.5 * exp(-max(cadre(P), 0.) / (uTaille.y * .26))) * step(.25, h12(id + 11.));
    col += uCouleur * exp(-dd * dd / (t * t * 14.)) * sc * .10;
  }
  col *= bords;
  col += (h12(gl_FragCoord.xy + floor(uT * 24.) * vec2(13.7, 7.1)) - .5) * .022 * bords;
  col = max(col, 0.); col = col / (1. + .35 * max(col.r, max(col.g, col.b)));
  o = vec4(col, clamp(max(col.r, max(col.g, col.b)), 0., 1.));
}`;
export function creerAmbiance({ section, gl: contexte, reduit = false }) {
  const pin = section.querySelector('.ecrans__pin'), scene = section.querySelector('[data-drag]'), bande = section.querySelector('[data-reel]'), nav = section.querySelector('.pnav');
  const num = section.querySelector('[data-pas-n]'), nom = section.querySelector('[data-pas-nom]'), images = [...section.querySelectorAll('[data-shot]')], traits = [...section.querySelectorAll('[data-aller]')];
  const m = creerPasse(contexte, FS_AMBIANCE, 'ambiance');
  const cv = document.createElement('canvas'), c2 = cv.getContext('2d');
  cv.className = 'ambiance'; cv.setAttribute('aria-hidden', 'true'); pin.prepend(cv);
  const TEINTES = [[1, 0.30, 0.20], [0.30, 0.70, 0.80], [1, 0.62, 0.24]], ici = [...TEINTES[0]];
  let w = 1, h = 1, k = 1, B = 0, cadre = [0, 0, 1, 1], t = 3, attente = 1, n = -1, force = 0, vise = 0, sx = 0, sy = 0, mx = 0, my = 0, glisse = 0;
  if (matchMedia('(hover: hover)').matches) {
    section.addEventListener('pointermove', (e) => { const r = pin.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (force < 0.02) { sx = mx; sy = my; } vise = 1; }, { passive: true });
    section.addEventListener('pointerleave', () => { vise = 0; });
  }
  const qualite = reglerQualite('ambiance', { poids: 0.9, change: () => dimensionner() });
  function dimensionner() {
    k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(13e5 / Math.max(1, w * h))) * qualite.echelle;
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); attente = 1;
  }
  return {
    mesurer() {
      B = hautDansPage(pin); w = pin.clientWidth; h = pin.clientHeight; dimensionner();
      const i = images[0]; cadre = [w / 2, scene.offsetTop + i.offsetTop + i.offsetHeight / 2, i.offsetWidth / 2, i.offsetHeight / 2]; attente = 1;
    },
    lacher() {},
    maj(y, v, _, dt) {
      if (y + v < B || y > B + h) return;
      qualite.active();
      const a = +(nav.dataset.n || 0);
      if (a !== n) { n = a; num.textContent = String(n + 1).padStart(2, '0'); nom.textContent = images[n].dataset.name; nom.style.color = ['#ff6a4e', '#74d3e6', '#ffb54d'][n]; }
      attente += dt; t += reduit ? 0 : dt;
      if (attente < qualite.cadence / 34 || !m) return;                            // le fond n'a pas besoin de plus : le carrousel garde la priorité
      const e = 1 - Math.exp(-attente * 3.2), s = 1 - Math.exp(-attente * 8); attente = 0;
      for (let i = 0; i < 3; i++) ici[i] += (TEINTES[n][i] - ici[i]) * e;
      force += (vise - force) * e; sx += (mx - sx) * s; sy += (my - sy) * s;
      const x = /translate3d\((-?[\d.]+)px/.exec(bande.style.transform); glisse = x ? -x[1] * 0.5 : 0;
      const { gl, u } = m;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); m.debut(cv.width, cv.height);
      gl.uniform2f(u.uTaille, cv.width / k, cv.height / k); gl.uniform1f(u.uK, k); gl.uniform4fv(u.uCadre, cadre); gl.uniform3fv(u.uCouleur, ici);
      gl.uniform2f(u.uSouris, sx, sy); gl.uniform1f(u.uForce, force); gl.uniform1f(u.uT, t); gl.uniform1f(u.uGlisse, glisse); gl.uniform1f(u.uPlein, +(traits[n].style.getPropertyValue('--p') || 1) < 0.985 || h < cadre[3] ? 1 : 0); gl.uniform1f(u.uPas, innerWidth < 760 ? 11 : 14);
      m.fin(c2, cv.width, cv.height);
    },
  };
}
