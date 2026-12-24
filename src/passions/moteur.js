// Les trois passions : un objet au premier plan (trompette, manette, torii), un faisceau de lumière derrière lui.
//   La souris influence la lumière, sans que l'image de fond bouge vraiment : le faisceau s'intensifie du côté où elle va,
//   une lueur la suit sur l'objet, et les plans coulissent : l'objet d'un bloc, le fond à peine, la poussière proche plus vite.
//   Chaque pixel de l'objet a un relief (*-relief.webp : normale en rouge et vert, profondeur en bleu, brillance en alpha),
//   donc la matière répond vraiment. Chaque sujet apporte ses images, ses teintes, son cadrage et sa matière (SUJETS).
// Passes : la scène en lumière linéaire → les rayons (moitié) → le halo (pyramide floue) → l'image finale.
// Le contexte WebGL est partagé avec les transitions : on lui rend tout comme on l'a trouvé.

import { borne } from '../coeur/outils.js';
import { VS_PLEIN, agrandir, creerProgramme, reglerTexture } from '../coeur/webgl.js';
import { reglerQualite } from '../coeur/qualite.js';
import { FS_BAS, FS_FIN, FS_HAUT, FS_RAYONS, FS_SCENE } from './shaders.js';
import { SUJETS } from './sujets.js';

export const REGLAGES = {
  finesse: 1.25,            // densité maximale de l'image (pixels de rendu par pixel CSS)
  profondeur: 0.026,        // déplacement du premier plan quand le point de vue bouge
  lampe: 0.62, halo: 0.64, rayons: 0.72, poussiere: 0.62, grain: 0.030,
};

