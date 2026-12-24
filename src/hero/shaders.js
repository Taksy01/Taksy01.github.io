// Les shaders du hero : le nom en creux dans le mur de LED (marche dans un champ de distance), puis le flou de vitesse.
export const FS_NOM = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uImg, uSdf;
uniform vec2 uRes, uImg2;          // uRes : taille du canvas (le monde est en px du canvas, y vers le haut)
uniform float uScale;              // px de la cible de rendu par px du canvas (< 1 pendant le vol)
uniform float uTime, uPitch, uHave, uGrain;
uniform vec3 uCam;                 // position de la caméra
uniform float uF, uRoll;           // focale (px), roulis
uniform float uD, uZw, uK0;        // épaisseur des lettres, profondeur du mur, échelle du mur au repos
uniform float uGap, uHole, uConc;  // opacité entre les diodes, rayon des diodes éteintes, échelle de la page derrière
uniform float uHoleM;              // marge de l'iris (unités du mur), au moins la taille d'une diode
uniform vec4 uL1, uL2;             // boîte de chaque ligne (x0, y0, x1, y1)
uniform vec2 uRev, uSep;           // montée de chaque ligne ; écart (porte) de chaque ligne
uniform vec4 uSdfR;                // zone couverte par le champ de distance
uniform float uPad, uMid, uHalfGap;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

// l'image, recadrée pour couvrir l'écran au repos, qui coule doucement ; au-delà, elle se prolonge en miroir
vec3 img(vec2 fc){
  vec2 uv = fc / uRes;
  float sa = uRes.x / uRes.y, ia = uImg2.x / uImg2.y;
  vec2 s = sa > ia ? vec2(1.0, ia / sa) : vec2(sa / ia, 1.0);
  vec2 u = (uv - 0.5) * s * 0.94 + 0.5;
  float t = uTime;
  u += 0.007 * vec2(sin(u.y * 6.5 + t * 0.32), sin(u.x * 5.5 - t * 0.27));
  u += 0.0035 * vec2(sin((u.x + u.y) * 13.0 + t * 0.5), cos((u.x - u.y) * 10.0 - t * 0.43));
  return texture(uImg, vec2(u.x, 1.0 - u.y)).rgb * uHave;
}

