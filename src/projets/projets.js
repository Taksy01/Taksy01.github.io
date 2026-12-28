// Les projets : le bandeau vidéo, ses textes, ses onglets, et l'ouverture d'une fiche au clic.
import { $, $$, deuxChiffres } from '../coeur/outils.js';
import { ScrollTrigger, VIDEO, gsap } from '../coeur/page.js';
import { brouiller } from '../effets/texte.js';
import { PROJETS_MUR as PROJETS } from './reels.js';
import { creerMur } from './mur.js';

const duree = (s) => `${deuxChiffres(Math.floor(s / 60))}:${deuxChiffres(Math.floor(s % 60))}`;

export function monterProjets({ fiches }) {
  const section = $('#projets'), dans = (n) => $(`[data-mur${n}]`, section), canvas = dans(''), legende = $('.mur__cap', section), [nom, sous, genre, compteur, bouton] = ['-name', '-sub', '-ci', '-tc', '-open'].map(dans);
  let mur = null;
  // sans WebGL : une image fixe par projet à la place de la vidéo, et les mêmes onglets
  let fixe = null, choisi = 0;
  function montrerFixe(n) {
    if (!fixe) { fixe = new Image(); fixe.className = 'mur__fixe'; fixe.alt = ''; canvas.after(fixe); section.dataset.env = 'black'; $('.mur__tc', section).style.display = 'none'; }
    const p = PROJETS[choisi = n]; fixe.src = `${VIDEO}${p.id}.jpg`; genre.textContent = p.kind; nom.textContent = p.name; sous.textContent = p.sub;
    onglets.forEach((b, i) => b.setAttribute('aria-selected', String(i === n)));
  }
  const onglets = PROJETS.map((p, n) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mur__chip'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.innerHTML = `<i>0${n + 1}</i>${p.name}<b></b>`;
    b.addEventListener('click', (e) => { e.stopPropagation(); if (mur) mur.sauter(n); else montrerFixe(n); }); dans('-chips').append(b); return b;
  });
  const barres = onglets.map((b) => $('b', b)), avance = barres.map(() => ''); let temps = '';
  mur = creerMur({
    canvas, section, gsap, ScrollTrigger, dossier: VIDEO,
    onEnv: (fond) => { section.dataset.env = fond; },
    onProject(n) {
      onglets.forEach((b, i) => b.setAttribute('aria-selected', String(i === n))); const p = PROJETS[n];
      gsap.to(legende, { x: -24, opacity: 0, duration: 0.25, ease: 'power2.in', overwrite: true, onComplete() {
        genre.textContent = p.kind; nom.textContent = p.name; sous.textContent = p.sub;
        gsap.fromTo(legende, { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: 'expo.out' }); nom.__final = p.name; brouiller(nom, { duration: 0.7 });
      } });
    },
    onProgress(t, n) {
      const texte = duree(t); if (texte !== temps) compteur.textContent = temps = texte;
      const a = mur ? mur.debutDe(n) : 0, b = mur ? (n + 1 < PROJETS.length ? mur.debutDe(n + 1) : mur.duree) : 1;
      barres.forEach((el, i) => { const x = i === n ? Math.min(1, (t - a) / Math.max(0.01, b - a)).toFixed(3) : '0'; if (x !== avance[i]) { avance[i] = x; el.style.transform = `scaleX(${x})`; } });
    },
  });
  if (mur) {
    dans('-len').textContent = duree(mur.duree); const photo = document.createElement('canvas');
    fiches.source('projets', () => mur.photo(photo), {
      open: () => mur.pause(true), close: () => mur.pause(false),
      swap(fiche) { const n = PROJETS.findIndex((p) => p.id === fiche.id); if (n >= 0) mur.aller(mur.debutDe(n) + 2.6); mur.pause(true); },
    });
    bouton.addEventListener('click', (e) => fiches.ouvrir(PROJETS[mur.projet].id, true, { el: canvas, at: e.detail ? [e.clientX, e.clientY] : null })); bouton.dataset.cursor = 'Entrer';
  } else {
    montrerFixe(0); bouton.addEventListener('click', () => fiches.ouvrir(PROJETS[choisi].id, true, { el: canvas })); bouton.dataset.cursor = 'Entrer';
  }
  gsap.fromTo($$('.mur__top > *, .mur__chip', section), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.05, clearProps: 'opacity,transform', scrollTrigger: { trigger: canvas, start: 'top 70%' } });
  return mur;
}