export function creerPassions({ gl, dossier = './tex/', reduit = false }) {
  const toile = gl.canvas, R = REGLAGES;
  const flottant = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const programme = (fs) => { const r = creerProgramme(gl, VS_PLEIN, fs, 'passions'); return r && { p: r.programme, u: r.u }; };
  const pgm = { rayons: programme(FS_RAYONS), bas: programme(FS_BAS), haut: programme(FS_HAUT), fin: programme(FS_FIN) };

  /* ---- les images */
  const charger = async (fichier) => {
    const im = new Image(); im.src = dossier + fichier; await im.decode();
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR });
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };

  /* ---- les toiles intermédiaires, communes aux sujets, gardées pour deux tailles (la vignette et la fiche) */
  const toiles = new Map();
  const surface = (w, h) => {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    if (flottant) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    reglerTexture(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };
  const jeu = (w, h) => {
    const cle = `${w}x${h}`; let j = toiles.get(cle);
    if (j) { toiles.delete(cle); toiles.set(cle, j); return j; }
    if (toiles.size > 1) { const [k, v] = toiles.entries().next().value; for (const s of [v.scene, v.rayons, ...v.bas, ...v.haut]) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); } toiles.delete(k); }
    j = { scene: surface(w, h), rayons: surface(Math.ceil(w / 2.5), Math.ceil(h / 2.5)), bas: [], haut: [] };
    for (let i = 0, a = w, b = h; i < 6 && Math.min(a, b) > 12; i++) { a = Math.ceil(a / 2); b = Math.ceil(b / 2); j.bas.push(surface(a, b)); if (i) j.haut.unshift(null); }
    j.haut = j.bas.slice(0, -1).map((s) => surface(s.w, s.h));
    toiles.set(cle, j); return j;
  };

  /* ---- la main : une position, une présence, et de l'inertie */
  const doigt = { cx: 0, cy: 0, quand: -1e9 };
  const noter = (e) => { doigt.cx = e.clientX; doigt.cy = e.clientY; doigt.quand = performance.now(); };
  addEventListener('pointermove', noter, { passive: true }); addEventListener('pointerdown', noter, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { doigt.quand = -1e9; });
  // sans souris, la lumière se promène, sans repasser par le même chemin
  const flane = (t) => [0.34 * Math.sin(t * 0.23) + 0.20 * Math.sin(t * 0.37 + 1.3) + 0.12 * Math.sin(t * 0.71 + 4), 0.16 * Math.sin(t * 0.29 + 2) + 0.12 * Math.sin(t * 0.53 + 0.7) + 0.05];

  /* ---- la finesse : pleine, ou moindre si la machine peine (voir coeur/qualite.js) */
  const qualite = reglerQualite('passions', { poids: 2.4 });

  const bouger = (main, el, A, vue) => {
    const n = performance.now(), dt = borne((n - main.t) / 1000, 0, 0.05); if (dt < 0.002) return 0; main.t = n;
    const r = vue ? { left: vue.image.x - vue.image.w / 2 + (vue.decal?.[0] || 0), top: vue.image.y - vue.image.h / 2 + (vue.decal?.[1] || 0), width: vue.image.w, height: vue.image.h } : el.getBoundingClientRect(), nx = (doigt.cx - r.left) / r.width - 0.5, ny = 0.5 - (doigt.cy - r.top) / r.height;
    const dedans = !reduit && Math.abs(nx) < 0.56 && Math.abs(ny) < 0.56 && (n - doigt.quand < 6000 || matchMedia('(hover: hover)').matches && doigt.quand > 0) ? 1 : 0;
    const k = (v) => 1 - Math.exp(-dt * v);
    main.ici += (dedans - main.ici) * k(dedans ? 4 : 1.4);
    const [fx, fy] = flane(reduit ? 3 : n / 1000), cx = fx * A * 0.8 * (1 - main.ici) + borne(nx, -0.5, 0.5) * A * main.ici, cy = fy * (1 - main.ici) + borne(ny, -0.5, 0.5) * main.ici;
    main.x += (cx - main.x) * k(3.6); main.y += (cy - main.y) * k(3.6);
    main.ox += (borne(cx / A * 2, -1, 1) - main.ox) * k(2.0); main.oy += (borne(cy * 2, -1, 1) - main.oy) * k(2.0);
    return dt;
  };

  const passe = (p, cible, w, h, images) => {
    gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, cible); gl.viewport(0, 0, w, h); gl.uniform2f(p.u.uRes, w, h);
    images.forEach(([nom, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[nom], i); });
    return p.u;
  };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  /* ---- un sujet : son programme, ses images, sa propre inertie */
  const creer = (S) => {
    const scene = programme(FS_SCENE(S)), tex = {}, main = { x: 0.25, y: 0.1, ici: 0, ox: 0, oy: 0, vise: (S.vise[0] + S.vise[1]) / 2, t: 0 }; let pret = false;
    const chargement = Promise.all(S.images.map(charger)).then(([a, b, c]) => { tex.objet = a; tex.relief = b; tex.faisceau = c; pret = true; }).catch((e) => console.error('[passions]', e));
    // le cadrage d'une image de telle taille : centre et hauteur visible
    const cadrer = (A) => { const large = borne((A - 0.7) / 1.0), ech = A > 1.7778 ? 1.7778 / A : 1; return { ech, cx: (S.portrait * (1 - large)) * (A < 1.7778 ? 1 : 0), cy: Math.min(0.5 - ech * 0.5 - 0.008, ech * 0.5 - S.haut) }; };
    const densite = (L, H) => Math.min(devicePixelRatio || 1, R.finesse, Math.sqrt(2.4e6 / (L * H)));
    // vue (facultative) : pendant une ouverture la toile couvre l'écran ; image, objet et carte disent où tombe chaque plan
    function dessiner(el, ctx, temps, vue) {
      const L = el.offsetWidth, H = el.offsetHeight; if (L < 2 || H < 2) return;
      if (!pret) { if (!el.dataset.noir) { ctx.fillStyle = '#050608'; ctx.fillRect(0, 0, el.width, el.height); el.dataset.noir = 1; } return; }
      qualite.active();
      const k = (vue ? vue.densite : densite(L, H)) * qualite.echelle, w = Math.round(L * k), h = Math.round(H * k), A = vue ? vue.image.w / vue.image.h : w / h;
      const dt = bouger(main, el, A, vue), t = reduit ? 5 : temps;
      // le cadrage : toute la hauteur ; en portrait, on se rapproche de l'objet
      const { ech, cx, cy } = cadrer(A);
      const foyer = [S.foyer[0] + cx * S.suit, S.foyer[1]];
      const lx = cx + main.x * ech, ly = cy - main.y * ech;
      // le projecteur se tourne vers la main, lentement et sans rebond
      const vise = borne(Math.atan2(lx - foyer[0], ly - foyer[1]), S.vise[0], S.vise[1]), doux = 1 - Math.exp(-dt * 1.9);
      main.vise += (vise - main.vise) * doux;

      const avant = gl.getParameter(gl.CURRENT_PROGRAM), j = jeu(w, h);
      gl.disable(gl.BLEND);
      let u = passe(scene, j.scene.f, w, h, [['uObjet', tex.objet], ['uRelief', tex.relief], ['uFaisceau', tex.faisceau]]);
      // passer de la toile au plan de l'image : centre X, Y et hauteur Z couverts par toute la toile
      const V = vue?.image || { x: L / 2, y: H / 2, w: L, h: H }, Z = ech * H / V.h, X = cx + (L / 2 - V.x) * ech / V.h, Y = cy + (H / 2 - V.y) * ech / V.h, AL = w / h;
      let obj = [0, 0, 1];
      if (vue?.objet) { const O = vue.objet, a = cadrer(O.w / O.h), zo = a.ech / O.h, z = ech / V.h, g = zo / z;
        obj = [a.cx + (V.x - O.x) * zo - cx * g, a.cy + (V.y - O.y) * zo - cy * g, g]; }
      gl.uniform3f(u.uObj, ...obj);
      const im = [borne((V.x - V.w / 2) / L), borne(1 - (V.y + V.h / 2) / H), borne((V.x + V.w / 2) / L), borne(1 - (V.y - V.h / 2) / H)], bords = (u) => gl.uniform4fv(u.uIm, im), fen = (u) => gl.uniform4f(u.uFen, V.x / L, 1 - V.y / H, V.w / L, V.h / H);
      const limiter = (a, b, c, d, l, m) => { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(a * l) - 1, Math.floor(b * m) - 1, Math.ceil((c - a) * l) + 3, Math.ceil((d - b) * m) + 3); };
      if (vue) limiter(...im, w, h);
      gl.uniform3f(u.uCadre, X, Y, Z); gl.uniform2f(u.uOeil, main.ox, -main.oy); gl.uniform2f(u.uLampe, lx, ly); gl.uniform2f(u.uFoyer, foyer[0], foyer[1]);
      gl.uniform1f(u.uVise, main.vise); gl.uniform1f(u.uTemps, t); gl.uniform1f(u.uAllume, R.lampe * (0.55 + 0.45 * main.ici) * (vue?.lumiere ?? 1)); gl.uniform1f(u.uLum, vue?.lumiere ?? 1); gl.uniform1f(u.uProf, R.profondeur); gl.uniform1f(u.uPouss, R.poussiere); tri();

      const ecran = (x, y) => [((x - X) / Z) / AL + 0.5, 0.5 - (y - Y) / Z];
      u = passe(pgm.rayons, j.rayons.f, j.rayons.w, j.rayons.h, [['uImage', j.scene.t]]);
      if (vue) limiter(...im, j.rayons.w, j.rayons.h);
      bords(u); fen(u); gl.uniform2fv(u.uA, ecran(foyer[0], foyer[1])); gl.uniform2fv(u.uB, ecran(lx, ly)); gl.uniform1f(u.uGraine, (t * 60) % 64); gl.uniform1f(u.uAllume, 0.35 + 0.65 * main.ici); tri();

      gl.disable(gl.SCISSOR_TEST);
      let src = j.scene.t;
      j.bas.forEach((s, i) => { u = passe(pgm.bas, s.f, s.w, s.h, [['uImage', src]]); bords(u); gl.uniform1f(u.uSeuil, i ? 0 : 0.55); tri(); src = s.t; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = j.bas.length - 2; i >= 0; i--) { const s = j.bas[i]; u = passe(pgm.haut, s.f, s.w, s.h, [['uImage', j.bas[i + 1].t]]); bords(u); gl.uniform1f(u.uDose, 0.92); tri(); }
      gl.disable(gl.BLEND);

      agrandir(toile, w, h);
      u = passe(pgm.fin, null, w, h, [['uImage', j.scene.t], ['uHalo', j.bas[0].t], ['uFlou', j.bas[Math.min(2, j.bas.length - 1)].t], ['uRayons', j.rayons.t]]);
      gl.uniform1f(u.uTemps, t); gl.uniform1f(u.uDoseH, R.halo / j.bas.length * 0.72); gl.uniform1f(u.uDoseR, R.rayons * 0.34); gl.uniform1f(u.uGrain, R.grain); gl.uniform3fv(u.uTrait, S.trait); gl.uniform3f(u.uSoleil, ...ecran(foyer[0], foyer[1]), S.soleil || 0);
      const F = vue?.carte || { x: L / 2, y: H / 2, w: L + 40, h: H + 40, rayon: 0 };
      bords(u); fen(u); gl.uniform4f(u.uCarte, F.x / L, 1 - F.y / H, F.w / L, F.h / H); gl.uniform1f(u.uCoin, F.rayon * k); tri();
      gl.useProgram(avant); gl.activeTexture(gl.TEXTURE0);

      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      ctx.globalCompositeOperation = 'copy'; ctx.drawImage(toile, 0, toile.height - h, w, h, 0, 0, w, h); ctx.globalCompositeOperation = 'source-over';
    }
    return { dessiner, chargement, main, densite };
  };
  const musique = creer(SUJETS.musique), jeux = creer(SUJETS.jeux), japon = creer(SUJETS.japon);
  return { sujets: [musique, jeux, japon], qualite, chargement: Promise.all([musique.chargement, jeux.chargement, japon.chargement]) };
}
