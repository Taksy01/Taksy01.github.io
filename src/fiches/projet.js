// La fiche d'un projet, d'un petit projet ou d'une étape du parcours, et ses quatre ouvertures :
//   pixels   Projets : on plonge dans un pixel de la vidéo
//   folder   Petits projets : le dossier se décolle, s'ouvre, et sa feuille devient la page
//   image    Parcours : la peinture de la vignette s'agrandit jusqu'au bandeau
//   title    depuis Compétences ou un lien direct : on plonge dans une lettre du titre
import { $, $$, deuxChiffres } from '../coeur/outils.js';
import { CAPTURES, ICONES, VIDEO, couvrir, gsap, lenis, reduit, tex } from '../coeur/page.js';
import { angleDe, elanDe, incliner } from '../dossiers/dossiers.js';
import { brouiller, couperLettres } from '../effets/texte.js';
import { FICHES } from './contenu.js';
import { MODES, baliser, couperLignes, tenirTitre } from './outils.js';
import { reveler } from '../coeur/petites.js';
import { animerGrand, arreterFilms, dessinerGrand } from './grands.js';
import { creerLoupe } from './loupe.js';
import { creerZoom } from './zoom.js';
import { dessinerFiche } from './dessin.js';

// sans WebGL, pas de plongée dans les pixels : la fiche apparaît simplement
const SANS_ZOOM = { etat: { z: 1, zMax: 1, reveal: 0, title: 0, off: 0, bulge: 0, ca: 0, dive: 0 }, dessiner() {}, preparerTitre() {}, preparerImages() {}, reglerPage() {} };
// les icônes des langages et des outils, dans public/icons
const LANGAGES = { 'C++': 'cplusplus', CSS: 'css', HTML: 'html', Java: 'java', JavaScript: 'javascript', Kotlin: 'kotlin', PHP: 'php', SQL: 'sql', 'three.js': 'threejs-blanc', 'Node.js': 'nodejs', Firebase: 'firebase-flamme', 'Android Studio': 'androidstudio.webp', Canva: 'canva.webp', 'D3.js': 'd3', MySQL: 'mysql', JavaFX: 'java', LangChain: 'langchain', 'Mistral AI': 'mistral', Figma: 'figma' };

