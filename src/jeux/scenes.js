// Les images de la page Jeux vidéo : le paysage qui respire, les fonds des six jeux, les braises de la fin.
// Un seul contexte WebGL pour toute la page ; chaque image est dessinée dedans puis recopiée dans son canvas.
import { VS_PLEIN, agrandir, creerProgrammes, poserTriangle, reglerTexture, rendreContexte } from '../coeur/webgl.js';
import { DOSSIER } from './donnees.js';

const TETE = `#version 300 es
precision highp float; out vec4 o; uniform vec2 res; uniform float t;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float b(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float n3(vec2 p){ float a = 0.0, k = 0.5; for (int i = 0; i < 4; i++) { a += k * b(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; k *= 0.5; } return a; }
vec3 grain(vec3 c){ return c + (h(gl_FragCoord.xy + fract(t) * 61.0) - 0.5) * 0.014; }
`;
// le paysage : trois vrais plans qui glissent selon leur distance, de la brume entre chacun, l'herbe qui suit le vent
const MONDE = `${TETE}
uniform sampler2D ciel, fond, devant, rel; uniform vec4 cadre; uniform vec2 oeil;
const vec3 OR = vec3(0.80, 0.66, 0.45);
void main(){
  vec2 e = vec2(gl_FragCoord.x / res.x, 1.0 - gl_FragCoord.y / res.y), uv = cadre.xy + (e - 0.5) * cadre.zw;
  // le ciel : nuages et voiles ondulent lentement, l'arbre ne bouge pas
  vec2 q = uv - oeil * 0.30; float arbre = smoothstep(0.02, 0.16, length((q - vec2(0.40, 0.18)) * vec2(1.0, 0.72)) - 0.06);
  vec2 onde = vec2(n3(q * vec2(3.2, 4.2) + vec2(t * 0.045, 0.0)), n3(q * vec2(3.2, 4.2) + vec2(9.0, t * 0.038))) - 0.47;
  vec3 c = texture(ciel, q + onde * 0.020 * arbre).rgb;
  float seve = smoothstep(0.30, 0.62, c.r - c.b) * (1.0 - smoothstep(0.02, 0.09, abs(q.x - 0.365) - 0.03)) * (1.0 - smoothstep(0.20, 0.30, q.y)), soleil = exp(-dot((q - vec2(0.485, 0.335)) * vec2(1.7, 1.0), (q - vec2(0.485, 0.335)) * vec2(1.7, 1.0)) * 22.0);
  c *= 1.0 + soleil * (n3(vec2(t * 0.10, 2.0)) - 0.42) * 0.7; c += seve * vec3(1.0, 0.44, 0.08) * (n3(vec2(t * 0.8, q.y * 8.0)) - 0.38) * 1.1;
  // la brume est la même matière partout, prise à trois distances et trois vitesses
  vec2 v = vec2(uv.x * 3.2, uv.y * 8.0); float loin = n3(v + vec2(-t * 0.026, 0.0)), mi = n3(v * 1.35 + vec2(-t * 0.050, 5.0)), pres = n3(v * 1.8 + vec2(-t * 0.085, 11.0));
  c = mix(c, OR * 0.80, smoothstep(0.34, 0.78, loin) * smoothstep(0.24, 0.42, q.y) * 0.45);
  q = uv - oeil * 0.08; vec4 f = texture(fond, q); float bas = smoothstep(0.26, 0.60, q.y);
  f.rgb = mix(f.rgb, OR * 0.86 * f.a, bas * (0.06 + 0.58 * smoothstep(0.36, 0.78, mi))); c = f.rgb + c * (1.0 - f.a);
  c = mix(c, OR * 0.84, smoothstep(0.34, 0.80, mi) * smoothstep(0.38, 0.58, uv.y) * 0.55);      // elle s'amasse au pied du château
  q = uv; for (int i = 0; i < 4; i++) q = uv + oeil * (texture(rel, q).r - 0.30);
  vec3 r = texture(rel, q).rgb; float rafale = n3(vec2(q.x * 3.0 - t * 0.34, q.y * 4.0 + t * 0.05)), brin = sin(q.x * 150.0 + q.y * 60.0 - t * 2.1) * 0.5 + sin(q.x * 67.0 - q.y * 90.0 - t * 1.3) * 0.5;
  q += r.g * vec2(0.0068 * (rafale - 0.45) + 0.0010 * brin * rafale, 0.0009 * brin * rafale);
  vec4 d = texture(devant, q); d.rgb *= (1.0 + r.g * (rafale - 0.45) * 0.75) * mix(vec3(1.0), vec3(0.86, 0.80, 0.76), r.b);      // l'herbe qui se couche prend la lumière
  float vallon = (1.0 - r.b) * smoothstep(0.36, 0.60, q.y); d.rgb = mix(d.rgb, OR * 0.70 * d.a, vallon * (0.10 + 0.55 * smoothstep(0.36, 0.80, pres)));
  c = d.rgb + c * (1.0 - d.a); c = mix(c, OR * 0.62, vallon * smoothstep(0.50, 0.86, pres) * 0.30);
  // l'heure sombre : les noirs sont creusés, les bords s'éteignent, le bas rejoint la page
  c = pow(c, vec3(1.12)) * vec3(1.0, 0.95, 0.88); vec2 w = e - vec2(0.46, 0.44); c *= 1.0 - smoothstep(0.26, 0.98, length(w * vec2(1.0, 1.10))) * 0.72;
  c *= smoothstep(1.0, 0.68, e.y) * mix(0.66, 1.0, smoothstep(0.0, 0.20, e.y));
  o = vec4(grain(max(c, vec3(0.020, 0.018, 0.016))), 1.0);
}`;
// les six jeux : une image brûle et laisse voir la suivante
const JEUX = `${TETE}
uniform sampler2D img, img2; uniform vec4 cadre, cadre2; uniform vec3 teinte, teinte2; uniform float la, la2, p, large;
vec3 attente(vec2 e, vec3 k, float g){                                                            // en attendant la capture, de la brume sombre
  vec2 q = vec2(e.x * res.x / res.y, e.y) * 1.5 + g; float a = n3(q + vec2(t * 0.030, -t * 0.012)), d = n3(q * 1.7 + a * 1.9 + vec2(-t * 0.045, t * 0.010));
  return k * (0.06 + 1.30 * smoothstep(0.30, 0.92, d) * smoothstep(-0.10, 0.75, e.y) * (0.45 + 0.75 * a));
}
vec3 vue(sampler2D s, vec4 c, vec3 k, float oui, vec2 e){
  if (oui < 0.5) return attente(e, k, k.r * 17.0);
  vec3 i = texture(s, c.xy + (e - 0.5) * c.zw + vec2(sin(t * 0.07), cos(t * 0.09)) * 0.004).rgb; return pow(i, vec3(1.22)) * vec3(0.82, 0.77, 0.69);
}
void main(){
  vec2 e = vec2(gl_FragCoord.x / res.x, 1.0 - gl_FragCoord.y / res.y); float A = res.x / res.y;
  vec3 c = vue(img2, cadre2, teinte2, la2, e);
  if (p < 1.0) {
    float n = n3(vec2(e.x * A, e.y) * 3.4) * 0.72 + n3(vec2(e.x * A, e.y) * 13.0) * 0.28, s = mix(-0.12, 1.12, p) - (n - 0.18) * 1.45, reste = 1.0 - smoothstep(-0.015, 0.015, s);
    c = mix(c, vue(img, cadre, teinte, la, e) * (1.0 - 0.85 * smoothstep(-0.16, 0.0, s)), reste);
    float vif = smoothstep(0.34, 0.72, n3(vec2(e.x * A, e.y) * 26.0 + t * 0.6));      // le bord rougeoie par endroits, comme du papier qui se consume
    c += vec3(0.95, 0.34, 0.08) * exp(-pow(s / 0.012, 2.0)) * (0.10 + 0.62 * vif) + vec3(0.50, 0.13, 0.03) * exp(-pow(s / 0.055, 2.0)) * 0.20;
  }
  float ombre = large > 0.5 ? mix(0.20, 1.0, smoothstep(0.10, 0.74, e.x)) : mix(1.0, 0.16, smoothstep(0.16, 0.56, e.y));      // la liste reste lisible
  c *= ombre * smoothstep(0.0, 0.20, e.y) * smoothstep(1.0, 0.76, e.y) * mix(1.0, large > 0.5 ? 0.24 : 1.0, smoothstep(0.34, 0.74, e.y));
  o = vec4(grain(max(c, vec3(0.020, 0.018, 0.016))), 1.0);
}`;
const FIN = `${TETE}
void main(){ vec2 e = gl_FragCoord.xy / res, q = vec2(e.x * res.x / res.y, e.y) * 1.6; float a = n3(q + vec2(t * 0.03, -t * 0.05)), d = n3(q * 1.8 + a * 1.7 + vec2(0.0, -t * 0.08));
  o = vec4(grain(vec3(0.020, 0.018, 0.016) + vec3(0.34, 0.15, 0.05) * smoothstep(0.34, 0.95, d) * pow(1.0 - e.y, 1.7) * smoothstep(0.0, 0.34, e.y)), 1.0); }`;
