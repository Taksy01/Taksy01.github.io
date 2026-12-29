// Le corps de la fiche d'un gros projet ou d'une formation : quelques chiffres (facultatifs), puis des parties (une image ou un film, deux images, un schéma ou les zones), puis qui a fait quoi.
import { $, $$ } from '../coeur/outils.js';
import { CAPTURES, ICONES, reduit } from '../coeur/page.js';
import { animerScene } from './scene.js';
import { SCHEMAS, lireVague } from './schemas.js';

const textes = (t) => [].concat(t).map((p) => `<p>${p}</p>`).join('');

// les technologies d'une case de tableau, avec leur icône (dans public/icons)
const LOGOS = { 'VB.NET': 'vbnet.webp', 'C#': 'csharp.webp', WinForms: 'winforms.svg', WPF: 'wpf.svg', Oracle: 'base-donnees.svg', Access: 'access.svg', 'Visual Studio': 'visualstudio.webp', Bomgar: 'acces-distant.svg' };
const technos = (noms) => `<ul class="tb__technos">${noms.map((n) => `<li><img src="${ICONES}${LOGOS[n]}" alt="" decoding="async" />${n}</li>`).join('')}</ul>`;

// Un tableau. colonnes : les titres ; lignes : une liste de cases (un texte ou une liste de technologies), la première nomme la ligne ; nombres : les colonnes à afficher en grand.
// Sur téléphone, chaque ligne devient un bloc et data-nom rappelle le titre de la colonne.
const tableau = ({ colonnes, lignes, nombres = [], largeurs = [] }) => `<div class="tb"><table>
  <colgroup>${colonnes.map((_, k) => `<col${largeurs[k] ? ` style="width: ${largeurs[k]}%"` : ''} />`).join('')}</colgroup>
  <thead><tr>${colonnes.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
  <tbody>${lignes.map(([nom, ...cases]) => `<tr><th scope="row"><span>${nom}</span></th>${cases.map((c, k) => `<td data-nom="${colonnes[k + 1]}"${nombres.includes(k + 1) ? ` class="tb__n${c ? '' : ' est-vide'}"` : ''}>${Array.isArray(c) ? technos(c) : c || '—'}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`;

export function dessinerGrand(e, imageProjet) {
  let cote = 0;
  const image = (n, titre) => imageProjet(e, n, titre);
  const partie = (p) => {
    if (p.paire) {
      return `<div class="gp__paire">${p.paire.map((q) => `<figure class="gp__vue">${image(q.vue, q.titre)}<figcaption><h3>${q.titre}</h3>${textes(q.texte)}</figcaption></figure>`).join('')}</div>`;
    }
    if (p.vue || p.film) {
      const visuel = p.film ? `<div class="pv__image gp__film"><video data-film="./video/${p.film}.mp4" poster="./video/${p.film}.webp" muted loop playsinline preload="none" aria-label="${p.titre}"></video></div>` : image(p.vue, p.titre);
      return `<figure class="gp__large${cote++ % 2 ? ' gp__large--droite' : ''}">${visuel}<figcaption><h3>${p.titre}</h3>${textes(p.texte)}</figcaption></figure>`;
    }
    // une photo : seule sur toute la largeur, ou à côté du titre, au-dessus du tableau
    const photo = p.photo && `<figure class="gp__photo gp__photo--${p.photo.place}"${p.photo.ratio ? ` style="aspect-ratio: ${p.photo.ratio}"` : ''}><img src="${CAPTURES}${e.id}-${p.photo.vue}.webp" alt="${p.photo.alt}" width="1900" height="1200" decoding="async" /></figure>`;
    if (photo && !p.titre) {
      return photo;
    }
    const corps = p.tableau
      ? tableau(p.tableau)
      : p.points
      ? `<ul class="gp__points">${p.points.map(([nom, t]) => `<li><h4>${nom}</h4><p>${t}</p></li>`).join('')}</ul>`
      : p.zones
      ? `<ol class="gp__zones">${p.zones.map((z) => `<li>${image(z.vue, z.nom)}<p><b>${z.nom}</b></p></li>`).join('')}</ol>`
      : `<div class="gp__schema">${SCHEMAS[p.schema]()}</div>`;
    const texte = p.texte ? `<div>${textes(p.texte)}</div>` : '';
    if (photo) {
      return `<section class="gp__partie gp__partie--${p.photo.place}"><header>${photo}<div><h3>${p.titre}</h3>${texte}</div></header>${corps}</section>`;
    }
    return `<section class="gp__partie"><header><h3>${p.titre}</h3>${texte}</header>${corps}</section>`;
  };
  const chiffres = !e.chiffres ? '' : `<dl class="pv__chiffres pv__chiffres--trait" style="--n: ${e.chiffres.length}; --signes: ${e.chiffres.reduce((t, [v]) => t + v.length, 0)}">${e.chiffres.map(([v, l]) => `<div><dd>${v}</dd><dt>${l}</dt></div>`).join('')}</dl>`;
  return `${chiffres}
    <div class="gp">${e.parties.map(partie).join('')}
      ${e.qui ? `<section class="gp__qui"><header><h3>Réalisation</h3>${e.par ? `<p>${e.par}</p>` : ''}</header>${e.qui.length ? `<div class="gp__roles">${e.qui.map(([titre, t]) => `<div><h4>${titre}</h4>${textes(t)}</div>`).join('')}</div>` : ''}</section>` : ''}
    </div>${e.note ? `<p class="pv__note">${e.note}</p>` : ''}`;
}

// les films courts : chargés quand on s'en approche, en marche seulement quand on les voit
let regard = null;
function jouerFilms(films) {
  regard?.disconnect();
  regard = new IntersectionObserver((vus) => vus.forEach(({ target: f, isIntersecting, intersectionRatio }) => {
    if (isIntersecting && !f.src) {
      f.src = f.dataset.film;
    }
    if (reduit) {
      f.controls = true;
    } else if (intersectionRatio > 0.2) {
      f.play().catch(() => {});
    } else {
      f.pause();
    }
  }), { rootMargin: '60% 0px', threshold: [0, 0.25] });
  films.forEach((f) => regard.observe(f));
}

// la faux de Deepvale : un tour complet en 90 images de 64 px (planche de 10 par rangée)
let arretFaux = null;
function tournerFaux(toile) {
  arretFaux?.();
  arretFaux = null;
  if (!toile) {
    return;
  }
  const c = toile.getContext('2d');
  const planche = new Image();
  let image = -1;
  let boucle = 0;
  const peindre = (t) => {
    const n = Math.floor(t / 66) % 90;
    if (n !== image && planche.complete && planche.naturalWidth) {
      image = n;
      c.clearRect(0, 0, 64, 64);
      c.drawImage(planche, (n % 10) * 64, Math.floor(n / 10) * 64, 64, 64, 0, 0, 64, 64);
    }
  };
  const pas = (t) => {
    peindre(t);
    boucle = requestAnimationFrame(pas);
  };
  const oeil = new IntersectionObserver(([v]) => {
    cancelAnimationFrame(boucle);
    if (v.isIntersecting && !reduit) {
      boucle = requestAnimationFrame(pas);
    }
  });
  planche.onload = () => peindre(0);
  planche.src = './deepvale/faux.webp';
  oeil.observe(toile);
  arretFaux = () => {
    oeil.disconnect();
    cancelAnimationFrame(boucle);
  };
}

export function arreterFilms() {
  arretFaux?.();
  regard?.disconnect();
  $$('[data-film]').forEach((f) => f.pause());
}

// les vagues : la barre survolée, touchée ou atteinte au clavier se lit au-dessus du graphique
export function animerGrand(racine) {
  animerScene($('[data-scene]', racine), racine.closest('.pv'));
  jouerFilms($$('[data-film]', racine));
  tournerFaux($('[data-faux]', racine));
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
