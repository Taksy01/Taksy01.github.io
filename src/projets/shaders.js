// Le bandeau vidéo : l'image derrière un écran cathodique (luminophores, balayage, bande qui descend), et flou sous les textes.
export const VS_MUR = `#version 300 es
in vec2 p; out vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
export const FS_MUR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex;
uniform vec2 uRes, uCov;
uniform float uTime, uDpr, uHave, uClair;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  // un grand bandeau plat, bord à bord
  vec2 demi = uRes * 0.5 / uDpr, p = vUv * 2.0 - 1.0, q = p * demi, uv = vUv;   // px CSS
  // l'image précalculée, recadrée pour couvrir l'écran (comme object-fit: cover)
  vec2 tu = (clamp(uv, 0.0, 1.0) - 0.5) * uCov + 0.5; tu.y = 1.0 - tu.y;
  vec3 col = texture(uTex, tu).rgb;
  // sous les textes : l'image est floutée et tirée vers le fond (noir ou blanc), pour qu'ils se lisent
  vec2 bg = vec2(q.x + demi.x, q.y + demi.y);                  // depuis le coin bas gauche
  float large = smoothstep(700.0, 1000.0, demi.x * 2.0);
  float zone = 1.0 - smoothstep(mix(230.0, 90.0, large), mix(420.0, 320.0, large), bg.y);
  float lis = zone;
  if (lis > 0.01) {
    vec3 fl = vec3(0.0); vec2 px = 26.0 * lis / (demi * 2.0) * uCov;
    float an = h12(gl_FragCoord.xy) * 6.2832;
    for (int i = 0; i < 12; i++) { float f = float(i); fl += textureLod(uTex, clamp(tu + px * sqrt((f + 0.5) / 12.0) * vec2(cos(an + f * 2.4), sin(an + f * 2.4)), 0.0, 1.0), 0.0).rgb; }
    fl /= 12.0; float jour = uClair * smoothstep(0.02, 0.22, dot(fl, vec3(0.33)));   // coupe au noir : pas de tache claire
    col = mix(mix(col, fl, smoothstep(0.0, 0.3, lis)), mix(vec3(0.012, 0.013, 0.018), vec3(0.93, 0.935, 0.95), jour), lis * mix(0.74, 0.80, uClair));
  }
  col *= uHave;
  // masque de luminophores en diagonale : triades R V B inclinées
  vec2 fc = gl_FragCoord.xy / uDpr;
  float ang = 0.5236;
  float u = (fc.x * cos(ang) + fc.y * sin(ang)) / 1.5;
  float tri = fract(u / 3.0) * 3.0;
  vec3 mask = vec3(smoothstep(0.0, 0.3, tri) * smoothstep(1.3, 1.0, tri),
                   smoothstep(1.0, 1.3, tri) * smoothstep(2.3, 2.0, tri),
                   smoothstep(2.0, 2.3, tri) * smoothstep(3.3, 3.0, tri) + smoothstep(0.3, 0.0, tri));
  col *= mix(vec3(1.0), mask * 2.1, 0.22 * (1.0 - 0.6 * lis));
  // lignes de balayage et bande de rafraîchissement qui descend lentement
  float sl = 0.5 + 0.5 * cos(uv.y * uRes.y / uDpr * 3.14159 / 1.5);
  col *= 1.0 - 0.12 * sl * (1.0 - 0.5 * lis);
  float roll = fract(uTime * 0.11);
  col *= 1.0 + 0.09 * exp(-pow((uv.y - 1.0 + roll * 1.3) * 9.0, 2.0));
  // grain
  col += (h12(gl_FragCoord.xy + floor(uTime * 24.0) * 7.3) - 0.5) * 0.035;
  o = vec4(col, 1.0);
}`;

// Les couleurs de la vidéo réduites à quelques cases, pour le rétroéclairage : chaque case est la moyenne de 64 points.
export const FS_COULEURS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uTex; uniform vec2 uCases, uCov;
void main(){
  vec3 c = vec3(0.0);
  for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) c += textureLod(uTex, ((gl_FragCoord.xy - 0.5 + (vec2(i, j) + 0.5) / 8.0) / uCases - 0.5) * uCov + 0.5, 0.0).rgb;
  o = vec4(c / 64.0, 1.0);
}`;
