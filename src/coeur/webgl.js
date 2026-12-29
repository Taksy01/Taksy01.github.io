// Ce que chaque effet WebGL faisait dans son coin : compiler, lier, retrouver les uniformes.
export const VS_PLEIN = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const TRIANGLE = new Float32Array([-1, -1, 3, -1, -1, 3]);          // un seul triangle couvre l'écran

// Chrome ne garde que 16 contextes WebGL par onglet et coupe le plus ancien au-delà. La page en ouvre une dizaine : après un
// rechargement, ceux de l'ancienne page comptent encore un moment. On les rend donc tout de suite en partant.
const ouverts = new Set();
addEventListener('pagehide', (e) => { if (!e.persisted) for (const gl of ouverts) gl.getExtension('WEBGL_lose_context')?.loseContext(); });

// Rend { programme, u } ou null. « p » (la position) est toujours l'attribut 0.
export function creerProgramme(gl, vs, fs, nom) {
  ouverts.add(gl);
  const programme = gl.createProgram(), shaders = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, source]) => {
    const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(programme, s); return s;
  });
  gl.bindAttribLocation(programme, 0, 'p'); gl.linkProgram(programme);
  if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) {          // une seule attente, après la compilation des deux
    if (!gl.isContextLost()) console.error(`[${nom}]`, gl.getProgramInfoLog(programme), ...shaders.map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  for (const s of shaders) gl.deleteShader(s);
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(programme, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const { name } = gl.getActiveUniform(programme, i); u[name.replace('[0]', '')] = gl.getUniformLocation(programme, name);
  }
  return { programme, u };
}

// Compile plusieurs programmes d'un coup sans figer la page : on attend que la carte graphique ait fini avant de lui parler.
// liste : { nom: [vs, fs] } ; remplit sortie[nom] = { programme, u } au fur et à mesure, et rend sortie, ou null si l'un d'eux échoue.
export async function creerProgrammes(gl, liste, sortie = {}) {
  ouverts.add(gl); const ext = gl.getExtension('KHR_parallel_shader_compile'), l = Object.entries(liste).map(([nom, sources]) => {
    const programme = gl.createProgram(), shaders = sources.map((source, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(programme, s); return s; });
    gl.bindAttribLocation(programme, 0, 'p'); gl.linkProgram(programme); return { nom, programme, shaders };
  });
  for (const { nom, programme, shaders } of l) {
    do await new Promise((ok) => setTimeout(ok, 16)); while (ext && !gl.isContextLost() && !gl.getProgramParameter(programme, ext.COMPLETION_STATUS_KHR));
    if (gl.isContextLost()) return null;
    if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) { console.error(`[${nom}]`, gl.getProgramInfoLog(programme), ...shaders.map((s) => gl.getShaderInfoLog(s))); return null; }
    const u = {}; for (let i = 0, n = gl.getProgramParameter(programme, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(programme, i); u[name.replace('[0]', '')] = gl.getUniformLocation(programme, name); }
    shaders.forEach((s) => gl.deleteShader(s)); sortie[nom] = { programme, u };
  }
  return sortie;
}
export const rendreContexte = (gl) => { ouverts.delete(gl); gl.getExtension('WEBGL_lose_context')?.loseContext(); };

export function poserTriangle(gl) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, TRIANGLE, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
export const reglerTexture = (gl, { filtre = gl.LINEAR, reduction = filtre, bord = gl.CLAMP_TO_EDGE } = {}) => {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, reduction); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtre);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, bord); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, bord);
};
export const agrandir = (toile, w, h) => { if (toile.width < w || toile.height < h) { toile.width = Math.max(toile.width, w); toile.height = Math.max(toile.height, h); } };

// Les téléphones n'acceptent que 8 contextes WebGL à la fois : les trames et l'atmosphère empruntent celui des Passions,
// dessinent dedans, puis recopient l'image dans leur propre canvas.
export function creerPasse(gl, fs, nom) {
  const p = gl && creerProgramme(gl, VS_PLEIN, fs, nom);
  if (!p) return null;
  let avant = null;
  return {
    gl, u: p.u,
    debut(w, h) { avant = gl.getParameter(gl.CURRENT_PROGRAM); agrandir(gl.canvas, w, h); gl.useProgram(p.programme); gl.viewport(0, 0, w, h); },
    fin(c2, w, h) {
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(avant);      // l'autre module retrouve son programme
      c2.globalCompositeOperation = 'copy'; c2.drawImage(gl.canvas, 0, gl.canvas.height - h, w, h, 0, 0, w, h);
    },
  };
}
