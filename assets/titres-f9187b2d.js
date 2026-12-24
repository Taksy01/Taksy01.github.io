// La matière : les grands titres sont une fenêtre sur la peinture rouge et ardoise des dossiers.
//   à l'arrivée   la matière coule dans les lettres, puis l'encre la recouvre de gauche à droite
//   à la souris   l'encre s'écarte sur son passage ; la trace se referme toute seule
// La matière est immobile, comme imprimée derrière le titre : seule la trace bouge. Les lettres ne bougent jamais, et le vrai texte reste dans la page : il est seulement transparent pendant l'effet.
// Au repos rien n'est calculé.

export const REGLAGES = {
  police: '900 1em "Archivo Titre"',    // le dessin exact des titres (graisse 900, largeur 125), pour le masque
  rayon: 1.45,                          // largeur de la trace, en em
  memoire: 0.85,                        // temps de fermeture, en secondes
  arrivee: 0.95,                        // durée de l'arrivée, en secondes
  echelle: 0.23,                        // taille des rubans : plus petit = plus grands rubans
};

const N = 18;                           // points de la trace
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rvb = (c) => c.match(/\w\w/g).map((n) => parseInt(n, 16) / 255);
const TEINTES = {
  // sombre, rouge profond, rouge vif, ardoise, filet clair ; puis le « rouge vif » des lettres déjà rouges
  light: { encre: '0a0b0e', rouge: 'e2382a', c: ['07090c', '7a120e', 'e2382a', '2c4552', 'ffb8a6'], autre: '3f6173' },
  dark: { encre: 'f4f6f8', rouge: 'ff4a36', c: ['a3281c', 'd63a2a', 'ff5a44', '86adbf', 'ffd9cd'], autre: 'c3d3de' },
};

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uTexte;                                   // R : encre, G : encre rouge
uniform vec2 uTaille; uniform float uEm, uGraine, uArrivee, uRayon, uEchelle;
uniform vec4 uTrace[${N}];                                  // x, y, force, 1 si le point est relié au suivant
uniform vec3 uEncre, uRouge, c0, c1, c2, c3, c4, uAutre;

// le bruit et les rubans des dossiers (même recette que la matière « braise »)
vec3 perm(vec3 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy)); vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = perm(perm(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0; vec3 h = abs(x) - 0.5; vec3 ox = floor(x + 0.5); vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float fbm(vec2 p){ return 0.5 * snoise(p) + 0.25 * snoise(mat2(.8,.6,-.6,.8) * p * 1.85 + 3.1); }

void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y), q = P / uEm;
  vec4 net = texelFetch(uTexte, ivec2(P), 0); float n = net.r + net.g;
  if (n < 0.004) { o = vec4(0.0); return; }

  // la trace : une goutte étirée le long du chemin de la souris, au bord ondulé
  float f = 0.0;
  for (int i = 0; i < ${N}; i++) {
    vec4 a = uTrace[i]; if (a.z < 0.02) continue;
    vec2 v = P - a.xy; float k = 0.0; float s = a.z;
    if (i < ${N - 1} && a.w > 0.5) { vec4 b = uTrace[i + 1]; vec2 d = b.xy - a.xy; k = clamp(dot(v, d) / max(dot(d, d), 1.0), 0.0, 1.0); v -= d * k; s = mix(a.z, b.z, k); }
    f = max(f, s * (1.0 - smoothstep(0.0, uRayon * uEm, length(v))));
  }
  float onde = snoise(q * 1.5 + uGraine) * 0.6 + snoise(q * 3.4 - uGraine) * 0.25;
  float vu = 1.0;                                           // bord : 0 sur la rive, > 0 dans la matière, < 0 dans l'encre
  float bord = (f + onde * 0.13 * smoothstep(0.0, 0.3, f) - 0.42) * uRayon * 1.1;
  if (uArrivee < 1.5) {
    float x = P.x / uTaille.x + onde * 0.09, l = 1.2 / uTaille.x;
    vu = smoothstep(x - l, x + l, uArrivee * 2.05 - 0.12);
    bord = max(bord, (x - (uArrivee * 2.05 - 0.95)) * uTaille.x / uEm);
  }
  float w = max(fwidth(bord), 0.002), ouvert = smoothstep(-w * 0.6, w * 0.6, bord);
  vec3 encre = mix(uEncre, uRouge, net.g / n), col = encre;
  // l'encre a une épaisseur : un reflet fin le long de la rive
  col = mix(col, mix(vec3(1.0), vec3(0.72, 0.77, 0.83), step(1.5, uEncre.r + uEncre.g + uEncre.b)), 0.24 * smoothstep(-0.035, -0.004, bord) * step(0.12, max(f, step(uArrivee, 1.5))) * (1.0 - ouvert));

  if (ouvert > 0.0) {
    vec2 p = mat2(.86, -.5, .5, .86) * (q * uEchelle) * vec2(1.0, 1.48) + 3.7; float t = uGraine;
    vec2 g = vec2(fbm(p + vec2(0.0, t * 0.6)), fbm(p + vec2(5.2, 1.3) - t * 0.5));
    vec2 r = vec2(fbm(p + 0.9 * g + vec2(1.7, 9.2)), fbm(p + 0.9 * g + vec2(8.3, 2.8) + t * 0.4));
    float h = fbm(p + 1.1 * r), v = h * 0.6 + 0.56 + r.x * 0.15;
    vec3 vif = mix(c2, uAutre, net.g / n), m = c3;            // dans une lettre rouge, l'ardoise prend la place du rouge
    float a = max(fwidth(v), 0.004);
    m = mix(m, c0, smoothstep(0.34, 0.38 + a, v)); m = mix(m, c1, smoothstep(0.40, 0.46 + a, v));
    m = mix(m, vif, smoothstep(0.48, 0.62, v)); m = mix(m, c4 * 0.97, smoothstep(0.80, 0.84 + a, v) * 0.75);
    // satiné, avec la même lumière fixe que les dossiers : en haut à gauche
    vec3 no = normalize(vec3((h - fbm(p + vec2(0.02, 0.0) + 1.1 * r)) * 6.0, (h - fbm(p + vec2(0.0, 0.02) + 1.1 * r)) * 6.0, 1.0));
    vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
    m *= 0.84 + 0.24 * max(dot(no, L), 0.0);
    m += vec3(1.0, 0.94, 0.9) * pow(max(reflect(-L, no).z, 0.0), 22.0) * 0.14;
    m *= mix(0.7, 1.0, smoothstep(0.0, 0.05, bord));         // l'ombre que l'encre porte sur la matière
    col = mix(col, m, ouvert);
  }
  o = vec4(clamp(col, 0.0, 1.0), 1.0) * n * vu;
}`;

export function creerMatiere({ ScrollTrigger, els, gl: contexte, depart = 'top 82%' }) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;            // les titres restent simplement affichés
  // comme les trames : on emprunte le contexte WebGL des Passions, les téléphones en acceptent peu
  const gl = contexte || document.createElement('canvas').getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return;
  const UNITE = 7, avant = gl.getParameter(gl.CURRENT_PROGRAM), pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error('[titres]', gl.getShaderInfoLog(sh));
  }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  if (!contexte) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  const u = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const nom = gl.getActiveUniform(pr, i).name; u[nom.replace('[0]', '')] = gl.getUniformLocation(pr, nom); }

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
    mesurer() {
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
      for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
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
      if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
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
      if (!T.vu) continue;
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
