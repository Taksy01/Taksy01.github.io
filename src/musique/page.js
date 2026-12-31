// La page Musique : ce qu'Alexandre joue, puis une vraie partition sur laquelle on improvise.
import { $ } from '../coeur/outils.js';
import { DEGRES, monterDegres } from './degres.js';
import { monterPartition } from './partition.js';

const html = () => `
  <section class="wrap mu__intro"><p class="mu__ans"><b>15</b> <span>ans de trompette</span></p><p class="mu__phrase">J’ai joué dans quelques orchestres et ensembles de cuivres, et je fais aujourd’hui partie d’un groupe de jazz improvisé.</p></section>
  <section class="mu__degres" aria-labelledby="mu-degres">
    <div class="wrap mu__tete"><h3 id="mu-degres">Les degrés</h3><p>Une gamme a sept notes, et sur chacune on construit un accord. Ces accords sont numérotés en chiffres romains, ce sont les degrés.</p></div>
    <div class="wrap mu__marches">${DEGRES.map(([d, accord, note], i) => `<button type="button" data-degre="${i + 1}" style="--n:${i}"><b>${d}</b><i>${accord}</i><span>${note}</span></button>`).join('')}</div>
    <div class="wrap mu__cadence"><div><p>L’enchaînement le plus courant en jazz va du deuxième degré au cinquième, puis au premier.</p><div class="mu__boutons"><button type="button" data-mu-cadence><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>Écouter II V I</button></div></div>
      <dl><div data-role="2"><dt>II</dt><dd>Il prépare l’accord suivant.</dd></div><div data-role="5"><dt>V</dt><dd>Il crée une tension, et on attend la suite.</dd></div><div data-role="1"><dt>I</dt><dd>Il résout cette tension. C’est l’accord de repos.</dd></div></dl></div></section>
  <section class="mu__impro" aria-labelledby="mu-impro">
    <div class="wrap mu__tete"><h3 id="mu-impro">À vous d’improviser</h3><p>En jazz, les musiciens se mettent d’accord sur une suite d’accords. La mélodie, elle, s’invente sur le moment.</p></div>
    <div class="mu__portee" tabindex="0" role="group" aria-label="Portée à jouer. Les flèches haut et bas choisissent la note, la barre d’espace la fait sonner"></div>
    <div class="wrap mu__pied"><div class="mu__boutons"><button type="button" data-mu-groupe aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="lire" d="M8 5.5v13l10.5-6.5z"/><path class="pause" d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>Piano, basse et batterie</button><button type="button" data-mu-debut><svg class="trait" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v5h5M5.6 10a7.5 7.5 0 1 1-1 5"/></svg>Recommencer</button></div></div></section>`;

export function monterMusique(hote, e, { racine }) {
  const boite = document.createElement('div'); boite.className = 'mu'; boite.innerHTML = html(); hote.classList.add('fp__page--musique'); hote.prepend(boite);
  const partition = monterPartition($('.mu__portee', boite), { groupe: $('[data-mu-groupe]', boite), debut: $('[data-mu-debut]', boite), repere: $('#mu-impro', boite), racine });
  const degres = monterDegres($('.mu__degres', boite), partition);
  boite.partition = partition;
  return { eclairer() {}, detruire() { degres.detruire(); partition.detruire(); } };
}
export function preparerMusique() {}
