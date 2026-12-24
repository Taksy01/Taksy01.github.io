// Les peintures : apparition en pastilles, ondulation au scroll, loupe sous le pointeur.
export const VS_IMAGE = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
export const FS_IMAGE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex;
uniform vec2 uRes, uImg, uMouse;
uniform float uReveal, uVel, uHover, uTime, uSeed, uPitch, uZoom;

float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

vec2 cover(vec2 uv){
  float ra = uRes.x / uRes.y, ri = uImg.x / uImg.y;
  vec2 s = ra > ri ? vec2(1.0, ri / ra) : vec2(ra / ri, 1.0);
  return (uv - 0.5) * s / uZoom + 0.5;
}
vec3 samp(vec2 uv, float k){
  // dédoublement chromatique horizontal
  return vec3(texture(uTex, cover(uv + vec2(k, 0.0))).r, texture(uTex, cover(uv)).g, texture(uTex, cover(uv - vec2(k, 0.0))).b);
}

void main(){
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 px = uv * uRes;
  float asp = uRes.x / uRes.y;

  // ondulation de vitesse : l'image plie comme une feuille, et vibre en fines bandes
  float v = uVel;
  uv.y += sin(uv.x * 3.14159) * v * 0.06;
  uv.x += sin(uv.y * 22.0 + uTime * 6.0) * v * 0.006;

  // loupe au survol : bombement doux sous le curseur
  vec2 d = (uv - uMouse) * vec2(asp, 1.0);
  float dm = length(d);
  float lens = uHover * exp(-dm * dm * 14.0);
  uv -= (uv - uMouse) * lens * 0.14;

  float k = abs(v) * 0.018 + lens * 0.006 + 0.0008;
  vec3 sharp = samp(uv, k);

  // grille LED diagonale (45°), pas en pixels
  vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * px / uPitch;
  vec2 ci = floor(q), cf = fract(q) - 0.5;
  vec2 cc = mat2(0.7071, 0.7071, -0.7071, 0.7071) * ((ci + 0.5) * uPitch);   // centre de la case, en px
  vec3 cell = samp(cc / uRes, k);
  float lum = dot(cell, vec3(0.3, 0.59, 0.11));

  // apparition : chaque case s'allume à son tour (diagonale + hasard), grossit, puis la grille fond
  float h = h12(ci + uSeed);
  float order = 0.55 * (cc.x / uRes.x * 0.6 + (1.0 - cc.y / uRes.y) * 0.4) + 0.45 * h;
  float on = smoothstep(order * 0.75, order * 0.75 + 0.12, uReveal);
  float rad = mix(0.0, 0.47 + 0.08 * lum, on);
  float dot_ = smoothstep(rad, rad - 0.08, length(cf));
  float g = 1.0 - smoothstep(0.82, 1.0, uReveal);              // part de grille pendant l'apparition
  vec3 led = cell * (0.3 + 0.9 * dot_);
  float ledA = on * mix(0.12, 1.0, dot_);                         // entre les pastilles : presque vide
  vec3 col = mix(sharp, led, g);
  float a = mix(1.0, ledA, g);
  // anneau de pastilles autour du curseur (image opaque, la grille remplace la photo)
  float ring = uHover * smoothstep(0.32, 0.2, dm) * smoothstep(0.04, 0.13, dm);
  col = mix(col, cell * (0.18 + 0.95 * dot_), ring);
  col += (h12(px + floor(uTime * 24.0)) - 0.5) * 0.03;
  o = vec4(col * a, a);
}`;
