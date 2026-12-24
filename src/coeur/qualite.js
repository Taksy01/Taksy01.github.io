// La qualité s'adapte à la machine, scène par scène.
//   machine à l'aise     niveau 0 : tout est dessiné en pleine définition, rien ne change
//   machine qui peine    la scène à l'écran est calculée avec moins de pixels, puis agrandie. Les formes, les couleurs et
//                        les mouvements restent les mêmes : seule la finesse baisse.
// Trois sources, dans l'ordre : ce qu'on a appris à la visite précédente, un court essai pendant le chargement, puis la mesure
// en continu. Toutes les scènes passent par ici : avant, chacune avait sa propre règle, et les plus lourdes n'en avaient aucune.
//
// Pour forcer un niveau (essais) : ajouter ?qualite=0 … ?qualite=5 à l'adresse.

const ECHELLES = [1, 0.85, 0.72, 0.6, 0.5, 0.42];                    // part de la définition, en largeur et en hauteur
const DERNIER = ECHELLES.length - 1, CLE = 'qualite-2', DUREE = 7 * 864e5;
const LENT = 20.5;                                                   // ms par image, en moyenne : en dessous de ~49 images/s on allège
const FENETRE = { images: 14, ms: 500 };

const force = new URLSearchParams(location.search).get('qualite'), impose = force !== null && force !== '' && +force >= 0 ? Math.min(DERNIER, Math.round(+force)) : null;
const ecran = () => `${innerWidth}x${innerHeight}@${devicePixelRatio || 1}`;
const memoire = (() => {
  try { const m = JSON.parse(localStorage.getItem(CLE)); if (m && Date.now() - m.quand < DUREE && m.ecran === ecran()) return m.niveaux || {}; } catch { /* rien d'enregistré */ }
  return {};
})();
const retenir = () => {
  if (impose !== null) return;
  try { localStorage.setItem(CLE, JSON.stringify({ quand: Date.now(), ecran: ecran(), niveaux: Object.fromEntries([...scenes].map(([n, s]) => [n, s.niveau])) })); } catch { /* navigation privée */ }
};

const scenes = new Map();
let temps = [], somme = 0, repos = 0, gel = 0, essai = null, bride = false;

// poids : ce que coûte la scène, par rapport au hero en vol ; max : dernier niveau permis (les trames fines ont besoin de pixels)
export function reglerQualite(nom, { poids = 1, max = DERNIER, change = () => {} } = {}) {
  const s = {
    nom, poids, max, change, vue: -1, niveau: Math.min(max, impose ?? memoire[nom] ?? 0),
    get echelle() { return ECHELLES[s.niveau]; },
    // sur les machines modestes, les fonds lents sont dessinés une image sur deux ; la page, elle, bouge toujours à pleine vitesse
    get cadence() { return s.niveau >= 3 ? 2 : 1; },
    active() { s.vue = tour; },                                      // à appeler à chaque image où la scène dessine
  };
  scenes.set(nom, s);
  return s;
}
const passer = (s, n) => { n = Math.max(0, Math.min(s.max, n)); if (n === s.niveau) return false; s.niveau = n; s.change(); return true; };

// L'essai du chargement : combien de ms pour un million de pixels du hero ? Seulement si on ne connaît pas déjà la machine.
export function etalonner(msParMpx, mpx) {
  if (impose !== null || !(msParMpx > 0)) return;
  for (const s of scenes.values()) {
    if (s.nom in memoire) continue;
    const cout = msParMpx * mpx * s.poids; let n = 0;
    while (n < Math.min(s.max, 4) && cout * ECHELLES[n] ** 2 > 15) n++;
    passer(s, n);
  }
}
// pendant une ouverture ou un zoom, on ne touche à rien : un changement de finesse se verrait
export const geler = (ms = 400) => { gel = Math.max(gel, performance.now() + ms); };

let tour = 0;
const vider = () => { temps = []; somme = 0; };
export function battre(ms) {
  const actives = [...scenes.values()].filter((s) => s.vue === tour); tour++;
  if (impose !== null || bride) return;
  if (!actives.length || ms > 250 || document.hidden || performance.now() < gel) { vider(); return; }
  if (repos > 0) { repos -= ms; return; }
  temps.push(ms); somme += ms;
  if (temps.length < FENETRE.images || somme < FENETRE.ms) return;
  // la moyenne, sans les 20 % les plus lentes : un accroc isolé (une image qui se charge) ne compte pas
  const tri = temps.sort((a, b) => a - b).slice(0, Math.ceil(temps.length * 0.8)), moyenne = tri.reduce((a, b) => a + b, 0) / tri.length;
  vider();
  if (moyenne <= LENT) { essai = null; return; }
  if (!essai) essai = { moyenne, avant: actives.map((s) => [s, s.niveau]) };
  const change = actives.map((s) => passer(s, s.niveau + (moyenne > 45 ? 2 : 1))).some(Boolean);
  if (change) { repos = 350; retenir(); return; }
  // tout est au plus bas et rien n'a bougé : le navigateur est bridé (économie d'énergie) ou c'est le processeur. On rend la netteté.
  if (moyenne > essai.moyenne * 0.9 && moyenne < 45) { for (const [s, n] of essai.avant) passer(s, n); bride = true; retenir(); }
}
export const etatQualite = () => Object.fromEntries([...scenes].map(([n, s]) => [n, s.niveau]));
