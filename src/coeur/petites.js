// Les petites images (icônes, canons, dessins du jeu, miniatures des dossiers) sont chargées et décodées pendant l'écran de
// chargement, puis gardées en mémoire : elles ne doivent jamais apparaître sous les yeux du visiteur.
import { $$ } from './outils.js';

const gardees = new Map();
export function petite(src) {
  if (!gardees.has(src)) {
    const im = new Image();
    im.src = src;
    im.pret = im.decode().catch(() => {});
    gardees.set(src, im);
  }
  return gardees.get(src);
}
const CANONS = ['base', 'sniper', 'laser', 'railgun', 'blaster', 'machinegun', 'gatling', 'barrage', 'splitter', 'heavy', 'reflector', 'meteor', 'orbit'];
const DEEPVALE = ['vial', 'berry', 'extractP', 'glue', 'surgeP', 'obsidian', 'edge', 'tonicSwift', 'tonicKeen', 'sunstone', 'elixir', 'whiteCore', 'purpleFlame'];
const LANGAGES = ['kotlin', 'javascript', 'html', 'css', 'php', 'sql', 'java', 'cplusplus', 'threejs-blanc', 'nodejs', 'firebase-flamme', 'd3', 'mysql', 'langchain', 'mistral', 'figma'];
export function chargerPetites() {
  const page = $$('img').map((im) => {
    im.loading = 'eager';
    im.decoding = 'sync';
    return im.decode().catch(() => {});
  });
  const fiches = [...CANONS.map((n) => `./canons/${n}.webp`), ...['triangle', 'square', 'pentagon', 'ball', 'diamond'].map((n) => `./jeu/${n}.webp`), ...DEEPVALE.map((n) => `./deepvale/${n}.png`), './deepvale/faux.webp', './icons/androidstudio.webp', './icons/canva.webp', ...LANGAGES.map((n) => `./icons/${n}.svg`)];
  return Promise.all([...page, ...fiches.map((s) => petite(s).pret)]);
}

// les grandes captures : une par une, en fond, quand on approche des projets ; elles sont là quand la fiche s'ouvre
export function chargerEnFond(srcs) {
  let i = 0;
  const suivante = () => {
    if (i >= srcs.length) {
      return;
    }
    const im = new Image();
    im.fetchPriority = 'low';
    im.onload = im.onerror = suivante;
    im.src = srcs[i++];
  };
  suivante();
  suivante();
}
// une capture pas encore arrivée se révèle en douceur, d'un bloc
export function reveler(images) {
  images.forEach((im) => {
    if (im.complete && im.naturalWidth) {
      return;
    }
    im.classList.add('est-attendue');
    const voir = () => im.decode().catch(() => {}).then(() => im.classList.remove('est-attendue'));
    im.addEventListener('load', voir, { once: true });
    im.addEventListener('error', () => im.classList.remove('est-attendue'), { once: true });
  });
}
