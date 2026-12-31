// La page Musique : ce qu'Alexandre joue, puis une vraie partition sur laquelle on improvise.
import { $ } from '../coeur/outils.js';
import { monterPartition } from './partition.js';

const html = () => `
  <section class="wrap mu__intro"><p>Je joue de la trompette <b>depuis quatorze ans</b>. J’ai joué dans quelques orchestres et ensembles de cuivres, et je fais aujourd’hui partie d’un groupe de <b>jazz improvisé</b>.</p></section>
  <section class="mu__impro" aria-labelledby="mu-impro">
    <div class="wrap mu__tete"><h3 id="mu-impro">À vous d’improviser</h3><p>En jazz, les musiciens se mettent d’accord sur une suite d’accords. La mélodie, elle, s’invente sur le moment.</p></div>
    <div class="mu__portee" tabindex="0" role="group" aria-label="Portée à jouer. Les flèches haut et bas choisissent la note, la barre d’espace la fait sonner"></div>
    <div class="wrap mu__pied"><div class="mu__boutons"><button type="button" data-mu-groupe aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="lire" d="M8 5.5v13l10.5-6.5z"/><path class="pause" d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>Piano, basse et batterie</button><button type="button" data-mu-sourdine aria-pressed="false">Sourdine</button><button type="button" data-mu-debut><svg class="trait" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v5h5M5.6 10a7.5 7.5 0 1 1-1 5"/></svg>Recommencer</button></div>
      <p>Les notes sont celles de la gamme de blues. En dessous, les trois pistons de la trompette, en rouge ceux qu’on enfonce.</p></div></section>
  <section class="mu__projet"><p>La musique est aussi le sujet d’un de mes projets, <b>Musicode</b>, un catalogue de morceaux que chacun range et note.</p><a href="#dossiers" data-mu-projet>Voir mes petits projets<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></section>`;

export function monterMusique(hote, e, { racine, versPage }) {
  const boite = document.createElement('div'); boite.className = 'mu'; boite.innerHTML = html(); hote.classList.add('fp__page--musique'); hote.prepend(boite);
  const partition = monterPartition($('.mu__portee', boite), { groupe: $('[data-mu-groupe]', boite), sourdine: $('[data-mu-sourdine]', boite), debut: $('[data-mu-debut]', boite), repere: $('#mu-impro', boite), racine });
  $('[data-mu-projet]', boite).addEventListener('click', (ev) => { ev.preventDefault(); versPage('#dossiers'); }); boite.partition = partition;
  return { eclairer() {}, detruire: partition.detruire };
}
export function preparerMusique() {}
