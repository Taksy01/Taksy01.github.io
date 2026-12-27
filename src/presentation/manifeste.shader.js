// Le texte de Présentation : des pastilles qui pivotent du blanc à l'encre, puis se rejoignent en lettres nettes.
export const FS_MANIFESTE = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uMask;           // R : encre, G : encre rouge, B : abords des lettres (flous)
uniform vec2 uSize;                // taille du canvas (px)
uniform float uK, uP, uT;          // px par px CSS, pas des pastilles, temps (s)
uniform vec2 uPad;                 // marge autour du texte (px CSS)
uniform float uLine0, uLineH, uStag, uWidth, uSweep;
uniform vec3 uInk, uHot;
const mat2 R = mat2(0.7071, -0.7071, 0.7071, 0.7071);
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

// une pastille à l'instant s (s = 0 : la vague l'atteint), vue en multiplicateur de couleur (1 = rien)
vec3 panel(float s, vec2 d, float isInk, float near, vec3 inkC){
  // pivot amorti : 0 → π, dépasse d'environ 25° puis revient
  float th = isInk * (s <= 0.0 ? 0.0 : 3.14159 * (1.0 - exp(-7.0 * s) * cos(11.0 * s)));
  float wake = smoothstep(-0.32, 0.04, s) * max(near, isInk);
  float cs = cos(th), sn = abs(sin(th));
  float ac = max(abs(cs), 0.03);
  // en s'éveillant, la pastille sort de son logement avec un petit rebond
  float pop = s <= 0.0 ? 0.0 : 1.0 - exp(-10.0 * s) * cos(13.0 * s);
  float r = 0.39 * uP * mix(0.82 + 0.18 * wake, 0.62 + 0.38 * min(pop, 1.14), isInk);
  // ombre portée (lumière en haut à gauche), qui s'allonge quand la pastille se dresse
  vec2 ds = d - vec2(0.05, 0.075) * uP * (1.0 + 0.9 * sn);
  float es = length(vec2(ds.x / (r * ac), ds.y / r));
  float sh = (1.0 - smoothstep(0.7, 1.18, es)) * wake * (0.16 + 0.12 * sn);
  float e = length(vec2(d.x / (r * ac), d.y / r));
  float fw = clamp(fwidth(e), 0.02, 0.3);
  float disc = (1.0 - smoothstep(1.0 - fw, 1.0 + fw, e)) * step(0.001, wake);
  // faces mates : blanche (la couleur de la page) ou d'encre ; elles s'assombrissent un peu de profil
  vec3 face = cs >= 0.0 ? vec3(1.0 - 0.2 * (1.0 - ac)) : mix(inkC, vec3(0.6), 0.32 * (1.0 - ac));
  // la tranche, visible tant que la pastille n'est pas à plat
  float edge = smoothstep(1.0 - 0.5 * sn - fw, 1.0 - 0.5 * sn + fw, e) * smoothstep(0.02, 0.2, sn);
  face = mix(face, vec3(0.38), edge * 0.85);
  return mix(vec3(1.0 - sh), face, disc);
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 uv = vec2(fc.x / uSize.x, 1.0 - fc.y / uSize.y);
  vec2 P = vec2(fc.x, uSize.y - fc.y) / uK - uPad;            // px CSS depuis le coin du paragraphe, y vers le bas
  vec2 g = R * P / uP;
  vec2 cell = floor(g) + 0.5;
  vec2 cc = transpose(R) * cell * uP;                          // centre de la pastille
  vec4 m = texture(uMask, (cc + uPad) * uK / uSize);
  float isInk = step(0.5, max(m.r, m.g));
  float isHot = step(m.r, m.g) * isInk;
  float near = smoothstep(0.03, 0.25, m.b);
  vec3 inkC = mix(uInk, uHot, isHot);
  float line = max(0.0, floor((cc.y - uLine0) / uLineH));
  float tc = line * uStag + clamp(cc.x / uWidth, 0.0, 1.0) * uSweep + 0.09 * h12(cell);
  float s = uT - tc;
  vec2 d = P - cc;
  // franges chaudes : le bleu bascule en premier, le rouge en dernier — le front passe par l'ambre, puis le
  // rouge, avant l'encre (les couleurs de la diffraction)
  vec3 col = vec3(panel(s - 0.045, d, isInk, near, inkC).r, panel(s + 0.015, d, isInk, near, inkC).g, panel(s + 0.06, d, isInk, near, inkC).b);
  // la tête d'impression : un halo de lumière chaude qui accompagne le front, le long de chaque ligne
  float lineP = max(0.0, floor((P.y - uLine0) / uLineH));
  float df = uT - (lineP * uStag + clamp(P.x / uWidth, 0.0, 1.0) * uSweep) - 0.05;
  float vy = (P.y - uLine0 - (lineP + 0.55) * uLineH) / (0.5 * uLineH);   // 0 au milieu de la ligne
  float halo = exp(-df * df / 0.02) * exp(-vy * vy * 3.0) * clamp(texture(uMask, uv).b * 2.2, 0.0, 1.0);
  col *= mix(vec3(1.0), vec3(1.0, 0.86, 0.7), halo * 0.42);
  // mise au point : l'encre remplit les vides entre les pastilles, qui restent noires. La lettre ne s'éclaircit
  // jamais en route (un flou à cet endroit donnait un clignotement)
  float res = smoothstep(0.0, 0.5, s - 0.42);
  vec4 gm = textureLod(uMask, uv, 0.0);
  vec3 gcol = mix(vec3(1.0), mix(uInk, uHot, step(gm.r, gm.g)), clamp(max(gm.r, gm.g), 0.0, 1.0));
  o = vec4(mix(col, gcol, res), 1.0);
}`;
