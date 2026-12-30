// La page Jeux vidéo : ce à quoi joue Alexandre, vu d'ensemble. Une image d'ouverture avec son pseudo, ses jeux terminés, puis ceux qu'il a faits.
// Chiffres relevés sur son profil Steam. Uniquement du HTML et du CSS : ni WebGL ni effet sur les images.
import { $$ } from '../coeur/outils.js';
import { VIDEO, reduit } from '../coeur/page.js';

const DOSSIER = './jeux/', PROFIL = 'https://steamcommunity.com/profiles/76561198059800866';
const JEUX = [['Elden Ring', 'elden-ring-vignette', 42, 489], ['Elden Ring Nightreign', 'nightreign', 37, 211], ['Sekiro', 'sekiro', 34], ['Dark Souls Remastered', 'dark-souls', 41], ['Dark Souls II', 'dark-souls-2', 38], ['Dark Souls III', 'dark-souls-3', 43]];
const LES_MIENS = [['Shape Madness', 'shape-madness', 'Un jeu de tir sur Android.'], ['Deepvale', 'deepvale', 'Un jeu de minage en ligne.'], ['Poly Rush', 'polyrush', 'Un jeu de parcours chronométré.']];

const html = () => `
  <section class="jv__tete" aria-labelledby="jv-pseudo"><div class="jv__scene"><img src="${DOSSIER}elden-ring.webp" srcset="${DOSSIER}elden-ring-m.webp 1920w, ${DOSSIER}elden-ring.webp 3840w" sizes="max(100vw, 220svh)" alt="L’illustration d’Elden Ring, un chevalier à genoux devant un anneau de lumière" decoding="async"/></div>
    <h3 id="jv-pseudo">Taksy09</h3><div class="jv__scene" aria-hidden="true"><img class="jv__chevalier" src="${DOSSIER}chevalier.webp" alt="" decoding="async"/></div></section>
  <section class="wrap jv__intro"><p>Je joue sur PC, avec <b>31 jeux</b> sur Steam. J’en ai terminé <b>11 à 100 %</b>, dont six du studio japonais FromSoftware.</p>
    <a href="${PROFIL}" target="_blank" rel="noopener"><img src="${DOSSIER}profil.webp" alt="" width="52" height="52"/><span><b>Taksy09</b><span><i aria-hidden="true"></i>Mon profil Steam</span></span></a></section>
  <section class="wrap jv__partie" aria-labelledby="jv-cent"><header><h3 id="jv-cent">Terminés à 100 %</h3><p>Ce sont des jeux connus pour leur difficulté. Chacun propose des défis, appelés succès, et je les ai tous réussis.</p></header>
    <ul class="jv__jeux">${JEUX.map(([nom, image, succes, heures]) => `<li><img src="${DOSSIER}${image}.webp" alt="" loading="lazy" decoding="async"/><h4>${nom}</h4><p>${succes} succès${heures ? `, ${heures} heures` : ''}</p></li>`).join('')}</ul>
    <p class="jv__aussi">Dans un autre genre, j’ai passé 772 heures sur Geometry Dash, un jeu de plateforme musical, et 58 heures sur ULTRAKILL, un jeu de tir très rapide.</p></section>
  <section class="wrap jv__partie" aria-labelledby="jv-miens"><header><h3 id="jv-miens">Ceux que j’ai faits</h3><p>J’ai commencé en Terminale avec CyberShotMan, un jeu de tir en Python. Depuis, j’ai conçu trois jeux complets.</p></header>
    <ul class="jv__jeux jv__jeux--miens">${LES_MIENS.map(([nom, v, texte]) => `<li><video muted loop playsinline preload="none" poster="${VIDEO}${v}.jpg" src="${VIDEO}${v}.mp4" aria-hidden="true"></video><h4>${nom}</h4><p>${texte}</p></li>`).join('')}</ul>
    <p class="jv__credit">Illustrations des jeux © FromSoftware, Bandai Namco Entertainment, Activision</p></section>`;

export function monterJeux(hote, e, { racine }) {
  const boite = document.createElement('div'); boite.className = 'jv'; boite.innerHTML = html(); hote.classList.add('fp__page--jeux'); hote.prepend(boite);
  const arrive = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { arrive.unobserve(x.target); x.target.classList.add('vu'); } }, { root: racine, threshold: 0.15 }); $$('.jv__tete, .jv__jeux > li', boite).forEach((x) => arrive.observe(x));
  const films = new IntersectionObserver((l) => { for (const x of l) { if (x.isIntersecting && !reduit) x.target.play().catch(() => {}); else x.target.pause(); } }, { root: racine, threshold: 0.2 }); $$('video', boite).forEach((v) => films.observe(v));
  return { eclairer() {}, detruire() { arrive.disconnect(); films.disconnect(); } };
}
// au survol de la carte, l'image d'ouverture se charge déjà
let avance = null;
export function preparerJeux() { avance ??= ['elden-ring', 'chevalier'].map((n) => Object.assign(new Image(), { src: `${DOSSIER}${n}.webp` })); }
