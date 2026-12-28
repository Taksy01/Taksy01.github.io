// Le moteur des peintures : les vignettes du parcours, les dossiers, les bandeaux des fiches.
// Un seul contexte WebGL pour toutes ; chacune n'est redessinée que si quelque chose y bouge (apparition, survol, vitesse du scroll).
import { VS_IMAGE, FS_IMAGE } from './images.shader.js';
import { agrandir, creerProgramme, poserTriangle, reglerTexture } from '../coeur/webgl.js';
import { borne } from '../coeur/outils.js';

const DENSITE = Math.max(1, devicePixelRatio || 1), SEUIL = 0.06;    // en dessous de cette vitesse, l'image ne plie plus
const apresChargement = (fn) => { if (document.readyState === 'complete') setTimeout(fn, 50); else addEventListener('load', () => setTimeout(fn, 50), { once: true }); };

export function creerImages() {
  const toile = document.createElement('canvas'); toile.width = toile.height = 1;      // elle grandit au besoin : recopier une toile trop grande coûte cher
  const gl = toile.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }), p = gl && creerProgramme(gl, VS_IMAGE, FS_IMAGE, 'images');
  // perdu : pas de WebGL, dès le départ ou en cours de route. Les peintures sont alors posées telles quelles, sans effets
  let u = p?.u, temps = 0, perdu = !p; const vues = new Set(), attente = [], anisotropie = p && gl.getExtension('EXT_texture_filter_anisotropic');
  const installer = ({ programme }) => { gl.useProgram(programme); poserTriangle(gl); gl.uniform1i(u.uTex, 0); };
  if (p) installer(p);
  // le navigateur a coupé le contexte (trop de pages ouvertes, carte graphique en veille…) : les peintures restent affichées, sans
  // leurs effets, et tout revient s'il le rend
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdu = true; for (const v of vues) if (v.pret) v.secourir(); });
  toile.addEventListener('webglcontextrestored', () => {
    const q = creerProgramme(gl, VS_IMAGE, FS_IMAGE, 'images'); if (!q) return;
    u = q.u; installer(q); perdu = false; for (const v of vues) { v.texture = gl.createTexture(); if (v.pret) v.recharger(); }
  });

  // canvas : où dessiner ; hote : la zone qui réagit au pointeur ; pas : taille des pastilles de l'apparition
  function ajouter(canvas, src, { hote = canvas, cachee = true, pas = 7 } = {}) {
    const v = { canvas, c2: canvas.getContext('2d'), pas, texture: p && gl.createTexture(), taille: [1, 1], pret: false, reveal: cachee ? 0 : 1, survol: 0, viseSurvol: 0, souris: [0.5, 0.5], viseSouris: [0.5, 0.5], visible: false, sale: true, vitesse: 0, echelle: 1, graine: Math.random() * 50, file: [] };
    let demande = null; const lire = async () => { const im = new Image(); im.src = src; try { await im.decode(); return im; } catch { return null; } };
    v.recharger = async () => { const im = await lire(); if (im) attente.push(() => envoyer(im)); else demande = null; };      // ratée : elle sera redemandée
    v.charger = () => (demande ||= v.recharger());
    v.secourir = async () => { v.image ||= await lire(); v.sale = true; };
    v.quandPrete = (fn) => { if (v.pret) fn(); else v.file.push(fn); };
    const envoyer = (im) => {
      if (perdu) { v.image = im; v.pret = v.sale = true; for (const fn of v.file.splice(0)) fn(); return; }
      gl.bindTexture(gl.TEXTURE_2D, v.texture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      if (anisotropie) gl.texParameterf(gl.TEXTURE_2D, anisotropie.TEXTURE_MAX_ANISOTROPY_EXT, 8); reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR, bord: gl.MIRRORED_REPEAT });
      v.taille = [im.naturalWidth, im.naturalHeight]; v.pret = v.sale = true; v.image = null; for (const fn of v.file.splice(0)) fn();
    };
    // caché et en pause : rien n'est redessiné tant qu'on ne le relâche pas (une fiche qui s'ouvre)
    v.cacher = () => { v.pause = true; v.reveal = 0; v.c2.clearRect(0, 0, canvas.width, canvas.height); };
    v.relacher = () => { v.pause = false; v.sale = true; };
    const mesurer = () => {
      const b = canvas.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1), s = Math.min(1, 2800 / (b.width * d), 2000 / (b.height * d));
      const w = Math.max(16, Math.round(b.width * d * s)), h = Math.max(16, Math.round(b.height * d * s)); if (w === canvas.width && h === canvas.height && v.mesuree) return;
      canvas.width = w; canvas.height = h; v.echelle = w / Math.max(1, b.width * (devicePixelRatio || 1)); v.sale = v.mesuree = true;
    };
    mesurer(); new ResizeObserver(mesurer).observe(canvas); addEventListener('resize', mesurer);
    apresChargement(v.charger);
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); v.charger(); } }, { rootMargin: '1500px 0px' }).observe(canvas);
    new IntersectionObserver(([e]) => { v.visible = e.isIntersecting; if (v.visible) v.sale = true; }, { rootMargin: '100px' }).observe(canvas);
    hote.addEventListener('pointerenter', () => { v.viseSurvol = 1; }); hote.addEventListener('pointerleave', () => { v.viseSurvol = 0; });
    hote.addEventListener('pointermove', (e) => { const b = canvas.getBoundingClientRect(); v.viseSouris = [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; if (v.souris[0] === 0.5 && v.survol < 0.01) v.souris = [...v.viseSouris]; });
    vues.add(v); return v;
  }
  function dessiner(v, vitesse = 0) {
    const { width: w, height: h } = v.canvas;
    if (perdu) {
      const im = v.image; if (!im) return;
      const e = Math.max(w / im.naturalWidth, h / im.naturalHeight), l = im.naturalWidth * e, m = im.naturalHeight * e;
      v.c2.clearRect(0, 0, w, h); v.c2.globalCompositeOperation = 'source-over'; v.c2.globalAlpha = v.reveal; v.c2.drawImage(im, (w - l) / 2, (h - m) / 2, l, m); v.c2.globalAlpha = 1; return;
    }
    agrandir(toile, w, h);
    gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, v.texture);
    gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uImg, ...v.taille); gl.uniform2f(u.uMouse, ...v.souris); gl.uniform1f(u.uReveal, v.reveal); gl.uniform1f(u.uVel, vitesse); gl.uniform1f(u.uHover, v.survol);
    gl.uniform1f(u.uTime, temps); gl.uniform1f(u.uSeed, v.graine); gl.uniform1f(u.uPitch, v.pas * DENSITE * v.echelle); gl.uniform1f(u.uZoom, 1);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    v.c2.globalCompositeOperation = 'copy'; v.c2.drawImage(toile, 0, toile.height - h, w, h, 0, 0, w, h);
  }
  return {
    ajouter, dessiner,
    // au chargement : toutes les textures, une par image pour ne pas bloquer
    async toutCharger(surChacune, souffler) {
      const liste = [...vues]; await Promise.all(liste.map((v) => v.charger().then(surChacune)));
      while (attente.length) { attente.shift()(); await souffler(); }
      for (const v of liste) if (v.pret) dessiner(v);
      await souffler();
    },
    // vitesse : celle du scroll, de -1 à 1
    avancer(dt, vitesse) {
      temps += dt; attente.shift()?.(); const vit = borne(vitesse, -1, 1), f = Math.min(1, dt * 7), g = Math.min(1, dt * 12);
      for (const v of vues) {
        if (!v.pret || !v.visible || v.pause) continue;
        v.survol += (v.viseSurvol - v.survol) * f; for (let i = 0; i < 2; i++) v.souris[i] += (v.viseSouris[i] - v.souris[i]) * g;
        const plie = Math.abs(vit) > SEUIL || Math.abs(v.vitesse) > SEUIL, n = plie ? vit : 0;
        if (v.sale || plie || v.survol > 0.005 || v.viseSurvol > 0 || (v.reveal > 0 && v.reveal < 1)) dessiner(v, n);
        v.vitesse = n; v.sale = false;
      }
    },
  };
}
