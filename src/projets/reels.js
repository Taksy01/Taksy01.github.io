// Les trois projets de la bande-annonce, et les deux montages (paysage, portrait).
export const PROJETS_MUR = [
  { id: 'shape-madness', name: 'Shape Madness', kind: 'Jeu mobile · Android', sub: 'Une tourelle, des vagues de formes, un téléphone qu’on penche pour viser.' },
  { id: 'deepvale', name: 'Deepvale', kind: 'Jeu web · pixel art', sub: 'Une vallée à creuser, des cristaux, des quêtes, jusqu’au volcan.' },
  { id: 'polyrush', name: 'Poly Rush', kind: 'Jeu web · parkour 3D', sub: 'Des parcours chronométrés, un classement, des replays au centième.' },
];
// debuts : l'instant où commence chaque projet, en secondes ; ambiances : à partir de quand le fond de la vidéo est noir ou blanc
const montage = (nom, w, h) => ({ src: `${nom}.mp4`, leger: `${nom}-leger.mp4`, w, h, duree: 32.55, debuts: [0, 10.8333, 21.6833], ambiances: [[0, 'dark'], [22.4833, 'white']] });
export const REELS = { paysage: montage('reel-paysage', 1920, 1080), portrait: montage('reel-portrait', 1000, 2160) };
