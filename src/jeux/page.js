// La page Jeux vidéo : ce à quoi joue Alexandre, vu d'ensemble. Une phrase, une grande image, ses jeux terminés, les autres, puis un mot sur ceux qu'il conçoit.
// Chiffres relevés sur son profil Steam. Uniquement du HTML et du CSS : pas de WebGL.
import { $, $$ } from '../coeur/outils.js';
import { monterMur } from './mur.js';

const DOSSIER = './jeux/', PROFIL = 'https://steamcommunity.com/profiles/76561198059800866';
const JEUX = [['Elden Ring', 'elden-ring-vignette'], ['Elden Ring Nightreign', 'nightreign'], ['Sekiro', 'sekiro'], ['Dark Souls Remastered', 'dark-souls'], ['Dark Souls II', 'dark-souls-2'], ['Dark Souls III', 'dark-souls-3']];
const AUTRES = [['Minecraft', 'minecraft'], ['ULTRAKILL', 'ultrakill'], ['Celeste', 'celeste'], ['osu!', 'osu'], ['OMORI', 'omori'], ['Genshin Impact', 'genshin'], ['Magical Girl Witch Trials', 'manosaba'], ['Geometry Dash', 'geometry-dash'], ['Umamusume Pretty Derby', 'umamusume'], ['Honkai Star Rail', 'star-rail']];

const html = () => `
  <section class="wrap jv__intro"><p>Je joue aux jeux vidéo <b>depuis que je suis petit</b>. Aujourd’hui, je suis surtout <b>fan de FromSoftware</b>, le studio japonais derrière Elden Ring et Dark Souls.</p>
    <a href="${PROFIL}" target="_blank" rel="noopener"><img src="${DOSSIER}profil.webp" alt="" width="52" height="52"/><span><b>Taksy09</b><span><i aria-hidden="true"></i>Mon profil Steam</span></span></a></section>
  <img class="jv__grande" src="${DOSSIER}elden-ring.webp" srcset="${DOSSIER}elden-ring-m.webp 1920w, ${DOSSIER}elden-ring.webp 3840w" sizes="max(100vw, 160svh)" alt="L’illustration d’Elden Ring, un chevalier à genoux devant un anneau de lumière" decoding="async"/>
  <section class="wrap jv__partie" aria-labelledby="jv-cent"><h3 id="jv-cent">Jeux terminés à 100 %</h3>
    <ul class="jv__jeux">${JEUX.map(([nom, image], i) => `<li style="--quand:${(i % 3) * 0.42 + Math.floor(i / 3) * 0.75}s"><div class="jv__lumiere"><i style="background-image:url(${DOSSIER}${image}-lueur.webp)"></i><img src="${DOSSIER}${image}.webp" alt="" loading="lazy" decoding="async"/><span><b><b style="background-image:url(${DOSSIER}${image}-eclat.webp)"></b></b></span><em style="background-image:url(${DOSSIER}${image}-eclat.webp)"></em></div><h4>${nom}<b>100 %</b></h4></li>`).join('')}</ul></section>
  <section class="jv__autres" aria-labelledby="jv-autres"><h3 id="jv-autres">Mes autres jeux</h3>
    <div class="jv__mur" tabindex="0" role="group" aria-label="Jaquettes, les flèches font tourner le mur"><ul>${[0, 1].map((k) => AUTRES.map(([nom, image]) => `<li${k ? ' aria-hidden="true"' : ''}><img src="${DOSSIER}jaquette-${image}.webp" alt="" width="308" height="412" loading="lazy" decoding="async" draggable="false"/><span>${nom}</span></li>`).join('')).join('')}</ul></div></section>
  <section class="jv__creer"><p>J’adore aussi <b>en concevoir</b>. C’est ma façon d’exprimer ma créativité, et de divertir mes amis.</p><a href="#projets" data-jv-projets>Voir mes projets<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></section>
  <p class="jv__credit">Illustrations des jeux © leurs éditeurs respectifs</p>`;

export function monterJeux(hote, e, { racine, versPage }) {
  const boite = document.createElement('div'); boite.className = 'jv'; boite.innerHTML = html(); hote.classList.add('fp__page--jeux'); hote.prepend(boite);
  const arrive = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { arrive.unobserve(x.target); x.target.classList.add('vu'); } }, { root: racine, threshold: 0.15 }); $$('.jv__jeux > li', boite).forEach((x) => arrive.observe(x));
  const arreter = monterMur($('.jv__mur', boite), racine); $('[data-jv-projets]', boite).addEventListener('click', (ev) => { ev.preventDefault(); versPage('#projets'); });
  return { eclairer() {}, detruire() { arrive.disconnect(); arreter(); } };
}
// au survol de la carte, l'image d'ouverture se charge déjà
let avance = null;
export function preparerJeux() { avance ??= Object.assign(new Image(), { src: `${DOSSIER}elden-ring.webp` }); }
