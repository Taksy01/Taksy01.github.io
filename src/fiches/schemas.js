// Les schémas des trois gros projets. Tous viennent du code des jeux : les canons et les vagues de Shape Madness,
// les réglages de saut de Poly Rush.
const canon = (id, nom, effet) => `<div class="canons__un"><img src="./canons/${id}.webp" alt="" decoding="sync" /><p><b>${nom}</b><span>${effet}</span></p></div>`;

const FAMILLES = [
  [['sniper', 'Sniper', 'dégâts doublés'], [['laser', 'Laser', 'rayon continu'], ['railgun', 'Railgun', 'rayon instantané, dégâts × 5'], ['blaster', 'Blaster', 'balles explosives']]],
  [['machinegun', 'Machine Gun', 'cadence doublée'], [['gatling', 'Gatling', 'rafale continue'], ['barrage', 'Barrage', 'cinq canons'], ['splitter', 'Splitter', 'trois tirs en éventail']]],
  [['heavy', 'Heavy', 'gros tirs qui traversent'], [['reflector', 'Reflector', 'balles qui rebondissent'], ['meteor', 'Meteor', 'un météore, dégâts × 5'], ['orbit', 'Orbit', 'trois satellites par tir']]],
];
const canons = () => `<div class="canons">
  <div class="canons__tete mono"><span>Départ</span><span>Après la vague 10</span><span>Après la vague 20</span></div>
  <div class="canons__corps"><div class="canons__base">${canon('base', 'Canon', 'une balle à la fois')}</div>
  <div class="canons__familles">${FAMILLES.map(([f, suite]) => `<div class="canons__famille"><div class="canons__choix">${canon(...f)}</div><div class="canons__suite">${suite.map((s) => canon(...s)).join('')}</div></div>`).join('')}</div></div>
</div>`;

// une vague : triangles, carrés, pentagones, puis les mêmes en géant (relevé dans WaveManager.kt)
const VAGUES = '3 4 5 3,1 3,2 5,5 0,10 7,1 4,4 7,0,0,1 3,10 9,10 7 7,4 0,5,1 3,3,3 0,0,5 5,5,5 0,6,3 0,0,8,0,1 13,0,8 6,6,7 8,8,8 0,11,11 1,0,20 25,5 5,9,9 28,21,21 0,0,30 12,16,17,0,0,1 0,0,0,3 0,0,0,4 30,0,0,3 0,0,0,3,1 0,24,0,3,2 5,20,0,0,7 0,24,0,0,10 0,16,9,10,1 9,0,25,5,5 102,0,0,1 16,6,2,0,3,1 40,8,5,5,9 0,0,0,0,0,5 24,0,18,0,0,4 60,48,0,0,10 42 0,0,0,3,3,3 42,0,0,3,3,3 56,21,0,0,0,10 0,0,0,0,0,122'
  .split(' ').map((v) => { const l = v.split(',').map(Number); return Array.from({ length: 6 }, (_, i) => l[i] || 0); });
const NOMS = ['triangle', 'carré', 'pentagone', 'grand triangle', 'grand carré', 'grand pentagone'];
const pluriel = (n, nom) => `${n} ${n > 1 ? nom.split(' ').map((m) => `${m}s`).join(' ') : nom}`;
const total = (v) => v.reduce((a, b) => a + b, 0);
export const lireVague = (i) => {
  const v = VAGUES[i];
  return `<b>Vague ${i + 1}</b> ${v.map((n, k) => (n ? pluriel(n, NOMS[k]) : '')).filter(Boolean).join(', ')}`;
};
const vagues = () => `<div class="vagues">
  <p class="vagues__lue" data-vague-lue aria-live="polite">${lireVague(49)}</p>
  <div class="vagues__plan"><i style="--h: ${100 / 122}"><span class="mono">100</span></i><i style="--h: ${50 / 122}"><span class="mono">50</span></i>
  <ol class="vagues__barres">${VAGUES.map((v, i) => `<li><button type="button" data-vague="${i}" class="${[9, 19, 29].includes(i) ? 'est-boss' : ''}${i === 49 ? ' est-lue' : ''}" style="--h: ${(total(v) / 122).toFixed(4)}" aria-label="Vague ${i + 1}, ${total(v)} ennemis"></button></li>`).join('')}</ol></div>
  <div class="vagues__axe mono" aria-hidden="true">${[1, 10, 20, 30, 40, 50].map((n) => `<span style="--x: ${((n - 0.5) / 50) * 100}%">${n}</span>`).join('')}</div>
  <p class="vagues__cle">Ennemis par vague <span><i></i>première apparition d’un géant</span></p>
</div>`;

