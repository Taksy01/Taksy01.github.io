// La page Jeux vidéo : ce à quoi joue Alexandre, vu d'ensemble. Une phrase, une grande image, ses jeux terminés, les autres, puis un mot sur ceux qu'il conçoit.
// Chiffres relevés sur son profil Steam. Uniquement du HTML et du CSS : du WebGL seulement pour le grand « 100 % ».
import { $, $$ } from '../coeur/outils.js';
import { creerCent } from './cent.js';
import { monterMur } from './mur.js';

const DOSSIER = './jeux/', PROFIL = 'https://steamcommunity.com/profiles/76561198059800866';
// nom, vignette, puis ce qu'on voit dans le grand « 100 % » : l'image, son format, la partie montrée (centre et largeur, loin des logos) et sa clarté
const JEUX = [['Elden Ring', 'elden-ring-vignette', 'elden-ring', 3840 / 1240, [0.5, 0.42, 1], 1], ['Elden Ring Nightreign', 'nightreign', 'nightreign', 1208 / 560, [0.71, 0.21, 0.58], 0.9], ['Sekiro', 'sekiro', 'sekiro', 1208 / 564, [0.5, 0.72, 1], 1], ['Dark Souls Remastered', 'dark-souls', 'dark-souls', 1212 / 564, [0.6, 0.18, 0.78], 1.45], ['Dark Souls II', 'dark-souls-2', 'dark-souls-2', 1208 / 560, [0.5, 0.27, 1], 1], ['Dark Souls III', 'dark-souls-3', 'dark-souls-3', 1212 / 560, [0.5, 0.60, 1], 0.78]];
const AUTRES = [['Minecraft', 'minecraft'], ['ULTRAKILL', 'ultrakill'], ['Celeste', 'celeste'], ['osu!', 'osu'], ['OMORI', 'omori'], ['Genshin Impact', 'genshin'], ['Magical Girl Witch Trials', 'manosaba'], ['Geometry Dash', 'geometry-dash'], ['Umamusume Pretty Derby', 'umamusume'], ['Honkai Star Rail', 'star-rail']];

const html = () => `
  <section class="wrap jv__intro"><p>Je joue aux jeux vidéo <b>depuis que je suis petit</b>. Aujourd’hui, je suis surtout <b>fan de FromSoftware</b>, le studio japonais derrière Elden Ring et Dark Souls.</p>
    <a href="${PROFIL}" target="_blank" rel="noopener"><img src="${DOSSIER}profil.webp" alt="" width="52" height="52"/><span><b>Taksy09</b><span><i aria-hidden="true"></i>Mon profil Steam</span></span></a></section>
  <img class="jv__grande" src="${DOSSIER}elden-ring.webp" srcset="${DOSSIER}elden-ring-m.webp 1920w, ${DOSSIER}elden-ring.webp 3840w" sizes="max(100vw, 160svh)" alt="L’illustration d’Elden Ring, un chevalier à genoux devant un anneau de lumière" decoding="async"/>
  <section class="jv__finis" aria-labelledby="jv-cent"><div class="wrap"><h3 id="jv-cent">Jeux terminés à <span>100 %</span></h3>
    <ul>${JEUX.map(([nom, image], i) => `<li><button type="button" data-fini="${i}" aria-pressed="${!i}"><i style="background-image:url(${DOSSIER}${image}-lueur.webp)"></i><img src="${DOSSIER}${image}.webp" alt="" loading="lazy" decoding="async"/><b>${nom}</b></button></li>`).join('')}</ul></div></section>
  <section class="jv__autres" aria-labelledby="jv-autres"><h3 id="jv-autres">Mes autres jeux</h3>
    <div class="jv__mur" tabindex="0" role="group" aria-label="Jaquettes, les flèches font tourner le mur"><ul>${[0, 1].map((k) => AUTRES.map(([nom, image]) => `<li${k ? ' aria-hidden="true"' : ''}><img src="${DOSSIER}jaquette-${image}.webp" alt="" width="308" height="412" loading="lazy" decoding="async" draggable="false"/><span>${nom}</span></li>`).join('')).join('')}</ul></div></section>
  <section class="jv__creer"><p>J’adore aussi <b>en concevoir</b>. C’est ma façon d’exprimer ma créativité, et de divertir mes amis.</p><a href="#projets" data-jv-projets>Voir mes projets<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></section>
  <p class="jv__credit">Illustrations des jeux © leurs éditeurs respectifs</p>`;

export function monterJeux(hote, e, { racine, versPage }) {
  const boite = document.createElement('div'); boite.className = 'jv'; boite.innerHTML = html(); hote.classList.add('fp__page--jeux'); hote.prepend(boite);
  // le grand « 100 % » : il passe les jeux un à un, ou suit celui qu'on montre
  const finis = $('.jv__finis', boite), boutons = $$('[data-fini]', finis), marquer = (n) => boutons.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); let cent = null, vivant = true, choix = null;
  const choisir = (i) => { choix = i; cent?.choisir(i); if (!cent && i !== null) marquer(i); };
  boutons.forEach((b, i) => { b.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') choisir(i); }); b.addEventListener('click', () => choisir(i)); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) choisir(i); }); }); $('ul', finis).addEventListener('pointerleave', () => choisir(null)); $('ul', finis).addEventListener('focusout', () => choisir(null));
  creerCent($('h3', finis), JEUX.map(([, , n, r, vue, gain]) => ({ src: `${DOSSIER}${n}${n === 'elden-ring' ? '-m' : ''}.webp`, r, vue, gain })), { racine, change: marquer }).then((c) => { if (!vivant) c?.detruire(); else { cent = c; if (choix !== null) c?.choisir(choix); } }).catch(() => {});
  const arreter = monterMur($('.jv__mur', boite), racine); $('[data-jv-projets]', boite).addEventListener('click', (ev) => { ev.preventDefault(); versPage('#projets'); });
  return { eclairer() {}, detruire() { vivant = false; cent?.detruire(); arreter(); } };
}
// au survol de la carte, l'image d'ouverture se charge déjà
let avance = null;
export function preparerJeux() { avance ??= Object.assign(new Image(), { src: `${DOSSIER}elden-ring.webp` }); }
