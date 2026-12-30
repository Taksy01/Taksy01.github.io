// Les illustrations de la page Jeux vidéo : elles s'allument point par point, comme le mur de l'accueil, puis elles vivent.
// Un seul contexte WebGL pour toute la page ; chaque image est dessinée dedans puis recopiée dans son canvas.
import { VS_PLEIN, agrandir, creerProgrammes, poserTriangle, reglerTexture, rendreContexte } from '../coeur/webgl.js';
import { DOSSIER } from './donnees.js';

const IMAGE = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D img, plan, titre; uniform vec2 res, oeil; uniform vec4 cadre, lettres; uniform vec3 fond; uniform float t, p, pas, haut, detoure;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float b(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float n3(vec2 p){ float a = 0.0, k = 0.5; for (int i = 0; i < 4; i++) { a += k * b(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; k *= 0.5; } return a; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), e = px / res;
  // la trame : chaque point grossit jusqu'à toucher ses voisins ; en haut et en bas, l'image se défait en points
  vec2 cel = (floor(px / pas) + 0.5) * pas, m = cel / res; float bruit = h(floor(px / pas));
  float onde = length((m - vec2(0.5, 0.45)) * vec2(res.x / res.y, 1.0)) / length(vec2(res.x / res.y, 1.0) * 0.55);
  float v = clamp((p * 1.75 - onde * 0.85 - bruit * 0.12) / 0.62, 0.0, 1.0), lisiere = mix(0.17, 0.085, haut);
  v *= smoothstep(0.0, lisiere, 1.0 - m.y) * mix(1.0, smoothstep(0.0, lisiere, m.y), haut);
  float rayon = v * 0.76 * pas, point = v > 0.985 ? 1.0 : 1.0 - smoothstep(rayon - 0.9, rayon + 0.9, length(px - cel)); if (v < 0.03) point = 0.0;

  vec2 uv = cadre.xy + (e - 0.5) * cadre.zw, q = uv; vec3 c;
  if (detoure > 0.5) {
    for (int i = 0; i < 3; i++) q = uv + oeil * (texture(plan, q).g - 0.35);
    c = texture(img, q).rgb; float devant = smoothstep(0.12, 0.88, texture(plan, q).r);
    float feu = smoothstep(0.26, 0.62, c.r - c.b) * smoothstep(0.55, 0.95, c.r), vit = n3(vec2(t * 0.55, q.y * 5.0));
    float brume = smoothstep(0.42, 0.85, n3(vec2(q.x * 9.0 - t * 0.05, q.y * 5.5 + t * 0.01))) * smoothstep(0.42, 0.66, q.y) * (1.0 - smoothstep(0.80, 0.98, q.y));
    // le titre : derrière le chevalier, devant le ciel, éclairé par l'anneau et pris dans la brume
    vec2 l = (uv - oeil * 0.10 - lettres.xy) / lettres.zw + 0.5; float a = all(lessThan(abs(l - 0.5), vec2(0.5))) ? texture(titre, l).a : 0.0;
    float pres = exp(-dot((q - vec2(0.5, 0.40)) * vec2(3.1, 1.5), (q - vec2(0.5, 0.40)) * vec2(3.1, 1.5)) * 5.0);
    vec3 blanc = mix(vec3(0.965, 0.985, 0.98), vec3(1.0, 0.92, 0.78), pres * 0.8) * mix(1.0, 0.88, smoothstep(0.35, 0.75, l.y));
    c = mix(c, vec3(0.42, 0.53, 0.50), brume * 0.30); a *= smoothstep(0.35, 0.95, p); c = mix(c, blanc, a * (1.0 - devant) * (1.0 - brume * 0.30) * (1.0 - feu * 0.8));
    c += feu * vec3(1.0, 0.62, 0.22) * (vit - 0.36) * 0.9 + vec3(0.62, 0.34, 0.10) * pres * (n3(vec2(t * 0.22, 3.0)) - 0.42) * 0.30 * (1.0 - devant);
    c *= mix(1.0, 0.72, smoothstep(0.78, 1.0, e.y));
  } else {
    q += oeil * 0.4 * (1.0 - 1.2 * length(e - 0.5)); c = texture(img, q).rgb;
    float feu = smoothstep(0.30, 0.65, c.r - c.b) * smoothstep(0.45, 0.9, c.r); c *= 1.0 + feu * (n3(vec2(q.x * 7.0, q.y * 7.0 + t * 0.9)) - 0.45) * 0.8;
  }
  float lueur = 1.0 + 0.55 * (1.0 - v); c = mix(fond, min(c * lueur, vec3(1.0)), point); o = vec4(c + (h(px + fract(t) * 61.0) - 0.5) * 0.012, 1.0);
}`;
// ce qui vole devant : chaque grain a sa hauteur, son allure et sa distance, tirées de son numéro
const VS_AIR = `#version 300 es
in vec2 p; uniform vec2 res, oeil; uniform float t, sens, vite; out float vif, net;
float h(float n){ return fract(sin(n * 91.345) * 47453.545); }
void main(){
  float i = float(gl_VertexID), a = h(i + 1.0), b = h(i + 57.0), c = h(i + 113.0), d = h(i + 171.0), pres = c * c * c;
  float vie = fract(t * vite / mix(17.0, 7.0, pres) + b), k = t * (0.4 + 0.6 * d) + a * 40.0, y = sens > 0.0 ? vie : 1.0 - vie;
  float x = fract(a + 0.030 * sin(k) + 0.015 * sin(k * 2.3 + 1.7) + vie * 0.18 * (0.4 + d) - oeil.x * pres * 3.0);
  gl_Position = vec4(mix(-1.05, 1.05, x), mix(-1.0, 0.9, y), 0.0, 1.0); gl_PointSize = max(1.5, res.y * mix(0.0030, 0.0120, pres)); net = mix(0.75, 0.15, smoothstep(0.2, 0.9, pres));
  vif = smoothstep(0.0, 0.22, vie) * (1.0 - smoothstep(0.55, 1.0, vie)) * mix(1.0, 0.40, pres) * (0.55 + 0.45 * sin(t * (2.0 + 4.0 * a) + a * 30.0));
}`;
const FS_AIR = `#version 300 es
precision highp float; in float vif, net; uniform vec3 ton; uniform float p; out vec4 o;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = (1.0 - smoothstep(net, 1.0, r)) * vif * smoothstep(0.5, 1.0, p); o = vec4(mix(ton, min(ton * 1.5 + 0.15, 1.0), 1.0 - r) * a, a * 0.25); }`;

export async function creerScenes() {
  const c = document.createElement('canvas'), gl = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  c.width = c.height = 16; poserTriangle(gl);
  const P = await creerProgrammes(gl, { image: [VS_PLEIN, IMAGE], air: [VS_AIR, FS_AIR] }); if (!P) { rendreContexte(gl); return null; }
  const images = new Map(); let mort = false;
  function poser(x, source) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR }); x.la = true; }
  function image(nom) {
    if (!nom) return null; if (images.has(nom)) return images.get(nom);
    const x = { la: false, tx: gl.createTexture() }, im = new Image(); images.set(nom, x); im.src = `${DOSSIER}${nom}.webp`;
    im.decode().then(() => { if (!mort && !gl.isContextLost()) poser(x, im); }).catch(() => {}); return x;
  }
  // le titre, dans la police des titres du site, resserré comme eux
  const mots = new Map();
  function titre(lignes) {
    const cle = lignes.join('/'); if (mots.has(cle)) return mots.get(cle); const T = 320, d = document.createElement('canvas'), x = d.getContext('2d'), police = `900 ${T}px "Archivo Titre", "Archivo Variable", sans-serif`, regler = () => { x.font = police; if ('letterSpacing' in x) x.letterSpacing = `${-0.03 * T}px`; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; };
    regler(); const larg = lignes.map((l) => x.measureText(l).width), W = Math.ceil(Math.max(...larg)), I = T * 0.80; d.width = W; d.height = Math.ceil(I * lignes.length + T * 0.02); regler(); lignes.forEach((l, i) => x.fillText(l, (W - larg[i]) / 2, T * 0.75 + I * i));
    const s = { la: false, tx: gl.createTexture(), r: d.width / d.height }; poser(s, d); mots.set(cle, s); return s;
  }
  const lier = (u, n, x) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x?.la ? x.tx : null); gl.uniform1i(u, n); };
  const debut = (nom, w, h, t) => { agrandir(c, w, h); const { programme, u } = P[nom]; gl.useProgram(programme); gl.viewport(0, 0, w, h); gl.uniform2f(u.res, w, h); gl.uniform1f(u.t, t); return u; };
  return {
    image, perdu: () => gl.isContextLost(),
    // jeu : une entrée de donnees.js ; p : l'allumage, de 0 à 1 ; pas : la taille d'un point ; oeil : le décalage du regard
    dessiner(x, w, h, t, jeu, img, plan, { p, pas, oeil, haut, enPile, grains }) {
      const A = w / h, z = 0.965, L = A < jeu.r ? z * A / jeu.r : z, H = A < jeu.r ? z : z * jeu.r / A, tenir = (v, d) => Math.min(1 - d / 2, Math.max(d / 2, v)), cx = tenir(jeu.centre[0], L), cy = tenir(jeu.centre[1], H), u = debut('image', w, h, t);
      lier(u.img, 0, img); lier(u.plan, 1, plan); gl.uniform4f(u.cadre, cx, cy, L, H); gl.uniform2f(u.oeil, ...oeil); gl.uniform1f(u.p, p); gl.uniform1f(u.pas, pas); gl.uniform1f(u.haut, haut); gl.uniform1f(u.detoure, plan ? 1 : 0); gl.uniform3f(u.fond, 10 / 255, 11 / 255, 14 / 255);
      if (plan) { const s = titre(enPile ? jeu.nom.toUpperCase().split(' ') : [jeu.nom.toUpperCase()]), l = L * (enPile ? 0.88 : 0.93); lier(u.titre, 2, s); gl.uniform4f(u.lettres, cx, enPile ? 0.592 : 0.655, l, l * jeu.r / s.r); } else lier(u.titre, 2, null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (grains) { const [ton, sens, vite, n] = jeu.air, a = debut('air', w, h, t); gl.uniform2f(a.oeil, ...oeil); gl.uniform1f(a.sens, sens); gl.uniform1f(a.vite, vite); gl.uniform3f(a.ton, ...ton); gl.uniform1f(a.p, p); gl.disableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, Math.round(n * grains)); gl.disable(gl.BLEND); gl.enableVertexAttribArray(0); }
      x.globalCompositeOperation = 'copy'; x.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h);
    },
    detruire() { mort = true; rendreContexte(gl); },
  };
}
