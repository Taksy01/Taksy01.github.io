// Écrit le texte de Présentation : au scroll (avancer), ou tout seul (jouer).
import { VS_PLEIN, creerProgramme, poserTriangle, reglerTexture } from '../coeur/webgl.js';
import { FS_MANIFESTE } from './manifeste.shader.js';

const LARGEURS = [
  [62.5, 'ultra-condensed'],
  [75, 'extra-condensed'],
  [87.5, 'condensed'],
  [100, 'normal'],
  [112.5, 'semi-expanded'],
  [125, 'expanded'],
  [150, 'extra-expanded'],
];
export function creerManifeste(el) {
  const estValeo = /^Valeo,?$/;
  el.innerHTML = el.textContent
    .trim()
    .split(/\s+/)
    .map((e) => `<span class="w${estValeo.test(e) ? ' is-hot' : ''}">${e}</span>`)
    .join(' ');
  el.classList.add('flip');
  const mots = [...el.querySelectorAll('.w')];
  const poser = () => el.classList.add('is-set');                       // sans WebGL : le vrai texte s'affiche
  const cv = document.createElement('canvas');
  cv.className = 'flip__cv';
  cv.setAttribute('aria-hidden', 'true');
  el.appendChild(cv);
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false });
  const p = gl && creerProgramme(gl, VS_PLEIN, FS_MANIFESTE, 'manifeste');
  if (!p) {
    cv.remove();
    poser();
    return { jouer: poser, prechauffer() {}, avancer(t) { if (t > 0) poser(); } };
  }
  const { programme, u } = p; poserTriangle(gl);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  reglerTexture(gl, { reduction: gl.LINEAR_MIPMAP_LINEAR });
  const toile = document.createElement('canvas');
  const ctx = toile.getContext('2d');
  let mesures = null;
  let cle = '';
  const mesurer = () => {
    const t = getComputedStyle(el);
    const r = parseFloat(t.fontSize);
    const o = Math.min(2, devicePixelRatio || 1);
    const s = Math.round(r * 0.5);
    const c = el.clientWidth;
    const m = el.clientHeight;
    const h = `${c}x${m}@${r}x${o}`;
    if (mesures && h === cle) {
      return;
    }
    cle = h;
    const g = Math.round((c + s * 2) * o);
    const _ = Math.round((m + s * 2) * o);
    // le canvas tombe pile sur les pixels de l'écran (dx, dy : le petit reste) : le texte y est aussi net que du vrai texte
    const boite = el.getBoundingClientRect();
    const partie = el.closest('section').getBoundingClientRect();
    const reste = (x) => (Math.round(x * o) - x * o) / o;
    const dx = reste(boite.left);
    const dy = reste(boite.top - partie.top);
    Object.assign(cv.style, { left: `${dx - s}px`, top: `${dy - s}px`, width: `${g / o}px`, height: `${_ / o}px` });
    cv.width = g;
    cv.height = _;
    toile.width = g;
    toile.height = _;
    const v = parseFloat(t.fontStretch) || 100;
    const y = LARGEURS.reduce((e, t) => (Math.abs(t[0] - v) < Math.abs(e[0] - v) ? t : e))[1];
    ((e) => {
      e.font = `${t.fontWeight} ${r * o}px ${t.fontFamily}`;
      if ('fontStretch' in e) {
        e.fontStretch = y;
      }
      if ('letterSpacing' in e) {
        e.letterSpacing = `${(parseFloat(t.letterSpacing) || 0) * o}px`;
      }
      e.textBaseline = 'alphabetic';
    })(ctx);
    const b = ctx.measureText('Hg');
    const x = b.fontBoundingBoxAscent ?? r * o * 0.9;
    const S = b.fontBoundingBoxDescent ?? r * o * 0.22;
    const C = Math.max(3.2, r * 0.072);
    const w = [];
    let T = Infinity;
    let E = -Infinity;
    const D = (e) => {
      ctx.filter = e ? `blur(${(C * 1.6 * o).toFixed(1)}px)` : 'none';
      for (const t of mots) {
        const r = t.getBoundingClientRect();
        const n = Math.round((r.top - boite.top - dy + s) * o + x * ((r.height * o) / (x + S)));
        ctx.fillStyle = e ? '#00f' : t.classList.contains('is-hot') ? '#0f0' : '#f00';
        ctx.fillText(t.textContent, (r.left - boite.left - dx + s) * o, n);
      }
    };
    ctx.clearRect(0, 0, g, _);
    ctx.globalCompositeOperation = 'lighter';
    D(false);
    D(true);
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    for (const e of mots) {
      if (!w.some((t) => Math.abs(t - e.offsetTop) < 2)) {
        w.push(e.offsetTop);
      }
      T = Math.min(T, e.offsetLeft);
      E = Math.max(E, e.offsetLeft + e.offsetWidth);
    }
    w.sort((e, t) => e - t);
    const O = w.length > 1 ? w[1] - w[0] : m;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, toile);
    gl.generateMipmap(gl.TEXTURE_2D);
    const k = 0.2;
    const A = 0.95;
    mesures = {
      W: g,
      H: _,
      k: o,
      pad: [s - dx, s - dy],
      P: C,
      line0: w[0] - O * 0.15,
      lineH: O,
      stag: k,
      width: Math.max(1, E),
      sweep: A,
      end: (w.length - 1) * k + A + 0.09 + 0.42 + 0.5 + 0.05,
    };
  };
  const dessiner = (e) => {
    gl.viewport(0, 0, mesures.W, mesures.H);
    gl.useProgram(programme);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(u.uMask, 0);
    gl.uniform2f(u.uSize, mesures.W, mesures.H);
    gl.uniform1f(u.uK, mesures.k);
    gl.uniform2f(u.uPad, ...mesures.pad);
    gl.uniform1f(u.uP, mesures.P);
    gl.uniform1f(u.uT, e);
    gl.uniform1f(u.uLine0, mesures.line0);
    gl.uniform1f(u.uLineH, mesures.lineH);
    gl.uniform1f(u.uStag, mesures.stag);
    gl.uniform1f(u.uWidth, mesures.width);
    gl.uniform1f(u.uSweep, mesures.sweep);
    gl.uniform3f(u.uInk, 0.047, 0.051, 0.067);
    gl.uniform3f(u.uHot, 1, 0.251, 0.18);                             // les mêmes encres que .manifesto .w
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  let etat = 'idle';
  let avance = -1;
  let debut = 0;
  // la fenêtre change de taille : le texte est redessiné là où il en était. Le contexte est perdu : le vrai texte prend le relais
  new ResizeObserver(() => {
    if (etat === 'idle' || (etat === 'run' && avance < 0)) return;
    mesurer();
    dessiner(etat === 'done' ? mesures.end : avance * mesures.end);
  }).observe(el);
  cv.addEventListener('webglcontextlost', () => {
    cv.remove();
    poser();
  });
  const tourner = (e) => {
    const t = (e - debut) / 1000;
    dessiner(t);
    if (t < mesures.end) {
      requestAnimationFrame(tourner);
    } else {
      etat = 'done';
    }
  };
  return {
    prechauffer() {
      if (etat === 'idle') {
        mesurer();
        dessiner(-10);
      }
    },
    jouer() {
      if (etat === 'idle') {
        mesurer();
        etat = 'run';
        dessiner(-10);
        cv.style.opacity = '1';
        debut = performance.now();
        requestAnimationFrame(tourner);
      }
    },
    avancer(t) {
      if (t === avance) {
        return;
      }
      const n = avance;
      avance = t;
      if (t <= 0) {
        etat = 'idle';
        cv.style.opacity = '0';
        return;
      }
      if (!mesures || n <= 0 || n >= 1) {
        mesurer();
      }
      etat = t < 1 ? 'run' : 'done';
      dessiner(t * mesures.end);
      cv.style.opacity = '1';
    },
  };
}
