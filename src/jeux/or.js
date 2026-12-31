// « 100 % » en or massif : des chiffres taillés en biseau, un décor de lumières qui se reflète dedans, des éclats aux arêtes et une lueur autour.
// Sans WebGL, le nombre garde le dégradé doré du CSS.
import { VS_PLEIN, creerProgrammes, poserTriangle, reglerTexture, rendreContexte } from '../coeur/webgl.js';
import { melanger as mix } from '../coeur/outils.js';
import { reduit } from '../coeur/page.js';

const TETE = '#version 300 es\nprecision highp float; out vec4 o; uniform vec2 res; ';
// 1. le métal. relief : xy = la pente, z = la profondeur dans la lettre, a = la lettre
const METAL = `${TETE}
uniform sampler2D relief; uniform vec4 boite; uniform float t, vire;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float b(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
// la pièce qui se reflète : un sol sombre, une ligne d'horizon, un ciel clair et trois grands panneaux de lumière qui tournent
float piece(vec3 r){
  float haut = r.y, a = atan(r.x, r.z + 0.25) + vire; float c = mix(0.10, 0.46, smoothstep(-0.55, 0.05, haut)) + 0.26 * smoothstep(0.02, 0.75, haut); c -= 0.24 * exp(-pow((haut + 0.02) * 9.0, 2.0));
  for (int i = 0; i < 3; i++) { float k = float(i), d = sin((a - k * 2.094 - t * 0.23) * 0.5); c += exp(-d * d * (30.0 + 26.0 * k)) * (0.95 - 0.18 * k) * smoothstep(-0.75, 0.15, haut + 0.25 * k); }
  return c;
}
vec3 or(float v){ vec3 c = mix(vec3(0.10, 0.035, 0.004), vec3(0.52, 0.25, 0.035), smoothstep(0.0, 0.34, v)); c = mix(c, vec3(0.95, 0.63, 0.14), smoothstep(0.26, 0.62, v)); c = mix(c, vec3(1.0, 0.87, 0.46), smoothstep(0.58, 0.95, v)); return mix(c, vec3(1.0, 0.985, 0.90), smoothstep(0.92, 1.45, v)); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), e = px / res; vec4 m = texture(relief, e); if (m.a < 0.004) { o = vec4(0.0); return; }
  vec2 q = (px - boite.xy) / boite.zw, g = m.xy * 2.0 - 1.0; g *= step(0.012, length(g)); float face = 1.0 - smoothstep(0.05, 0.35, length(g));
  // la face est à peine bombée et finement brossée ; le biseau, lui, est poli
  vec2 bombe = vec2((q.x - 0.5) * 0.55, -(q.y - 0.5) * 0.62) + face * vec2((b(vec2(px.x * 0.02, px.y * 1.3)) - 0.5) * 0.05, (b(px * 0.012 + 3.0) - 0.5) * 0.10);
  vec3 n = normalize(vec3(-g.x * 1.25 + bombe.x, g.y * 1.25 + bombe.y, 1.0)), r = reflect(vec3(0.0, 0.0, -1.0), n);
  float v = piece(r); v *= mix(1.0, 0.82, face); v += 0.10 * smoothstep(1.0, 0.0, q.y);
  // un reflet franc traverse les chiffres de temps en temps
  float s = (q.x + (q.y - 0.5) * 0.10) - mix(-0.25, 1.25, clamp(fract(t / 5.2) * 2.6, 0.0, 1.0)); v += exp(-s * s * 420.0) * 0.95 + exp(-s * s * 50.0) * 0.28;
  vec3 c = or(v); c *= mix(0.72, 1.0, smoothstep(0.0, 0.05, m.z));                                              // l'arête extérieure reste sombre, elle détache le chiffre
  o = vec4(c * m.a, m.a);
}`;
// 2. ce qui brille déborde : calculé en petit
const LUEUR = `${TETE}
uniform sampler2D metal; uniform float n;
vec3 clair(vec2 e, float k){ vec3 c = textureLod(metal, e, k).rgb; return c * smoothstep(0.10, 0.75, c.r); }
vec3 flou(vec2 e, float k){ vec2 r = exp2(k) * 0.85 / res; vec3 s = clair(e, k) * 0.20; for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398 + k; vec2 d = vec2(cos(a), sin(a)); s += clair(e + d * r, k) * 0.06 + clair(e + d * r * 2.0, k) * 0.04; } return s; }
void main(){ vec2 e = gl_FragCoord.xy / vec2(textureSize(metal, 0) / 6); o = vec4(flou(e, n + 1.6) * 0.34 + flou(e, n + 3.2) * 0.40 + flou(e, n + 4.8) * 0.62, 1.0); }`;
// 3. l'ensemble, et les étoiles aux arêtes
const PAGE = `${TETE}
uniform sampler2D metal, lueur; uniform vec3 etoiles[7]; uniform float unite, allume;
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), e = gl_FragCoord.xy / res; vec4 m = texture(metal, e); vec3 g = texture(lueur, e).rgb * vec3(1.0, 0.80, 0.46);
  vec2 b = smoothstep(vec2(0.0), vec2(0.05, 0.20), e) * smoothstep(vec2(0.0), vec2(0.05, 0.20), 1.0 - e); vec3 c = m.rgb * (1.0 + g * 0.5) + g * b.x * b.y * mix(0.95, 0.12, m.a);
  for (int i = 0; i < 7; i++) { vec2 d = (px - etoiles[i].xy) / unite; float f = etoiles[i].z; if (f < 0.01) continue; vec2 a = abs(d); float l = 0.6 + 0.9 * f;
    float x = exp(-a.y * 46.0) * exp(-a.x * 5.2 / l) + exp(-a.x * 46.0) * exp(-a.y * 5.2 / l); vec2 z = abs(mat2(0.707, 0.707, -0.707, 0.707) * d); x += (exp(-z.y * 60.0) * exp(-z.x * 13.0) + exp(-z.x * 60.0) * exp(-z.y * 13.0)) * 0.5; c += (vec3(1.0, 0.93, 0.74) * x + vec3(1.0, 0.72, 0.30) * exp(-dot(d, d) * 34.0) * 0.5) * f; }
  o = vec4(c * allume, m.a * allume);
}`;

