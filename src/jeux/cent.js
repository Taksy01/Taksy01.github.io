// « 100 % » en géant : les jeux terminés se voient à l'intérieur des chiffres. Un faisceau traverse et amène le jeu suivant,
// et la lumière de l'image déborde autour des lettres. Sans WebGL, le nombre reste écrit en blanc.
import { VS_PLEIN, creerProgrammes, poserTriangle, reglerTexture, rendreContexte } from '../coeur/webgl.js';
import { borne, melanger as mix } from '../coeur/outils.js';
import { reduit } from '../coeur/page.js';

const TETE = '#version 300 es\nprecision highp float; out vec4 o; uniform vec2 res; ';
// 1. ce qu'on voit dans les lettres
const LETTRES = `${TETE}
uniform sampler2D forme, img, img2; uniform vec4 boite, vue, vue2; uniform float pos, t, veille, gain, gain2;
vec3 lire(sampler2D s, vec4 v, vec2 q){ return texture(s, v.xy + (q - 0.5) * v.zw).rgb; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), e = px / res, q = (px - boite.xy) / boite.zw; float m = texture(forme, e).a; if (m < 0.004) { o = vec4(0.0); return; }
  float s = (q.x - 0.5) * 2.0 - (q.y - 0.5) * 0.36, d = s - pos; vec2 z = vec2(1.0 - 0.012 * sin(t * 0.21));
  vec3 c = mix(lire(img2, vue2, (q - 0.5) * z + 0.5) * gain2, lire(img, vue, (q - 0.5) * z + 0.5) * gain, smoothstep(-0.02, 0.10, d)); float l = dot(c, vec3(0.30, 0.59, 0.11));
  // le faisceau, puis une lumière lente qui se promène quand rien ne se passe
  float faisceau = exp(-d * d * 22.0), lent = exp(-pow((s - 1.05 * sin(t * 0.42)) * 1.35, 2.0)) * veille;
  float force = faisceau * 1.0 + lent * 0.42; c *= 1.22 + force * (0.55 + 2.6 * l); c = c / (1.0 + max(c - 0.55, 0.0) * 0.75);
  // la tranche des lettres accroche la lumière, du côté d'où elle vient
  float sens = sign(-d + 0.0001), bord = clamp(m - texture(forme, e + vec2(2.2 * sens, -1.6) / res).a, 0.0, 1.0) * faisceau + clamp(m - texture(forme, e + vec2(-0.7, -1.9) / res).a, 0.0, 1.0) * (0.26 + 0.5 * lent);
  c += vec3(1.0, 0.94, 0.84) * bord * 0.85; o = vec4(min(c, vec3(1.0)) * m, m);
}`;
// 2. la lumière qui déborde, calculée en petit
const LUEUR = `${TETE}
uniform sampler2D vues; uniform float n;
vec3 flou(vec2 e, float k){ vec2 r = exp2(k) * 0.85 / res; vec3 s = textureLod(vues, e, k).rgb * 0.20; for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398 + k; vec2 d = vec2(cos(a), sin(a)); s += textureLod(vues, e + d * r, k).rgb * 0.06 + textureLod(vues, e + d * r * 2.0, k).rgb * 0.04; } return s; }
void main(){ vec2 e = gl_FragCoord.xy / vec2(textureSize(vues, 0) / 8); vec3 g = flou(e, n + 3.0) * 0.34 + flou(e, n + 4.4) * 0.44 + flou(e, n + 5.6) * 0.60; o = vec4(mix(vec3(dot(g, vec3(0.33))), g, 1.35), 1.0); }`;
// 3. les lettres et leur lumière sur le noir de la page
const PAGE = `${TETE}
uniform sampler2D vues, lueur; uniform float t, eclat;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 e = gl_FragCoord.xy / res; vec4 l = texture(vues, e); vec3 g = max(texture(lueur, e).rgb, vec3(0.0)) * eclat;
  vec2 b = smoothstep(vec2(0.0), vec2(0.06, 0.16), e) * smoothstep(vec2(0.0), vec2(0.06, 0.16), 1.0 - e);
  vec3 c = vec3(10.0, 11.0, 14.0) / 255.0 * (1.0 - l.a) + l.rgb + g * b.x * b.y * mix(1.0, 0.10, l.a); o = vec4(c + (h(gl_FragCoord.xy + fract(t) * 57.0) - 0.5) / 150.0, 1.0);
}`;
const REPOS = 4.6, PASSAGE = 1.5;                             // en secondes : chaque jeu reste, puis le faisceau passe

