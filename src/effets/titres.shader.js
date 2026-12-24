// Le shader de la matière des titres.
export const N = 18;                           // points de la trace
export const FS_TITRES = `#version 300 es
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
