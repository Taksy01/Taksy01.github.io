// Le démarrage : chaque étape est courte, et l'écran de chargement respire entre deux.
import './styles/index.css';
import { $, $$, attendre, auPlus, imageSuivante } from './coeur/outils.js';
import { chargerEnFond, chargerPetites } from './coeur/petites.js';
import { ScrollTrigger, gsap, hauteurEcran, lenis, reduit, tex } from './coeur/page.js';
import { lancerBoucle } from './coeur/boucle.js';
import { etalonner, etatQualite } from './coeur/qualite.js';
import { creerEcran } from './chargement/ecran.js';
import { NB_PROGRAMMES, precompiler } from './chargement/shaders.js';
import { creerImages } from './effets/images.js';
import { creerEffetsPage } from './effets/page.js';
import { creerGrille, creerPointeur } from './effets/pointeur.js';
import { creerGrain, creerTextures } from './effets/textures.js';
import { creerMatiere } from './effets/titres.js';
import { monterHero } from './hero/hero.js';
import { creerManifeste } from './presentation/manifeste.js';
import { creerPresentation } from './presentation/presentation.js';
import { monterParcours } from './parcours/parcours.js';
import { creerSurvol } from './parcours/survol.js';
import { monterProjets } from './projets/projets.js';
import { creerTitre } from './projets/titre.js';
import { creerLueur } from './projets/lueur.js';
import { monterDossiers } from './dossiers/dossiers.js';
import { creerCompetences } from './competences/competences.js';
import { creerAtelier } from './passions/atelier.js';
import { creerCarrousel } from './passions/carrousel.js';
import { creerAmbiance } from './passions/ambiance.js';
import { creerFichePassion } from './passions/fiche.js';
import { creerContact } from './contact/contact.js';
import { monterFormulaire } from './contact/formulaire.js';
import { monterNavigation } from './navigation/navigation.js';
import { creerArret } from './passages/arret.js';
import { creerOnglet } from './passages/onglet.js';
import { creerTrame } from './passages/trame.js';
import { FICHES } from './fiches/contenu.js';
import { creerFiches } from './fiches/projet.js';

document.body.classList.add('is-loading');
const ecran = creerEcran(), site = { pieces: [] };                   // ce que les étapes se transmettent

lenis.stop();
let elan = 0; lenis.on('scroll', (e) => { elan = (e.velocity || 0) / 38; });
creerPointeur(); creerGrille();

const ETAPES = [
  () => { site.textures = creerTextures(); },
  creerGrain,
  () => { site.images = creerImages(); gsap.ticker.add((_, ms) => { elan *= 0.88; site.images?.avancer(Math.min(ms, 50) / 1000, elan); }); },
  () => { site.atelier = creerAtelier(); },
  () => {
    site.fichePassion = creerFichePassion({ gsap, lenis, passions: site.atelier, fiches: FICHES.filter((f) => f.group === 'passions'), reduit });
    site.fiches = creerFiches({ images: site.images, fichePassion: site.fichePassion });
  },
  () => { site.manifeste = creerManifeste($('[data-flip]')); Object.assign(site, monterHero({ manifeste: site.manifeste })); site.hero.retenir?.(true); },
  () => monterNavigation({ finPlongee: site.fin }),
  () => {
    if (site.plongee) site.pieces.push(creerPresentation({ section: $('#concept'), texte: site.manifeste, fin: site.fin, suivante: $('#parcours') }));
  },
  () => {
    creerMatiere({ ScrollTrigger, gl: site.atelier?.gl, els: $$('.title, .ecrans__title, .contact__big') });
    for (const tete of $$('.sec__head')) if (!tete.closest('.concept--scroll')) gsap.from($$('.idx, .eyebrow', tete), { opacity: 0, y: 16, duration: 0.9, ease: 'power3.out', stagger: 0.07, scrollTrigger: { trigger: tete, start: 'top 85%' } });
  },
  () => monterParcours({ images: site.images }),
  () => { site.pieces.push(creerCompetences({ section: $('#competences'), lenis, images: [tex('mat-fluide'), tex('mat-verre')], hauteur: hauteurEcran, reduit })); },
  () => { site.mur = monterProjets({ fiches: site.fiches }); },
  () => monterDossiers({ images: site.images }),
  () => { if (site.atelier) creerCarrousel({ section: $('#passions'), atelier: site.atelier }); else $('#passions').classList.add('sans-scene'); },
  monterFormulaire,
  () => creerEffetsPage({ debut: site.fin }),
  () => {
    const gl = site.atelier?.gl, bandeau = $('.mur__stage'), trame = (id, de, vers, depart) => creerTrame({ apres: $(id), gl, de, vers, depart });
    site.pieces.push(creerTitre({ bandeau, titre: $('.mur__head .title'), reduit }), creerLueur({ bandeau, mur: site.mur, reduit }), creerAmbiance({ section: $('#passions'), gl, reduit }), creerContact({ section: $('#contact'), reduit }), creerSurvol({ lignes: $$('#parcours .tl__row'), reduit }));
    if (!reduit) site.pieces.push(
      creerArret({ tete: $('#parcours .sec__head'), suivante: $('#projets') }), creerOnglet({ avant: $('#parcours'), apres: $('#projets'), noir: true }), creerOnglet({ avant: $('#dossiers'), apres: $('#competences') }),
      trame('#parcours', 'dae1e9', '0a0b0e'), trame('#dossiers', '030304', 'e6e9ed'), trame('#passions', 'dae1e9', '0a0b0e', 0.05),
    );
    lancerBoucle(site.pieces); for (const p of site.pieces) p?.prechauffer?.();
  },
];

