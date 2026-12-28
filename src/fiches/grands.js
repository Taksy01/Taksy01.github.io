// Le corps de la fiche d'un gros projet : trois chiffres, puis des parties (une image, deux images, un schéma ou les zones), puis qui a fait quoi.
import { $, $$ } from '../coeur/outils.js';
import { animerScene } from './scene.js';
import { SCHEMAS, lireVague } from './schemas.js';

const textes = (t) => [].concat(t).map((p) => `<p>${p}</p>`).join('');

export function dessinerGrand(e, imageProjet) {
  let cote = 0;
  const image = (n, titre) => imageProjet(e, n, titre);
  const partie = (p) => {
    if (p.paire) {
      return `<div class="gp__paire">${p.paire.map((q) => `<figure class="gp__vue">${image(q.vue, q.titre)}<figcaption><h3>${q.titre}</h3>${textes(q.texte)}</figcaption></figure>`).join('')}</div>`;
    }
    if (p.vue) {
      return `<figure class="gp__large${cote++ % 2 ? ' gp__large--droite' : ''}">${image(p.vue, p.titre)}<figcaption><h3>${p.titre}</h3>${textes(p.texte)}</figcaption></figure>`;
    }
    const corps = p.zones
      ? `<ol class="gp__zones">${p.zones.map((z) => `<li>${image(z.vue, z.nom)}<p><b>${z.nom}</b><span class="mono">${z.prix}</span></p></li>`).join('')}</ol>`
      : `<div class="gp__schema">${SCHEMAS[p.schema]()}</div>`;
    return `<section class="gp__partie"><header><h3>${p.titre}</h3><div>${textes(p.texte)}</div></header>${corps}</section>`;
  };
  return `<dl class="pv__chiffres pv__chiffres--trait" style="--n: ${e.chiffres.length}">${e.chiffres.map(([v, l]) => `<div><dd>${v}</dd><dt>${l}</dt></div>`).join('')}</dl>
    <div class="gp">${e.parties.map(partie).join('')}
      ${e.qui ? `<section class="gp__qui"><header><h3>Réalisation</h3>${e.par ? `<p>${e.par}</p>` : ''}</header><div class="gp__roles">${e.qui.map(([titre, t]) => `<div><h4>${titre}</h4>${textes(t)}</div>`).join('')}</div></section>` : ''}
    </div>${e.note ? `<p class="pv__note">${e.note}</p>` : ''}`;
}

// les vagues : la barre survolée, touchée ou atteinte au clavier se lit au-dessus du graphique
export function animerGrand(racine) {
  animerScene($('[data-scene]', racine), racine.closest('.pv'));
  const lue = $('[data-vague-lue]', racine);
  if (!lue) {
    return;
  }
  const barres = $$('[data-vague]', racine);
  const lire = (b) => {
    if (!b || b.classList.contains('est-lue')) {
      return;
    }
    barres.forEach((x) => x.classList.toggle('est-lue', x === b));
    lue.innerHTML = lireVague(+b.dataset.vague);
  };
  const liste = $('.vagues__barres', racine);
  ['pointerover', 'focusin', 'click'].forEach((n) => liste.addEventListener(n, (ev) => lire(ev.target.closest('li')?.firstElementChild)));
}
