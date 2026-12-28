// La page : le défilement, l'horloge des animations, et ce qu'on sait du visiteur.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { $ } from './outils.js';

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

export const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const mobile = matchMedia('(max-width: 760px)').matches || matchMedia('(hover: none)').matches;
export const tex = (nom) => `./tex/${nom}.webp`;
export const VIDEO = './video/';
export const CAPTURES = './captures/';
export const ICONES = './icons/';
export const hauteurEcran = () => $('.hero__stage').offsetHeight || innerHeight;      // stable sur téléphone, contrairement à innerHeight

export const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95, autoRaf: false });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// Une fiche ouverte cache toute la page : les scènes dessous n'ont plus rien à dessiner
const couvertures = new Set();
export const couvrir = (qui, oui) => { if (oui) couvertures.add(qui); else couvertures.delete(qui); };
export const estCouverte = () => couvertures.size > 0;
