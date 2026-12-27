// La scène du contact : la simulation de l'eau, le ballon, la souris, et l'enchaînement des passes.
import { borne, hautDansPage } from '../coeur/outils.js';
import { creerProgramme, poserTriangle, reglerTexture } from '../coeur/webgl.js';
import { reglerQualite } from '../coeur/qualite.js';
import { creerBallon } from './ballon.js';
import { creerEclairage, creerLumiere } from './eclairage.js';
import { BASSIN, CHUTES, DIST, EAU, FOND, GOUTTES, NIVEAUX, OEIL, REGLAGES, REPOS } from './reglages.js';
import { FS_BAS, FS_GOUTTES, FS_HAUT, FS_OPTIQUE, FS_SCENE, FS_VAGUES, VS, VS_GOUTTES } from './shaders.js';

export function creerContact({ section, reduit = false }) {
  const cv = section.querySelector('[data-contact-scene]'), devant = section.querySelector('[data-contact-devant]'), prise = section.querySelector('[data-ballon]'); if (!cv) return null;
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const secours = () => { section.classList.add('contact--simple'); return null; };             // sans WebGL : un simple dégradé
  if (!gl) return secours();
  const programme = (fs, vs = VS) => { const p = creerProgramme(gl, vs, fs, 'contact'); return p && { pr: p.programme, u: p.u }; };
  const P = { vagues: programme(FS_VAGUES), scene: programme(FS_SCENE), gouttes: programme(FS_GOUTTES, VS_GOUTTES), bas: programme(FS_BAS), haut: programme(FS_HAUT), optique: programme(FS_OPTIQUE) };
  if (Object.values(P).some((p) => !p)) return secours();
  const plein = gl.createVertexArray(), semis = gl.createVertexArray(), tampon = gl.createBuffer();
  gl.bindVertexArray(plein); poserTriangle(gl);
  gl.bindVertexArray(semis); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferData(gl.ARRAY_BUFFER, GOUTTES * 16, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(plein);
  const f32 = !!gl.getExtension('EXT_color_buffer_float'), large = f32 || !!gl.getExtension('EXT_color_buffer_half_float'), fin32 = f32 && !!gl.getExtension('OES_texture_float_linear');

  const cible = () => ({ t: gl.createTexture(), f: gl.createFramebuffer(), w: 0, h: 0 });
  const tailler = (c, w, h, precis = false) => {
    if (c.w === w && c.h === h) return; c.w = w; c.h = h;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t);
    if (precis) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
    else if (large) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    reglerTexture(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.t, 0);
  };
  const scene = cible(), bas = Array.from({ length: NIVEAUX }, cible), haut = Array.from({ length: NIVEAUX - 1 }, cible), eau = [cible(), cible()];
  const simule = large && !reduit, lumiere = creerLumiere(), eclairage = creerEclairage({ section, repere: cv, avant: devant });
  // l'eau repart plate si sa finesse change ; ça n'arrive qu'une fois, en tout début de scène
  let bassin = null;
  const remplir = () => { const e = EAU(qualite.niveau); if (!simule || bassin?.maille === e.maille) { bassin = e; return; } bassin = e; gl.disable(gl.SCISSOR_TEST); for (const c of eau) { tailler(c, e.maille, e.maille, fin32); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } };

  // la peinture
  const tex = gl.createTexture(); let pret = 0, charge = false, demande = false;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([150, 30, 20, 255]));
  const charger = () => {
    if (demande) return; demande = true;
    const im = new Image(); im.decoding = 'async';
    im.onload = async () => {
      lumiere.charger(im);
      const b = await createImageBitmap(im, { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' }).catch(() => im);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
      reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR, bord: gl.MIRRORED_REPEAT });
      charge = true; if (reduit) { pret = 1; peindre(); }
    };
    im.src = REGLAGES.texture;
  };

  let w = 1, h = 1, k = 1, r = 200, ecran = 800, sol = 480, B = 0, fin = 0, t = 20, eclat = 0, glisse = 0, vise = 0, tw = 0, th = 0, reste = 0, resteEau = 0, perdu = false;
  const qualite = reglerQualite('contact', { poids: 2.6, change: () => { remplir(); if (w > 1) dimensionner(); } }); remplir();
  let y0 = 0, y1 = 1;                                            // bande visible de la section, en px depuis son bas : on ne calcule qu'elle
  const cam = [0, 0, 1, 0], ballon = creerBallon(), vu = { x: 0, y: FOND, z: DIST };
  const G = new Float32Array(GOUTTES * 8), vues = new Float32Array(GOUTTES * 4); let nG = 0, tourG = 0;    // x, y, z, taille, vx, vy, vz, vivante
  const file = [], chutes = new Float32Array(CHUTES * 4);        // les impacts attendent leur tour, aucun n'est perdu
  const goutte = (x, y, z, s, vx, vy, vz) => { G.set([x, y, z, s, vx, vy, vz, 1], tourG * 8); tourG = (tourG + 1) % GOUTTES; };
  const impact = (x, z, rayon, force) => { if (file.length < 160) file.push([x, z, rayon, force]); };
  const gerbe = (n, v, x = ballon.x, rayon = 0.8) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, c = Math.cos(a), s = Math.sin(a), e = 0.45 + Math.random() * 0.75, u = v * e; goutte(x + c * rayon, 0.02, DIST + s * rayon * 0.9 - 0.12, 0.010 + Math.random() ** 3 * 0.042, c * u * 0.42 + ballon.vx * 0.25, u * (0.55 + Math.random() * 0.5), s * u * 0.32); } };
  let egoutte = 0;
  ballon.choc = (quoi, v) => {
    if (v < 1.3) return;
    if (quoi === 'entre') { gerbe(Math.min(46, Math.round(v * 4)), Math.min(v, 14) * 0.62, ballon.x, 0.6); impact(ballon.x, DIST, 0.55, -Math.min(0.30, v * 0.026)); eclat = Math.min(1, eclat + v * 0.03); }
    if (quoi === 'perce') { gerbe(Math.min(40, Math.round(v * 5)), Math.min(v, 12) * 0.62); impact(ballon.x, DIST, 0.8, Math.min(0.26, v * 0.03)); eclat = Math.min(1, eclat + v * 0.05); }
    if (quoi === 'sort') { gerbe(Math.min(18, Math.round(v * 2)), v * 0.5, ballon.x, 0.35); egoutte = 0.9; }
  };

  // ------------------------------------------------ la souris
  const monde = (x, y) => [(x - cam[0]) / cam[2] * DIST, OEIL + (y - cam[1]) / cam[2] * DIST];       // un point de l'écran, dans le plan du ballon
  let trait = null, main = null, vueLe = 0;
  if (!reduit) {
    section.addEventListener('pointermove', (e) => {
      const q = cv.getBoundingClientRect(), x = e.clientX - q.left, y = q.bottom - e.clientY; vise = (x / w - 0.5) * 0.5;
      if (ballon.tenu || e.pointerType === 'touch') { main = null; return; }
      const sous = cam[1] - y; if (sous < cam[2] * OEIL / (BASSIN[1] + BASSIN[3] - 1)) { main = null; return; }
      const d = OEIL * cam[2] / sous, p = [cam[3] + ((x - cam[0]) / cam[2] - cam[3] / DIST) * d, d], n = performance.now();
      if (main && n - vueLe < 160) {
        if (trait) { trait[2] = p[0]; trait[3] = p[1]; trait[4] += Math.hypot(e.movementX, e.movementY); } else trait = [main[0], main[1], p[0], p[1], Math.hypot(e.movementX, e.movementY)];
        const dx = p[0] - main[0], loin = Math.hypot(p[0] - ballon.x, (p[1] - DIST) * 0.7);                  // un geste tout près le pousse un peu
        if (loin < 1.7 && Math.abs(ballon.y - REPOS) < 0.8) ballon.vx += borne(dx, -0.4, 0.4) * 0.5 * (1.7 - loin);
      }
      main = p; vueLe = n;
    }, { passive: true });
    const viser = (e) => { const q = cv.getBoundingClientRect(); return monde(borne(e.clientX, 0, innerWidth) - q.left, q.bottom - borne(e.clientY, 0, innerHeight)); };
    const placer = (e) => { const [x, y] = viser(e), b = ballon.tenu; b.x = borne(x - b.prise[0], -ballon.mur, ballon.mur); const c = y - b.prise[1]; b.y = Math.min(ballon.plafond, c < REPOS ? REPOS - (REPOS - c) * 1.15 : c); };  // sous l'eau, la main va un peu plus profond que l'écran
    prise.addEventListener('pointerdown', (e) => {
      if (e.button || !ballon.libre) return; e.preventDefault(); e.stopPropagation(); prise.setPointerCapture(e.pointerId);
      const [x, y] = viser(e); let ox = x - ballon.x, oy = y - ballon.y; const n = Math.hypot(ox, oy); if (n > 0.95) { ox *= 0.95 / n; oy *= 0.95 / n; }
      ballon.tenu = { x: ballon.x, y: ballon.y, prise: [ox, oy] }; placer(e); section.classList.add('ballon-tenu'); delete prise.dataset.cursor; document.querySelector('.cursor')?.classList.remove('has-label');
    });
    prise.addEventListener('pointermove', (e) => { if (ballon.tenu) placer(e); });
    const lacher = () => { if (!ballon.tenu) return; ballon.tenu = null; section.classList.remove('ballon-tenu'); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) prise.addEventListener(n, lacher);
    addEventListener('blur', lacher);
  }
  const form = section.querySelector('[data-form]'), copie = section.querySelector('[data-copy]'), note = section.querySelector('[data-note]');
  const enfoncer = (v) => { eclat = Math.min(1.4, eclat + 0.5); if (!reduit && ballon.libre && !ballon.tenu && ballon.y < 1.2) ballon.vy -= v; };
  let cote = 1, frappe = 0;
  form?.addEventListener('input', () => { const n = performance.now(); if (n - frappe < 70 || reduit) return; frappe = n; cote = -cote; impact(ballon.x + cote * (1.3 + Math.random() * 1.8), DIST - 0.6 - Math.random() * 2.2, 0.16, -0.10); });
  copie?.addEventListener('click', () => enfoncer(6));
  form?.addEventListener('submit', () => { enfoncer(13); if (note) { const avant = note.textContent; note.textContent = "Votre messagerie s'ouvre, le message est prêt."; setTimeout(() => { note.textContent = avant; }, 7000); } });
  cv.addEventListener('webglcontextlost', () => { perdu = true; devant.style.display = 'none'; section.querySelector('.contact__lumiere')?.remove(); secours(); });

  // ------------------------------------------------ le dessin
  const dessiner = (p, c, textures) => {
    gl.useProgram(p.pr); gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.f : null); const W = c ? c.w : cv.width, H = c ? c.h : cv.height; gl.viewport(0, 0, W, H);
    if (c === eau[0] || c === eau[1]) gl.disable(gl.SCISSOR_TEST); else { gl.enable(gl.SCISSOR_TEST); const a = Math.floor(y0 / h * H), b = Math.ceil(y1 / h * H); gl.scissor(0, a, W, Math.max(1, b - a)); }
    textures.forEach(([nom, tx], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(p.u[nom], i); });
  };
  const trait3 = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  function onduler(dt) {
    resteEau = Math.min(resteEau + dt, 0.05); const { pas, maille } = bassin, n = Math.floor(resteEau / pas); if (!n) return; resteEau -= n * pas;
    const u = P.vagues.u, de = [vu.x, vu.y, vu.z], a = [ballon.x, ballon.y - ballon.niveau, DIST];
    for (let i = 0; i < n; i++) {
      dessiner(P.vagues, eau[1], [['uA', eau[0].t]]);
      chutes.fill(0); file.splice(0, CHUTES).forEach((c, j) => chutes.set(c, j * 4));
      const m = (f) => de.map((v, j) => v + (a[j] - v) * f), s = trait && [trait[0] + (trait[2] - trait[0]) * i / n, trait[1] + (trait[3] - trait[1]) * i / n, trait[0] + (trait[2] - trait[0]) * (i + 1) / n, trait[1] + (trait[3] - trait[1]) * (i + 1) / n];
      gl.uniform4fv(u.uChutes, chutes); gl.uniform4fv(u.uTrait, s || [0, 0, 0, 0]); gl.uniform2f(u.uTraitF, 0.17, trait ? borne(0.025 + trait[4] * 0.0016, 0, 0.085) : 0);
      gl.uniform3fv(u.uB0, m(i / n)); gl.uniform3fv(u.uB1, m((i + 1) / n)); gl.uniform1f(u.uDt, pas); gl.uniform1f(u.uC, REGLAGES.vagues); gl.uniform1f(u.uMaille, maille); trait3(); eau.reverse();
    }
    [vu.x, vu.y, vu.z] = a; trait = null;
  }
  const deformer = () => { const [a, b] = ballon.axe, p = 1 / (1 - ballon.q / 2), d = 1 / (1 + ballon.q) - p; return [p + d * a * a, d * a * b, p + d * b * b, p]; };
  function peindre() {
    if (perdu) return; const by = reduit ? REPOS : ballon.y, faces = lumiere.calculer(ballon.rot);
    let u = P.scene.u; dessiner(P.scene, scene, [['uTex', tex], ['uEau', simule ? eau[0].t : tex]]);
    gl.uniform2f(u.uTaille, w, h); gl.uniform4fv(u.uCam, cam); gl.uniform1f(u.uT, t); gl.uniform1f(u.uSim, simule ? 1 : 0); gl.uniform1f(u.uMaille, bassin.maille); gl.uniform3f(u.uB, ballon.x, by, DIST); gl.uniform4fv(u.uDef, deformer()); gl.uniformMatrix3fv(u.uRot, false, ballon.rot); gl.uniform1f(u.uEclat, eclat); gl.uniform1f(u.uPret, pret); gl.uniform3fv(u.uL, faces); trait3();
    if (nG) {
      dessiner(P.gouttes, scene, []); u = P.gouttes.u; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(semis); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vues, 0, nG * 4);
      gl.uniform2f(u.uTaille, w, h); gl.uniform4fv(u.uCam, cam); gl.uniform1f(u.uK, scene.h / h); gl.uniform3f(u.uB, ballon.x, by, DIST); gl.drawArrays(gl.POINTS, 0, nG); gl.bindVertexArray(plein); gl.disable(gl.BLEND);
    }
    u = P.bas.u; let a = scene;
    bas.forEach((b, i) => { dessiner(P.bas, b, [['uA', a.t]]); gl.uniform2f(u.uPx, 1 / a.w, 1 / a.h); gl.uniform1f(u.uSeuil, i === 1 ? 0.22 : 0); trait3(); a = b; });
    u = P.haut.u;
    for (let i = NIVEAUX - 2; i >= 1; i--) { const petit = i === NIVEAUX - 2 ? bas[NIVEAUX - 1] : haut[i + 1]; dessiner(P.haut, haut[i], [['uA', bas[i].t], ['uB', petit.t]]); gl.uniform2f(u.uPx, 1 / petit.w, 1 / petit.h); gl.uniform1f(u.uPart, 0.95); trait3(); }
    u = P.optique.u; dessiner(P.optique, null, [['uA', scene.t], ['uB', haut[1].t], ['uC', bas[0].t]]);
    gl.uniform2f(u.uTaille, w, h); gl.uniform4fv(u.uCam, cam); gl.uniform1f(u.uT, t); gl.uniform1f(u.uHalo, REGLAGES.halo * 0.30); gl.uniform1f(u.uFranges, REGLAGES.franges); gl.uniform1f(u.uGrain, REGLAGES.grain); gl.uniform1f(u.uEclat, eclat); trait3();
    // sous l'eau, l'encre avale la lumière ; un choc l'avive
    const sorti = borne((by + 1.1) / 1.5), force = pret * sorti * sorti * (3 - 2 * sorti) * (1 + 0.6 * eclat);
    eclairage?.peindre({ cx: cam[0] + ballon.x * r, cy: h - (cam[1] + (by - OEIL) * r), r, w, haut: Math.max(0, h - y1), bas: h - y0, sol: h - sol, force, faces, t, qualite: qualite.echelle });
  }
  // Le ballon passe devant la page : on recopie son disque, déjà éclairé, dans un petit canvas posé au-dessus du texte.
  const c2 = devant.getContext('2d'); let montre = false, dispo = false, cote2 = 0;
  function avancer() {
    // son contour exact à l'écran, déformation et perspective comprises
    const [a, b_, c, z] = deformer(), C = [cam[3] - ballon.x, OEIL - ballon.y, -DIST], E = [a * C[0] + b_ * C[1], b_ * C[0] + c * C[1], z * C[2]], L = Math.hypot(...E), R = Math.sqrt(1 - 1 / (L * L)), n = E.map((v) => v / L);
    const l = Math.hypot(n[0], n[2]) || 1, U = [n[2] / l, 0, -n[0] / l], V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]], [ax, ay] = ballon.axe, s = 1 + ballon.q, p = 1 - ballon.q / 2, pts = []; let hautY = -1e9;
    for (let i = 0; i < 56; i++) {
      const an = i / 56 * 6.28318, co = Math.cos(an) * R, si = Math.sin(an) * R, q = [0, 1, 2].map((j) => n[j] / L + U[j] * co + V[j] * si), d = (q[0] * ax + q[1] * ay) * (s - p);
      const X = ballon.x + q[0] * p + ax * d, Y = ballon.y + q[1] * p + ay * d, Z = DIST + q[2] * p, x = cam[0] + cam[2] * ((X - cam[3]) / Z + cam[3] / DIST), y = cam[1] + cam[2] * (Y - OEIL) / Z; pts.push([x, h - y]); hautY = Math.max(hautY, y);
    }
    const cx = cam[0] + ballon.x * r, cy = h - (cam[1] + (ballon.y - OEIL) * r), oui = hautY > sol - 14 && ballon.y > -1;
    prise.style.transform = `translate3d(${(cx - r).toFixed(1)}px,${(cy - r).toFixed(1)}px,0)`;
    const pr = ballon.libre && ballon.y > -1.1; if (pr !== dispo) { dispo = pr; prise.classList.toggle('est-la', pr); }
    if (oui !== montre) { montre = oui; devant.style.visibility = oui ? 'visible' : 'hidden'; } if (!oui) return;
    const S = Math.ceil(r * 2.7), e = cv.width / w, x0 = Math.round(cx - S / 2), yh = Math.round(cy - S / 2), N = Math.round(S * e);
    if (cote2 !== N) { cote2 = N; devant.width = devant.height = N; devant.style.width = devant.style.height = S + 'px'; }
    devant.style.transform = `translate3d(${x0}px,${yh}px,0)`;
    const zf = DIST - Math.sqrt(Math.max(0, 1 - Math.min(1, ballon.y * ballon.y))), ligne = ballon.y < 1 ? h - (cam[1] - cam[2] * OEIL / zf) : 1e6;      // en dessous, c'est l'eau
    c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = 'source-over'; c2.clearRect(0, 0, N, N); c2.save(); c2.beginPath(); c2.rect(0, 0, N, (ligne - yh) * e); c2.clip(); c2.beginPath();
    pts.forEach(([x, y], i) => { const ux = cx - x, uy = cy - y, d = Math.hypot(ux, uy) || 1; c2[i ? 'lineTo' : 'moveTo']((x + ux / d * 0.8 - x0) * e, (y + uy / d * 0.8 - yh) * e); }); c2.closePath(); c2.clip();
    c2.drawImage(cv, x0 * e, yh * e, N, N, 0, 0, N, N); c2.restore();
  }
  function dimensionner() {
    k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(REGLAGES.pixels / Math.max(1, w * Math.min(h, ecran + 200)))) * qualite.echelle;
    const W = Math.max(8, Math.round(w * k)), Hh = Math.max(8, Math.round(h * k));
    if (W !== tw || Hh !== th) { tw = cv.width = W; th = cv.height = Hh; }
    tailler(scene, W, Hh); bas.forEach((b, i) => tailler(b, Math.max(2, W >> (i + 1)), Math.max(2, Hh >> (i + 1)))); haut.forEach((b, i) => tailler(b, bas[i].w, bas[i].h));
  }
  function pleuvoir(dt) {
    if (egoutte > 0 && ballon.y > 0.9) { egoutte -= dt; if (Math.random() < dt * 34) goutte(ballon.x + (Math.random() - 0.5) * 0.9, ballon.y - 0.95, DIST - 0.25, 0.012 + Math.random() * 0.02, ballon.vx * 0.6, ballon.vy * 0.6, 0); }
    nG = 0;
    for (let i = 0; i < GOUTTES; i++) {
      const q = i * 8; if (!G[q + 7]) continue;
      G[q + 5] -= REGLAGES.gravite * dt; for (let j = 0; j < 3; j++) G[q + j] += G[q + 4 + j] * dt;
      if (G[q + 1] < 0) { G[q + 7] = 0; impact(G[q], G[q + 2], 0.07 + G[q + 3], -G[q + 3] * 1.8); continue; }
      vues.set([G[q], G[q + 1], G[q + 2], G[q + 3]], nG++ * 4);
    }
  }
  return {
    mesurer(v) {
      w = cv.clientWidth; h = cv.clientHeight; ecran = v; if (!w || !h) return;
      sol = parseFloat(getComputedStyle(section.querySelector('.foot')).paddingTop) || 480;     // la place laissée libre sous le formulaire
      B = hautDansPage(section); fin = B + section.offsetHeight;
      r = Math.min(w * 0.29, sol * 0.40);                                                       // rayon du ballon, en px
      cam[0] = w / 2; cam[1] = sol * 0.58; cam[2] = r * DIST; ballon.mur = Math.max(0.2, w / 2 / r - 1.02); ballon.plafond = OEIL + (h - cam[1]) / r - 1.05;
      prise.style.width = prise.style.height = 2 * r + 'px'; y0 = 0; y1 = h;
      dimensionner(); eclairage?.relever(); if (reduit) { charger(); peindre(); }
    },
    lacher() {},
    maj(y, v, _, dt) {
      if (reduit || perdu) return;
      if (y + v * 2.5 > B) charger();
      if (y + v < B || y > fin) { eclairage?.partir(); if (ballon.libre) { ballon.reposer(); G.fill(0); nG = 0; avancer(); } return; }
      t += dt; if (charge) pret = Math.min(1, pret + dt * 1.5);
      if (!ballon.libre && charge && y + v > fin - sol * 0.5) ballon.libre = true;             // on arrive en bas : on le lâche
      reste = Math.min(reste + dt, 0.05); while (reste >= 1 / 240) { ballon.pas(1 / 240, t); reste -= 1 / 240; }
      pleuvoir(dt); glisse += (vise - glisse) * (1 - Math.exp(-dt * 2)); cam[3] = glisse; eclat *= Math.exp(-dt * 1.7);
      qualite.active();
      y0 = borne(fin - (y + v) - 140, 0, h - 1); y1 = borne(fin - y + 140, y0 + 1, h);
      if (simule) onduler(dt); peindre(); avancer();
    },
    prechauffer() { try { dimensionner(); if (simule) onduler(0.02); peindre(); } catch { /* rien */ } },
    ballon,
  };
}