export async function creerOr(hote, { racine }) {
  const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  toile.setAttribute('aria-hidden', 'true'); poserTriangle(gl); const mot = hote.querySelector('b');
  const [P] = await Promise.all([creerProgrammes(gl, { metal: [VS_PLEIN, METAL], lueur: [VS_PLEIN, LUEUR], page: [VS_PLEIN, PAGE] }), document.fonts.load('900 100px "Archivo Titre"', '100 %')]); if (!P || !hote.isConnected) { rendreContexte(gl); return null; }
  const texture = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); return x; }, relief = texture(), metal = texture(), lueur = texture(), F1 = gl.createFramebuffer(), F2 = gl.createFramebuffer();
  let W = 0, H = 0, L = 0, boite = [0, 0, 1, 1], aretes = [], fin = 1, lent = 12, mort = false, vu = false, image = 0, passe = 0, t = 0, allume = reduit ? 1 : 0, souris = 0, vire = 0; hote.append(toile);

  // distance au bord de la lettre, exacte, en deux balayages (Felzenszwalb) : elle donne un biseau aux arêtes franches
  function distances(a, w, h) {
    const INF = 1e12, f = new Float64Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), l = new Float64Array(n); for (let i = 0; i < f.length; i++) f[i] = a[i * 4 + 3] > 127 ? INF : 0;
    const ligne = (o, pas, m) => { for (let i = 0; i < m; i++) l[i] = f[o + i * pas]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < m; q++) { let s; do { const r = v[k]; s = (l[q] + q * q - l[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; f[o + q * pas] = (q - v[k]) ** 2 + l[v[k]]; } };
    for (let x = 0; x < w; x++) ligne(x, w, h); for (let y = 0; y < h; y++) ligne(y * w, 1, w); return f;
  }
  function lisser(a, w, h) { const b = new Float32Array(a.length); for (let k = 0; k < 5; k++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[y * w + Math.max(0, x - 1)] + 2 * a[i] + a[y * w + Math.min(w - 1, x + 1)]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; a[i] = (b[Math.max(0, y - 1) * w + x] + 2 * b[i] + b[Math.min(h - 1, y + 1) * w + x]) / 4; } } return a; }
  function tailler() {
    const w = toile.clientWidth, h = toile.clientHeight, z = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 * fin / (w * h))), A = Math.round(w * z), B = Math.round(h * z); if (A === W && B === H && L === mot.offsetWidth) return; W = toile.width = A; H = toile.height = B; L = mot.offsetWidth;
    const d = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = d.getContext('2d', { willReadFrequently: true }), s = getComputedStyle(mot), T = parseFloat(s.fontSize) * z, c = toile.getBoundingClientRect(), r = mot.getBoundingClientRect(); x.font = `900 ${T}px "Archivo Titre", sans-serif`; if ('letterSpacing' in x) x.letterSpacing = `${parseFloat(s.letterSpacing) * z || 0}px`;
    const m = x.measureText(mot.textContent), haut = m.actualBoundingBoxAscent, X = (r.left - c.left) * z, Y = (r.top + r.height / 2 - c.top) * z + haut / 2; x.fillText(mot.textContent, X, Y); boite = [X - m.actualBoundingBoxLeft, Y - haut, m.actualBoundingBoxRight + m.actualBoundingBoxLeft, haut];
    const p = x.getImageData(0, 0, W, H), a = p.data, D = distances(a, W, H), biseau = haut * 0.085, R = new Float32Array(W * H); for (let i = 0; i < R.length; i++) R[i] = D[i] > 0 ? Math.min(Math.sqrt(D[i]) - 0.5, biseau) : a[i * 4 + 3] / 255 - 0.5; lisser(R, W, H); aretes = [];
    for (let y = 1; y < H - 1; y++) for (let q = 1; q < W - 1; q++) { const i = y * W + q; if (!a[i * 4 + 3]) continue; const gx = (R[i + 1] - R[i - 1]) / 2, gy = (R[i + W] - R[i - W]) / 2; if (R[i] > biseau * 0.3 && R[i] < biseau * 0.85 && gx > 0.25 && gy > 0.25 && Math.random() < 0.02) aretes.push([q, y]); a[i * 4] = 127.5 + gx * 127; a[i * 4 + 1] = 127.5 + gy * 127; a[i * 4 + 2] = R[i] / biseau * 255; }
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, relief); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(a.buffer)); reglerTexture(gl);
    for (const [x2, fb, q] of [[metal, F1, 1], [lueur, F2, 6]]) { gl.bindTexture(gl.TEXTURE_2D, x2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, Math.floor(W / q), Math.floor(H / q), 0, gl.RGBA, gl.UNSIGNED_BYTE, null); reglerTexture(gl, q === 1 ? { reduction: gl.LINEAR_MIPMAP_LINEAR } : {}); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x2, 0); }
    etoiles.forEach((e) => { e.p = null; });
  }
  // les étoiles naissent sur une arête, brillent, puis renaissent ailleurs
  const etoiles = Array.from({ length: 7 }, (_, i) => ({ age: -i * 0.55, vie: 1.1, p: null, f: 1 })), donnees = new Float32Array(21);
  function scintiller(dt) { etoiles.forEach((e, i) => { e.age += dt; if (e.age >= 0 && !e.p) { if (!aretes.length) return; e.p = aretes[Math.floor(Math.random() * aretes.length)]; e.vie = 0.8 + Math.random() * 0.9; e.f = 0.45 + Math.random() * 0.55; } const k = e.age / e.vie; donnees.set(e.p && k > 0 && k < 1 ? [...e.p, Math.sin(Math.PI * k) ** 2 * e.f] : [0, 0, 0], i * 3); if (k >= 1) { e.p = null; e.age = -Math.random() * 1.6; } }); }
  const lier = (u, n, x) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u, n); };
  function dessiner() {
    tailler(); let q = P.metal; gl.bindFramebuffer(gl.FRAMEBUFFER, F1); gl.viewport(0, 0, W, H); gl.useProgram(q.programme); lier(q.u.relief, 0, relief); gl.uniform2f(q.u.res, W, H); gl.uniform4f(q.u.boite, ...boite); gl.uniform1f(q.u.t, t); gl.uniform1f(q.u.vire, vire); gl.drawArrays(gl.TRIANGLES, 0, 3);
    q = P.lueur; gl.bindFramebuffer(gl.FRAMEBUFFER, F2); gl.viewport(0, 0, Math.floor(W / 6), Math.floor(H / 6)); gl.useProgram(q.programme); lier(q.u.metal, 0, metal); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform2f(q.u.res, W, H); gl.uniform1f(q.u.n, Math.log2(boite[3] / 90)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    q = P.page; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(q.programme); lier(q.u.metal, 0, metal); lier(q.u.lueur, 1, lueur); gl.uniform2f(q.u.res, W, H); gl.uniform1f(q.u.unite, boite[3]); gl.uniform1f(q.u.allume, allume); gl.uniform3fv(q.u.etoiles, donnees); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const tourner = (m) => {
    image = vu && !mort ? requestAnimationFrame(tourner) : 0; if (mort) return; if (gl.isContextLost()) { detruire(); return; } const ms = m - passe, dt = Math.min(0.05, ms / 1000); passe = m; if (document.hidden) return;
    if (ms < 200) { lent = mix(lent, ms, 0.03); if (lent > 24 && fin > 0.3) { fin *= 0.65; lent = 10; } }                    // si la machine peine, l'image s'allège
    if (reduit) { cancelAnimationFrame(image); image = 0; dessiner(); return; }
    t += dt; allume = Math.min(1, allume + dt / 0.9); vire = mix(vire, souris, 1 - Math.exp(-dt * 3)); scintiller(dt); dessiner();
  };
  const relancer = () => { if (vu && !image && !mort) { passe = performance.now(); image = requestAnimationFrame(tourner); } }, viser = (e) => { if (e.pointerType === 'mouse') souris = (e.clientX / innerWidth - 0.5) * 1.1; }; racine.addEventListener('pointermove', viser, { passive: true });
  const oeil = new IntersectionObserver(([x]) => { vu = x.isIntersecting; relancer(); }, { root: racine }); oeil.observe(toile); addEventListener('resize', relancer);
  function detruire() { mort = true; cancelAnimationFrame(image); oeil.disconnect(); removeEventListener('resize', relancer); racine.removeEventListener('pointermove', viser); toile.remove(); hote.classList.remove('pret'); rendreContexte(gl); }
  hote.classList.add('pret'); return { detruire };
}
