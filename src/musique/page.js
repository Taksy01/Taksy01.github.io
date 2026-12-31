// La page Musique : ce qu'Alexandre joue, puis une vraie partition sur laquelle on improvise.
import { $ } from '../coeur/outils.js';
import { monterPartition } from './partition.js';

const html = () => `
  <section class="wrap mu__intro"><p class="mu__ans"><b>15</b> <span>ans de trompette</span></p><p class="mu__phrase">J’ai joué dans quelques orchestres et ensembles de cuivres, et je fais aujourd’hui partie d’un groupe de jazz improvisé.</p></section>
  <section class="mu__impro" aria-labelledby="mu-impro">
    <div class="wrap mu__tete"><h3 id="mu-impro">À vous d’improviser</h3><p>En jazz, les musiciens se mettent d’accord sur une suite d’accords. La mélodie, elle, s’invente sur le moment.</p></div>
    <div class="mu__portee" tabindex="0" role="group" aria-label="Portée à jouer. Les flèches haut et bas choisissent la note, la barre d’espace la fait sonner"></div>
    <div class="wrap mu__pied"><div class="mu__boutons"><button type="button" data-mu-groupe aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="lire" d="M8 5.5v13l10.5-6.5z"/><path class="pause" d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>Piano, basse et batterie</button><button type="button" data-mu-debut><svg class="trait" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v5h5M5.6 10a7.5 7.5 0 1 1-1 5"/></svg>Recommencer</button></div></div></section>`;

export function monterMusique(hote, e, { racine }) {
  const boite = document.createElement('div'); boite.className = 'mu'; boite.innerHTML = html(); hote.classList.add('fp__page--musique'); hote.prepend(boite);
  const partition = monterPartition($('.mu__portee', boite), { groupe: $('[data-mu-groupe]', boite), debut: $('[data-mu-debut]', boite), repere: $('#mu-impro', boite), racine });
  boite.partition = partition;
  return { eclairer() {}, detruire: partition.detruire };
}
export function preparerMusique() {}
