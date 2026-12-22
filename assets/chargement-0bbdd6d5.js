/* Écran de chargement : une fine barre de LED et un pourcentage au centième. À 100 %, la barre devient une rangée de
   pixels qui se multiplient, se divisent en quatre puis en seize, et laissent la place au mur de LED du hero.
   Le même fichier sert deux fois : dans la page (il crée le worker) et dans le worker (il dessine).
   Tout est dessiné hors du fil principal : la barre et le chiffre avancent pendant que le site se prépare. */
(function () {
  'use strict';
  var URL_ICI = typeof document === 'undefined' ? '' : document.currentScript.src;

  var VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

  var FS = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uImg, uTx;
uniform vec2 uRes, uIm;       // taille du canvas ; taille de l'image du hero
uniform float uU;             // pixels du canvas par pixel CSS
uniform float uT, uP, uE;     // temps, chargement 0..1, secondes écoulées depuis 100 %
uniform float uHave;          // l'image est arrivée
uniform vec4 uBar;            // x0, x1, milieu, demi-hauteur
uniform vec4 uBox;            // boîte du chiffre
const mat2 R45 = mat2(.7071, -.7071, .7071, .7071);
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.), f.x), f.y); }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
// l'image du hero, cadrée exactement comme sur la page
vec3 img(vec2 f){
  vec2 uv = f / uRes; float sa = uRes.x / uRes.y, ia = uIm.x / uIm.y;
  vec2 s = sa > ia ? vec2(1., ia / sa) : vec2(sa / ia, 1.);
  vec2 u = (uv - .5) * s * .94 + .5;
  return texture(uImg, vec2(u.x, 1. - u.y)).rgb * uHave;
}
// l'instant où naît un pixel : la réaction part du bout de la barre, puis chaque rangée engendre la suivante, de plus en plus vite
float naissance(vec2 b, float B, out float depart){
  float x = uBar.x + (b.x + .5) * B, l = uBar.y - uBar.x;
  float col = .24 * clamp((uBar.y - x) / l, 0., 1.) + .55 * max(max(uBar.x - x, x - uBar.y), 0.) / l;
  float relief = .26 * bruit(vec2(b.x * .16, 4.)) + .10 * h12(vec2(b.x, 9.));                  // les colonnes ne partent pas toutes ensemble
  float r = abs(b.y); depart = .02 + col;
  return depart + relief * min(r, 1.) + log(1. + r / 1.3) / 5.2 + (r > 0. ? .13 * h12(b + 3.) * min(1., r / 6.) : 0.);
}
void main(){
  vec2 f = gl_FragCoord.xy; float pas = 5.6 * uU;
  vec2 g = R45 * f / pas, cel = floor(g) + .5, c = transpose(R45) * cel * pas;
  float r = length(fract(g) - .5), aa = clamp(.7 / pas, .02, .12), past = 1. - smoothstep(.38 - aa, .38 + aa, r);
  vec3 col = vec3(.016, .016, .019); float al = 1.;
  float front = mix(uBar.x, uBar.y, uP), dy = max(abs(f.y - uBar.z) - uBar.w, 0.) / uRes.y;
  col += vec3(.05) * exp(-dy * 16.) * smoothstep(uBar.x - uRes.y * .1, uBar.x + uRes.y * .1, f.x) * (1. - smoothstep(front - uRes.y * .05, front + uRes.y * .22, f.x)) * (1. - smoothstep(0., .3, uE));
  vec3 nuit = col;
  if (c.x > uBar.x && c.x < uBar.y && abs(c.y - uBar.z) < uBar.w) {
    float a = (front - c.x) / pas - 2.5 * h12(floor(c)) * (1. - smoothstep(.9, 1., uP));
    float on = uE > 0. ? 1. : clamp(a / 3., 0., 1.);
    // piste vide : des diodes éteintes, petites. Une onde y court sans arrêt : même quand le chiffre stagne, ça travaille
    float o1 = exp(-pow(fract((c.x - uBar.x) / (uBar.y - uBar.x) - uT * .55) - .5, 2.) * 90.);
    vec3 piste = vec3(mix(.27, .62, o1)) * clamp((.2 + .08 * o1 - r) * pas + .5, 0., 1.);
    float l = .42 + .58 * smoothstep(.02, .55, lum(img(c))), tete = exp(-max(a, 0.) * .12) * step(uE, 0.);
    col = mix(piste, vec3(mix(l, 1., max(tete, o1 * .5))) * mix(.1, 1., past), on);
  }
  if (uE > 0.) {
    float B = 2. * uBar.w; vec2 o0 = vec2(uBar.x, uBar.z - uBar.w), b = floor((f - o0) / B);  // un pixel a exactement la hauteur de la barre
    float dep, age = uE - naissance(b, B, dep), ag = min(age, uE - dep - .38);                // une colonne reste en gros pixels blancs le temps de grandir
    if (uE > dep && abs(b.y) > .5 && age <= 0.) col = nuit;
    if (age > 0.) {
      // chaque pixel se divise en quatre, puis en seize, puis s'efface devant les diodes du mur
      vec2 q = (f - o0) / B; float h = h12(b + 17.), n = 1.;
      if (ag > .12 + .10 * h) { n = 2.; vec2 s2 = floor(q * 2.); if (ag > .26 + .14 * h12(s2 + 5.)) n = 4.; }
      vec2 id = floor(q * n), m = abs(fract(q * n) - .5) * B / n;
      float cote = B / n * .5, pousse = n < 1.5 && abs(b.y) > .5 ? smoothstep(0., .09, age) : 1.;      // la rangée de la barre, elle, ne rétrécit jamais
      float carre = step(max(m.x, m.y), max(cote * pousse - .5 * uU, .5));
      vec3 im = img(o0 + (id + .5) * B / n); float l = lum(im);
      vec3 px = n > 3.5 ? mix(vec3(l * .85 + .02), im * .85 + .01, .8) : n > 1.5 ? mix(vec3(l * .95 + .06), im, .25) : vec3(.20 + .9 * l);
      vec2 dv = f / uRes - .5;
      px = mix(px, vec3(1.), exp(-age * (abs(b.y) > .5 ? 13. : 5.)) * .95) * (1. - .9 * dot(dv, dv));  // il naît blanc
      col = px * carre + .012 * (1. - carre);
      al = 1. - smoothstep(.40, .58, ag - .20 * h12(id + 29.));                                        // dessous, il y a la page
    }
  }
  vec2 q = (f - uBox.xy) / uBox.zw;
  if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) col = mix(col, vec3(.902, .914, .929), texture(uTx, vec2(q.x, 1. - q.y)).a * (1. - smoothstep(.04, .3, uE)));
  col += (h12(f + fract(uT) * 61.) - .5) * .012 * (1. - smoothstep(0., .3, uE));
  o = vec4(clamp(col, 0., 1.) * al, al);
}`;

  // ------------------------------------------------------------------ moteur
  function moteur(cv, dire) {
    var gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    // pas de vraie carte graphique (rendu par le processeur) : la barre simple, en CSS, prend le relais
    var inf = gl.getExtension('WEBGL_debug_renderer_info'), carte = String(gl.getParameter(inf ? inf.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    if (/swiftshader|llvmpipe|softpipe|basic render/i.test(carte)) return null;
    var pr = gl.createProgram(), u = {};
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (e) {
      var s = gl.createShader(e[0]); gl.shaderSource(s, e[1]); gl.compileShader(s); gl.attachShader(pr, s);
    });
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.getAttachedShaders(pr).forEach(function (s) { var l = gl.getShaderInfoLog(s); if (l) console.warn('[chargement]', l); });
      return null;
    }
    for (var i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { var nu = gl.getActiveUniform(pr, i).name; u[nu] = gl.getUniformLocation(pr, nu); }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    function tex(unite, wrap) {
      gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }
    tex(0, gl.MIRRORED_REPEAT); tex(1, gl.CLAMP_TO_EDGE);
    gl.uniform1i(u.uImg, 0); gl.uniform1i(u.uTx, 1); gl.uniform2f(u.uIm, 16, 9);

    var W = 2, H = 2, U = 1, lw = 1, lh = 1, ld = 1, q = 1, T = 0, bar = [0, 1, 0, 1];
    var but = 0, depuis = 0, p = 0, vp = 0, have = 0, imgOk = false, fin = false, e = 0, ouvert = false;

    // ---- le chiffre : chaque caractère a sa case, le « % » ne bouge jamais
    var tc = new OffscreenCanvas(2, 2), t2 = tc.getContext('2d'), vu = '', police = false, fs = 20, bx = 0, by = 0;
    function texte() {
      var t = (p * 100).toFixed(2).replace('.', ',') + '%', cle = t + '|' + police + '|' + W + '|' + U;
      if (cle === vu) return; vu = cle;
      var w = Math.ceil(fs * 6), h = Math.ceil(fs * 1.4);
      if (tc.width !== w || tc.height !== h) { tc.width = w; tc.height = h; }
      t2.clearRect(0, 0, w, h); t2.fillStyle = '#fff'; t2.textBaseline = 'alphabetic';
      t2.font = '900 ' + fs + 'px ' + (police ? 'Chiffres' : '"Arial Black", Arial, sans-serif');
      var x = w - t2.measureText('%').width, y = h - fs * .2; t2.textAlign = 'left'; t2.fillText('%', x, y); t2.textAlign = 'center';
      for (var i = t.length - 2; i >= 0; i--) { var c = (t[i] === ',' ? .30 : .78) * fs; x -= c; t2.fillText(t[i], x + c / 2, y); }
      gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.uniform4f(u.uBox, bx - w, by, w, h);
    }

    function format(w, h, d) {
      lw = w; lh = h; ld = d;
      // le canvas ne dépasse pas ~3 Mpx, quel que soit l'écran : au-delà, le navigateur l'agrandit
      U = d * Math.min(1, Math.sqrt(30e5 / Math.max(1, w * h * d * d))) * q;
      W = Math.max(2, Math.round(w * U)); H = Math.max(2, Math.round(h * U));
      cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
      var m = Math.max(20, w * .07) * U; bar = [m, W - m, Math.round(H / 2), 6 * U];
      fs = Math.round(Math.max(20, Math.min(30, w * .021)) * U); bx = Math.round(W - m); by = Math.round(H / 2 + 18 * U); vu = '';
    }

    // ---- si la carte ne suit pas pendant le chargement, on baisse la définition (jamais pendant l'ouverture)
    var mes = [];
    function juger(ms) {
      mes.push(ms); if (mes.length < 14) return;
      mes.sort(function (a, b) { return a - b; }); var m = mes[7]; mes = [];
      if (m > 30 && q > .5 && !ouvert) { q = Math.max(.5, q * .75); format(lw, lh, ld); }
    }

    var DUREE = 2.4;
    return {
      format: format,
      avance: function (v) { if (v > but) { but = v; depuis = T; } },
      police: function () { police = true; },
      image: function (bm) {
        gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm);
        gl.uniform2f(u.uIm, bm.width, bm.height); imgOk = true;
      },
      ouvrir: function () { fin = true; },
      tour: function (ms) {
        juger(ms);
        var dt = Math.min(ms, 50) / 1000; T += dt;
        if (imgOk) have = Math.min(1, have + dt * 3);
        // un ressort amorti suit le vrai chargement ; entre deux étapes, ça avance encore un peu
        var cible = fin ? 1 : Math.min(.995, but + .03 * (1 - Math.exp(-(T - depuis) * 1.2))), w = fin ? 11 : 5.2;
        for (var i = 0; i < 4; i++) { vp += ((cible - p) * w * w - vp * 2 * w) * dt / 4; p = Math.min(1, Math.max(p, p + vp * dt / 4)); }
        if (fin && !ouvert) { p = Math.min(1, p + dt * .06); if (p > .9999) { p = 1; ouvert = true; dire('ouvre'); } }
        else if (ouvert) e += dt;
        texte();
        gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uU, U); gl.uniform1f(u.uT, T); gl.uniform1f(u.uP, p); gl.uniform1f(u.uE, e); gl.uniform1f(u.uHave, have);
        gl.uniform4f(u.uBar, bar[0], bar[1], bar[2], bar[3]);
        if (e >= DUREE) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); dire('fini'); return false; }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return true;
      }
    };
  }

  // ------------------------------------------------------------------ dans le worker
  if (typeof document === 'undefined') {
    var M = null;
    self.onmessage = function (ev) {
      var d = ev.data;
      if (d.canvas) {
        try { M = moteur(d.canvas, function (m) { self.postMessage(m); }); } catch (x) { console.warn('[chargement]', x); }
        if (!M) { self.postMessage('echec'); return; }
        d.canvas.addEventListener('webglcontextlost', function () { if (M) { M = null; self.postMessage('echec'); } });
        M.format(d.w, d.h, d.dpr);
        fetch(d.img).then(function (r) { return r.blob(); }).then(createImageBitmap).then(function (b) { if (M) M.image(b); }).catch(function () {});
        if (self.FontFace && self.fonts) new FontFace('Chiffres', 'url(' + d.police + ')', { weight: '100 900', stretch: '125%' }).load()
          .then(function (ff) { self.fonts.add(ff); if (M) M.police(); }).catch(function () {});
        var av = 0, premier = true;
        var tour = function (t) {
          if (!M) return;
          var suite = M.tour(av ? t - av : 16); av = t;
          if (premier) { premier = false; self.postMessage('pret'); }
          if (suite) requestAnimationFrame(tour);
        };
        requestAnimationFrame(tour);
        return;
      }
      if (!M) return;
      if (d.p != null) M.avance(d.p);
      if (d.w) M.format(d.w, d.h, d.dpr);
      if (d.ouvrir) M.ouvrir();
    };
    return;
  }

  // ------------------------------------------------------------------ dans la page
  var boot = document.querySelector('.boot'), cv = boot && boot.querySelector('canvas'), w = null;
  var api = window.__chargement = { actif: false, dit: function () {}, surOuvre: null, surFini: null, surEchec: null };
  if (!cv || !cv.transferControlToOffscreen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function perdu() { if (!api.actif && !w) return; api.actif = false; boot.classList.remove('is-pixels'); if (api.surEchec) api.surEchec(); }
  function mesures() { return { w: innerWidth, h: innerHeight, dpr: Math.min(2, devicePixelRatio || 1) }; }
  try {
    var rel = function (x) { return new URL(x, URL_ICI).href; }, m = mesures();
    w = new Worker(URL_ICI);
    var off = cv.transferControlToOffscreen();
    m.canvas = off; m.img = rel('../tex/hero-fluide.webp'); m.police = rel('archivo-latin-wdth-normal-DY7AcnAa.woff2');
    w.postMessage(m, [off]);
  } catch (x) { return; }
  api.actif = true;
  api.dit = function (d) { w.postMessage(d); };
  w.onerror = perdu;
  w.onmessage = function (ev) {
    if (ev.data === 'pret') boot.classList.add('is-pixels');
    else if (ev.data === 'ouvre') { if (api.surOuvre) api.surOuvre(); }
    else if (ev.data === 'fini') { if (api.surFini) api.surFini(); }
    else if (ev.data === 'echec') perdu();
  };
  function retaille() { w.postMessage(mesures()); }
  addEventListener('resize', retaille);
  api.fin = function () { removeEventListener('resize', retaille); w.terminate(); };
})();
