// Contact : un ballon de peinture (la matière rouge et ardoise du site) flotte sur une eau d'encre, en bas de page.
//   à l'arrivée  le ballon est retenu au fond ; on le lâche, il jaillit
//   à la souris  on l'attrape, on le lance, on l'enfonce : il pousse, il remonte, il rebondit. Il passe devant la page.
//   sa lumière   il éclaire la page et le décor avec les couleurs de sa peinture (voir eclairage-*.js)
//   sur l'eau    une vraie simulation de vagues : tout s'additionne (souris, ballon, gouttes), rien ne s'efface
// Rendu : les vagues, la scène, les gouttes, un halo sur cinq tailles, puis l'optique (franges, flou de premier plan, grain).
// Unités de la scène : 1 = le rayon du ballon. L'eau est à y = 0.

export const REGLAGES = {
  texture: './tex/signal.webp',         // la peinture du ballon
  gravite: 20, densite: 0.19,           // densité par rapport à l'eau : 0.19 flotte haut, comme un ballon gonflé
  rebond: 0.7, main: 520,               // rebond sur les bords ; fermeté de la main qui le tient
  vagues: 2, calme: 0.5,                // vitesse des vagues ; à quelle vitesse l'eau se calme
  halo: 0.85, franges: 1, grain: 0.03,  // force des post-effets
  pixels: 15e5,                         // nombre de pixels calculés, au maximum
};

export const NIVEAUX = 5, GOUTTES = 140, CHUTES = 16;                  // tailles du halo ; gouttes en l'air ; impacts sur l'eau par image
export const DIST = 11, OEIL = 0.56, FOND = -2.4, REPOS = 0.44;        // distance du ballon, hauteur de l'œil, profondeur de départ, hauteur au repos
export const BASSIN = [-8, 3.4, 16, 16];                 // la zone d'eau simulée (x, z, largeur, longueur)
// la finesse de l'eau et son pas de temps, par niveau de qualité : 384 points de côté, 256 sur les machines modestes
export const EAU = (niveau) => (niveau < 2 ? { maille: 384, pas: 1 / 120 } : { maille: 256, pas: niveau < 3 ? 1 / 120 : 1 / 60 });
