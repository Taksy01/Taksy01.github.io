// La matière : les grands titres sont une fenêtre sur la peinture rouge et ardoise des dossiers.
//   à l'arrivée   la matière coule dans les lettres, puis l'encre la recouvre de gauche à droite
//   à la souris   l'encre s'écarte sur son passage ; la trace se referme toute seule
// La matière est immobile, comme imprimée derrière le titre : seule la trace bouge. Les lettres ne bougent jamais, et le vrai texte reste dans la page : il est seulement transparent pendant l'effet.
// Au repos rien n'est calculé.

import { borne } from '../coeur/outils.js';
import { VS_PLEIN, agrandir, creerProgramme, poserTriangle, reglerTexture } from '../coeur/webgl.js';
import { FS_TITRES, N } from './titres.shader.js';

export const REGLAGES = {
  police: '900 1em "Archivo Titre"',    // le dessin exact des titres (graisse 900, largeur 125), pour le masque
  rayon: 1.45,                          // largeur de la trace, en em
  memoire: 0.85,                        // temps de fermeture, en secondes
  arrivee: 0.95,                        // durée de l'arrivée, en secondes
  echelle: 0.23,                        // taille des rubans : plus petit = plus grands rubans
};

const rvb = (c) => c.match(/\w\w/g).map((n) => parseInt(n, 16) / 255);
const TEINTES = {
  // sombre, rouge profond, rouge vif, ardoise, filet clair ; puis le « rouge vif » des lettres déjà rouges
  light: { encre: '0a0b0e', rouge: 'e2382a', c: ['07090c', '7a120e', 'e2382a', '2c4552', 'ffb8a6'], autre: '3f6173' },
  dark: { encre: 'f4f6f8', rouge: 'ff4a36', c: ['a3281c', 'd63a2a', 'ff5a44', '86adbf', 'ffd9cd'], autre: 'c3d3de' },
};