// braises et cendres : chacune a sa hauteur, son allure et sa distance, tirées de son numéro
const VS_GRAIN = `#version 300 es
in vec2 p; uniform vec2 res, oeil; uniform float t, total, chaud, taille; out float vif, feu, net;
float h(float n){ return fract(sin(n * 91.345) * 47453.545); }
void main(){
  float i = float(gl_VertexID), a = h(i + 1.0), b = h(i + 57.0), c = h(i + 113.0), d = h(i + 171.0), pres = c * c; feu = step(d, chaud);
  float dure = mix(20.0, 9.0, pres) * mix(1.5, 0.8, feu), vie = fract(t / dure + b), k = t * (0.35 + 0.5 * d) + a * 40.0;
  float y = mix(-0.08, 1.08, vie), x = fract(a + 0.035 * sin(k) + 0.018 * sin(k * 2.3 + 1.7) + vie * 0.22 * (0.4 + d) - oeil.x * pres * 2.0);
  gl_Position = vec4(mix(-1.05, 1.05, x), y * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = max(1.5, res.y * taille * mix(0.0028, 0.0095, pres)); net = mix(0.75, 0.25, smoothstep(0.35, 1.0, pres));
  vif = smoothstep(0.0, 0.12, vie) * (1.0 - smoothstep(0.45, 1.0, vie)) * mix(1.0, 0.45, pres) * (feu > 0.5 ? 0.55 + 0.45 * sin(t * (2.0 + 4.0 * a) + a * 30.0) : 0.35);
}`;
const FS_GRAIN = `#version 300 es
precision highp float; in float vif, feu, net; out vec4 o;
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = (1.0 - smoothstep(net, 1.0, r)) * vif; vec3 c = feu > 0.5 ? mix(vec3(1.0, 0.34, 0.06), vec3(1.0, 0.74, 0.36), 1.0 - r) : vec3(0.46, 0.42, 0.36); o = vec4(c * a, feu > 0.5 ? a * 0.3 : a); }`;

