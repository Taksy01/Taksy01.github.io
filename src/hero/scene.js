// Le hero : le nom, creusé dans un mur de LED. Au scroll, la caméra avance, passe dans la fente entre les deux mots, puis
// à travers une diode du mur, jusqu'à la page qui attend derrière.
// Unités : les pixels du canvas ; la profondeur est comptée en hauteurs d'écran.
import { VS_PLEIN, creerProgramme, poserTriangle, reglerTexture } from '../coeur/webgl.js';
import { reglerQualite } from '../coeur/qualite.js';
import { borne } from '../coeur/outils.js';
import { FS_NOM, FS_VITESSE } from './shaders.js';
import { creerNom } from './nom.js';

// le vol s'arrête là : au-delà, toutes les diodes ont sauté et il ne reste que la page, vide
export const VOL_FIN = 0.86;
const Z_DEPART = 12, FOCALE = 1.6, PROF_MUR = 1;
const PIXELS = 42e5, PIXELS_VOL = 16e5;                              // au repos, l'image est simple ; en vol, chaque pixel marche dans le relief
const DENSITE = Math.max(1, devicePixelRatio || 1);

const palier = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const maxDoux = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) * 0.5;
// une courbe lisse qui passe par tous les points, sans jamais dépasser entre deux (cubique monotone)
function courbe(xs, ys) {
  const n = xs.length, pente = [], tangente = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) pente[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  for (let i = 1; i < n - 1; i++) {
    if (pente[i - 1] * pente[i] <= 0) continue;
    const a = xs[i] - xs[i - 1], b = xs[i + 1] - xs[i];
    tangente[i] = (3 * (a + b)) / ((2 * b + a) / pente[i - 1] + (b + 2 * a) / pente[i]);
  }
  return (x) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const d = xs[i + 1] - xs[i], t = (x - xs[i]) / d, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * d * tangente[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * d * tangente[i + 1];
  };
}

