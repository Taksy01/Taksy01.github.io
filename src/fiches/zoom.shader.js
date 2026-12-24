// La plongée dans les pixels : l'écran cliqué grossit jusqu'à ses barrettes rouge, vert, bleu, qui s'ouvrent sur la fiche.
export const FS_ZOOM = `#version 300 es
precision highp float;
uniform sampler2D uTex, uTex2;
uniform vec2 uRes, uT;
uniform float uZ, uZE, uReveal, uTitle, uOff, uBulge, uCA, uDpr, uTime, uDive;
uniform vec4 uWall;                                         // l'écran cliqué, en px de l'image
out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 fc0 = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 C = uRes * 0.5;
  vec2 d = (fc0 - C) / uRes.y;
  float r2 = dot(d, d);
  vec2 fc = C + (fc0 - C) * (1.0 - uBulge * r2);
  vec2 S = uDive > 0.5 ? uT : mix(uT, C, 1.0 - 1.0 / uZ);     // plongée : le point cliqué ne bouge pas
  vec2 p = uT + (fc - S) / uZ;
  vec2 size = vec2(textureSize(uTex, 0));
  vec2 cell = floor(p);
  vec2 f = p - cell;
  vec2 caT = (fc - C) / uRes.y * uCA / uZ;
  vec3 lin = vec3(texture(uTex, (p + caT) / size).r, texture(uTex, p / size).g, texture(uTex, (p - caT) / size).b);
  // la plongée : la fiche est derrière la grille ; les pixels ne bougent pas, ils s'ouvrent comme des vitres
  float open = 0.0;
  if (uDive > 0.5) {
    open = smoothstep(-4.3, -0.2, log2(uZ / uZE));
    vec2 g = (fc - S) / uZ + 0.5;                              // compté depuis le pixel visé : net même à fort grossissement
    cell = floor(uT) + floor(g);
    f = fract(g);
  }
  // vue de près : chaque pixel de l'écran = trois barrettes R, V, B arrondies
  ivec2 ic = ivec2(clamp(cell, vec2(0.0), size - 1.0));
  vec3 c = texelFetch(uTex, ic, 0).rgb;
  float fx = f.x * 3.0;
  float ch = floor(fx);
  vec2 q = vec2((fract(fx) - 0.5) / 3.0, f.y - 0.5);
  float shut = smoothstep(0.3, 0.95, open);                    // les joints noirs se referment
  float aa = 1.2 / uZ;
  vec2 b = mix(vec2(0.122, 0.425), vec2(1.0 / 6.0, 0.5) + aa * 2.0, shut);
  float rr = 0.06 * (1.0 - shut);
  vec2 bq = abs(q) - b + rr;
  float sd = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - rr;
  float m = 1.0 - smoothstep(-aa, aa, sd);
  float v = ch < 0.5 ? c.r : (ch < 1.5 ? c.g : c.b);
  vec3 tint = ch < 0.5 ? vec3(1.0, 0.13, 0.09) : (ch < 1.5 ? vec3(0.2, 1.0, 0.34) : vec3(0.22, 0.42, 1.0));
  float glow = exp(-max(sd, 0.0) * 22.0);
  float fl = 1.0 + 0.05 * sin(uTime * 9.0 + hash(cell) * 6.28);
  vec3 sub = tint * (v * fl * (m * 2.3 + glow * 0.6) + m * 0.045);
  if (uDive > 0.5) {
    float sc = pow(uZ / uZE, 0.16);                            // la fiche avance avec nous, plus lentement que la grille
    vec2 uv = (S + (fc - S) / sc) / uRes;
    vec2 ex = max(abs(uv - 0.5) - 0.5, 0.0);
    vec3 img = mix(vec3(0.039, 0.043, 0.055), textureLod(uTex2, 1.0 - abs(mod(uv, 2.0) - 1.0), max(-log2(sc), 0.0)).rgb, 1.0 - smoothstep(0.0, 0.03, max(ex.x, ex.y)));
    vec3 vitre = mix(tint * 1.7, vec3(1.0), smoothstep(0.25, 0.9, open));
    sub = mix(sub, img * vitre * m, smoothstep(0.1, 0.7, open));
  }
  float s = smoothstep(3.0, 11.0, uZ);
  vec3 col = mix(lin, sub, s);
  s *= 1.0 - open;
  col *= 1.0 - 0.35 * r2 * s;
  vec2 blk = floor(fc0 / (9.0 * uDpr));
  float tOn = step(hash(blk) * 0.3 + fc0.x / uRes.x * 0.7, uTitle * 1.02);
  col = mix(vec3(0.039, 0.043, 0.055), col, tOn);
  vec2 cs2 = S + (cell + 0.5 - uT) * uZ;
  float thr = hash(cell + 3.1) * 0.4 + dot(clamp(cs2 / uRes, 0.0, 1.0), vec2(0.36, 0.24));
  float alive = step(uOff, thr);
  col *= 1.0 + 1.4 * smoothstep(0.1, 0.0, thr - uOff) * step(0.001, uOff);
  float cd = 12.0 * uDpr;
  vec2 l = mod(fc0, cd) - cd * 0.5;
  float rad = uReveal * cd * 0.75;
  float a = (1.0 - smoothstep(rad - uDpr, rad + uDpr, length(l))) * alive;
  a = max(a, step(1.0, uReveal) * alive);
  if (uDive > 0.5) {
    vec2 in4 = step(uWall.xy, p) * step(p, uWall.zw);
    a *= max(in4.x * in4.y, smoothstep(0.35, 0.8, open));      // autour de l'écran, la page reste visible
  }
  col += (hash(fc0 + uTime) - 0.5) * 0.035 * s;
  o = vec4(col * a, a);
}`;