// ---- le nom, en distance signée ----
vec2 sdfRaw(vec2 xy, out float outd){
  vec2 uv = vec2((xy.x - uSdfR.x) / (uSdfR.z - uSdfR.x), (uSdfR.w - xy.y) / (uSdfR.w - uSdfR.y));
  vec2 c = 0.5 * (uSdfR.xy + uSdfR.zw), h = 0.5 * (uSdfR.zw - uSdfR.xy);
  outd = length(max(abs(xy - c) - h, 0.0));
  return texture(uSdf, clamp(uv, 0.0, 1.0)).rg;
}
float sdf1(vec2 xy){ float od; vec2 v = sdfRaw(xy, od); return od > 0.0 ? od + uPad : v.r; }
float sdf2(vec2 xy){ float od; vec2 v = sdfRaw(xy, od); return od > 0.0 ? od + uPad : v.g; }
float boxD(vec2 p, vec4 b){ vec2 c = 0.5 * (b.xy + b.zw), h = 0.5 * (b.zw - b.xy); vec2 d = abs(p - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }

float sceneD(vec2 xy){
  if (uRev.x < 1.0 || uRev.y < 1.0) {
    // montée des lignes (au repos seulement) : chaque ligne glisse depuis le bas de sa boîte, coupée à sa boîte
    float d1 = 1e5, d2 = 1e5;
    if (uRev.x > 0.0) d1 = max(sdf1(xy + vec2(0.0, (1.0 - uRev.x) * (uL1.w - uL1.y) * 1.05)), boxD(xy, uL1));
    if (uRev.y > 0.0) d2 = max(sdf2(xy + vec2(0.0, (1.0 - uRev.y) * (uL2.w - uL2.y) * 1.05)), boxD(xy, uL2));
    return min(d1, d2);
  }
  // une seule lecture : au-dessus de la fente, ALEXANDRE ; en dessous, TRICOT. L'autre ligne est au moins
  // à la distance de la fente, ce qui garde une borne valable pour la marche.
  float h = xy.y - uMid;
  if (h > 0.0) return min(sdf1(xy - vec2(0.0, uSep.x)), h + uSep.y + uHalfGap);
  return min(sdf2(xy + vec2(0.0, uSep.y)), -h + uSep.x + uHalfGap);
}

void main(){
  vec2 fc = gl_FragCoord.xy / uScale;
  vec2 c = 0.5 * uRes;
  float cr = cos(uRoll), sr = sin(uRoll);
  vec2 q = mat2(cr, sr, -sr, cr) * (fc - c);
  vec3 ro = uCam;
  vec3 rd = normalize(vec3(q / uF, -1.0));
  float pixA = 1.0 / (uF * uScale);                         // taille d'un pixel rendu, par unité de distance
  vec2 vuv = fc / uRes;
  float vig = 1.0 - 0.45 * dot(vuv - 0.5, vuv - 0.5) * 2.0;

  // ---- derrière tout : la page qui attend (le DOM, sous le canvas), bordée d'un givre qui s'y fond
  vec3 FROST = vec3(0.874, 0.898, 0.925);
  // repère de l'écran, sans roulis : la page (le DOM) est droite, même quand la caméra tourne encore
  vec2 hb = c * uConc;
  vec2 dd = abs(fc - c) - hb;
  float rect = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
  float fw = max(1.0, (1.0 - uConc) * 0.1 * uRes.y);
  float fa = smoothstep(-fw, 0.0, rect);
  vec4 back = vec4(FROST * fa, fa);

  // ---- le maillage de LED (calculé partout : ses dérivées doivent rester définies)
  float tw = (ro.z + uZw) / (-rd.z);
  vec3 pw = ro + rd * tw;
  vec2 s = c + (pw.xy - c) * uK0;                          // coordonnées « écran au repos » du point du mur
  mat2 R = mat2(0.7071, -0.7071, 0.7071, 0.7071);
  vec2 gd = R * s / uPitch;
  vec2 cell = floor(gd) + 0.5;
  vec2 sc = transpose(R) * cell * uPitch;
  vec3 led = img(sc);
  led = max(mix(vec3(dot(led, vec3(0.299, 0.587, 0.114))), led, 1.1), 0.0);
  float rr = length(fract(gd) - 0.5);
  float aw = clamp(fwidth(rr), 0.004, 0.08);
  float dm = 1.0 - smoothstep(0.38 - aw, 0.38 + aw, rr);
  // le mur s'ouvre devant la caméra : les diodes sautent une à une (binaires), en couronne qui s'élargit ; juste
  // avant de sauter, chacune flambe en blanc chaud. Dans le trou, la lumière de la page.
  vec2 cw = c + (sc - c) / uK0;
  float thr = uHole * (0.7 + 0.6 * h12(cell)) + uHoleM;
  float dc = length(cw - ro.xy);
  float off = step(dc, thr);
  float rim = uHole > 0.0 ? 1.0 - smoothstep(0.0, uPitch / uK0 * 7.0, dc - thr) : 0.0;
  vec3 disc = (led * 1.18 + 0.02) * vig;
  disc = mix(disc, vec3(1.0, 0.93, 0.88) * 1.25, rim * rim * 0.85);
  vec3 gapc = led * 0.22 * vig;
  // le fond de la grille s'efface un peu avant les diodes : autour du trou, elles flottent dans la lumière
  float offGap = uHole > 0.0 ? step(dc, thr + 0.3 * uHole + uPitch / uK0 * 2.0) : 0.0;
  vec4 wall = (vec4(disc, 1.0) * dm + vec4(gapc, 1.0) * uGap * (1.0 - dm) * (1.0 - offGap)) * (1.0 - off);
  if (ro.z > -uZw) back = wall + back * (1.0 - wall.a);

  // ---- les lettres : face avant en négatif, flancs extrudés
  vec4 let = vec4(0.0);
  if (ro.z > -uD) {
    float t0 = ro.z > 0.0 ? ro.z / (-rd.z) : 0.0;
    float t1 = (ro.z + uD) / (-rd.z);
    float cov = 0.0;
    vec3 front = vec3(0.0);
    if (ro.z > 0.0) {
      vec3 P = ro + rd * t0;
      float d = sceneD(P.xy);
      cov = clamp(0.5 - d / (t0 * pixA), 0.0, 1.0);
      front = (vec3(1.0) - img(s)) ;                        // le négatif de ce que le rayon voit derrière
    }
    vec4 side = vec4(0.0);
    if (uD > 0.5 && cov < 1.0) {
      float lxy = max(length(rd.xy), 1e-4);
      float t = t0, best = 1e9;
      vec3 bp = ro + rd * t0;
      bool hit = false, inside = false;
      for (int i = 0; i < 64; i++) {
        if (t > t1) break;
        vec3 P = ro + rd * t;
        float d = sceneD(P.xy);
        float px = max(t, 1.0) * pixA;
        float r = d / px;
        if (r < best) { best = r; bp = P; }
        if (d < px * 0.3) { hit = true; bp = P; break; }
        t += max(d / lxy, px * 0.6);
        if (i == 63) inside = true;                         // à court de pas en rasant : c'est le flanc
      }
      float sa = hit || inside ? 1.0 : clamp(0.6 - best, 0.0, 1.0);
      if (sa > 0.0) {
        float e = max(1.0, length(bp - ro) * pixA);
        vec2 g = vec2(sceneD(bp.xy + vec2(e, 0.0)) - sceneD(bp.xy - vec2(e, 0.0)),
                      sceneD(bp.xy + vec2(0.0, e)) - sceneD(bp.xy - vec2(0.0, e)));
        vec3 n = normalize(vec3(g + 1e-6, 0.0));
        float depth = clamp(-bp.z / uD, 0.0, 1.0);
        vec3 L = normalize(vec3(-0.45, 0.8, 0.4));
        float dif = max(dot(n, L), 0.0);
        // la même matière que la face (le négatif de ce qui passe derrière), mais vue de biais : plus sombre,
        // modelée par une lumière venue d'en haut à gauche ; la lumière du mur de LED déborde sur le fond des flancs
        vec3 spill = img(c + (bp.xy - c) * uK0);
        vec3 neg = vec3(1.0) - spill;
        float rim2 = pow(1.0 - abs(dot(n, normalize(-rd))), 2.0);
        vec3 col = neg * (0.07 + 0.42 * dif + 0.12 * rim2) * (1.0 - 0.55 * depth);
        col += spill * spill * 1.4 * depth * depth;
        // arête avant : un biseau net qui prend la lumière (seulement sur les vrais flancs, pas en bordure)
        float px = length(bp - ro) * pixA;
        float ef = hit ? 1.0 - smoothstep(px * 0.8, px * 1.8, -bp.z) : 0.0;
        col = mix(col, vec3(1.0, 0.96, 0.93), ef * (0.15 + 0.7 * dif));
        side = vec4(col, 1.0) * sa;
      }
    }
    let = vec4(front, 1.0) * cov + side * (1.0 - cov);
  }

  vec4 col = let + back * (1.0 - let.a);
  if (uGrain > 0.5) col.rgb += (h12(fc * uScale + floor(uTime * 24.0) * vec2(13.7, 7.1)) - 0.5) * 0.04 * col.a;
  o = col;
}`;
export const FS_VITESSE = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uBlur, uTime; uniform int uPas;                // pas du flou : 10, moins sur les machines modestes
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 d = uv - 0.5;
  vec4 acc = vec4(0.0);
  // caméra à l'arrêt : l'étirement est plus petit qu'un tiers de pixel, une seule lecture suffit (au lieu de trente)
  if (uBlur * 0.6 * max(uRes.x, uRes.y) < 0.33) {
    acc = texture(uSrc, uv);
    acc.rgb += (h12(gl_FragCoord.xy + floor(uTime * 24.0) * vec2(13.7, 7.1)) - 0.5) * 0.04 * acc.a;
    o = acc; return;
  }
  float j = h12(gl_FragCoord.xy + fract(uTime) * 91.0), n = float(uPas);
  for (int i = 0; i < 10; i++) {
    if (i >= uPas) break;
    float k = (float(i) + j) / n * uBlur;
    vec4 a = texture(uSrc, 0.5 + d * (1.0 - k * 1.18));
    vec4 b = texture(uSrc, 0.5 + d * (1.0 - k));
    vec4 e = texture(uSrc, 0.5 + d * (1.0 - k * 0.84));
    acc += vec4(a.r, b.g, e.b, b.a);
  }
  acc /= n;
  acc.rgb += (h12(gl_FragCoord.xy + floor(uTime * 24.0) * vec2(13.7, 7.1)) - 0.5) * 0.04 * acc.a;
  o = acc;
}`;
