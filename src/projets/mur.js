// Le bandeau des projets : une vidéo, dessinée comme sur un écran cathodique.
import { VS_PLEIN, creerProgramme, poserTriangle, reglerTexture } from '../coeur/webgl.js';
import { reglerQualite } from '../coeur/qualite.js';
import { REELS } from './reels.js';
import { FS_COULEURS, FS_MUR, VS_MUR } from './shaders.js';

const PIXELS = 24e5, PAR_IMAGE = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

export function creerMur({ canvas, section, gsap, ScrollTrigger, dossier, onProject, onEnv, onProgress }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, depth: false, powerPreference: 'high-performance' });
  const ecran = gl && creerProgramme(gl, VS_MUR, FS_MUR, 'mur'); if (!ecran) return null;
  poserTriangle(gl);
  const image = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, image);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([3, 3, 4, 255])); reglerTexture(gl);

  /* ---- la vidéo */
  const video = document.createElement('video');
  Object.assign(video, { muted: true, playsInline: true, loop: true, preload: 'none', crossOrigin: 'anonymous' }); video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
  let format = null, reel = REELS.paysage, vl = 0, vh = 0, aImage = false, neuve = true, chargee = false, actif = false, enPause = false;
  if (PAR_IMAGE) { const suivante = () => { neuve = true; video.requestVideoFrameCallback(suivante); }; video.requestVideoFrameCallback(suivante); }
  const jouer = () => { charger(); video.play()?.catch?.(() => {}); };
  function choisir(f) {
    if (f === format) return;
    const instant = format ? video.currentTime : 0; format = f; reel = REELS[f]; if (!chargee) return;
    // sur une machine modeste, une vidéo deux fois plus petite et à 30 images/s : à la taille où elle est affichée, elle se vaut
    video.src = dossier + (qualite.niveau >= 2 ? reel.leger : reel.src); video.preload = 'auto';
    if (instant) video.addEventListener('loadedmetadata', () => { video.currentTime = instant; }, { once: true });
    if (actif && !enPause) jouer();
  }
  function charger() { if (chargee) return; chargee = true; const f = format; format = null; choisir(f); }
  const quandPrete = (evenement, etat, fn) => { if (video.readyState >= etat) fn(); else video.addEventListener(evenement, fn, { once: true }); };

  /* ---- les tailles */
  const qualite = reglerQualite('mur', { poids: 0.5, max: 4, change: () => dimensionner() });
  let L = 0, H = 0, k = 1;
  function dimensionner() {
    const w = canvas.clientWidth, h = canvas.clientHeight; k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(PIXELS / Math.max(1, w * h))) * qualite.echelle;
    const l = Math.max(2, Math.round(w * k)), m = Math.max(2, Math.round(h * k)); if (l !== L || m !== H) { L = canvas.width = l; H = canvas.height = m; }
    choisir(w / Math.max(1, h) < 0.85 ? 'portrait' : 'paysage'); dessiner(0);
  }
  // la vidéo recadrée pour couvrir le bandeau (comme object-fit: cover)
  const cadrage = (a) => { const b = (vl || reel.w) / (vh || reel.h); return a > b ? [1, b / a] : [a / b, 1]; };

  /* ---- ce que la vidéo raconte : quel projet, quel fond */
  let projet = -1, ambiance = '', clair = 0, temps = 0;
  function suivre() {
    const t = video.currentTime || 0, n = reel.debuts.findLastIndex((d) => d <= t + 0.001); if (n !== projet) { projet = n; onProject?.(n); }
    const a = reel.ambiances.findLast(([d]) => d <= t + 0.001)[1]; if (a !== ambiance) { ambiance = a; onEnv?.(a); }
    onProgress?.(t, projet);
  }
  // la dernière image de la vidéo, envoyée une seule fois
  function recevoirImage() {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, image);
    if (video.readyState >= 2 && (neuve || !PAR_IMAGE)) {
      neuve = false;
      try {
        if (video.videoWidth === vl && video.videoHeight === vh) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, video);
        else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); vl = video.videoWidth; vh = video.videoHeight; }
        aImage = true;
      } catch { /* image pas encore lisible */ }
    }
  }
  function dessiner(dt) {
    temps += dt; recevoirImage();
    clair += ((ambiance === 'white' ? 1 : 0) - clair) * Math.min(1, dt * 5);
    const { u } = ecran; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, L, H); gl.useProgram(ecran.programme);
    gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uRes, L, H); gl.uniform2f(u.uCov, ...cadrage(L / H)); gl.uniform1f(u.uTime, temps); gl.uniform1f(u.uDpr, k); gl.uniform1f(u.uHave, aImage ? 1 : 0); gl.uniform1f(u.uClair, clair);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (chargee) suivre();
  }

  /* ---- les couleurs du rétroéclairage : réduites par la carte graphique, relues plus tard, sans jamais l'attendre */
  let couleurs = null, lecture = null;
  function demanderCouleurs(N, M, rapport) {
    if (lecture) return; recevoirImage(); if (!aImage) return;      // la lueur se voit avant le bandeau : elle a besoin d'images fraîches même quand lui est encore caché
    if (!couleurs) {
      const p = creerProgramme(gl, VS_PLEIN, FS_COULEURS, 'mur'); if (!p) return;
      const t = gl.createTexture(), f = gl.createFramebuffer(), b = gl.createBuffer(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, M, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); reglerTexture(gl);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, N * M * 4, gl.STREAM_READ); couleurs = { p, f, b, px: new Uint8Array(N * M * 4) };
    }
    const { p, f, b } = couleurs; gl.useProgram(p.programme); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, N, M); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, image);
    gl.uniform1i(p.u.uTex, 0); gl.uniform2f(p.u.uCases, N, M); gl.uniform2f(p.u.uCov, ...cadrage(rapport)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.readPixels(0, 0, N, M, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    lecture = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  function recevoirCouleurs() {
    if (!lecture) return null;
    const etat = gl.clientWaitSync(lecture, 0, 0); if (etat === gl.TIMEOUT_EXPIRED || etat === gl.WAIT_FAILED) return null;
    gl.deleteSync(lecture); lecture = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, couleurs.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, couleurs.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    return couleurs.px;
  }

  dimensionner(); new ResizeObserver(dimensionner).observe(canvas);
  ScrollTrigger.create({ trigger: section, start: 'top bottom+=150%', end: 'bottom top-=100%', onEnter: charger, onEnterBack: charger });
  ScrollTrigger.create({ trigger: section, start: 'top bottom+=60%', end: 'bottom top', onToggle: (e) => { actif = e.isActive; if (actif && !enPause) jouer(); else video.pause(); } });
  // le bandeau est préparé un peu avant d'arriver à l'écran, mais il n'est redessiné en continu que lorsqu'on le voit
  let vu = false; new IntersectionObserver(([e]) => { vu = e.isIntersecting; }, { rootMargin: '120px 0px' }).observe(canvas);
  gsap.ticker.add((_, ms) => { if (!actif || enPause) return; if (vu) { qualite.active(); dessiner(Math.min(ms, 40) / 1000); } else if (chargee) suivre(); });

  const aller = (t) => { charger(); quandPrete('loadedmetadata', 1, () => { video.currentTime = ((t % reel.duree) + reel.duree) % reel.duree; }); };
  return {
    amorcer: () => new Promise((ok) => { charger(); quandPrete('loadeddata', 2, () => { neuve = true; dessiner(0); ok(); }); }),
    instant: () => (video.readyState >= 2 ? video.currentTime : -1), demanderCouleurs, recevoirCouleurs,
    debutDe: (n) => reel.debuts[n] ?? 0, sauter: (n) => aller((reel.debuts[n] ?? 0) + 0.001), aller,
    get duree() { return reel.duree; }, get projet() { return Math.max(0, projet); },
    pause(oui) { enPause = oui; if (oui) video.pause(); else if (actif) jouer(); },
    photo(cv) { dessiner(0); cv.width = L; cv.height = H; cv.getContext('2d').drawImage(canvas, 0, 0); return cv; },
  };
}
