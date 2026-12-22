// La matière : les grands titres sont une fenêtre sur la peinture rouge et ardoise des dossiers.
//   à l'arrivée   la matière coule dans les lettres, puis l'encre la recouvre de gauche à droite
//   au survol     l'encre s'ouvre une fois, d'un seul geste, sur tout le titre ; elle se referme quand la souris part
// Un seul mouvement à la fois : la matière est immobile, rien ne suit la souris. Les lettres ne bougent jamais, et le vrai texte reste dans la page : il est seulement transparent pendant l'effet.
// Au repos rien n'est calculé.

export const REGLAGES = {
  police: '850 1em "Archivo Titre"',    // le dessin exact des titres (graisse 850, largeur 120), pour le masque
  arrivee: 1.35,                        // durée de l'arrivée, en secondes
  ouvrir: 0.8, fermer: 0.65,            // durée de l'ouverture et de la fermeture au survol, en secondes
  patience: 0.07,                       // la souris doit rester ce temps-là : la traverser vite ne déclenche rien
  echelle: 0.23,                        // taille des rubans : plus petit = plus grands rubans
};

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
uniform vec2 uTaille; uniform float uEm, uGraine, uArrivee, uOuvert, uEchelle;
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

  // la rive entre l'encre et la matière : une ligne ondulée qui traverse le titre, de gauche à droite
  float onde = snoise(q * 1.5 + uGraine) * 0.6 + snoise(q * 3.4 - uGraine) * 0.25, x = P.x / uTaille.x + onde * 0.09;
  float vu = 1.0, bord;                                     // bord : 0 sur la rive, > 0 dans la matière, < 0 dans l'encre
  if (uArrivee < 1.5) {
    float l = 1.2 / uTaille.x;
    vu = smoothstep(x - l, x + l, uArrivee * 2.05 - 0.12);
    bord = x - (uArrivee * 2.05 - 0.95);
  } else bord = uOuvert * 1.3 - 0.15 - x;
  bord *= uTaille.x / uEm;
  float w = max(fwidth(bord), 0.002), ouvert = smoothstep(-w * 0.6, w * 0.6, bord);
  vec3 encre = mix(uEncre, uRouge, net.g / n), col = encre;
  // l'encre a une épaisseur : un reflet fin le long de la rive
  col = mix(col, mix(vec3(1.0), vec3(0.72, 0.77, 0.83), step(1.5, uEncre.r + uEncre.g + uEncre.b)), 0.24 * smoothstep(-0.035, -0.004, bord) * (1.0 - ouvert));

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
    m *= mix(0.62, 1.0, smoothstep(0.0, 0.13, bord));         // l'ombre que l'encre porte sur la matière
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
  const masque = document.createElement('canvas'), mc = masque.getContext('2d'), actifs = new Set();
  let boucle = 0, instant = 0;

  class Titre {
    constructor(el) {
      this.el = el; this.cv = document.createElement('canvas'); this.c2 = this.cv.getContext('2d'); this.cv.className = 'matiere'; this.cv.setAttribute('aria-hidden', 'true');
      this.teintes = TEINTES[el.closest('[data-theme]')?.dataset.theme] || TEINTES.light;
      this.graine = Math.random() * 40; this.arrivee = -1; this.vu = false; this.dessus = false; this.attente = 0; this.ouvert = 0; this.cle = '';
      el.classList.add('titre-matiere'); el.append(this.cv);
    }
    // la place exacte de chaque lettre, lue dans la page, puis redessinée dans le masque
    mesurer() {
      const b = this.el.getBoundingClientRect(), st = getComputedStyle(this.el), k = Math.min(2, devicePixelRatio || 1), em = parseFloat(st.fontSize);
      const cle = [b.width.toFixed(1), b.height.toFixed(1), em, k].join();
      if (cle === this.cle) return true;
      const lettres = [], tw = document.createTreeWalker(this.el, NodeFilter.SHOW_TEXT), r = document.createRange();
      let L = 0, H = 0;
      while (tw.nextNode()) {
        const nd = tw.currentNode, rouge = !!nd.parentElement.closest('.red');
        for (let i = 0; i < nd.length; i++) {
          if (!nd.data[i].trim()) continue;
          r.setStart(nd, i); r.setEnd(nd, i + 1); const q = r.getBoundingClientRect(); if (!q.width) continue;
          const x = q.left - b.left, y = q.top - b.top + (q.height - 1.088 * em) / 2 + 0.878 * em;      // ligne de base d'Archivo
          lettres.push({ c: nd.data[i].toUpperCase(), x, y, rouge }); L = Math.max(L, x + q.width); H = Math.max(H, y);
        }
      }
      if (!lettres.length) return false;
      this.cle = cle; this.em = em; this.k = k; this.L = L; this.H = H;
      // le canvas tombe pile sur les pixels de l'écran, comme le texte : la bascule entre les deux ne se voit pas
      const fx = (b.left + scrollX) % 1, fy = (b.top + scrollY) % 1;
      this.pad = Math.ceil(0.3 * em); this.w = Math.ceil((L + 2 * this.pad) * k); this.h = Math.ceil((H + 2 * this.pad) * k);
      this.cv.width = this.w; this.cv.height = this.h;
      Object.assign(this.cv.style, { left: -this.pad - fx + 'px', top: -this.pad - fy + 'px', width: this.w / k + 'px', height: this.h / k + 'px' });
      masque.width = this.w; masque.height = this.h; mc.fillStyle = '#000'; mc.fillRect(0, 0, this.w, this.h);
      mc.font = R.police.replace('1em', em * k + 'px'); mc.fontKerning = 'none';
      for (const l of lettres) { mc.fillStyle = l.rouge ? '#0f0' : '#f00'; mc.fillText(l.c, (l.x + fx + this.pad) * k, Math.round((l.y + fy + this.pad) * k)); }
      const unite = gl.getParameter(gl.ACTIVE_TEXTURE), retourne = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pre = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
      gl.activeTexture(gl.TEXTURE0 + UNITE); gl.bindTexture(gl.TEXTURE_2D, this.tex ||= gl.createTexture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, masque);
      for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, retourne); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); gl.activeTexture(unite);
      return true;
    }
    async entrer() {
      const prete = await Promise.race([police, new Promise((ok) => setTimeout(ok, 700, false))]);
      if (prete && this.mesurer()) { this.arrivee = 0; this.montrer(true); this.peindre(); reveiller(this); }
      this.el.style.opacity = ''; this.vu = true;
    }
    montrer(oui) { this.el.classList.toggle('est-ouvert', oui); }
    survoler(x, y) {
      const m = (this.dessus ? 0.4 : 0.05) * this.em, oui = x > -m && y > -m && x < this.L + m && y < this.H + m;
      if (oui === this.dessus) return;
      this.dessus = oui; this.attente = 0;
      if (oui && this.arrivee < 0 && !this.ouvert && !actifs.has(this) && !this.mesurer()) return;
      reveiller(this);
    }
    image(dt) {
      if (this.arrivee >= 0) { this.arrivee += dt / R.arrivee; if (this.arrivee >= 1) this.arrivee = -1; this.montrer(this.arrivee >= 0); if (this.arrivee >= 0) this.peindre(); return true; }
      this.attente += dt;
      if (this.dessus && !this.ouvert && this.attente < R.patience) return true;
      const avant = this.ouvert;
      this.ouvert = borne(this.ouvert + (this.dessus ? dt / R.ouvrir : -dt / R.fermer));
      if (this.ouvert !== avant) this.peindre();
      this.montrer(this.ouvert > 0);
      return this.ouvert !== (this.dessus ? 1 : 0);          // ouvert ou fermé, plus rien ne bouge : on arrête de calculer
    }
    peindre() {
      const c = gl.canvas, { w, h, k, pad, teintes: T } = this, prog = gl.getParameter(gl.CURRENT_PROGRAM), unite = gl.getParameter(gl.ACTIVE_TEXTURE);
      if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
      gl.useProgram(pr); gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE0 + UNITE); gl.bindTexture(gl.TEXTURE_2D, this.tex);
      const o = this.ouvert;
      gl.uniform1i(u.uTexte, UNITE); gl.uniform2f(u.uTaille, w, h); gl.uniform1f(u.uEm, this.em * k); gl.uniform1f(u.uGraine, this.graine);
      gl.uniform1f(u.uArrivee, this.arrivee >= 0 ? this.arrivee : 2); gl.uniform1f(u.uOuvert, o * o * (3 - 2 * o)); gl.uniform1f(u.uEchelle, R.echelle);
      gl.uniform3fv(u.uEncre, rvb(T.encre)); gl.uniform3fv(u.uRouge, rvb(T.rouge)); gl.uniform3fv(u.uAutre, rvb(T.autre)); T.c.forEach((x, i) => gl.uniform3fv(u['c' + i], rvb(x)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.c2.globalCompositeOperation = 'copy'; this.c2.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h);
      gl.activeTexture(unite); gl.useProgram(prog);                              // l'autre module retrouve ses réglages
    }
  }
  const tourner = (t) => {
    const dt = borne((t - instant) / 1000, 0, 0.05); instant = t;
    for (const T of actifs) if (!T.image(dt)) actifs.delete(T);
    boucle = actifs.size ? requestAnimationFrame(tourner) : 0;
  };
  const reveiller = (T) => { actifs.add(T); if (!boucle) { instant = performance.now(); boucle = requestAnimationFrame(tourner); } };
  gl.useProgram(avant);

  const titres = els.map((el) => {
    const T = new Titre(el); el.style.opacity = '0';
    ScrollTrigger.create({ trigger: el, start: depart, once: true, onEnter: () => T.entrer() });
    new ResizeObserver(() => { if (!T.vu) return; if (T.ouvert || T.arrivee >= 0) { if (T.mesurer()) T.peindre(); } else T.cle = ''; }).observe(el);
    return T;
  });
  // une seule écoute pour tous : certains titres laissent passer la souris vers ce qu'ils recouvrent
  const partir = () => { for (const T of titres) if (T.dessus) { T.dessus = false; reveiller(T); } };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;                                        // au doigt, on fait défiler : seule l'arrivée joue
    for (const T of titres) {
      if (!T.vu) continue;
      const b = T.el.getBoundingClientRect(), m = 60;
      if (!T.dessus && (e.clientY < b.top - m || e.clientY > b.bottom + m)) continue;
      if (!T.L && !T.mesurer()) continue;
      T.survoler(e.clientX - b.left, e.clientY - b.top);
    }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', partir); addEventListener('blur', partir);
  addEventListener('scroll', partir, { passive: true });                          // la page glisse sous la souris : le titre se referme
  return titres;
}