// Le saut, à l'échelle : 16 unités par seconde à la course, 50 au départ du saut, gravité 196,2. U pixels par unité.
// Seuls les personnages sont réduits (0,7), pour ne pas se cacher l'un l'autre.
// La scène est en 3D, vue de côté : a, vers l'avant ; h, la hauteur ; p, vers le fond. La profondeur part en biais, vers le haut à droite.
const U = 42;
const FUITE = [0.24, 0.12]; // peu de profondeur : ça reste une vue de côté
const plan = ([a, h, p]) => [(a + p * FUITE[0]) * U, -(h + p * FUITE[1]) * U];
const trace = (pts) => `M${pts.map((q) => plan(q).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
// les trois faces qu'on voit d'un pavé : le côté, le dessus, l'avant ; tourner : la pose de ce qui le porte
const FACES = [['cote', [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]], ['dessus', [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]]], ['avant', [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]]], ['dessous', [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]]], ['dos', [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]]]];
const pave = ([a0, h0, p0], [a1, h1, p1], tourner = (q) => q) => FACES.map(([nom, coins]) => {
  const pts = coins.map(([a, h, p]) => tourner([a ? a1 : a0, h ? h1 : h0, p ? p1 : p0]));
  const e = pts.map(plan);
  const aire = e.reduce((t, [x, y], k) => { const [x2, y2] = e[(k + 1) % 4]; return t + x * y2 - x2 * y; }, 0);
  return aire < -1 ? [nom, trace(pts)] : null;
}).filter(Boolean);
// Les coins arrondis : chaque pavé est rétréci de ROND, puis un trait épais, aux angles ronds, lui rend sa taille.
const ROND = 0.13;
const rond = ([a0, h0, p0], [a1, h1, p1], tourner) => pave([a0 + ROND, h0 + ROND, p0], [a1 - ROND, h1 - ROND, p1], tourner);
// Le personnage du jeu, avec ses vraies mesures. pose : l'angle de chaque cuisse, genou, bras et coude (près de nous, puis loin)
const corps = ({ cuisses, genoux, bras, coudes, baisse = 0 }) => {
  const pivot = (angle, h0) => ([a, h, p]) => [a * Math.cos(angle) - (h - h0) * Math.sin(angle), h0 + a * Math.sin(angle) + (h - h0) * Math.cos(angle), p];
  const membre = (haut, p, l, e, [h1, d1], [h2, d2], pli, r1, r2) => {
    const un = pivot(r1, haut);
    const deux = (q) => un(pivot(r2, haut - pli)(q));
    const b = (c, h) => [[-e / 2, haut - c - h / 2, p - l / 2], [e / 2, haut - c + h / 2, p + l / 2]];
    const sans = (faces, nom) => faces.filter(([n]) => n !== nom); // les deux bouts qui se touchent
    return [...sans(rond(...b(pli + d2, h2), deux), 'dessus'), ...sans(rond(...b(d1, h1), un), 'dessous')];
  };
  const y = -baisse;
  const jambe = (k) => membre(2 + y, k ? 0.37 : -0.37, 0.68, 0.7, [1.1, 0.53], [1.1, 0.45], 1, cuisses[k], genoux[k]);
  const unBras = (k) => membre(3.82 + y, k ? 0.97 : -0.97, 0.42, 0.48, [1.08, 0.44], [1.14, 0.47], 0.9, bras[k], coudes[k]);
  const torse = rond([-0.37, 2 + y, -0.73], [0.37, 4 + y, 0.73]);
  const tete = rond([-0.5, 4 + y, -0.5], [0.5, 5 + y, 0.5]);
  // une seule couleur, en deux tons : le côté, et ce qui part dans la profondeur ; le bras et la jambe du fond sont tout entiers dans le second
  const peindre = (faces, loin) => {
    const d = (cote) => faces.filter(([nom]) => (nom === 'cote') === cote).map(([, t]) => t).join('');
    return loin ? `<path class="p-ombre" d="${d(true)}${d(false)}"/>` : `<path class="p-trait" d="${d(true)}${d(false)}"/><path class="p-ombre" d="${d(true)}${d(false)}"/><path class="p-cote" d="${d(true)}"/>`;
  };
  return peindre(unBras(1), true) + peindre(jambe(1), true) + peindre(jambe(0)) + peindre([...torse, ...tete]) + peindre(unBras(0));
};
// la foulée de l'animation du jeu : k, d'une jambe (-1) à l'autre (1)
const foulee = (k) => ({ cuisses: [0.75 * k, -0.75 * k], genoux: [-0.1, -0.3], bras: [-0.7 * k, 0.7 * k], coudes: [0.2, 0.2], baisse: 0.45 * (1 - Math.cos(0.75 * k)) });

const saut = () => {
  const G = 196.2, C = 16, T = 0.115;
  const arc = (a, h, v0, fin) => Array.from({ length: 41 }, (_, k) => { const t = (fin * k) / 40; return plan([a + C * t, h + v0 * t - (G / 2) * t * t, 0]).map((v) => v.toFixed(1)).join(); }).join(' ');
  const chute = (G / 2) * T * T, tard = C * T, v2 = Math.sqrt(2500 + G * chute);
  const duree1 = 100 / G, duree2 = (v2 + Math.sqrt(v2 * v2 - 2 * G * chute)) / G, bord = C * duree1 - 0.7;
  const perso = (a, h, pose, cl = '') => `<g class="saut__perso ${cl}" transform="translate(${plan([a, h, 0]).map((v) => v.toFixed(1)).join(' ')}) scale(0.7)">${corps(pose)}</g>`;
  const sol = (a0, a1) => pave([a0, -3, -2], [a1, 0, 2]).map(([nom, d]) => `<path class="s-${nom}" d="${d}"/>`).join('');
  const nom = (a) => `<text class="est-sol" x="${(plan([a, 0, -2])[0] + 22).toFixed(1)}" y="${(plan([0, 0, -2])[1] + 42).toFixed(1)}">Plateforme</text>`;
  return `<div class="saut__cadre"><svg class="saut" style="--rond:${(2 * ROND * U).toFixed(1)}px" viewBox="-330 -330 1000 446" role="img" aria-label="Schéma du saut, vu de côté : une touche pressée 0,115 seconde après le bord de la plateforme déclenche encore le saut, qui monte un peu moins haut et atteint la plateforme suivante.">
    <rect class="saut__zone" x="0" y="-290" width="${(tard * U).toFixed(1)}" height="290"/>
    <g class="saut__sol">${sol(-7.2, 0)}${sol(bord, 15.2)}</g>
    <polyline class="saut__un" points="${arc(0, 0, 50, duree1)}"/><polyline class="saut__chute" points="${arc(0, 0, 0, T)}"/><polyline class="saut__deux" points="${arc(tard, -chute, v2, duree2)}"/>
    ${perso(-4.2, 0, foulee(0.8), 'est-pale')}${perso(0, 0, foulee(0.8))}${perso(tard, -chute, foulee(0.8), 'est-tard')}
    <text class="est-tard" x="6" y="-304">0,115 s</text>${nom(-7.2)}${nom(bord)}
  </svg></div>
  <ul class="saut__cle"><li><i></i>Saut normal</li><li class="est-tard"><i></i>Saut en retard</li></ul>`;
};

// La visée : le téléphone tourne à plat, le canon tourne avec lui
const visee = () => {
  const fleche = (sens) => `<path class="visee__fleche" transform="scale(${sens} 1)" d="M-52 -112A150 150 0 0 1 52 -112M38 -124L53 -112L36 -103"/>`;
  const tel = (x, sens) => `<g transform="translate(${x} 150)">${sens ? fleche(sens) : ''}<g transform="rotate(${sens * 13})"><rect class="visee__tel" x="-142" y="-78" width="284" height="156" rx="22"/><rect class="visee__ecran" x="-132" y="-68" width="264" height="136" rx="13"/>
    <g transform="translate(0 42) rotate(${sens * 22})"><circle class="visee__balle" cy="-58" r="4.5"/><circle class="visee__balle" cy="-76" r="4.5"/><circle class="visee__balle" cy="-94" r="4.5"/><image href="./canons/base.webp" x="-20" y="-53" width="40" height="70"/></g></g></g>`;
  return `<svg class="visee" viewBox="0 20 1000 240" role="img" aria-label="Schéma de la visée : quand le joueur fait tourner son téléphone à plat, le canon tourne avec lui.">${tel(170, -1)}${tel(500, 0)}${tel(830, 1)}</svg>`;
};

// La scène : une petite partie, avec les dessins du jeu (scene.js)
const scene = () => `<div class="scene" data-scene role="img" aria-label="Un canon tire sur un triangle, un carré et un pentagone qui avancent vers lui."><canvas></canvas><p class="scene__gain" aria-hidden="true"><img src="./jeu/diamond.webp" alt="" draggable="false" decoding="sync" /><b>0</b></p></div>`;

// La fabrication de la faux de Deepvale : les vraies recettes et les vraies icônes du jeu. [objet, nom, combien, [matière, combien]…]
const OBJETS = [
  ['extractP', 'Extrait violet', 50, ['vial', 1], ['berry', 20]],
  ['surgeP', 'Concentré violet', 30, ['vial', 1], ['extractP', 3], ['glue', 1]],
  ['edge', 'Lame d’obsidienne', 4, ['obsidian', 3], ['glue', 1]],
  ['elixir', 'Élixir solaire', 3, ['vial', 1], ['tonicSwift', 1], ['tonicKeen', 1], ['sunstone', 10]],
  ['purpleFlame', 'Flamme violette', 1, ['whiteCore', 1], ['berry', 2500]],
];
const objet = (id) => `<img src="./deepvale/${id}.png" alt="" decoding="sync" />`;
const craft = () => `<div class="craft"><ol class="craft__objets">${OBJETS.map(([id, nom, n, ...matieres]) => `<li><span class="craft__matieres">${matieres.map(([m, k]) => `<i>${objet(m)}<small>${k > 999 ? k.toLocaleString('fr-FR') : k}</small></i>`).join('')}</span><span class="craft__objet"><i>${objet(id)}</i><b>${nom}</b><em>× ${n}</em></span></li>`).join('')}</ol>
  <figure class="craft__faux"><canvas width="64" height="64" data-faux role="img" aria-label="La faux d’améthyste qui tourne sur elle-même"></canvas><figcaption>La faux d’améthyste</figcaption></figure></div>`;

export const SCHEMAS = { craft, canons, vagues, saut, visee, scene };
