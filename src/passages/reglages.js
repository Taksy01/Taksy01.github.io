// Passages entre les sections, pilotés par le scroll.
//   entre clair et sombre : la partie suivante monte dans la précédente, annoncée par une trame de points
//     Présentation → Parcours, Projets → Petits projets, Compétences → Passions
//   Parcours → Projets             un dossier noir à onglet glisse par-dessus ; les lettres du titre montent une à une
//   Petits projets → Compétences   le même dossier, en clair
//   Passions → Contact             simple scroll
// Unités : tout est exprimé en « v » = hauteur de l'écran.

export const REGLAGES = {
  // Présentation (à partir de la fin de la plongée)
  texteDebut: -0.95, texteFin: 0.25,     // le texte s'écrit entre ces deux points ; il commence quand il ne reste que quelques diodes au bord
  menu: 0.7,                             // le menu arrive avant la fin de la plongée, juste après les premiers mots
  douceur: 0.4,                          // demi-longueur du démarrage progressif de la page
  // Titre du parcours : il ralentit sur cette distance avant et après son point d'arrêt, puis repart de la même façon
  arret: 0.3, reprise: 0.15,
  // Titre des projets : hauteur du haut du bandeau dans l'écran (1 = en bas, 0 = en haut) au début et à la fin
  titreDebut: 0.94, titreFin: 0.44, titreVague: 0.9,       // vague : décalage entre la première et la dernière lettre
  // Rétroéclairage du bandeau vidéo
  lueurForce: 1.3, lueurCouleur: 1.75, lueurTemps: 0.16,   // puissance, saturation, temps de réaction en secondes
};

export const monter = (y) => (y ? `translate3d(0, ${y.toFixed(2)}px, 0)` : '');

// Section épinglée jusqu'à E, puis relâchée en accélérant doucement entre E-W et E+W (jamais d'à-coup :
// la vitesse passe de 0 à 1 sans saut). Renvoie le décalage à appliquer à sa position naturelle.
export function relachement(y, E, W) {
  if (y >= E + W) return 0;
  if (y <= E - W) return y - E;
  const u = (y - E + W) / (2 * W);
  return y - E - 2 * W * (u * u * u - (u * u * u * u) / 2);
}