// images : le moteur des peintures ; fichePassion : la fiche des passions, qui a sa propre mise en scène
export function creerFiches({ images, fichePassion }) {
  const racine = $('[data-pv]');
  if (!racine) {
    return { ouvrirDepuisAdresse() {}, source() {} };
  }
  const fond = $('.pv__bg', racine);
  const defile = $('.pv__scroll', racine);
  const media = $('[data-pv-media]', racine);
  const boutonFermer = $('[data-pv-close]', racine);
  const toileZoom = $('.pv__zoom', racine);
  const champ = (e) => $(`[data-pv-${e}]`, racine);
  const zoom = creerZoom(toileZoom) || SANS_ZOOM;
  const loupe = creerLoupe(racine);
  const medias = {};
  const sources = {};
  const surSource = {};
  let fiche = null;
  let mode = 'title';
  let origine = null;
  let point = null;
  let occupe = false;
  let avantFocus = null;
  let empile = false;
  let nbZoom = 0;
  const dessinerZoom = () => zoom.dessiner();
  const montrerZoom = (t) => {
    nbZoom += t ? 1 : -1;
    if (t && nbZoom === 1) {
      toileZoom.style.display = 'block';
      toileZoom.style.opacity = 1;
      zoom.dessiner();
      gsap.ticker.add(dessinerZoom);
    }
    if (!t && nbZoom <= 0) {
      nbZoom = 0;
      gsap.ticker.remove(dessinerZoom);
      toileZoom.style.display = 'none';
    }
  };
  // une fois la fiche posée, la page dessous est entièrement cachée : ses scènes s'arrêtent (voir coeur/boucle.js)
  gsap.ticker.add(() => couvrir('fiche', !!fiche && !occupe));
  const creerMedia = (e) => {
    if (!medias[e.id]) {
      const t = document.createElement('div');
      t.className = 'pv__m';
      if (e.video) {
        const n = document.createElement('video');
        n.muted = true;
        n.loop = true;
        n.playsInline = true;
        n.preload = 'auto';
        n.setAttribute('muted', '');
        n.setAttribute('playsinline', '');
        n.src = `${VIDEO}${e.video}.mp4`;
        n.poster = `${VIDEO}${e.video}.jpg`;
        const r = new Image();
        r.src = n.poster;
        t.appendChild(n);
        t.classList.add('pv__m--video');
        medias[e.id] = { wrap: t, video: n, poster: r };
      } else if (!e.tex) {
        medias[e.id] = { wrap: t };                                     // une passion, quand sa propre fiche n'a pas pu démarrer
      } else {
        const i = document.createElement('canvas');
        t.appendChild(i);
        medias[e.id] = { wrap: t, it: images.ajouter(i, tex(e.tex), { cachee: false, hote: t, pas: 9 }) };
      }
      media.appendChild(t);
    }
    return medias[e.id];
  };
  const montrerMedia = (e) => {
    const t = creerMedia(e);
    Object.values(medias).forEach((e) => {
      e.wrap.classList.toggle('on', e === t);
      if (e.video && e !== t) {
        e.video.pause();
      }
    });
    if (t.video) {
      t.video.currentTime = 0;
      t.video.play().catch(() => {});
    }
    return t;
  };
  const groupeDe = (e) => FICHES.filter((t) => t.group === e.group);
  const etiquette = (e) => {
    const t = groupeDe(e);
    return `${deuxChiffres(t.indexOf(e) + 1)} / ${deuxChiffres(t.length)} · ${e.kind}`;
  };
  const SUIVANT = { projets: 'Projet suivant', dossiers: 'Projet suivant', parcours: 'Étape suivante' };
  // n : le numéro d'une image de la fiche, ou « musicode-1 » pour celle d'un autre projet
  const imageProjet = (e, n, titre, attributs = '') => {
    if (typeof n === 'string') {
      const [, id, k] = n.match(/^(.+)-(\d+)$/);
      return imageProjet(FICHES.find((f) => f.id === id), +k, titre, attributs);
    }
    const src = `${CAPTURES}${e.id}-${n}`;
    return `<button class="pv__image" data-loupe data-titre="${titre}"${n <= (e.detail || 0) ? ` data-grand="${src}-grand.webp"` : ''} aria-label="Agrandir l’image : ${titre}"><img src="${src}.webp" alt="" width="1600" height="1000" decoding="async" ${attributs}/><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6"/></svg></i></button>`;
  };
  // le corps d'un petit projet : quelques chiffres, puis ses images, une grande suivie de deux petites
  const dessinerDossier = (e) => {
    const deux = e.vues.length > 2 ? [1, 2] : [];
    const bloc = (titre, texte) => `<section class="pv__role"><h3 class="mono">${titre}</h3><p>${texte}</p></section>`;
    // en tête : à quoi servait le projet, ou quelques chiffres
    const tete = e.but ? bloc('Le but du projet', e.but) : `<dl class="pv__chiffres" style="--n: ${e.chiffres.length}">${e.chiffres.map(([valeur, legende]) => `<div><dd>${valeur}</dd><dt>${legende}</dt></div>`).join('')}</dl>`;
    const vues = e.vues.map(([n, titre, texte], i) => `<figure class="pv__vue${deux.includes(i) ? '' : ' pv__vue--large'}">${imageProjet(e, n, titre, 'loading="lazy" ')}<figcaption><b>${titre}</b><p>${texte}</p></figcaption></figure>`).join('');
    const role = e.role || e.par ? bloc(e.role ? 'Mon rôle' : 'Réalisation', e.role || e.par) : '';
    return `${tete}<div class="pv__vues">${vues}</div>${role}${e.note ? `<p class="pv__note">${e.note}</p>` : ''}`;
  };
  // les mots d'un titre et leur place à l'écran (un titre peut tenir sur plusieurs lignes)
  const motsDe = (e) => {
    const mots = [];
    const plage = document.createRange();
    const textes = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    let dernier = null;
    for (let t = textes.nextNode(); t; t = textes.nextNode()) {
      for (let k = 0; k < t.length; k++) {
        const c = t.data[k];
        if (!c.trim()) {
          dernier = null;
          continue;
        }
        plage.setStart(t, k);
        plage.setEnd(t, k + 1);
        const p = plage.getBoundingClientRect();
        if (!dernier || Math.abs(p.top - dernier.top) > p.height / 2) {
          dernier = { texte: '', left: p.left, top: p.top, right: p.right, height: p.height };
          mots.push(dernier);
        }
        dernier.texte += c;
        dernier.right = p.right;
      }
    }
    return mots;
  };
  // le titre d'une fiche : à la bonne taille, lettre par lettre et ligne par ligne
  const poserTitre = (ou, e) => {
    ou.innerHTML = `<span class="line-mask"><span>${baliser(e.title)}</span></span>`;
    tenirTitre(ou);
    couperLettres($('.line-mask > span', ou));
    couperLignes(ou);
  };
  const motsParLigne = (e) => [...e.children].map((l) => { const m = motsDe(l); return m.at(-1).right - m[0].left; });
  // le titre du projet suivant est coupé aux mêmes endroits qu'en haut de sa fiche : il pourra y monter tout entier
  const couperSuivant = () => {
    const e = FICHES.find((x) => x.id === champ('next').dataset.next);
    if (!e) {
      return;
    }
    const essai = champ('title').cloneNode(false);
    essai.removeAttribute('id');
    essai.removeAttribute('data-pv-title');
    essai.style.cssText = `position:absolute;visibility:hidden;width:${champ('title').clientWidth}px`;
    champ('title').after(essai);
    poserTitre(essai, e);
    const lignes = $$('.line-mask', essai).map((l) => l.textContent.trim());
    essai.remove();
    const titre = champ('next-title');
    titre.style.fontSize = '';
    titre.innerHTML = lignes.map((l) => `<span>${baliser(l)}</span>`).join(' ');
    // une ligne trop longue pour l'écran : on réduit juste ce qu'il faut
    const place = champ('next').clientWidth - 48;
    const large = Math.max(...motsParLigne(titre));
    if (place > 0 && large > place) {
      titre.style.fontSize = `${(parseFloat(getComputedStyle(titre).fontSize) * place) / large}px`;
    }
  };
  // la fenêtre change de largeur : les deux titres se recoupent, une fois la page posée
  let largeur = 0;
  new ResizeObserver(() => requestAnimationFrame(() => requestAnimationFrame(() => {
    if (fiche && !occupe && defile.clientWidth !== largeur) {
      largeur = defile.clientWidth;
      champ('title').style.fontSize = '';
      poserTitre(champ('title'), fiche);
      couperSuivant();
    }
  }))).observe(defile);
  const remplir = (e) => {
    loupe.finir();
    const t = groupeDe(e);
    const n = t.indexOf(e);
    racine.dataset.group = e.group;
    champ('n').__final = null;
    champ('n').textContent = `${deuxChiffres(n + 1)} / ${deuxChiffres(t.length)}`;
    champ('kind').innerHTML = baliser(e.kind);
    champ('title').style.fontSize = '';
    poserTitre(champ('title'), e);
    champ('pitch').innerHTML = baliser(e.pitch || '');
    champ('meta').innerHTML = e.meta.map(([e, t]) => `<div><dt class="mono">${e}</dt><dd>${Array.isArray(t) ? t.map(([nom, url]) => `<a class="pv__lien" href="${url}" target="_blank" rel="noopener">${nom} ↗</a>`).join('') : baliser(t)}</dd></div>`).join('');
    champ('langages').innerHTML = e.langages
      ? `<span class="mono">Technologies</span><ul>${e.langages.map((l) => `<li><img src="${ICONES}${LANGAGES[l].includes('.') ? LANGAGES[l] : `${LANGAGES[l]}.svg`}" alt="" decoding="sync" /><b>${l}</b></li>`).join('')}</ul>`
      : '';
    champ('intro').innerHTML = baliser(e.intro);
    champ('body').innerHTML = (e.body || []).map((e) => `<p>${baliser(e)}</p>`).join('');
    champ('points').innerHTML = (e.points || []).map((e) => `<li>${baliser(e)}</li>`).join('');
    champ('vedette').innerHTML = e.vues ? imageProjet(e, 1, e.title) : '';
    champ('dossier').innerHTML = e.parties ? dessinerGrand(e, imageProjet) : e.vues ? dessinerDossier(e) : '';
    animerGrand(champ('dossier'));
    reveler($$('.pv__image img', racine));
    champ('flow').innerHTML = (e.figure || [])
      .map((e, t) => `${t ? '<i class="pv__arrow"></i>' : ''}<span class="pv__node mono">${baliser(e)}</span>`)
      .join('');
    champ('figcap').innerHTML = baliser(e.figCap || '');
    racine.classList.toggle('sans-texte', !e.body?.length && !e.points?.length);
    racine.classList.toggle('sans-points', !e.points?.length);
    racine.classList.toggle('sans-schema', !e.figure?.length);
    champ('extra').innerHTML = '';
    const r = t[(n + 1) % t.length];
    $('.pv__next .mono', racine).textContent = SUIVANT[e.group] || 'Suivant';
    champ('next').dataset.next = r.id;
    couperSuivant();
    defile.scrollTop = 0;
  };
  const elementsTete = () => $$('.pv__title .ch, .pv__kicker, .pv__pitch, .pv__meta > div, .pv__langages', racine);
  const cacherTout = () => {
    gsap.set($$('.pv__title, .pv__meta', racine), { clearProps: 'opacity,transform' });
    gsap.set([...elementsTete(), ...$$('.pv__body > *, .pv__next, .pv__media', racine)], { opacity: 0 });
  };
  const entrer = (t, n, { head = true } = {}) => {
    const i = medias[fiche.id];
    if (head) {
      t.set(media, { opacity: 1 }, n)
        .fromTo(
          $$('.pv__title .ch', racine),
          { yPercent: 155, opacity: 1 },
          { yPercent: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.022 },
          n,
        )
        .fromTo(
          $$('.pv__kicker, .pv__pitch, .pv__meta > div, .pv__langages', racine),
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.05 },
          n + 0.1,
        )
        .fromTo(
          media,
          { clipPath: 'inset(12% 6% 12% 6% round 22px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.3, ease: 'expo.inOut' },
          n + 0.05,
        );
    }
    if (i.it) {
      t.add(() => {
        i.it.reveal = 0;
        i.it.relacher();
        i.it.quandPrete(() => gsap.to(i.it, { reveal: 1, duration: 1, ease: 'power2.out' }));
      }, n + 0.15);
    }
    t.fromTo(
      $$('.pv__body > *, .pv__next', racine),
      { y: 40, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.07 },
      n + (head ? 0.3 : 0.05),
    )
      .fromTo($$('.pv__node', racine), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.1 }, n + 0.5)
      .fromTo($$('.pv__arrow', racine), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power2.inOut', stagger: 0.1 }, n + 0.6)
      .fromTo(boutonFermer, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' }, n)
      .add(() => brouiller(champ('n'), { duration: 0.6 }), n);
  };
  const toutMontrer = () => {
    gsap.set([...elementsTete(), media], { opacity: 1, y: 0, yPercent: 0 });
    gsap.set(media, { clipPath: 'inset(0% 0% 0% 0% round 0px)' });
  };
  const sortirTextes = (e, t = 0) =>
    e
      .to(
        $$('.pv__head > *, .pv__body > *, .pv__next', racine),
        { y: -20, opacity: 0, duration: 0.4, ease: 'power2.in', stagger: 0.02, overwrite: 'auto' },
        t,
      )
      .to(media, { opacity: 0, duration: 0.4, ease: 'power2.in' }, t);
  const imageDe = (e) => {
    const t = medias[e.id];
    if (t) {
      if (t.video) {
        if (t.video.readyState >= 2) {
          return t.video;
        } else {
          return t.poster;
        }
      } else {
        return t.wrap.querySelector('canvas');
      }
    } else {
      return null;
    }
  };
  const plongerTitre = (e, t) => {
    const r = zoom.etat;
    const i = { v: 0 };
    e.add(() => {
      Object.assign(r, { z: 1, reveal: 0, title: 0, off: 0, bulge: 0, ca: 0, dive: 0 });
      i.v = 0;
    }, t);
    e.to(r, { reveal: 1, duration: 0.55, ease: 'power2.inOut' }, t);
    const a = t + 0.3;
    e.add(() => fond.style.setProperty('--p', '1'), a + 0.3)
      .to(r, { title: 1, duration: 0.5, ease: 'steps(14)' }, a)
      .to(i, { v: 1, duration: 1.45, ease: 'power3.inOut', onUpdate: () => (r.z = Math.exp(Math.log(r.zMax) * i.v)) }, a + 0.6)
      .to(r, { keyframes: { bulge: [0, 0.16, 0], ca: [0, 26, 0] }, duration: 1.45, ease: 'none' }, a + 0.6)
      .to(r, { off: 1.2, duration: 0.75, ease: 'power1.in' }, a + 2.1);
    return a + 2.2;
  };
  const ouvrirTitre = (e) => {
    zoom.preparerTitre(fiche, etiquette(fiche));
    montrerZoom(true);
    const t = plongerTitre(e, 0);
    entrer(e, t);
    e.add(() => {
      montrerZoom(false);
      occupe = false;
    }, t + 0.6);
  };
  const fermerTitre = (e) => {
    const t = zoom.etat;
    const n = { v: 1 };
    e.add(() => {
      zoom.preparerTitre(fiche, etiquette(fiche));
      Object.assign(t, { z: t.zMax, reveal: 1, title: 1, off: 1.2, bulge: 0, ca: 0, dive: 0 });
      montrerZoom(true);
    }, 0.3)
      .to(t, { off: 0, duration: 0.45, ease: 'power2.out' }, 0.32)
      .add(() => fond.style.setProperty('--p', '0'), 0.5)
      .to(n, { v: 0, duration: 1.1, ease: 'power3.inOut', onUpdate: () => (t.z = Math.exp(Math.log(t.zMax) * n.v)) }, 0.7)
      .to(t, { keyframes: { bulge: [0, 0.12, 0], ca: [0, 18, 0] }, duration: 1.1, ease: 'none' }, 0.7)
      .to(t, { title: 0, duration: 0.35, ease: 'steps(10)' }, 1.85)
      .to(t, { reveal: 0, duration: 0.5, ease: 'power2.inOut' }, 2.1);
  };
  const preparerZoom = (e, t, n = false) => {
    zoom.preparerImages(e, t, { point, mur: origine?.getBoundingClientRect?.() });
    Object.assign(zoom.etat, { z: n ? zoom.etat.zMax : 1, reveal: 1, title: 1, off: 0, bulge: 0, ca: 0, dive: 1 });
    montrerZoom(true);
  };
  let cam = null;
  const camOn = () => {
    camOff();
    const e = $('main');
    const t = e.getBoundingClientRect();
    const n = zoom.etat;
    const r = n.T[0] / n.densite;
    const i = n.T[1] / n.densite;
    const a = n.wall.map((e) => e / n.densite); // au-delà, le mur dépasse de la fenêtre de tous les côtés : inutile de continuer à grossir la page
    const o = (e, t) => (t <= 0 ? 1 : t / Math.max(e, 0.5));
    const s = Math.min(60, Math.max(o(r - a[0], r), o(i - a[1], i), o(a[2] - r, innerWidth - r), o(a[3] - i, innerHeight - i)) * 1.1);
    const c = [...document.body.children].filter(
      (e) =>
        e !== document.querySelector('[data-pv]') &&
        !e.matches('main,.grain,.cursor,.boot,.grid-overlay,.pv-fly') &&
        getComputedStyle(e).position === 'fixed',
    );
    const l = c.flatMap((e) => (e.matches('.topbar') ? [...e.children] : [e]));
    // la barre du haut garde son flou pendant le fondu : une opacité sur son parent le couperait d'un coup
    if (!$('#cam-css')) {
      document.head.insertAdjacentHTML(
        'beforeend',
        '<style id="cam-css">.topbar.cam:before{opacity:var(--cam,1)!important;transition:none!important}</style>',
      );
    }
    cam = { m: e, max: s, bar: $('.topbar'), ui: l.map((e) => [e, e.getAttribute('style')]), css: e.getAttribute('style') };
    l.forEach((e) => (e.style.transition = 'none'));
    cam.bar?.classList.add('cam');
    e.style.transformOrigin = `${r - t.left}px ${i - t.top}px`;
    e.style.willChange = 'transform';
    camZ(n.z);
  };
  const camZ = (e) => {
    if (cam) {
      cam.m.style.transform = `scale(${Math.min(e, cam.max)})`;
    }
  };
  const camUi = (e) => {
    if (cam) {
      cam.ui.forEach(([t]) => (t.style.opacity = e));
      cam.bar?.style.setProperty('--cam', e);
    }
  };
  const camOff = () => {
    if (cam) {
      [[cam.m, cam.css], ...cam.ui].forEach(([e, t]) => (t === null ? e.removeAttribute('style') : e.setAttribute('style', t)));
      cam.bar?.classList.remove('cam');
      cam.bar?.style.removeProperty('--cam');
      cam = null;
    }
  };
  const zoomer = (e, t, { dur = 2.3, back = false } = {}) => {
    const i = zoom.etat;
    const a = { v: +back };
    e.to(
      a,
      {
        v: +!back,
        duration: dur,
        ease: 'power2.inOut',
        onUpdate: () => {
          i.z = Math.exp(Math.log(i.zMax) * a.v);
          camZ(i.z);
        },
      },
      t,
    ).to(
      i,
      {
        keyframes: back ? { bulge: [0, 0.12, 0, 0], ca: [0, 24, 4, 0] } : { bulge: [0, 0, 0.12, 0], ca: [0, 4, 24, 0] },
        duration: dur,
        ease: 'none',
      },
      t,
    );
    return t + dur;
  };
  const retenirVideo = (e) => {
    const t = medias[e.id];
    const n = t?.video;
    if (!n) {
      return () => {};
    }
    n.pause();
    let r = true;
    const i = () => r && fiche === e && zoom.reglerPage((t) => dessinerFiche(t, racine, imageDe(e)));
    if (n.readyState < 2) {
      if (!t.poster.complete || !t.poster.naturalWidth) {
        t.poster.addEventListener('load', i, { once: true });
      }
      n.addEventListener('loadeddata', i, { once: true });
    }
    return () => {
      r = false;
      if (fiche === e) {
        n.play().catch(() => {});
      }
    };
  };
  const peindreSource = (e, t) => (n) => {
    if (!e) {
      return;
    }
    const r = t || { left: 0, top: 0, width: innerWidth, height: innerHeight };
    n.drawImage(e, r.left, r.top, r.width, r.height);
  };
  const ouvrirPixels = (e) => {
    const t = sources[fiche.group]?.();
    const n = origine?.getBoundingClientRect?.();
    toutMontrer();
    defile.style.opacity = '0';
    fond.style.transition = 'none';
    preparerZoom(peindreSource(t, n), (e) => dessinerFiche(e, racine, imageDe(fiche)));
    toileZoom.style.opacity = 0;
    camOn();
    const a = { v: 1 };
    const i = retenirVideo(fiche);
    const r = zoomer(e, 0.02);
    e.fromTo(toileZoom, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, 0)
      .to(a, { v: 0, duration: 0.3, ease: 'none', onUpdate: () => camUi(a.v) }, 0)
      .add(() => {
        camOff();
        fond.style.setProperty('--p', '1');
        defile.style.opacity = '';
      }, r - 0.12)
      .add(i, r)
      .to(toileZoom, { opacity: 0, duration: 0.3, ease: 'power1.inOut' }, r)
      .add(() => {
        montrerZoom(false);
        occupe = false;
      }, r + 0.3);
    entrer(e, r - 0.25, { head: false });
  };
  const fermerPixels = (t) => {
    // on repart de là où on en est dans la fiche : pas de remontée
    medias[fiche.id]?.video?.pause();
    const n = sources[fiche.group]?.();
    const r = origine?.getBoundingClientRect?.();
    preparerZoom(peindreSource(n, r), (e) => dessinerFiche(e, racine, imageDe(fiche), true), true);
    toileZoom.style.opacity = 0;
    camOn();
    camUi(0);
    t.to(boutonFermer, { opacity: 0, duration: 0.2 }, 0)
      .fromTo(toileZoom, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, 0)
      .add(() => {
        fond.style.transition = 'none';
        fond.style.setProperty('--p', '0');
        defile.style.opacity = '0';
      }, 0.22);
    const i = zoomer(t, 0.2, { dur: 1.9, back: true });
    const a = { v: 0 };
    t.to(toileZoom, { opacity: 0, duration: 0.35, ease: 'none' }, i).to(a, { v: 1, duration: 0.35, ease: 'none', onUpdate: () => camUi(a.v) }, i);
  };
  // Parcours : la peinture de la vignette s'agrandit jusqu'à devenir le bandeau de la fiche, et y retourne à la fermeture.
  // On anime l'image entière (échelle, position, cadre) : elle part exactement de la vignette et finit exactement sur le bandeau.
  let imgTl = null;
  const imgVol = document.createElement('div');
  const imgPeint = new Image();
  const imgLigne = (e) => $(`#parcours [data-open="${e.id}"]`);
  const imgPrend = (e) => {
    origine ||= imgLigne(e);
    imgPeint.src = tex(e.tex);
  };
  const imgTrajet = () => {
    const e = origine && $('.tl__thumb', origine);
    const n = media.getBoundingClientRect();
    if (!e?.offsetWidth || !imgPeint.naturalWidth || n.bottom < 0 || n.top > innerHeight) {
      return null;
    }
    const r = getComputedStyle(e).transform;
    const i = new DOMMatrixReadOnly(r === 'none' ? undefined : r);
    const a = Math.hypot(i.a, i.b);
    const o = e.getBoundingClientRect();
    const [s, c] = [imgPeint.naturalWidth, imgPeint.naturalHeight];
    const u = Math.max(n.width / s, n.height / c);
    const d = s * u;
    const f = c * u;
    const p = (Math.max(e.offsetWidth / s, e.offsetHeight / c) * a) / u;
    const m = n.left + n.width / 2;
    const g = n.top + n.height / 2;
    const _ = (e, t, n) => `inset(${(f - t) / 2}px ${(d - e) / 2}px ${(f - t) / 2}px ${(d - e) / 2}px round ${n}px)`;
    Object.assign(imgVol.style, { width: `${d}px`, height: `${f}px`, left: `${m - d / 2}px`, top: `${g - f / 2}px` });
    return {
      vignette: e,
      petit: {
        x: o.left + o.width / 2 - m,
        y: o.top + o.height / 2 - g,
        rotation: (Math.atan2(i.b, i.a) * 180) / Math.PI,
        scale: p,
        clipPath: _((e.offsetWidth * a) / p, (e.offsetHeight * a) / p, (a * 16) / p),
      },
      grand: { x: 0, y: 0, rotation: 0, scale: 1, clipPath: _(n.width, n.height, 0) },
      haut: g - f / 2,
      echelle: p,
      defile: imgDefile(),
    };
  };
  // si on défile pendant le mouvement, l'arrivée défile avec : l'image se pose là où est vraiment le bandeau
  const imgDefile = () => defile.scrollTop;
  const imgSuit = (t) => {
    if (!t) {
      return;
    }
    const n = t.echelle === 1 ? 1 : (gsap.getProperty(imgVol, 'scaleX') - t.echelle) / (1 - t.echelle);
    imgVol.style.top = `${t.haut + (t.defile - imgDefile()) * Math.min(1, Math.max(0, n))}px`;
  };
  const imgRange = () => {
    imgVol.style.display = 'none';
    fond.style.opacity = '';
    media.style.visibility = '';
    $$('.tl__thumb').forEach((e) => (e.style.visibility = ''));
    imgTl = null;
  };
  const imgOuvre = (t) => {
    imgTl = t;
    t.pause(0);
    Promise.race([imgPeint.decode().catch(() => {}), new Promise((e) => setTimeout(e, 400))]).then(() => {
      if (imgTl === t) {
        imgMonte(t);
        t.play();
      }
    });
  };
  const imgMonte = (t) => {
    const r = medias[fiche.id].it;
    const a = imgTrajet();
    const i = a ? 0 : 0.1;
    if (a) {
      t.eventCallback('onUpdate', () => imgSuit(a));
    }
    gsap.killTweensOf(r);
    r.reveal = 1;
    if (r.pret) {
      images.dessiner(r);
    }
    r.quandPrete(() => (r.reveal = 1));
    fond.style.transition = 'none';
    fond.style.setProperty('--p', '1');
    gsap.set(media, { opacity: 1, clipPath: 'none' });
    t.fromTo(fond, { opacity: 0 }, { opacity: 1, duration: 0.42, ease: 'power1.out' }, 0);
    if (a) {
      media.style.visibility = 'hidden';
      imgVol.style.display = 'block';
      t.fromTo(imgVol, a.petit, { ...a.grand, duration: 0.8, ease: 'power3.inOut' }, 0)
        .fromTo(imgVol, { opacity: 0 }, { opacity: 1, duration: 0.08, ease: 'none' }, 0)
        .set(a.vignette, { visibility: 'hidden' }, 0.09)
        // la peinture ne s'efface que lorsque le vrai bandeau est dessiné dessous
        .add(() => {
          if (!t.reversed()) {
            r.quandPrete(() => {
              if (fiche && medias[fiche.id].it === r && imgTl === t && !t.reversed()) {
                images.dessiner(r);
                media.style.visibility = '';
                imgVol.style.display = 'none';
              }
            });
          }
        }, 0.82);
    } else {
      t.fromTo(media, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' }, 0.12);
    }
    t.fromTo(
      $$('.pv__title .ch', racine),
      { yPercent: 155, opacity: 1 },
      { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.014 },
      0.34 + i,
    )
      .fromTo(
        $$('.pv__kicker, .pv__pitch, .pv__meta > div, .pv__langages', racine),
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, ease: 'expo.out', stagger: 0.035 },
        0.42 + i,
      )
      .fromTo(
        $$('.pv__body > *, .pv__next', racine),
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.05 },
        0.5 + i,
      )
      .fromTo(boutonFermer, { opacity: 0, y: 0 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power1.out' }, 0.44 + i)
      .add(() => {
        if (!t.reversed()) {
          occupe = false;
          r.quandPrete(() => {
            if (imgTl === t && !t.reversed()) {
              imgRange();
            }
          });
        }
      });
  };
  const imgFerme = (n) => {
    // la fiche cache la page : si l'étape n'est plus à l'écran (étape suivante, lien direct), on s'y place d'abord
    const r = origine?.getBoundingClientRect();
    if (r && (r.bottom < 90 || r.top > innerHeight - 90)) {
      lenis.scrollTo(origine, { immediate: true, force: true, offset: -(innerHeight - r.height) / 2 });
    }
    const i = imgTrajet();
    if (i) {
      n.eventCallback('onUpdate', () => imgSuit(i));
    }
    fond.style.transition = 'none';
    n.to($$('.pv__head > *, .pv__body, .pv__next', racine).concat(boutonFermer), { opacity: 0, duration: 0.18, ease: 'none' }, 0);
    if (i) {
      media.style.visibility = 'hidden';
      i.vignette.style.visibility = 'hidden';
      imgVol.style.display = 'block';
      gsap.set(imgVol, { opacity: 1 });
      n.fromTo(imgVol, i.grand, { ...i.petit, duration: 0.64, ease: 'power3.inOut' }, 0)
        .set(i.vignette, { visibility: 'visible' }, 0.6)
        .to(imgVol, { opacity: 0, duration: 0.08, ease: 'none' }, 0.64);
    } else {
      n.to(media, { opacity: 0, duration: 0.25, ease: 'none' }, 0);
    }
    n.fromTo(fond, { opacity: 1 }, { opacity: 0, duration: 0.38, ease: 'power1.inOut' }, i ? 0.2 : 0.08).add(() => {
      gsap.set($$('.pv__head > *, .pv__body', racine), { clearProps: 'opacity' });
      fond.style.setProperty('--p', '0');
      imgRange();
    });
  };
  let dossier = null;
  const calqueVol = document.createElement('div');
  imgVol.className = 'pv-vol';
  imgVol.setAttribute('aria-hidden', 'true');
  imgPeint.alt = '';
  imgVol.appendChild(imgPeint);
  racine.appendChild(imgVol);
  calqueVol.className = 'pv-fly';
  document.body.appendChild(calqueVol);
  const SORTIE_PAPIER = -0.6;
  const GRAND_OUVERT = -72; // angle de la façade en plein vol, en degrés
  const enDegres = (e) => (e * 180) / Math.PI;
  const lireTransform = (e) => {
    const t = getComputedStyle(e).transform;
    const n = new DOMMatrixReadOnly(t === 'none' ? undefined : t);
    return { x: n.m41, y: n.m42, rotation: enDegres(Math.atan2(n.m12, n.m11)), scale: 1, transformPerspective: 0 };
  };
  const morceaux = (e) => ({
    inner: $('.folder__in', e),
    paper: $('.folder__paper', e),
    tex: $('.folder__tex', e),
    photos: $$('.folder__images img', e),
  });
  // la place de la feuille dans le dossier fermé ; la même règle que .folder__paper
  const reposFeuille = (e) => Math.max(e.offsetHeight * 0.18, e.offsetHeight * 0.28 - 15);
  const arriveeDossier = (e) => {
    const t = Math.min((innerWidth * 0.46) / e.width, (innerHeight * 0.58) / e.height);
    return { k: t, dx: innerWidth / 2 - (e.left + e.width / 2), dy: innerHeight / 2 - (e.top + e.height / 2) + e.height * t * 0.08 };
  };
  const decoupe = { p: 1, r: null, rad: 0 };
  const decouper = () => {
    const { r: e, rad: t } = decoupe;
    if (!e) {
      return;
    }
    const n = 1 - decoupe.p;
    racine.style.clipPath = `inset(${(e.top * n).toFixed(2)}px ${((innerWidth - e.right) * n).toFixed(2)}px ${((innerHeight - e.bottom) * n).toFixed(2)}px ${(e.left * n).toFixed(2)}px round ${(t * n).toFixed(2)}px)`;
  };
  const clonerPapier = (e) => {
    const t = document.createElement('div');
    t.className = 'pv-paper';
    t.setAttribute('aria-hidden', 'true');
    const n = e.cloneNode(true);
    n.className = `${e.className} pv-paper__card`;
    n.removeAttribute('style');
    t.append(n);
    return {
      wrap: t,
      card: n,
      fit() {
        const r = e.getBoundingClientRect();
        const i = r.width / e.offsetWidth;
        Object.assign(n.style, {
          width: `${e.offsetWidth}px`,
          height: `${e.offsetHeight}px`,
          transform: `translate(${r.left}px, ${r.top}px) scale(${i})`,
        });
        decoupe.r = r;
        decoupe.rad = i * 12;
        document.body.appendChild(t);
      },
    };
  };
  const decoller = (t) => {
    const n = t.getBoundingClientRect();
    const { inner: r, paper: o, tex: s, photos } = morceaux(t);
    const c = [r, o, s, ...photos];
    const l = c.map(lireTransform);
    const angle = angleDe(t);
    ['--p', '--angle', '--flou'].forEach((e) => t.style.removeProperty(e));      // il reviendra fermé (dossiers.js)
    const u = document.createElement('div');
    u.className = 'folder-holder';
    u.style.height = `${n.height}px`;
    dossier = {
      f: t,
      holder: u,
      r: n,
      css: t.getAttribute('style') || '',
      tilt: parseFloat(getComputedStyle(t).getPropertyValue('--tilt')) || 0,
      G: clonerPapier(o),
    };
    t.classList.add('is-flying');
    incliner(t, angle);
    dossier.rangees = photos.map(lireTransform);                       // rangées derrière la feuille
    c.forEach((t, n) => gsap.set(t, l[n]));
    t.parentNode.insertBefore(u, t);
    calqueVol.appendChild(t);
    Object.assign(t.style, { position: 'fixed', left: `${n.left}px`, top: `${n.top}px`, width: `${n.width}px`, height: `${n.height}px`, margin: 0 });
    gsap.set(t, { x: 0, y: 0, scale: 1, opacity: 1, transformPerspective: 0, transformOrigin: '50% 50%' });
    return dossier;
  };
  const reposer = () => {
    if (!dossier) {
      return;
    }
    const { f: t, holder: n, css: r } = dossier;
    const { inner: i, paper: s, tex: c, photos } = morceaux(t);
    n.replaceWith(t);
    t.classList.remove('is-flying');
    gsap.set([i, s, c, ...photos], { clearProps: 'transform,visibility' });
    gsap.set(t, { clearProps: 'all' });
    t.setAttribute('style', r);
    incliner(t, 0);
    dossier.G.wrap.remove();
    dossier = null;
  };
  const ouvrirDossier = (t) => {
    const elan = elanDe(origine);
    const { f: n, r, G: i } = decoller(origine);
    const { inner: a, paper: u, tex: d, photos } = morceaux(n);
    const { rangees } = dossier;
    const facade = { angle: angleDe(n) };
    photos.forEach((e, n) => t.to(e, { ...rangees[n], duration: 0.42, ease: 'power2.inOut' }, 0.03 * (photos.length - 1 - n)));      // elles rentrent avant que la feuille sorte
    // la feuille finit sur son élan au lieu de s'arrêter net (0.31 et 0.18 : ses deux places, voir .folder__paper)
    const course = u.offsetHeight * 0.31 - 92 - reposFeuille(u);
    t.to(u, { y: `+=${(elan * course * 0.4) / 3}`, duration: 0.4, ease: 'power2.out' }, 0);
    calqueVol.classList.add('on');
    const { k: f, dx: p, dy: m } = arriveeDossier(r);
    const h = u.offsetHeight;
    t.to(calqueVol, { '--dim': 1, duration: 0.45, ease: 'power2.out' }, 0)
      .to(n, { x: p, y: m, scale: f, duration: 0.8, ease: 'power3.inOut' }, 0)
      .to(a, { rotation: 0, y: 0, duration: 0.8, ease: 'power3.inOut' }, 0)
      .to(facade, { angle: GRAND_OUVERT, duration: 0.6, ease: 'power2.inOut', onUpdate: () => incliner(n, facade.angle) }, 0.42)
      .to(d, { y: -14, rotation: 0, duration: 0.55, ease: 'power2.inOut' }, 0.46)
      .to(u, { y: h * SORTIE_PAPIER, duration: 0.52, ease: 'power2.inOut' }, 0.58)
      .add(() => {
        i.fit();
        fond.style.setProperty('--p', '1');
        decoupe.p = 0;
        decouper();
        racine.style.zIndex = '146';
      }, 1.12)
      .set(u, { visibility: 'hidden' }, 1.12)
      .to(i.card, { opacity: 0, duration: 0.22, ease: 'power1.out' }, 1.15)
      .to(decoupe, { p: 1, duration: 0.8, ease: 'power3.inOut', onUpdate: decouper }, 1.14)
      .to(n, { y: m + innerHeight * 0.25, opacity: 0, duration: 0.45, ease: 'power2.in' }, 1.25)
      .add(() => {
        racine.style.clipPath = '';
        racine.style.zIndex = '';
        i.wrap.remove();
        calqueVol.classList.remove('on');
        gsap.set(calqueVol, { '--dim': 0 });
      }, 1.96);
    entrer(t, 1.3);
    t.add(() => {
      occupe = false;
    }, 1.98);
  };
  const fermerDossier = (t) => {
    if (!dossier) {
      return;
    }
    const { f: n, holder: r, r: i, G: a, tilt: s } = dossier;
    if (medias[fiche.id].it) {
      medias[fiche.id].it.pause = true;                                // la peinture reste affichée, mais n'est plus recalculée pendant le vol
    }
    const { inner: c, paper: f, tex: p } = morceaux(n);
    const facade = { angle: GRAND_OUVERT };
    t.add(() => {
      const { k: t, dx: r, dy: s } = arriveeDossier(i);
      calqueVol.classList.add('on');
      gsap.set(calqueVol, { '--dim': 1 });
      gsap.set(n, { x: r, y: s, scale: t, opacity: 1, transformPerspective: 0 });
      gsap.set(c, { rotation: 0, y: 0, transformPerspective: 0 });
      incliner(n, GRAND_OUVERT);
      gsap.set(p, { y: -14, rotation: 0 });
      gsap.set(f, { y: f.offsetHeight * SORTIE_PAPIER, visibility: 'hidden' });
      gsap.set(a.card, { opacity: 0 });
      a.fit();
      racine.style.zIndex = '146';
      decoupe.p = 1;
      decouper();
    }, 0)
      .to(decoupe, { p: 0, duration: 0.7, ease: 'power3.inOut', onUpdate: decouper }, 0.02)
      .to($$('.pv__head > *, .pv__body > *, .pv__next, .pv__media', racine), { opacity: 0, duration: 0.3, ease: 'power2.in', overwrite: 'auto' }, 0.1)
      .to(boutonFermer, { opacity: 0, duration: 0.2, ease: 'power2.in' }, 0)
      .to(a.card, { opacity: 1, duration: 0.18, ease: 'power1.in' }, 0.56)
      .add(() => {
        racine.style.clipPath = 'inset(50%)';
      }, 0.76)
      .set(f, { visibility: 'visible' }, 0.76)
      .add(() => a.wrap.remove(), 0.78)
      .to(f, { y: () => reposFeuille(f), duration: 0.5, ease: 'power2.inOut' }, 0.78)
      .to(p, { y: 0, duration: 0.5, ease: 'power2.inOut' }, 0.82)
      .to(facade, { angle: 0, duration: 0.5, ease: 'power2.inOut', onUpdate: () => incliner(n, facade.angle) }, 0.9)
      .to(
        n,
        {
          x: () => r.getBoundingClientRect().left - i.left,
          y: () => r.getBoundingClientRect().top - i.top,
          scale: 1,
          duration: 0.8,
          ease: 'power3.inOut',
        },
        1.15,
      )
      .to(c, { rotation: s, duration: 0.8, ease: 'power3.inOut' }, 1.15)
      .to(calqueVol, { '--dim': 0, duration: 0.6, ease: 'power2.inOut' }, 1.25)
      .add(() => {
        reposer();
        calqueVol.classList.remove('on');
      }, 1.97);
  };
  const changerDossier = (e) => {
    reposer();
    const t = $(`[data-folder][data-open="${e.id}"]`);
    if (t) {
      decoller(t);
    } else {
      mode = 'title';
    }
  };
  // au clic, la page peut se figer un instant : l'animation attend au lieu de rattraper son retard d'un bond.
  // Seulement au début : sur une machine lente, l'attendre tout du long ferait traîner l'animation
  let finFluide = 0;
  const partirEnDouceur = () => {
    gsap.ticker.lagSmoothing(60, 33);
    clearTimeout(finFluide);
    finFluide = setTimeout(() => gsap.ticker.lagSmoothing(0), 500);
  };
  // une fois le dossier ouvert sous la souris, sa fiche et sa peinture se préparent : le clic n'a plus qu'à lancer l'animation.
  // Jamais pendant le mouvement : le calcul le ferait hoqueter
  let remplie = null;
  addEventListener('resize', () => { remplie = null; });
  $$('[data-folder]').forEach((dossier) => dossier.addEventListener('repos', ({ detail: ouvert }) => {
    const e = FICHES.find((e) => e.id === dossier.dataset.open);
    if (!ouvert || !e || fiche || occupe || remplie === e.id) {
      return;
    }
    creerMedia(e);
    remplir(e);
    remplie = e.id;
  }));
  const ouvrir = (n, r = true, i = {}) => {
    const a = FICHES.find((e) => e.id === n);
    if (!a || occupe) {
      return;
    }
    if (a.group === 'passions' && fichePassion) {
      fichePassion.ouvrir(n, r, !!i.instant);
      return;
    }
    occupe = true;
    fiche = a;
    origine = i.el || null;
    point = i.at || null;
    mode = reduit ? 'reduced' : i.mode || MODES[a.group] || 'title';
    if (i.instant && mode !== 'reduced') {
      const e = mode === 'folder' && $(`[data-folder][data-open="${a.id}"]`);
      if (e) {
        lenis.scrollTo(e, { immediate: true, force: true, offset: -(innerHeight - e.offsetHeight) / 2 });
        origine = e;
      } else if (mode !== 'image') {
        mode = 'title';
      }
    }
    if (mode === 'folder' && !origine) {
      mode = 'title';
    }
    if (mode === 'pixels' && !sources[a.group]) {
      mode = 'title';
    }
    if (zoom === SANS_ZOOM && (mode === 'pixels' || mode === 'title')) {
      mode = 'reduced';
    }
    avantFocus = document.activeElement;
    empile = r;
    if (r) {
      history.pushState({ pv: n }, '', `#${n}`);
    }
    if (mode === 'image') {
      imgPrend(a);
    }
    lenis.stop();
    surSource[a.group]?.open?.();
    partirEnDouceur();
    if (remplie !== a.id) {
      remplir(a);
    }
    remplie = null;
    montrerMedia(a);
    cacherTout();
    gsap.set(boutonFermer, { opacity: 0 });
    fond.style.setProperty('--p', '0');
    racine.classList.add('is-open');
    racine.dataset.mode = mode;
    racine.setAttribute('aria-hidden', 'false');
    if (i.instant) {
      if (mode === 'folder') {
        decoller(origine);
      }
      fond.style.setProperty('--p', '1');
      const t = gsap.timeline({ paused: true });
      entrer(t, 0);
      t.progress(1).kill();
      occupe = false;
      boutonFermer.focus({ preventScroll: true });
      return;
    }
    if (mode !== 'image') {
      medias[a.id].it?.cacher();
    }
    const c = gsap.timeline({ onComplete: () => boutonFermer.focus({ preventScroll: true }) });
    if (mode === 'reduced') {
      c.add(() => fond.style.setProperty('--p', '1'));
      entrer(c, 0);
      c.add(() => {
        occupe = false;
      }, 0.1);
    } else if (mode === 'pixels') {
      ouvrirPixels(c);
    } else if (mode === 'image') {
      imgOuvre(c);
    } else if (mode === 'folder') {
      ouvrirDossier(c);
    } else {
      ouvrirTitre(c);
    }
  };
  const fini = () => {
    camOff();
    montrerZoom(false);
    racine.classList.remove('is-open');
    racine.style.clipPath = '';
    racine.style.zIndex = '';
    defile.style.opacity = '';
    fond.style.transition = '';
    Object.values(medias).forEach((e) => {
      e.wrap.classList.remove('on');
      e.video?.pause();
    });
    racine.setAttribute('aria-hidden', 'true');
    if (location.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }
    surSource[fiche.group]?.close?.();
    fiche = null;
    occupe = false;
    arreterFilms();
    lenis.start();
    avantFocus?.focus?.({ preventScroll: true });
  };
  const fermer = (t = true) => {
    if (!fiche || (occupe && (!imgTl || !!imgTl.reversed()))) {
      return;
    }
    loupe.fermer();
    occupe = true;
    if (t && empile && history.state?.pv) {
      empile = false;
      history.back();
      occupe = false;
      return;
    }
    if (imgTl) {
      imgTl
        .eventCallback('onReverseComplete', () => {
          imgRange();
          fond.style.setProperty('--p', '0');
          fini();
        })
        .timeScale(1.3)
        .reverse();
      return;
    }
    partirEnDouceur();
    const n = gsap.timeline({ onComplete: fini });
    if (mode !== 'pixels' && mode !== 'folder' && mode !== 'image') {
      sortirTextes(n).to(boutonFermer, { opacity: 0, duration: 0.3 }, 0);
    }
    if (mode === 'reduced') {
      n.add(() => fond.style.setProperty('--p', '0'));
    } else if (mode === 'pixels') {
      fermerPixels(n);
    } else if (mode === 'image') {
      imgFerme(n);
    } else if (mode === 'folder') {
      fermerDossier(n);
    } else {
      fermerTitre(n);
    }
  };
  // les lignes d'un titre : où commence le texte de chacune, et sa hauteur
  const lignesDe = (elements) => elements.map((el) => {
    const [m] = motsDe(el);
    return { el, left: m.left, top: m.top, height: m.height };
  });
  // d'un projet au suivant : le titre du bas de page glisse jusqu'à sa place en haut, l'ancienne fiche s'en va,
  // et l'image de la nouvelle monte derrière lui. C'est le vrai titre du haut qui part d'en bas : rien n'est échangé
  // à l'arrivée, et la barre de défilement reste en place, donc aucun texte ne saute
  const passerA = (n) => {
    const lien = champ('next-title');
    const depart = lignesDe([...lien.children]);
    const clarte = parseFloat(getComputedStyle(lien).color.match(/[\d.]+\)$/)?.[0]);
    // l'ancienne fiche, telle qu'on la voit, pour qu'elle parte pendant que la nouvelle arrive
    lien.style.visibility = 'hidden';
    const ancienne = defile.cloneNode(true);
    lien.style.visibility = '';
    const hauteur = defile.scrollTop;
    largeur = defile.clientWidth;
    $$('[id]', ancienne).forEach((e) => e.removeAttribute('id'));
    ancienne.classList.add('pv__ancienne');
    ancienne.style.width = `${largeur}px`;
    ancienne.inert = true;

    if (mode === 'folder') {
      changerDossier(n);
    }
    fiche = n;
    remplir(n);
    montrerMedia(n);
    cacherTout();
    surSource[n.group]?.swap?.(n);
    const m = medias[n.id];
    if (m.it) {
      m.it.reveal = 1;
    }
    // après la nouvelle dans la page (champ() doit trouver la nouvelle), mais dessous à l'écran
    defile.after(ancienne);
    defile.style.zIndex = 1;
    ancienne.scrollTop = hauteur;

    const titre = champ('title');
    gsap.set($$('.ch', titre), { opacity: 1, yPercent: 0 });
    const tete = titre.parentElement;
    const masques = $$('.line-mask', titre);
    const lignes = lignesDe(masques.map((l) => l.firstElementChild));
    const depuis = Math.max(120, innerHeight - media.getBoundingClientRect().top);
    const vedette = $('.pv__vedette .pv__image', defile);
    const D = 1.1, E = 'power4.inOut';
    gsap.set(tete, { position: 'relative', zIndex: 2 });
    gsap.set(masques, { overflow: 'visible' });
    partirEnDouceur();
    const t = gsap.timeline({
      onComplete: () => {
        ancienne.remove();
        defile.style.zIndex = '';
        gsap.set(tete, { clearProps: 'position,zIndex' });
        gsap.set(masques, { clearProps: 'overflow' });
        gsap.set([media, vedette].filter(Boolean), { clearProps: 'transform,transformOrigin,clipPath,borderRadius,overflow' });
        occupe = false;
      },
    });
    t.to(ancienne, { y: -0.16 * innerHeight, duration: 0.75, ease: 'power3.inOut' }, 0)
      .to(ancienne, { opacity: 0, duration: 0.45, ease: 'power1.inOut' }, 0.05);
    lignes.forEach(({ el, left, top, height }, k) => {
      const d = depart[k];
      if (!d) {
        t.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.4 }, D - 0.4);
        return;
      }
      const scale = d.height / height;
      const boite = el.getBoundingClientRect();
      // l'échelle part du coin du bloc, pas du texte : on compte le retrait qui les sépare
      const x = d.left - boite.left - (left - boite.left) * scale;
      const y = d.top - boite.top - (top - boite.top) * scale;
      t.fromTo(el, { x, y, scale, transformOrigin: '0 0' }, { x: 0, y: 0, scale: 1, duration: D, ease: E }, 0);
      if (clarte < 1) {
        t.fromTo(el, { opacity: clarte }, { opacity: 1, duration: 0.3, ease: 'none' }, 0);
      }
    });
    t.fromTo(media, { opacity: 1, clipPath: 'none', y: depuis, scale: 0.95, transformOrigin: '50% 0%', borderRadius: '32px 32px 0px 0px', overflow: 'hidden' }, { y: 0, scale: 1, borderRadius: '0px 0px 0px 0px', duration: D, ease: E }, 0.06);
    if (vedette) {
      t.fromTo(vedette, { y: 70, scale: 0.95 }, { y: 0, scale: 1, duration: 0.85, ease: 'power3.out' }, 0.5);
    }
    // les textes ne glissent pas : ils apparaissent à leur place
    t.fromTo($$('.pv__kicker, .pv__pitch, .pv__meta > div, .pv__langages', defile), { y: 0, opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power1.out', stagger: 0.04 }, 0.72)
      .fromTo($$('.pv__body > *, .pv__next', defile), { y: 0, opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power1.out' }, 0.8);
  };
  // le projet suivant se prépare dès qu'on voit son titre
  new IntersectionObserver(([v]) => {
    const n = v.isIntersecting && fiche && !occupe && FICHES.find((e) => e.id === champ('next').dataset.next);
    if (n) {
      creerMedia(n);
      if (n.vues) {
        new Image().src = `${CAPTURES}${n.id}-1.webp`;
      }
    }
  }, { root: defile }).observe(champ('next'));
  const bloquer = (e) => {
    if (occupe && fiche) {
      if (!imgTl) {
        e.preventDefault();
      }
    }
  };
  const suivante = (t) => {
    const n = FICHES.find((e) => e.id === t);
    if (!n || occupe) {
      return;
    }
    occupe = true;
    history.replaceState({ pv: t }, '', `#${t}`);
    if (reduit) {
      fiche = n;
      remplir(n);
      montrerMedia(n);
      toutMontrer();
      surSource[n.group]?.swap?.(n);
      gsap.fromTo(defile, { opacity: 0 }, { opacity: 1, duration: 0.3, clearProps: 'opacity', onComplete: () => { occupe = false; } });
      return;
    }
    passerA(n);
    if (mode === 'image') {
      origine = null;
      imgPrend(n);
    }
  };
  ['wheel', 'touchmove'].forEach((e) => racine.addEventListener(e, bloquer, { passive: false }));
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open]');
    if (t && !racine.contains(t)) {
      e.preventDefault();
      ouvrir(t.dataset.open, true, { el: t });
    }
  });
  champ('next').addEventListener('click', () => suivante(champ('next').dataset.next));
  boutonFermer.addEventListener('click', () => fermer());
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && fiche) {
      fermer();
    }
  });
  addEventListener('popstate', () => {
    const e = location.hash.slice(1);
    if (fiche && !FICHES.some((t) => t.id === e)) {
      fermer(false);
    } else if (!fiche && FICHES.some((t) => t.id === e)) {
      ouvrir(e, false);
    }
  });
  return {
    ouvrir,
    source(e, t, n = {}) {
      sources[e] = t;
      surSource[e] = n;
    },
    ouvrirDepuisAdresse() {
      const e = location.hash.slice(1);
      if (FICHES.some((t) => t.id === e)) {
        history.replaceState({ pv: e }, '', `#${e}`);
        ouvrir(e, false, { instant: true });
      }
    },
  };
}
