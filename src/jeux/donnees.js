// La page Jeux vidéo : une grande illustration par jeu. Succès, dates et heures relevés sur le profil Steam d'Alexandre.
export const DOSSIER = './jeux/';
export const PROFIL = { nom: 'Taksy09', image: 'profil', lien: 'https://steamcommunity.com/profiles/76561198059800866' };
// centre : ce qu'on garde quand l'écran coupe l'image ; plan : le détourage qui fait passer le titre derrière le personnage ;
// air : ce qui vole devant l'image [couleur, sens (1 monte, -1 tombe), vitesse, combien]
export const JEUX = [
  { nom: 'Elden Ring', image: 'elden-ring', plan: 'elden-ring-plan', r: 3840 / 1240, centre: [0.5, 0.5], succes: 42, heures: 489, air: [[1.0, 0.62, 0.24], 1, 1, 80] },
  { nom: 'Elden Ring Nightreign', image: 'nightreign', r: 1208 / 560, centre: [0.5, 0.4], succes: 37, heures: 211, air: [[0.55, 0.68, 1.0], 1, 0.8, 60] },
  { nom: 'Dark Souls III', image: 'dark-souls-3', r: 1212 / 560, centre: [0.5, 0.3], succes: 43, air: [[1.0, 0.45, 0.12], -1, 0.8, 70] },
  { nom: 'Dark Souls II', image: 'dark-souls-2', r: 1208 / 560, centre: [0.5, 0.5], enHaut: true, succes: 38, air: [[0.85, 0.80, 0.70], 1, 0.5, 45] },
  { nom: 'Dark Souls Remastered', image: 'dark-souls', r: 1212 / 564, centre: [0.5, 0.4], succes: 41, air: [[1.0, 0.42, 0.10], 1, 1.6, 80] },
  { nom: 'Sekiro', image: 'sekiro', r: 1208 / 564, centre: [0.5, 0.4], succes: 34, air: [[1.0, 0.34, 0.08], 1, 2, 90] },
];
export const LES_MIENS = [['Shape Madness', 'shape-madness'], ['Deepvale', 'deepvale'], ['Poly Rush', 'polyrush']];
