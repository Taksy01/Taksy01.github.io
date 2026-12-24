import { dessinerTextures } from './textures.dessin.js';
dessinerTextures((nom, blob) => postMessage({ nom, blob })).then(() => postMessage({ fini: true }), (e) => postMessage({ erreur: String(e) }));
