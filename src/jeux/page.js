// La page Jeux vidéo : ce à quoi joue Alexandre, vu d'ensemble. Une phrase, une grande image, ses jeux terminés, les autres, puis un mot sur ceux qu'il conçoit.
// Chiffres relevés sur son profil Steam. Uniquement du HTML et du CSS : pas de WebGL.
import { $ } from '../coeur/outils.js';
import { monterAffiches } from './affiches.js';
import { monterCent } from './cent.js';
import { monterMur } from './mur.js';

const DOSSIER = './jeux/', PROFIL = 'https://steamcommunity.com/profiles/76561198059800866';
// nom, image, format, puis ce qu'on garde au centre quand l'affiche est serrée et quand elle est ouverte
const JEUX = [['Elden Ring', 'elden-ring', 616 / 353, 0.5, 0.5], ['Elden Ring Nightreign', 'nightreign', 1280 / 720, 0.52, 0.5], ['Sekiro', 'sekiro', 1437 / 672, 0.52, 0.5], ['Dark Souls Remastered', 'dark-souls', 460 / 215, 0.82, 0.482], ['Dark Souls II', 'dark-souls-2', 1340 / 768, 0.62, 0.515], ['Dark Souls III', 'dark-souls-3', 1437 / 672, 0.38, 0.587]];
const AUTRES = [['Minecraft', 'minecraft'], ['ULTRAKILL', 'ultrakill'], ['Celeste', 'celeste'], ['Stray', 'stray'], ['osu!', 'osu'], ['OMORI', 'omori'], ['Genshin Impact', 'genshin'], ['Magical Girl Witch Trials', 'manosaba'], ['Geometry Dash', 'geometry-dash'], ['R.E.P.O.', 'repo'], ['Slime Rancher 2', 'slime-rancher-2'], ['Honkai Star Rail', 'star-rail']];

const html = () => `
  <section class="wrap jv__intro"><p>Je joue aux jeux vidéo <b>depuis que je suis petit</b>. Aujourd’hui, je suis surtout <b>fan de FromSoftware</b>, le studio japonais derrière Elden Ring et Dark Souls.</p>
    <a href="${PROFIL}" target="_blank" rel="noopener"><img src="${DOSSIER}profil.webp" alt="" width="52" height="52"/><span><b>Taksy09</b><span><i aria-hidden="true"></i>Mon profil Steam</span></span></a></section>
  <img class="jv__grande" src="${DOSSIER}banniere.webp" srcset="${DOSSIER}banniere-m.webp 1280w, ${DOSSIER}banniere.webp 1920w" sizes="max(100vw, 93svh)" width="1920" height="1080" alt="Un personnage d’Elden Ring en robe de sorcière, face à des ruines sous un ciel violet" decoding="async"/>
  <section class="jv__finis" aria-labelledby="jv-cent"><div class="wrap"><h3 id="jv-cent" aria-label="Jeux terminés à 100 %">Jeux terminés à <b>100 %</b></h3></div><i class="jv__trait" aria-hidden="true"></i>
    <div class="jv__affiches">${JEUX.map(([nom, image], i) => `<button type="button" class="${i ? '' : 'ouverte'}" aria-pressed="${!i}" aria-label="${nom}"><span><img src="${DOSSIER}${image}-affiche.webp" alt="" decoding="sync"/><img src="${DOSSIER}${image}-eclat.webp" alt="" decoding="async"/></span></button>`).join('')}</div></section>
  <section class="jv__autres" aria-labelledby="jv-autres"><h3 id="jv-autres">Mes autres jeux</h3>
    <div class="jv__mur" tabindex="0" role="group" aria-label="Jaquettes, les flèches font tourner le mur"><ul>${[0, 1].map((k) => AUTRES.map(([nom, image]) => `<li${k ? ' aria-hidden="true"' : ''}><img src="${DOSSIER}jaquette-${image}.webp" alt="" width="560" height="840" loading="lazy" decoding="async" draggable="false"/><span>${nom}</span></li>`).join('')).join('')}</ul></div></section>
  <section class="jv__creer"><p>J’adore aussi <b>en concevoir</b>. C’est ma façon d’exprimer ma créativité, et de divertir mes amis.</p><a href="#projets" data-jv-projets>Voir mes projets<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></section>
  <p class="jv__credit">Illustrations des jeux © leurs éditeurs respectifs</p>`;

export function monterJeux(hote, e, { racine, versPage }) {
  const boite = document.createElement('div'); boite.className = 'jv'; boite.innerHTML = html(); hote.classList.add('fp__page--jeux'); hote.prepend(boite);
  const cesser = monterCent($('.jv__finis h3 b', boite), $('.jv__trait', boite), racine);
  boite.querySelectorAll('.jv__affiches img:first-child').forEach((i) => i.decode().catch(() => {}));      // prêtes avant d'arriver à l'écran
  const fermer = monterAffiches($('.jv__affiches', boite), JEUX.map(([, , r, ferme, ouvre]) => ({ r, ferme, ouvre })), racine);
  const arreter = monterMur($('.jv__mur', boite), racine); $('[data-jv-projets]', boite).addEventListener('click', (ev) => { ev.preventDefault(); versPage('#projets'); });
  return { eclairer() {}, detruire() { cesser(); fermer(); arreter(); } };
}
// au survol de la carte, l'image d'ouverture se charge déjà
let avance = null;
export function preparerJeux() { avance ??= Object.assign(new Image(), { src: `${DOSSIER}banniere.webp` }); }