export async function creerScenes() {
  const c = document.createElement('canvas'), gl = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  c.width = c.height = 16; poserTriangle(gl);
  const P = await creerProgrammes(gl, { monde: [VS_PLEIN, MONDE], jeux: [VS_PLEIN, JEUX], fin: [VS_PLEIN, FIN], grains: [VS_GRAIN, FS_GRAIN] }); if (!P) { rendreContexte(gl); return null; }
  const images = new Map(); let mort = false;
  function image(nom) {
    if (!nom) return null; if (images.has(nom)) return images.get(nom);
    const x = { la: false, tx: gl.createTexture() }, im = new Image(); images.set(nom, x); im.src = `${DOSSIER}${nom}.webp`;
    im.decode().then(() => { if (mort || gl.isContextLost()) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR }); x.r = im.width / im.height; x.la = true; }).catch(() => {});
    return x;
  }
  const lier = (u, n, x) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x?.la ? x.tx : null); gl.uniform1i(u, n); };
  function debut(nom, w, h, t) { agrandir(c, w, h); const { programme, u } = P[nom]; gl.useProgram(programme); gl.viewport(0, 0, w, h); gl.uniform2f(u.res, w, h); gl.uniform1f(u.t, t); return u; }
  const plein = () => gl.drawArrays(gl.TRIANGLES, 0, 3), rendre = (x, w, h) => { x.globalCompositeOperation = 'copy'; x.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h); };
  // la partie de l'image à montrer pour remplir le cadre : [centre x, centre y, largeur, hauteur], sans jamais sortir de l'image
  const cadrer = (x, w, h, [cx, cy, z]) => { const A = w / h, r = x?.r || 16 / 9, l = A < r ? z * A / r : z, m = A < r ? z : z * r / A, b = (v, d) => Math.min(1 - d / 2 - 0.006, Math.max(d / 2 + 0.006, v)); return [b(cx, l), b(cy, m), l, m]; };
  function grains(w, h, t, oeil, nombre, chaud, taille) { const u = debut('grains', w, h, t); gl.uniform2f(u.oeil, ...oeil); gl.uniform1f(u.chaud, chaud); gl.uniform1f(u.taille, taille); gl.disableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, nombre); gl.disable(gl.BLEND); gl.enableVertexAttribArray(0); }
  return {
    image, perdu: () => gl.isContextLost(),
    monde(x, w, h, t, { plans, vue, oeil, nombre }) { const u = debut('monde', w, h, t); ['ciel', 'fond', 'devant', 'rel'].forEach((n, i) => lier(u[n], i, plans[i])); gl.uniform4f(u.cadre, ...cadrer(plans[0], w, h, vue)); gl.uniform2f(u.oeil, ...oeil); plein(); grains(w, h, t, oeil, nombre, 0.42, 1); rendre(x, w, h); },
    jeux(x, w, h, t, { de, vers, p, large, nombre }) {
      const u = debut('jeux', w, h, t), i = image(de.image), j = image(vers.image); lier(u.img, 0, i); lier(u.img2, 1, j); gl.uniform1f(u.la, i?.la ? 1 : 0); gl.uniform1f(u.la2, j?.la ? 1 : 0); gl.uniform1f(u.p, p); gl.uniform1f(u.large, large ? 1 : 0);
      gl.uniform4f(u.cadre, ...cadrer(i, w, h, de.vue || [0.5, 0.5, 1])); gl.uniform4f(u.cadre2, ...cadrer(j, w, h, vers.vue || [0.5, 0.5, 1])); gl.uniform3f(u.teinte, ...de.teinte); gl.uniform3f(u.teinte2, ...vers.teinte); plein(); grains(w, h, t + 40, [0, 0], nombre, 0.55, 0.9); rendre(x, w, h);
    },
    fin(x, w, h, t, nombre) { debut('fin', w, h, t); plein(); grains(w, h, t + 90, [0, 0], nombre, 0.85, 1.1); rendre(x, w, h); },
    detruire() { mort = true; rendreContexte(gl); },
  };
}