export function creerMatiere({ ScrollTrigger, els, gl: contexte, depart = 'top 82%' }) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;            // les titres restent simplement affichés
  // comme les trames : on emprunte le contexte WebGL des Passions, les téléphones en acceptent peu
  const gl = contexte || document.createElement('canvas').getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return;
  const UNITE = 7, avant = gl.getParameter(gl.CURRENT_PROGRAM), p = creerProgramme(gl, VS_PLEIN, FS_TITRES, 'titres'); if (!p) return;
  const pr = p.programme, u = p.u;
  if (!contexte) poserTriangle(gl);

  const R = REGLAGES, police = document.fonts.load(R.police.replace('1em', '80px')).then((f) => f.length > 0, () => false);
  const masque = document.createElement('canvas'), mc = masque.getContext('2d'), trace = new Float32Array(N * 4), actifs = new Set();
  let boucle = 0, instant = 0;

  class Titre {
    constructor(el) {
      this.el = el; this.cv = document.createElement('canvas'); this.c2 = this.cv.getContext('2d'); this.cv.className = 'matiere'; this.cv.setAttribute('aria-hidden', 'true');
      this.teintes = TEINTES[el.closest('[data-theme]')?.dataset.theme] || TEINTES.light;
      this.pts = []; this.graine = Math.random() * 40; this.arrivee = -1; this.vu = false; this.but = null; this.force = 0; this.cle = '';
      el.classList.add('titre-matiere'); el.append(this.cv);
    }
    // la place exacte de chaque lettre, lue dans la page, puis redessinée dans le masque
    // le navigateur a coupé le contexte : l'effet s'arrête et le vrai texte reste affiché
    perdu() {
      if (!gl.isContextLost()) return false;
      this.but = null; this.pts.length = 0; this.arrivee = -1; this.montrer(false); return true;
    }
    mesurer() {
      if (this.perdu()) return false;
      if (this.lettres) {                                                         // ses couleurs dépendent du bandeau vidéo : on les lit dans la page
        const lire = (e) => '#' + getComputedStyle(e).color.match(/[\d.]+/g).slice(0, 3).map((n) => Math.round(+n).toString(16).padStart(2, '0')).join(''), rouge = this.el.querySelector('.red');
        this.teintes = { ...TEINTES.dark, encre: lire(this.el).slice(1), rouge: rouge ? lire(rouge).slice(1) : TEINTES.dark.rouge };
      }
      const b = this.el.getBoundingClientRect(), st = getComputedStyle(this.el), k = Math.min(2, devicePixelRatio || 1), em = parseFloat(st.fontSize);
      const cle = [b.width.toFixed(1), b.height.toFixed(1), em, k, this.lettres && this.montee()].join();
      if (cle === this.cle) return true;
      const lettres = [], tw = document.createTreeWalker(this.el, NodeFilter.SHOW_TEXT), r = document.createRange();
      let L = 0, H = 0;
      while (tw.nextNode()) {
        const nd = tw.currentNode, rouge = !!nd.parentElement.closest('.red'), boite = nd.parentElement.closest('.lettre')?.getBoundingClientRect();
        for (let i = 0; i < nd.length; i++) {
          if (!nd.data[i].trim()) continue;
          r.setStart(nd, i); r.setEnd(nd, i + 1); const q = r.getBoundingClientRect(); if (!q.width) continue;
          const x = q.left - b.left, y = q.top - b.top + (q.height - 1.088 * em) / 2 + 0.878 * em;      // ligne de base d'Archivo
          lettres.push({ c: nd.data[i].toUpperCase(), x, y, rouge, ligne: boite && boite.bottom - b.top }); L = Math.max(L, x + q.width);
          H = Math.max(H, boite ? boite.bottom - b.top : y);                      // une lettre qui monte : la taille du titre, elle, ne change pas
        }
      }
      if (!lettres.length) return false;
      this.cle = cle; this.em = em; this.k = k; this.L = L; this.H = H;
      // le canvas tombe pile sur les pixels de l'écran, comme le texte : la bascule entre les deux ne se voit pas
      const fx = (b.left + scrollX) % 1, fy = (b.top + scrollY) % 1;
      this.pad = Math.ceil(0.3 * em); this.w = Math.ceil((L + 2 * this.pad) * k); this.h = Math.ceil((H + 2 * this.pad) * k);
      if (this.cv.width !== this.w || this.cv.height !== this.h) { this.cv.width = this.w; this.cv.height = this.h; }
      Object.assign(this.cv.style, { left: -this.pad - fx + 'px', top: -this.pad - fy + 'px', width: this.w / k + 'px', height: this.h / k + 'px' });
      if (masque.width !== this.w || masque.height !== this.h) { masque.width = this.w; masque.height = this.h; } mc.fillStyle = '#000'; mc.fillRect(0, 0, this.w, this.h);
      mc.font = R.police.replace('1em', em * k + 'px'); mc.fontKerning = 'none';
      for (const l of lettres) { mc.fillStyle = l.rouge ? '#0f0' : '#f00'; if (l.ligne === undefined) { mc.fillText(l.c, (l.x + fx + this.pad) * k, Math.round((l.y + fy + this.pad) * k)); continue; }
        mc.save(); mc.beginPath(); mc.rect(0, 0, this.w, (l.ligne + fy + this.pad) * k); mc.clip();      // la lettre sort de derrière sa ligne, comme dans la page
        mc.fillText(l.c, (l.x + fx + this.pad) * k, Math.round((l.y + fy + this.pad) * k)); mc.restore(); }
      const unite = gl.getParameter(gl.ACTIVE_TEXTURE), retourne = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pre = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
      gl.activeTexture(gl.TEXTURE0 + UNITE); gl.bindTexture(gl.TEXTURE_2D, this.tex ||= gl.createTexture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, masque);
      reglerTexture(gl, { filtre: gl.NEAREST });
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, retourne); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); gl.activeTexture(unite);
      return true;
    }
    // où en est chaque lettre de sa montée (transitions-*.js les déplace au scroll)
    montee() { if (!this.is?.length) this.is = [...this.el.querySelectorAll('.lettre i')]; return this.is.map((e) => e.style.transform).join(); }
    async entrer() {
      const prete = await Promise.race([police, new Promise((ok) => setTimeout(ok, 700, false))]);
      if (prete && this.mesurer()) { this.arrivee = 0; this.montrer(true); this.peindre(); reveiller(this); }
      this.el.style.opacity = ''; this.vu = true; suivre();
    }
    montrer(oui) { this.el.classList.toggle('est-ouvert', oui); }
    viser(x, y) {
      const m = 0.55 * this.em;
      if (x < -m || y < -m || x > this.L + m || y > this.H + m) { this.but = null; return; }
      if (!this.but) { if (!actifs.has(this) && !this.mesurer()) return; this.x = x; this.y = y; if (this.pts[0]) this.pts[0].lie = 0; this.pts.unshift({ x, y, f: 0.75, lie: 0 }); this.force = 0.75; this.attente = 0; }
      this.but = { x, y }; reveiller(this);
    }
    image(dt) {
      if (this.perdu()) return false;
      if (this.arrivee >= 0) { this.arrivee += dt / R.arrivee; if (this.arrivee >= 1) this.arrivee = -1; }
      for (const p of this.pts) p.f -= dt / R.memoire * (0.35 + 0.65 * p.f);
      if (this.but) {
        const s = 1 - Math.exp(-dt * 45), x = this.x, y = this.y;
        this.x += (this.but.x - x) * s; this.y += (this.but.y - y) * s; this.force += (1 - this.force) * (1 - Math.exp(-dt * 20));
        this.attente += dt;
        const p = this.pts[1];
        if (!p || (this.attente > 0.05 && Math.hypot(this.x - p.x, this.y - p.y) > 0.12 * this.em)) { this.pts.unshift({ x: this.x, y: this.y, f: this.force, lie: 1 }); this.attente = 0; }
        Object.assign(this.pts[0], { x: this.x, y: this.y, f: this.force });
      }
      if (this.pts.length > N) this.pts.length = N;
      while (this.pts.length && this.pts[this.pts.length - 1].f <= 0) { this.pts.pop(); if (this.pts.length) this.pts[this.pts.length - 1].lie = 0; }
      const vif = this.arrivee >= 0 || !!this.but || this.pts.length > 0;
      if (vif) { if (this.lettres) this.mesurer(); this.peindre(); }              // ses lettres bougent peut-être encore : le masque les suit
      this.montrer(vif);
      return vif;
    }
    peindre() {
      const c = gl.canvas, { w, h, k, pad, teintes: T } = this, prog = gl.getParameter(gl.CURRENT_PROGRAM), unite = gl.getParameter(gl.ACTIVE_TEXTURE);
      agrandir(c, w, h);
      gl.useProgram(pr); gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE0 + UNITE); gl.bindTexture(gl.TEXTURE_2D, this.tex);
      trace.fill(0); this.pts.forEach((p, i) => trace.set([(p.x + pad) * k, (p.y + pad) * k, Math.max(0, p.f), p.lie], i * 4));
      gl.uniform1i(u.uTexte, UNITE); gl.uniform2f(u.uTaille, w, h); gl.uniform1f(u.uEm, this.em * k); gl.uniform1f(u.uGraine, this.graine);
      gl.uniform1f(u.uArrivee, this.arrivee >= 0 ? this.arrivee : 2); gl.uniform1f(u.uRayon, R.rayon); gl.uniform1f(u.uEchelle, R.echelle);
      gl.uniform4fv(u.uTrace, trace);
      gl.uniform3fv(u.uEncre, rvb(T.encre)); gl.uniform3fv(u.uRouge, rvb(T.rouge)); gl.uniform3fv(u.uAutre, rvb(T.autre)); T.c.forEach((x, i) => gl.uniform3fv(u['c' + i], rvb(x)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.c2.globalCompositeOperation = 'copy'; this.c2.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h);
      gl.activeTexture(unite); gl.useProgram(prog);                              // l'autre module retrouve ses réglages
    }
  }
  // où est la souris par rapport à chaque titre ; relu à chaque image, car le titre peut bouger sans elle
  let souris = null, titres = [];
  const suivre = () => {
    for (const T of titres) {
      if (!T.vu || !T.proche) continue;
      if (!souris) { T.but = null; continue; }
      const b = T.el.getBoundingClientRect(), m = 60;
      if (souris.y < b.top - m || souris.y > b.bottom + m || (!T.L && !T.mesurer())) { T.but = null; continue; }
      T.viser(souris.x - b.left, souris.y - b.top);
    }
  };
  const tourner = (t) => {
    const dt = borne((t - instant) / 1000, 0, 0.12); instant = t;
    suivre();
    for (const T of actifs) if (!T.image(dt)) actifs.delete(T);
    boucle = actifs.size ? requestAnimationFrame(tourner) : 0;
  };
  const reveiller = (T) => { actifs.add(T); if (!boucle) { instant = performance.now() - 16; boucle = requestAnimationFrame(tourner); } };
  gl.useProgram(avant);

  // seuls les titres à l'écran sont suivis : avant, les six étaient mesurés à chaque mouvement de souris
  const guet = new IntersectionObserver((l) => l.forEach((e) => { const T = titres.find((t) => t.el === e.target); if (T) { T.proche = e.isIntersecting; if (!T.proche) T.but = null; } }), { rootMargin: '80px' });
  titres = els.map((el) => {
    const T = new Titre(el);
    if (el.closest('.mur')) {
      // le titre des projets : ses lettres montent une à une au scroll (transitions-*.js). L'effet joue tout de suite, le masque suit les lettres
      T.lettres = true; police.then((ok) => { T.vu = ok; if (ok) suivre(); });
      return T;
    }
    el.style.opacity = '0';
    ScrollTrigger.create({ trigger: el, start: depart, once: true, onEnter: () => T.entrer() });
    new ResizeObserver(() => { if (T.vu && !actifs.has(T)) T.cle = ''; else if (T.cle && actifs.has(T)) { T.pts.length = 0; T.mesurer(); } }).observe(el);
    return T;
  });
  for (const T of titres) guet.observe(T.el);
  // une seule écoute pour tous : certains titres laissent passer la souris vers ce qu'ils recouvrent
  addEventListener('pointermove', (e) => {
    souris = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };   // au doigt, on fait défiler : seule l'arrivée joue
    suivre();
  }, { passive: true });
  addEventListener('scroll', () => suivre(), { passive: true });                  // la page glisse sous la souris : la trace continue
  const partir = () => { souris = null; suivre(); };
  document.documentElement.addEventListener('pointerleave', partir); addEventListener('blur', partir);
  return titres;
}
