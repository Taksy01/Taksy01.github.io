let e,t,n=1,r=1,i=1,a=!1,o=!1,s=``,c=0,l=1,u=1,d=null,f=[],p=!1;const m=e=>e<.5?4*e*e*e:1-(2-2*e)**3/2,h=(t,n)=>{let r=e.createTexture();e.activeTexture(e.TEXTURE0+n),e.bindTexture(e.TEXTURE_2D,r),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t);for(let[t,n]of[[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE],[e.TEXTURE_MIN_FILTER,e.LINEAR],[e.TEXTURE_MAG_FILTER,e.LINEAR]])e.texParameteri(e.TEXTURE_2D,t,n);return r};function g(n){if(!(e=n.getContext(`webgl2`,{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1})))throw 0;let r=e.createProgram();for(let[t,n]of[[e.VERTEX_SHADER,`#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`],[e.FRAGMENT_SHADER,`#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uPeinture, uNom;
uniform vec2 uTaille, uBoite;                               // l'écran, et la taille du nom, en px CSS
uniform float uK, uT, uP, uVit, uSortie, uSens, uPas;       // échelle ; temps ; avancée 0..1 ; élan 0..1 ; 1 à la sortie ; sens ; pas de la trame
const mat2 R = mat2(.7071, -.7071, .7071, .7071);
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.), f.x), f.y); }
// la peinture du site, floue, qui coule lentement, toujours à la même allure : rien dans le fond ne dépend du balayage, sinon il pulse
vec3 matiere(vec2 P){
  vec2 q = P / uTaille.y;
  vec2 n = vec2(bruit(q * 1.7 + vec2(uT * .16, 3.)), bruit(q * 1.7 + vec2(9., -uT * .19))) - .5;
  n += .45 * (vec2(bruit(q * 4.1 + n * 2. - uT * .2), bruit(q * 4.1 - n * 2. + 21. + uT * .17)) - .5);
  vec2 u = P / uTaille + n * .34 + vec2(uT * .018, 0.);
  u = 1. - abs(1. - mod(u, 2.));
  // la même coulée en haut à droite et en bas à gauche : la lumière traverse l'écran en diagonale
  vec3 c = mix(texture(uPeinture, u).rgb, texture(uPeinture, 1. - u).rgb, smoothstep(.38, .62, P.y / uTaille.y + n.x * .5));
  return c * c * 1.25 + c * .12;
}
// l'intensité : forte sur les bords de l'écran, calme derrière le nom
float champ(vec2 P){
  vec2 q = (P - uTaille * .5) / uTaille;
  float loin = smoothstep(.10, .62, length(q * vec2(.85, 1.25)));
  return mix(.16, .72, loin);
}
vec4 lettres(vec2 P){
  vec2 q = (P - uTaille * .5) / uBoite + .5;
  return q.x <= 0. || q.x >= 1. || q.y <= 0. || q.y >= 1. ? vec4(0.) : texture(uNom, q);
}
void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uK - gl_FragCoord.y) / uK;
  // le bord : une courbe tendue par la vitesse, plate à l'arrêt
  float y = uSens > 0. ? P.y : uTaille.y - P.y;
  float bord = mix(uTaille.y + 2., -2., uP) - min(uTaille.y * .11, uTaille.x * .13) * uVit * sin(3.14159 * P.x / uTaille.x);
  float d = uSortie > .5 ? bord - y : y - bord, plein = clamp(d * uK + .5, 0., 1.);
  if (plein <= 0.) { o = vec4(0.); return; }
  vec2 dir = (P - uTaille * .5) / uTaille.y;
  // le fond : la matière dans le noir, puis la trame. C'est la taille du point qui fait la lumière
  vec3 col = vec3(.018, .019, .023) + matiere(P) * champ(P) * .20;
  vec2 g = R * P / uPas, c = floor(g) + .5, v = g - c, centre = transpose(R) * c * uPas;
  vec3 l = matiere(centre) * champ(centre);
  float ton = clamp(max(l.r, max(l.g, l.b)) * 1.15 - .03, 0., 1.), r = .46 * sqrt(ton), w = .7 / (uPas * uK);
  vec2 ec = R * dir * .13;                                                   // les couleurs se décalent un peu vers les bords
  vec3 pt = smoothstep(r + w, r - w, vec3(length(v - ec), length(v), length(v + ec))) * step(.002, ton);
  col += pt * (l * .72 + .03 * ton);
  // un liseré chaud sur le bord, quand il file
  col += vec3(1., .20, .13) * exp(-d / 5.) * .5 * uVit;
  // le nom, avec la même aberration : franche au passage, à peine visible une fois posé
  float a = .5 + 1.6 * uVit;
  vec4 nr = lettres(P - vec2(a, 0.)), ng = lettres(P), nb = lettres(P + vec2(a, 0.));
  vec3 na = vec3(nr.a, ng.a, nb.a);
  col = col * (1. - na) + vec3(nr.r, ng.g, nb.b);
  // vignette et grain
  col *= 1. - .30 * smoothstep(.45, 1.15, length(dir));
  col += (h12(gl_FragCoord.xy + floor(uT * 24.) * vec2(13.7, 7.1)) - .5) * .05;
  o = vec4(clamp(col, 0., 1.) * plein, plein);
}`]]){let i=e.createShader(t);if(e.shaderSource(i,n),e.compileShader(i),e.attachShader(r,i),!e.getShaderParameter(i,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(i))}e.bindAttribLocation(r,0,`p`),e.linkProgram(r),e.useProgram(r),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),t=new Proxy({},{get:(t,n)=>n in t?t[n]:t[n]=e.getUniformLocation(r,n)}),e.uniform1i(t.uPeinture,0),e.uniform1i(t.uNom,1),n.addEventListener(`webglcontextlost`,()=>{e=null,postMessage(`echec`)})}const _=()=>{let t=Math.round(n*i),a=Math.round(r*i);(e.canvas.width!==t||e.canvas.height!==a)&&(e.canvas.width=t,e.canvas.height=a),e.viewport(0,0,t,a)};function v(a,o,s,c){_(),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,d.t),e.uniform2f(t.uTaille,n,r),e.uniform2f(t.uBoite,d.w,d.h),e.uniform1f(t.uK,i),e.uniform1f(t.uT,4+a/1e3%600),e.uniform1f(t.uP,o),e.uniform1f(t.uVit,s),e.uniform1f(t.uSortie,c),e.uniform1f(t.uSens,u),e.uniform1f(t.uPas,n<760?9:11),e.drawArrays(e.TRIANGLES,0,3)}const y=()=>{e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT)};function b(t){if(!e||!s){p=!1;return}c||=t;let n=Math.min(1,(t-c)/l),r=s===`plein`?0:Math.sin(Math.PI*m(n));s===`sort`&&n>=1?(s=``,p=!1,y(),postMessage(`fini`)):(v(t,s===`plein`?1:m(n),r,+(s===`sort`)),s===`entre`&&n>=1&&(s=`plein`,postMessage(`couvert`)),requestAnimationFrame(b))}const x=(e,t)=>{s=e,l=t,c=0,p||(p=!0,requestAnimationFrame(b))},S=()=>{if(!o&&a&&f.length){o=!0,d=f[0];for(let e of f)d=e,v(0,1,0,0);e.finish(),y(),postMessage(`pret`)}};onmessage=async({data:t})=>{try{if(t.canvas){g(t.canvas);let e=await createImageBitmap(await(await fetch(t.image)).blob());h(e,0),a=!0,S()}if(!e)return;if(t.w&&(n=t.w,r=t.h,i=t.k),t.noms){let n=f.indexOf(d);f.forEach(t=>e.deleteTexture(t.t)),f=t.noms.map(e=>({w:e.w,h:e.h,t:h(e.b,1)})),d=f[Math.max(0,n)],S()}t.fermer&&(d=f[t.fermer.i],u=t.fermer.sens,x(`entre`,t.fermer.ms)),t.ouvrir&&x(`sort`,t.ouvrir.ms)}catch(e){console.error(`[passage]`,e),postMessage(`echec`)}};