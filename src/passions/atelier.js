// Le contexte WebGL partagé : les trois passions, l'atmosphère autour d'elles, les trames entre les sections et la matière des titres
// dessinent toutes dedans, puis recopient leur image dans leur propre canvas.
import { poserTriangle } from '../coeur/webgl.js';
import { reduit } from '../coeur/page.js';
import { creerPassions } from './moteur.js';

export function creerAtelier() {
  const gl = document.createElement('canvas').getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  poserTriangle(gl);
  const { sujets, qualite, chargement } = creerPassions({ gl, reduit }), debut = performance.now();
  return { gl, sujets, qualite, chargement, arret: false, aller: null, temps: () => (performance.now() - debut) / 1000 };
}
