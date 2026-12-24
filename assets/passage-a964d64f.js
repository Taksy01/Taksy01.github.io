/* L'écran de passage, dessiné dans un worker (créé par navigation-*.js) : même si la page se fige en réveillant une section, il
   continue de glisser. Le bord, le fond, les effets et le nom sortent du même dessin : le nom ne peut pas manquer.
   Reçoit   { canvas, image }  { w, h, k }  { noms: [ImageBitmap] }  { fermer: { i, sens, ms } }  { ouvrir: { ms } }
   Renvoie  'pret'  'couvert'  'fini'  'echec' */
'use strict';
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uPeinture, uNom;
uniform vec2 uTaille, uBoite;                               // l'écran, et la taille du nom, en px CSS
uniform float uK, uT, uP, uVit, uSortie, uSens, uPas;       // échelle ; temps ; avancée 0..1 ; élan 0..1 ; 1 à la sortie ; sens ; pas de la trame
const mat2 R = mat2(.7071, -.7071, .7071, .7071);
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.), f.x), f.y); }
// la peinture du site, floue, qui coule lentement, toujours à la même allure : rien dans le fond ne dépend du balayage, sinon il pulse
vec3 matiere(vec2 P){
  vec2 q = P / uTaille.y;
  vec2 n = vec2(bruit(q * 1.7 + vec2(uT * .16, 3.)), bruit(q * 1.7 + vec2(9., -uT * .19))) - .5;
  n += .45 * (vec2(bruit(q * 4.1 + n * 2. - uT * .2), bruit(q * 4.1 - n * 2. + 21. + uT * .17)) - .5);
  vec2 u = P / uTaille + n * .34 + vec2(uT * .018, 0.);
  u = 1. - abs(1. - mod(u, 2.));
  // la même coulée en haut à droite et en bas à gauche : la lumière traverse l'écran en diagonale
  vec3 c = mix(texture(uPeinture, u).rgb, texture(uPeinture, 1. - u).rgb, smoothstep(.38, .62, P.y / uTaille.y + n.x * .5));
  return c * c * 1.25 + c * .12;
}
// l'intensité : forte sur les bords de l'écran, calme derrière le nom
float champ(vec2 P){
  vec2 q = (P - uTaille * .5) / uTaille;
  float loin = smoothstep(.10, .62, length(q * vec2(.85, 1.25)));
  return mix(.16, .72, loin);
}
vec4 lettres(vec2 P){
  vec2 q = (P - uTaille * .5) / uBoite + .5;
  return q.x <= 0. || q.x >= 1. || q.y <= 0. || q.y >= 1. ? vec4(0.) : texture(uNom, q);
}
void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  // le bord : une courbe tendue par la vitesse, plate à l'arrêt
  float y = uSens > 0. ? P.y : uTaille.y - P.y;
  float bord = mix(uTaille.y + 2., -2., uP) - min(uTaille.y * .11, uTaille.x * .13) * uVit * sin(3.14159 * P.x / uTaille.x);
  float d = uSortie > .5 ? bord - y : y - bord, plein = clamp(d * uK + .5, 0., 1.);
  if (plein <= 0.) { o = vec4(0.); return; }
  vec2 dir = (P - uTaille * .5) / uTaille.y;
  // le fond : la matière dans le noir, puis la trame. C'est la taille du point qui fait la lumière
  vec3 col = vec3(.018, .019, .023) + matiere(P) * champ(P) * .20;
  vec2 g = R * P / uPas, c = floor(g) + .5, v = g - c, centre = transpose(R) * c * uPas;
  vec3 l = matiere(centre) * champ(centre);
  float ton = clamp(max(l.r, max(l.g, l.b)) * 1.15 - .03, 0., 1.), r = .46 * sqrt(ton), w = .7 / (uPas * uK);
  vec2 ec = R * dir * .13;                                                   // les couleurs se décalent un peu vers les bords
  vec3 pt = smoothstep(r + w, r - w, vec3(length(v - ec), length(v), length(v + ec))) * step(.002, ton);
  col += pt * (l * .72 + .03 * ton);
  // un liseré chaud sur le bord, quand il file
  col += vec3(1., .20, .13) * exp(-d / 5.) * .5 * uVit;
  // le nom, avec la même aberration : franche au passage, à peine visible une fois posé
  float a = .5 + 1.6 * uVit;
  vec4 nr = lettres(P - vec2(a, 0.)), ng = lettres(P), nb = lettres(P + vec2(a, 0.));
  vec3 na = vec3(nr.a, ng.a, nb.a);
  col = col * (1. - na) + vec3(nr.r, ng.g, nb.b);
  // vignette et grain
  col *= 1. - .30 * smoothstep(.45, 1.15, length(dir));
  col += (h12(gl_FragCoord.xy + floor(uT * 24.) * vec2(13.7, 7.1)) - .5) * .05;
  o = vec4(clamp(col, 0., 1.) * plein, plein);
}`;

let gl, u, w = 1, h = 1, k = 1, peinture = false, dit = false, phase = '', t0 = 0, ms = 1, sens = 1, nom = null, noms = [], tourne = false;
const douce = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2);
const texture = (img, unite) => {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  return t;
};
function preparer(cv) {
  gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) throw 0;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
  }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  u = new Proxy({}, { get: (o, n) => (n in o ? o[n] : (o[n] = gl.getUniformLocation(pr, n))) });
  gl.uniform1i(u.uPeinture, 0); gl.uniform1i(u.uNom, 1);
  cv.addEventListener('webglcontextlost', () => { gl = null; postMessage('echec'); });
}
const format = () => {
  const W = Math.round(w * k), H = Math.round(h * k);
  if (gl.canvas.width !== W || gl.canvas.height !== H) { gl.canvas.width = W; gl.canvas.height = H; }
  gl.viewport(0, 0, W, H);
};
function dessiner(t, p, vit, sortie) {
  format();
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, nom.t);
  gl.uniform2f(u.uTaille, w, h); gl.uniform2f(u.uBoite, nom.w, nom.h); gl.uniform1f(u.uK, k); gl.uniform1f(u.uT, 4 + (t / 1000) % 600); gl.uniform1f(u.uP, p);
  gl.uniform1f(u.uVit, vit); gl.uniform1f(u.uSortie, sortie); gl.uniform1f(u.uSens, sens); gl.uniform1f(u.uPas, w < 760 ? 9 : 11);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const effacer = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
function tour(t) {
  if (!gl || !phase) { tourne = false; return; }
  if (!t0) t0 = t;
  const x = Math.min(1, (t - t0) / ms), vit = phase === 'plein' ? 0 : Math.sin(Math.PI * douce(x));
  if (phase === 'sort' && x >= 1) { phase = ''; tourne = false; effacer(); postMessage('fini'); return; }
  dessiner(t, phase === 'plein' ? 1 : douce(x), vit, phase === 'sort' ? 1 : 0);
  if (phase === 'entre' && x >= 1) { phase = 'plein'; postMessage('couvert'); }
  requestAnimationFrame(tour);
}
const partir = (p, duree) => { phase = p; ms = duree; t0 = 0; if (!tourne) { tourne = true; requestAnimationFrame(tour); } };
// tout est là : un premier dessin à blanc, pour que rien ne se compile ni ne se charge au moment du clic
const amorcer = () => { if (dit || !peinture || !noms.length) return; dit = true; nom = noms[0]; for (const n of noms) { nom = n; dessiner(0, 1, 0, 0); } gl.finish(); effacer(); postMessage('pret'); };

onmessage = async ({ data: d }) => {
  try {
    if (d.canvas) {
      preparer(d.canvas);
      const b = await createImageBitmap(await (await fetch(d.image)).blob()); texture(b, 0); peinture = true; amorcer();
    }
    if (!gl) return;
    if (d.w) { w = d.w; h = d.h; k = d.k; }
    if (d.noms) { const i = noms.indexOf(nom); noms.forEach((n) => gl.deleteTexture(n.t)); noms = d.noms.map((n) => ({ w: n.w, h: n.h, t: texture(n.b, 1) })); nom = noms[Math.max(0, i)]; amorcer(); }
    if (d.fermer) { nom = noms[d.fermer.i]; sens = d.fermer.sens; partir('entre', d.fermer.ms); }
    if (d.ouvrir) partir('sort', d.ouvrir.ms);
  } catch (e) { console.error('[passage]', e); postMessage('echec'); }
};
