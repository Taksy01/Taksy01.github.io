// La page Jeux vidéo : ce à quoi joue Alexandre, vu d'ensemble. Une image d'ouverture qui grandit avec lui, ses jeux terminés, puis ceux qu'il a faits.
// Chiffres relevés sur son profil Steam. Uniquement du HTML et du CSS : pas de WebGL.
import { $, $$ } from '../coeur/outils.js';
import { VIDEO, reduit } from '../coeur/page.js';
import { creerGenerations } from './generations.js';

const DOSSIER = './jeux/', PROFIL = 'https://steamcommunity.com/profiles/76561198059800866';
const JEUX = [['Elden Ring', 'elden-ring-vignette'], ['Elden Ring Nightreign', 'nightreign'], ['Sekiro', 'sekiro'], ['Dark Souls Remastered', 'dark-souls'], ['Dark Souls II', 'dark-souls-2'], ['Dark Souls III', 'dark-souls-3']];
// douze succès d'Elden Ring, dans l'ordre des figurines de l'image
const FIGURINES = ['Duo sanctechair', 'Maliketh la Lame d’ébène', 'Placidusax, seigneur draconique', 'Hoarah Loux le Guerrier', 'Âge des étoiles', 'Esprits légendaires', 'Talismans légendaires', 'Sorcelleries et incantations légendaires', 'Armes légendaires', 'Seigneur de la Flamme exaltée', 'Seigneur d’Elden', 'Cercle d’Elden'];
const LES_MIENS = [['Shape Madness', 'shape-madness', 'Un jeu de tir sur Android.'], ['Deepvale', 'deepvale', 'Un jeu de minage en ligne.'], ['Poly Rush', 'polyrush', 'Un jeu de parcours chronométré.']];

const html = () => `
  <section class="jv__tete" aria-labelledby="jv-petit"><div class="jv__scene"><img src="${DOSSIER}elden-ring.webp" srcset="${DOSSIER}elden-ring-m.webp 1920w, ${DOSSIER}elden-ring.webp 3840w" sizes="max(100vw, 220svh)" alt="L’illustration d’Elden Ring, un chevalier à genoux devant un anneau de lumière" decoding="async"/></div>
    <h3 id="jv-petit"><span>Depuis</span> <span>petit</span></h3><div class="jv__scene" aria-hidden="true"><img class="jv__chevalier" src="${DOSSIER}chevalier.webp" alt="" decoding="async"/></div></section>
  <section class="wrap jv__intro"><p>Je joue aux jeux vidéo <b>depuis que je suis petit</b>. Aujourd’hui, je suis surtout <b>fan de FromSoftware</b>, le studio japonais derrière Elden Ring et Dark Souls.</p>
    <a href="${PROFIL}" target="_blank" rel="noopener"><img src="${DOSSIER}profil.webp" alt="" width="52" height="52"/><span><b>Taksy09</b><span><i aria-hidden="true"></i>Mon profil Steam</span></span></a></section>
  <section class="wrap jv__partie" aria-labelledby="jv-cent"><header><h3 id="jv-cent">Jeux terminés à 100 %</h3><p>Ils sont connus pour leur difficulté. Terminer un jeu à 100 %, c’est réussir tous les défis qu’il propose, pas seulement finir l’histoire.</p></header>
    <ul class="jv__jeux">${JEUX.map(([nom, image], i) => `<li style="--quand:${(i % 3) * 0.42 + Math.floor(i / 3) * 0.75}s"><div class="jv__lumiere"><i style="background-image:url(${DOSSIER}${image}-lueur.webp)"></i><img src="${DOSSIER}${image}.webp" alt="" loading="lazy" decoding="async"/><span><b><b style="background-image:url(${DOSSIER}${image}-eclat.webp)"></b></b></span></div><h4>${nom}<b>100 %</b></h4></li>`).join('')}</ul></section>
  <section class="wrap jv__partie" aria-labelledby="jv-elden"><header><h3 id="jv-elden">Les défis d’Elden Ring</h3><p>Il y en a 42, chacun représenté par une figurine. En voici douze.</p></header>
    <ul class="jv__etagere">${FIGURINES.map((nom, i) => `<li style="--i:${i}"><span role="img" aria-label="${nom}" title="${nom}"></span></li>`).join('')}</ul></section>
  <section class="wrap jv__partie" aria-labelledby="jv-miens"><header><h3 id="jv-miens">Ceux que j’ai faits</h3><p>J’ai commencé en Terminale avec CyberShotMan, un jeu de tir en Python. Depuis, j’ai conçu trois jeux complets.</p></header>
    <ul class="jv__jeux jv__jeux--miens">${LES_MIENS.map(([nom, v, texte]) => `<li><video muted loop playsinline preload="none" poster="${VIDEO}${v}.jpg" src="${VIDEO}${v}.mp4" aria-hidden="true"></video><h4>${nom}</h4><p>${texte}</p></li>`).join('')}</ul>
    <p class="jv__credit">Illustrations des jeux © FromSoftware, Bandai Namco Entertainment, Activision</p></section>`;

export function monterJeux(hote, e, { racine }) {
  const boite = document.createElement('div'); boite.className = 'jv'; boite.innerHTML = html(); hote.classList.add('fp__page--jeux'); hote.prepend(boite);
  // l'ouverture : on attend qu'elle soit bien en vue pour lancer les époques
  const tete = $('.jv__tete', boite), epoques = reduit ? null : creerGenerations(tete), surTaille = () => epoques?.finir(); addEventListener('resize', surTaille); let vue = null;
  epoques?.preparer().then((ok) => { if (!ok || !hote.isConnected) return; vue = new IntersectionObserver((l) => { if (l.some((e) => e.intersectionRatio > 0.55)) { vue.disconnect(); epoques.jouer(); } }, { root: racine, threshold: [0.56, 0.8] }); vue.observe(tete); });
  const arrive = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { arrive.unobserve(x.target); x.target.classList.add('vu'); } }, { root: racine, threshold: 0.15 }); $$('.jv__etagere, .jv__jeux > li', boite).forEach((x) => arrive.observe(x));
  const films = new IntersectionObserver((l) => { for (const x of l) { if (x.isIntersecting && !reduit) x.target.play().catch(() => {}); else x.target.pause(); } }, { root: racine, threshold: 0.2 }); $$('video', boite).forEach((v) => films.observe(v));
  return { eclairer() {}, detruire() { vue?.disconnect(); epoques?.finir(); removeEventListener('resize', surTaille); arrive.disconnect(); films.disconnect(); } };
}
// au survol de la carte, l'image d'ouverture se charge déjà
let avance = null;
export function preparerJeux() { avance ??= ['elden-ring', 'chevalier'].map((n) => Object.assign(new Image(), { src: `${DOSSIER}${n}.webp` })); }