// jeux : [{ src, vue, r, gain }] ; vue = centre et largeur de la partie montrée, r = largeur sur hauteur de l'image, gain = sa clarté
export async function creerCent(hote, jeux, { racine, change }) {
  const toile = document.createElement('canvas'), gl = toile.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  toile.setAttribute('aria-hidden', 'true'); poserTriangle(gl); const mot = hote.querySelector('span');
  const [P] = await Promise.all([creerProgrammes(gl, { lettres: [VS_PLEIN, LETTRES], lueur: [VS_PLEIN, LUEUR], page: [VS_PLEIN, PAGE] }), document.fonts.load('900 100px "Archivo Titre"', '100 %')]); if (!P || !hote.isConnected) { rendreContexte(gl); return null; }
  const texture = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); return x; }, forme = texture(), vues = texture(), lueur = texture(), tampon = gl.createFramebuffer(), tampon2 = gl.createFramebuffer(); let W = 0, H = 0, boite = [0, 0, 1, 1], fin = 1, lent = 12;
  const images = jeux.map(() => ({ tx: texture(), la: false }));
  const charger = (i) => { const x = images[i]; return (x.attente ??= (async () => { const im = new Image(); im.src = jeux[i].src; await im.decode(); if (mort) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR }); x.la = true; })().catch(() => {})); };
  let mort = false, vu = false, image = 0, passe = 0, t = 0, de = 0, vers = 0, k = 1, attend = REPOS, voulu = null, tenu = false, allume = reduit ? 1 : 0; await charger(0); if (mort) return null; hote.append(toile);

  function tailler() {
    const w = toile.clientWidth, h = toile.clientHeight, z = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 * fin / (w * h))), a = Math.round(w * z), b = Math.round(h * z); if (a === W && b === H) return; W = toile.width = a; H = toile.height = b;
    const d = document.createElement('canvas'), x = d.getContext('2d'), s = getComputedStyle(mot), T = parseFloat(s.fontSize) * z, c = toile.getBoundingClientRect(), r = mot.getBoundingClientRect(); d.width = W; d.height = H; x.font = `900 ${T}px "Archivo Titre", sans-serif`; if ('letterSpacing' in x) x.letterSpacing = `${parseFloat(s.letterSpacing) * z || 0}px`; x.fillStyle = '#fff';
    const texte = mot.textContent, m = x.measureText(texte), haut = m.actualBoundingBoxAscent, X = (r.left - c.left) * z, Y = (r.top + r.height / 2 - c.top) * z + haut / 2; x.fillText(texte, X, Y); boite = [X - m.actualBoundingBoxLeft, Y - haut, m.actualBoundingBoxRight + m.actualBoundingBoxLeft, haut];
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, forme); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); reglerTexture(gl);
    gl.bindTexture(gl.TEXTURE_2D, vues); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR }); gl.bindFramebuffer(gl.FRAMEBUFFER, tampon); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, vues, 0);
    gl.bindTexture(gl.TEXTURE_2D, lueur); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W >> 3, H >> 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); reglerTexture(gl); gl.bindFramebuffer(gl.FRAMEBUFFER, tampon2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lueur, 0);
  }
  const lier = (u, n, x) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u, n); };
  // la partie de l'image qui remplit la boîte des lettres : [centre x, centre y, largeur, hauteur]
  const cadrer = ({ vue: [x, y, z], r }) => { const A = boite[2] / boite[3], l = A > r ? z : z * A / r, h = l * r / A, tenir = (v, d) => borne(v, d / 2 + 0.005, 1 - d / 2 - 0.005); return [tenir(x, l), tenir(y, h), l * 0.985, h * 0.985]; };
  function dessiner() {
    tailler(); gl.viewport(0, 0, W, H); const p = P.lettres, u = p.u, e = k * k * (3 - 2 * k); gl.bindFramebuffer(gl.FRAMEBUFFER, tampon); gl.useProgram(p.programme);
    lier(u.forme, 0, forme); lier(u.img, 1, images[de].tx); lier(u.img2, 2, images[vers].tx); gl.uniform2f(u.res, W, H); gl.uniform4f(u.boite, ...boite); gl.uniform4f(u.vue, ...cadrer(jeux[de])); gl.uniform4f(u.vue2, ...cadrer(jeux[vers])); gl.uniform1f(u.gain, jeux[de].gain); gl.uniform1f(u.gain2, jeux[vers].gain); gl.uniform1f(u.t, t); gl.uniform1f(u.pos, mix(-1.75, 1.75, e)); gl.uniform1f(u.veille, borne(Math.abs(e - 0.5) * 2 - 0.6) * 2.5); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const f = P.lueur; gl.bindFramebuffer(gl.FRAMEBUFFER, tampon2); gl.viewport(0, 0, W >> 3, H >> 3); gl.useProgram(f.programme); lier(f.u.vues, 0, vues); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform2f(f.u.res, W, H); gl.uniform1f(f.u.n, Math.log2(H / 300)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); const q = P.page; gl.useProgram(q.programme); lier(q.u.vues, 0, vues); lier(q.u.lueur, 1, lueur); gl.uniform2f(q.u.res, W, H); gl.uniform1f(q.u.t, t); gl.uniform1f(q.u.eclat, allume * (1 + 0.55 * Math.sin(Math.PI * borne(k)))); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function montrer(i) { if (i === vers || !images[i].la) return; de = vers; vers = i; k = reduit ? 1 : 0; attend = REPOS; change(i); }
  const tourner = (m) => {
    image = vu && !mort ? requestAnimationFrame(tourner) : 0; if (mort || gl.isContextLost()) { if (!mort) detruire(); return; } const ms = m - passe, dt = Math.min(0.05, ms / 1000); passe = m; if (document.hidden) return;
    if (ms < 200) { lent = mix(lent, ms, 0.03); if (lent > 24 && fin > 0.3) { fin *= 0.65; lent = 10; } }                    // si la machine peine, l'image s'allège
    if (reduit) { if (voulu !== null) montrer(voulu); if (image) cancelAnimationFrame(image); image = 0; dessiner(); return; }
    t += dt; allume = Math.min(1, allume + dt / 1.2); if (k < 1) k = Math.min(1, k + dt / PASSAGE);
    if (k === 1) { if (voulu !== null && voulu !== vers) montrer(voulu); else if (!tenu && (attend -= dt) <= 0) { const i = (vers + 1) % jeux.length; charger(i); montrer(i); } }
    dessiner();
  };
  const relancer = () => { if (vu && !image && !mort) { passe = performance.now(); image = requestAnimationFrame(tourner); } };
  const oeil = new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu) { jeux.forEach((_, i) => charger(i)); relancer(); } }, { root: racine, rootMargin: '15% 0px' }); oeil.observe(toile); addEventListener('resize', relancer);
  function detruire() { mort = true; cancelAnimationFrame(image); oeil.disconnect(); removeEventListener('resize', relancer); toile.remove(); hote.classList.remove('pret'); rendreContexte(gl); }
  tailler(); dessiner(); hote.classList.add('pret');
  return { choisir(i) { voulu = i; tenu = i !== null; if (i !== null) charger(i).then(relancer); else attend = REPOS; }, detruire };
}