export function creerHero(canvas, { gsap, ScrollTrigger, section, src, lignes = ['ALEXANDRE', 'TRICOT'] }) {
  const montee = { a: 0, b: 0 }, vue = { p: 0, onchange: null };     // montée de chaque ligne à l'ouverture ; avancée du vol, 0..1
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return { montee, vue, voler() {}, ok: false };
  const nomP = creerProgramme(gl, VS_PLEIN, FS_NOM, 'hero'), vitesseP = creerProgramme(gl, VS_PLEIN, FS_VITESSE, 'hero');
  if (!nomP || !vitesseP) return { montee, vue, voler() {}, ok: false };
  poserTriangle(gl);

  const texture = (unite, bord) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([5, 4, 5, 255])); reglerTexture(gl, { bord }); return t;
  };
  texture(0, gl.MIRRORED_REPEAT); texture(1, gl.CLAMP_TO_EDGE); const texVol = texture(2, gl.CLAMP_TO_EDGE), tamponVol = gl.createFramebuffer();      // l'image du mur, le nom, l'image du vol
  gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, 1, 1, 0, gl.RG, gl.FLOAT, new Float32Array([1e4, 1e4]));

  let nom = { L1: [0, 0, 0, 0], L2: [0, 0, 0, 0], R: [0, 0, 1, 1], pad: 0, mid: 0, halfGap: 0, corps: 1 }, nomPret = false, imagePrete = false, resoudre;
  const pret = new Promise((ok) => { resoudre = ok; }), verifier = () => { if (nomPret && imagePrete) resoudre(); };
  const image = new Image(); image.decoding = 'async';
  image.onload = () => {
    gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    imagePrete = true; verifier();
  };
  image.src = src;
  const ecrireNom = creerNom({
    lignes,
    recu(place, { w, h, out }) {
      gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, w, h, 0, gl.RG, gl.FLOAT, out);
      nom = place; nomPret = true; reglerTrajet(); verifier();
    },
  });

  /* ---- la caméra */
  const cam = { x: 0, y: 0, z: 0, f: 1, epaisseur: 0, ecart: 0, roulis: 0, k0: 1, iris: 0, irisMarge: 0, avant: null };
  let altitude = () => Z_DEPART, epaisseur = 0, ecart = 0, pas = 4, flou = 0;
  function reglerTrajet() {
    const H = canvas.height; epaisseur = Math.min(nom.corps * 1.7, H * 0.32); ecart = nom.corps * 0.22; const e = epaisseur / H;
    altitude = courbe([0, 0.13, 0.33, 0.41, 0.66, 0.93, 1], [Z_DEPART, FOCALE, 0, -e, -(e + (PROF_MUR - e) * 0.6), -1, -1.25]);
    voler(vue.p); vue.onchange?.();
  }
  function voler(p) {
    vue.p = p; const L = canvas.width, H = canvas.height, z = altitude(p) * H;
    cam.x = L / 2; cam.y = H / 2 + ((nomPret ? nom.mid : H / 2) - H / 2) * palier(0, 0.29, p); cam.z = z;
    cam.f = maxDoux(z, FOCALE * H, H * 0.25); cam.k0 = maxDoux(Z_DEPART * H, FOCALE * H, H * 0.25) / ((Z_DEPART + PROF_MUR) * H);
    cam.epaisseur = epaisseur * palier(0, 0.1, p); cam.ecart = ecart * palier(0.09, 0.38, p); cam.roulis = 0.18 * palier(0.06, 0.95, p);
    cam.iris = (palier(0.48, 0.92, p) ** 1.3 * 1.7 * H * Math.max(H * 0.001, z + PROF_MUR * H)) / cam.f; cam.irisMarge = (palier(0.48, 0.6, p) * 0.75 * pas) / cam.k0;
  }

  /* ---- les tailles */
  const qualite = reglerQualite('hero', { poids: 1, change: () => taillerVol() });
  let volL = 0, volH = 0, cle = '', police = !document.fonts?.ready;
  function taillerVol() {
    const { width: L, height: H } = canvas, s = Math.min(1, Math.sqrt(PIXELS_VOL / (L * H))) * qualite.echelle;
    volL = Math.max(2, Math.round(L * s)); volH = Math.max(2, Math.round(H * s));
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, volL, volH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, tamponVol); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texVol, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function dimensionner(forcer) {
    const b = canvas.getBoundingClientRect(), d = devicePixelRatio || 1, s = Math.min(1, Math.sqrt(PIXELS / Math.max(1, b.width * b.height * d * d)));
    const L = Math.max(2, Math.round(b.width * d * s)), H = Math.max(2, Math.round(b.height * d * s)), densite = d * s;
    pas = DENSITE * 5.6 * s;
    if (L !== canvas.width || H !== canvas.height) { canvas.width = L; canvas.height = H; }
    taillerVol();
    if (police && (forcer === true || `${L}x${H}` !== cle)) { cle = `${L}x${H}`; ecrireNom(L, H, densite); }
  }

  /* ---- le dessin */
  let temps = Math.random() * 40, visible = false, retenu = false;
  function dessiner(dt) {
    temps += dt; const L = canvas.width, H = canvas.height, vol = vue.p > 0.002;
    if (cam.avant !== null && dt > 0) {                              // le flou dépend de la vitesse, comparée à la distance de ce qu'on va traverser
      let devant = Infinity; for (const plan of [0, -cam.epaisseur, -H]) if (cam.z > plan) devant = Math.min(devant, cam.z - plan);
      if (!isFinite(devant)) devant = 1.2 * H;
      const but = Math.min(0.2, (Math.abs(cam.z - cam.avant) / dt / Math.max(devant, 0.05 * H)) * 0.016); flou += (but - flou) * Math.min(1, dt * 10);
    }
    cam.avant = cam.z;
    let { u } = nomP; gl.useProgram(nomP.programme); gl.bindFramebuffer(gl.FRAMEBUFFER, vol ? tamponVol : null); gl.viewport(0, 0, vol ? volL : L, vol ? volH : H);
    gl.uniform1i(u.uImg, 0); gl.uniform1i(u.uSdf, 1); gl.uniform2f(u.uRes, L, H); gl.uniform2f(u.uImg2, image.naturalWidth || 16, image.naturalHeight || 9);
    gl.uniform1f(u.uScale, vol ? volL / L : 1); gl.uniform1f(u.uTime, temps); gl.uniform1f(u.uPitch, pas); gl.uniform1f(u.uHave, imagePrete ? 1 : 0); gl.uniform1f(u.uGrain, vol ? 0 : 1);
    gl.uniform3f(u.uCam, cam.x, cam.y, cam.z); gl.uniform1f(u.uF, cam.f); gl.uniform1f(u.uRoll, cam.roulis); gl.uniform1f(u.uD, cam.epaisseur); gl.uniform1f(u.uZw, PROF_MUR * H); gl.uniform1f(u.uK0, cam.k0);
    gl.uniform1f(u.uGap, 1); gl.uniform1f(u.uHole, cam.iris); gl.uniform1f(u.uHoleM, cam.irisMarge); gl.uniform1f(u.uConc, 1);
    gl.uniform4fv(u.uL1, nom.L1); gl.uniform4fv(u.uL2, nom.L2); gl.uniform4fv(u.uSdfR, nom.R); gl.uniform1f(u.uPad, nom.pad); gl.uniform1f(u.uMid, nom.mid); gl.uniform1f(u.uHalfGap, nom.halfGap);
    gl.uniform2f(u.uRev, nomPret ? montee.a : 0, nomPret ? montee.b : 0); gl.uniform2f(u.uSep, cam.ecart, cam.ecart);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!vol) return;
    qualite.active(); ({ u } = vitesseP); gl.useProgram(vitesseP.programme); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, L, H);
    gl.uniform1i(u.uSrc, 2); gl.uniform2f(u.uRes, L, H); gl.uniform1f(u.uBlur, flou); gl.uniform1f(u.uTime, temps); gl.uniform1i(u.uPas, [10, 10, 8, 6, 6, 5][qualite.niveau]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // un petit essai : le temps que met la carte graphique pour un million de pixels en plein vol
  function essayer() {
    const p = vue.p, [l, h] = [volL, volH], lire = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const chrono = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) dessiner(0); gl.bindFramebuffer(gl.FRAMEBUFFER, tamponVol); lire(); return performance.now() - t; };
    voler(0.2); const flouAvant = flou, avant = cam.avant; flou = 0.03;
    chrono(1); const ms = Math.max(0.05, chrono(3) - chrono(1)) / 2;  // la différence enlève le temps d'aller-retour
    flou = flouAvant; cam.avant = avant; voler(p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (vue.p <= 0.002) dessiner(0);
    return { msParMpx: ms / ((l * h) / 1e6), mpx: Math.min(PIXELS_VOL, canvas.width * canvas.height) / 1e6 };
  }

  dimensionner(); voler(0);
  let minuterie = 0; new ResizeObserver(() => { clearTimeout(minuterie); minuterie = setTimeout(dimensionner, 120); }).observe(canvas);
  document.fonts?.ready?.then(() => { police = true; dimensionner(true); });
  ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onToggle: (e) => { visible = e.isActive; } });
  gsap.ticker.add((_, ms) => { if (visible && !retenu && vue.p < VOL_FIN) dessiner(Math.min(ms, 50) / 1000); });
  return { montee, vue, voler, essayer, pret, ok: true, retenir: (oui) => { retenu = oui; }, prechauffer: () => dessiner(0) };
}
