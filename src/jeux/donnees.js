// Ce que montre la page Jeux vidéo. Dates et succès relevés sur le profil Steam public ; du plus ancien au plus récent.
export const DOSSIER = './jeux/';
export const MONDE = 'entre-terre';                         // l'ouverture en une seule image, pour la liste et pour les navigateurs sans WebGL
// image : une capture dans public/jeux, avec la partie à montrer (centre, zoom) ; sans image, un décor d'attente de cette teinte
export const JEUX = [
  { nom: 'Elden Ring', texte: 'Un grand monde ouvert, à explorer à pied ou à cheval.', date: '11 février 2025', succes: 42, image: MONDE, vue: [0.36, 0.33, 0.62], teinte: [0.60, 0.44, 0.20] },
  { nom: 'Sekiro', texte: 'Un jeu de sabre dans le Japon féodal, où tout se joue sur la parade.', date: '26 juin 2025', succes: 34, teinte: [0.62, 0.25, 0.13] },
  { nom: 'Elden Ring Nightreign', texte: 'Des parties courtes, souvent à trois, qui finissent par un grand combat.', date: '14 février 2026', succes: 37, heures: 211, teinte: [0.22, 0.30, 0.52] },
  { nom: 'Dark Souls Remastered', texte: 'Le premier Dark Souls, sorti en 2011 et remis à neuf en 2018.', date: '16 avril 2026', succes: 41, teinte: [0.50, 0.38, 0.22] },
  { nom: 'Dark Souls III', texte: 'Le dernier de la trilogie, sorti en 2016.', date: '6 mai 2026', succes: 43, teinte: [0.55, 0.30, 0.16] },
  { nom: 'Dark Souls II', texte: 'Le deuxième Dark Souls, sorti en 2014.', date: '7 septembre 2026', succes: 38, teinte: [0.26, 0.42, 0.42] },
];
