// Les sept accords de la gamme de do majeur. Un clic en fait sonner un, le bouton enchaîne le deuxième, le cinquième et le premier.
// Même écriture que la partition : pour trompette, donc un ton plus haut que ce qu'on entend.
import { $, $$ } from '../coeur/outils.js';

export const DEGRES = [['I', 'Cmaj7', 'do'], ['II', 'Dm7', 'ré'], ['III', 'Em7', 'mi'], ['IV', 'Fmaj7', 'fa'], ['V', 'G7', 'sol'], ['VI', 'Am7', 'la'], ['VII', 'Bm7♭5', 'si']];
const CADENCE = [2, 5, 1], ECART = 1300, TENUE = 2200;       // en millièmes de seconde

export function monterDegres(boite, { accord, preparer, pause, surDepart }) {
  const marches = $$('[data-degre]', boite), roles = $$('[data-role]', boite), bouton = $('[data-mu-cadence]', boite); let minuteurs = [], mort = false;
  const allumer = (d) => { marches.forEach((m) => m.classList.toggle('sonne', +m.dataset.degre === d)); roles.forEach((r) => r.classList.toggle('sonne', +r.dataset.role === d)); };
  const arreter = () => { minuteurs.forEach(clearTimeout); minuteurs = []; allumer(0); bouton.classList.remove('joue'); };
  // les accords partent à l'heure de la carte son, l'éclairage suit
  async function jouer(suite) {
    arreter(); pause(); accord(null); const pret = preparer(suite), moi = (jouer.tour = (jouer.tour ?? 0) + 1); await pret; if (mort || moi !== jouer.tour) return;
    suite.forEach((d, k) => { accord(d, (k * ECART) / 1000); minuteurs.push(setTimeout(() => allumer(d), k * ECART + 20)); });
    if (suite.length > 1) bouton.classList.add('joue'); minuteurs.push(setTimeout(arreter, (suite.length - 1) * ECART + TENUE));
  }
  marches.forEach((m) => m.addEventListener('click', () => jouer([+m.dataset.degre]))); bouton.addEventListener('click', () => jouer(CADENCE)); surDepart(() => { jouer.tour = (jouer.tour ?? 0) + 1; arreter(); accord(null); });
  return { detruire() { mort = true; arreter(); } };
}
