// Les schémas des trois gros projets. Tous viennent du code des jeux : les canons et les vagues de Shape Madness,
// les réglages de saut et les deux chaînes de contrôle de Poly Rush.
const canon = (id, nom, effet) => `<div class="canons__un"><img src="./canons/${id}.webp" alt="" loading="lazy" decoding="async" /><p><b>${nom}</b><span>${effet}</span></p></div>`;

const FAMILLES = [
  [['sniper', 'Sniper', 'dégâts doublés'], [['laser', 'Laser', 'rayon continu'], ['railgun', 'Railgun', 'rayon instantané, dégâts × 5'], ['blaster', 'Blaster', 'balles explosives']]],
  [['machinegun', 'Machine Gun', 'cadence doublée'], [['gatling', 'Gatling', 'rafale continue'], ['barrage', 'Barrage', 'cinq bouches à la suite'], ['splitter', 'Splitter', 'trois tirs en éventail']]],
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
// Seuls les personnages sont réduits (0,68), pour ne pas se cacher l'un l'autre.
const U = 42;
const rect = (a, h, l, e, tourner = (q) => q) => `M${[[a, h], [a + l, h], [a + l, h + e], [a, h + e]].map(tourner).map(([x, y]) => `${(x * U).toFixed(1)} ${(-y * U).toFixed(1)}`).join('L')}Z`;
// La silhouette du personnage du jeu, de profil, avec ses vraies mesures et sa foulée : k, d'une jambe (-1) à l'autre (1)
const silhouette = (k) => {
  const bas = -0.45 * (1 - Math.cos(0.75 * k));
  const pivot = (angle, h0) => ([a, h]) => [a * Math.cos(angle) - (h - h0) * Math.sin(angle), h0 + a * Math.sin(angle) + (h - h0) * Math.cos(angle)];
  // deux morceaux articulés : le second (genou, coude) tourne au bout du premier
  const membre = (haut, e, l1, l2, r1, r2) => {
    const un = pivot(r1, haut), deux = pivot(r2, haut - l1);
    return rect(-e / 2, haut - l1 - 0.1, e, l1 + 0.1, un) + rect(-e / 2, haut - l1 - l2, e, l2 + 0.1, (q) => un(deux(q)));
  };
  const d = [
    membre(2 + bas, 0.46, 1, 0.9, 0.75 * k, -0.1), membre(2 + bas, 0.46, 1, 0.9, -0.75 * k, -0.35),
    membre(3.75 + bas, 0.25, 0.9, 0.95, -0.8 * k, 0.25), membre(3.75 + bas, 0.25, 0.9, 0.95, 0.8 * k, 0.25),
    rect(-0.29, 1.9 + bas, 0.58, 1.95), rect(-0.42, 4.22 + bas, 0.84, 0.82),
  ];
  return `<path d="${d.join('')}"/>`;
};

const saut = () => {
  const G = 196.2, C = 16, T = 0.115;
  const arc = (a, h, v0, fin) => Array.from({ length: 41 }, (_, k) => { const t = (fin * k) / 40; return `${((a + C * t) * U).toFixed(1)},${(-(h + v0 * t - (G / 2) * t * t) * U).toFixed(1)}`; }).join(' ');
  const chute = (G / 2) * T * T, tard = C * T, v2 = Math.sqrt(2500 + G * chute);
  const duree1 = 100 / G, duree2 = (v2 + Math.sqrt(v2 * v2 - 2 * G * chute)) / G, bord = C * duree1 - 0.7;
  const perso = (a, h, k, cl = '') => `<g class="saut__perso ${cl}" transform="translate(${(a * U).toFixed(1)} ${(-h * U).toFixed(1)}) scale(0.68)">${silhouette(k)}</g>`;
  return `<div class="saut__cadre"><svg class="saut" viewBox="-330 -330 1000 430" role="img" aria-label="Schéma du saut, vu de côté : une touche pressée 0,115 seconde après le bord de la plateforme déclenche encore le saut, qui monte un peu moins haut et atteint la plateforme suivante.">
    <path class="saut__sol" d="M-330 0H0V100H-330Z"/><path class="saut__sol" d="M${(bord * U).toFixed(1)} 0H670V100H${(bord * U).toFixed(1)}Z"/>
    <rect class="saut__zone" x="0" y="-290" width="${(tard * U).toFixed(1)}" height="390"/>
    <polyline class="saut__un" points="${arc(0, 0, 50, duree1)}"/><polyline class="saut__chute" points="${arc(0, 0, 0, T)}"/><polyline class="saut__deux" points="${arc(tard, -chute, v2, duree2)}"/>
    ${perso(-4.2, 0, -0.8, 'est-pale')}${perso(0, 0, 0.8)}${perso(tard, -chute, -0.8, 'est-tard')}
    <text class="est-tard" x="6" y="-304">0,115 s</text>
    <text class="est-sol" x="-306" y="42">Plateforme</text><text class="est-sol" x="${(bord * U + 22).toFixed(1)}" y="42">Plateforme</text>
  </svg></div>
  <ul class="saut__cle"><li><i></i>Touche pressée au bord</li><li class="est-tard"><i></i>Touche pressée 0,115 s trop tard</li></ul>`;
};

const chaine = (titre, etapes, refus) => `<div class="chaine"><b>${titre}</b><ol>${etapes.map((e) => `<li>${e}</li>`).join('')}</ol><p>${refus}</p></div>`;
const controles = () => `<div class="chaines">${chaine('Temps d’un joueur', ['Course terminée', 'Enregistrement envoyé', 'Course rejouée', 'Classement'], 'Un temps qui ne correspond pas à la course rejouée est supprimé.')}${chaine('Niveau de la semaine', ['Génération', 'Test par un robot', 'Recherche de raccourcis', 'Mise en ligne le lundi'], 'Un niveau qui comporte un raccourci trop important est rejeté.')}</div>`;

export const SCHEMAS = { canons, vagues, saut, controles };