async function demarrer() {
  const peintures = $$('.tl__thumb canvas[data-tex], [data-folder]').length, total = 1 + NB_PROGRAMMES + ETAPES.length + peintures * 0.5 + 6; let fait = 0;
  const avancer = (n = 1) => { fait += n; ecran.avancer(fait / total); };
  // une étape qui échoue ne doit jamais empêcher le site de s'ouvrir
  const tenter = async (nom, fn) => { try { await fn(); } catch (e) { console.error(`[démarrage] ${nom}`, e); } avancer(); await imageSuivante(); };

  lenis.scrollTo(0, { immediate: true, force: true }); ecran.avancer(0);
  const programmes = precompiler(() => avancer());
  await auPlus(Promise.all(['900 100px "Archivo Variable"', '400 16px "Geist Variable"', '400 12px "Geist Mono Variable"'].map((p) => document.fonts.load(p))), 5000); avancer(); await imageSuivante();
  await tenter(0, ETAPES[0]); await tenter(1, ETAPES[1]);            // ces deux-là n'ont pas besoin de la carte graphique : elles passent pendant la compilation
  await auPlus(programmes, 25000);
  for (let i = 2; i < ETAPES.length; i++) await tenter(i, ETAPES[i]);

  let vues = 0; await auPlus(site.images?.toutCharger(() => { vues++; avancer(0.5); }, imageSuivante), 12000); avancer((peintures - Math.min(vues, peintures)) * 0.5);
  // la carte graphique passe un petit essai, avant de choisir la vidéo : une machine modeste reçoit la version légère
  await tenter('essai', async () => { await auPlus(site.hero.pret, 5000); if (site.hero.essayer) { const { msParMpx, mpx } = site.hero.essayer(); etalonner(msParMpx, mpx); } });
  await tenter('vidéo', () => auPlus(site.mur?.amorcer(), 3500));
  await tenter('passions', async () => { await auPlus(site.atelier?.chargement, 6000); site.fichePassion?.prechauffer(); });
  await tenter('petites images', () => auPlus(chargerPetites(), 6000));
  await tenter('textes', () => { site.manifeste.prechauffer(); site.hero.prechauffer?.(); });
  await tenter('mise en page', async () => {
    await auPlus(site.textures, 8000); if (document.readyState !== 'complete') await auPlus(new Promise((ok) => addEventListener('load', ok, { once: true })), 8000);
    lenis.resize(); ScrollTrigger.refresh(); lenis.scrollTo(0, { immediate: true, force: true });
  });

  // tout est affiché une fois, sous l'écran de chargement, pour que rien ne se prépare pendant la visite
  const vitesse = $('.pfx'); document.body.classList.add('warm'); vitesse?.classList.add('is-moving'); vitesse?.style.setProperty('--v', 0.5);
  await imageSuivante(); await imageSuivante(); await attendre(250);
  document.body.classList.remove('warm'); vitesse?.classList.remove('is-moving'); vitesse?.style.setProperty('--v', 0);
  ecran.avancer(1); if (!reduit && ecran.depuis() < 2200) await attendre(2200 - ecran.depuis());

  site.hero.retenir?.(false); gsap.ticker.lagSmoothing(100, 33);     // pendant l'ouverture, un ralentissement ne fait pas sauter l'animation
  await ecran.ouvrir(() => {
    const depart = window.__chargement?.actif ? 1.05 : 0.55, ligne = { duration: 1.4, ease: 'expo.out' };
    gsap.timeline().to(site.hero.montee, { a: 1, ...ligne }, depart).to(site.hero.montee, { b: 1, ...ligne }, '<0.12')
      .from('.hero__corners > *', { opacity: 0, y: 14, duration: 0.9, ease: 'expo.out', stagger: 0.06 }, depart + 0.6).add(() => gsap.ticker.lagSmoothing(0));
  });
  // les captures des trois jeux, dès qu'on approche des projets
  const captures = Object.entries({ 'shape-madness': 2, deepvale: 12, polyrush: 4 }).flatMap(([id, n]) => Array.from({ length: n }, (_, i) => `./captures/${id}-${i + 1}.webp`));
  new IntersectionObserver(([v], o) => { if (v.isIntersecting) { o.disconnect(); chargerEnFond(captures); } }, { rootMargin: '150% 0px' }).observe($('#projets'));
  document.body.classList.remove('is-loading'); lenis.start(); site.fiches?.ouvrirDepuisAdresse();
}
// pour les essais : __site.qualite() donne le niveau de chaque scène
window.__site = { qualite: etatQualite };
demarrer();
