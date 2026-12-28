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
const saut = () => {
  const U = 46, X0 = 300, Y0 = 372, G = 196.2, C = 16, T = 0.115;
  const arc = (x, y, v0, fin) => { const p = []; for (let t = 0; t <= fin + 1e-6; t += fin / 40) p.push(`${(X0 + (x + C * t) * U).toFixed(1)},${(Y0 - (y + v0 * t - (G / 2) * t * t) * U).toFixed(1)}`); return p.join(' '); };
  const chute = (G / 2) * T * T, tard = C * T, v2 = Math.sqrt(2500 + G * chute);
  const duree1 = 100 / G, duree2 = (v2 + Math.sqrt(v2 * v2 - 2 * G * chute)) / G;
  const x1 = X0 + C * duree1 * U, x2 = X0 + (tard + C * duree2) * U, sommet = Y0 - (2500 / (2 * G)) * U;
  const perso = (x, y, cl = '') => `<g class="saut__perso ${cl}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-17" y="-92" width="34" height="42" rx="5"/><rect x="-11" y="-118" width="22" height="23" rx="5"/><rect x="-15" y="-48" width="13" height="48" rx="4"/><rect x="2" y="-48" width="13" height="48" rx="4"/></g>`;
  return `<div class="saut__cadre"><svg class="saut" viewBox="0 0 1000 460" role="img" aria-label="Schéma du saut : un saut pris au bord monte de Hauteur du saut ; un saut pris 0,115 seconde après le bord part encore, et va un peu plus loin.">
    <path class="saut__sol" d="M0 ${Y0}H${X0}V460H0Z"/><path class="saut__sol" d="M${(x2 - 34).toFixed(1)} ${Y0}H1000V460H${(x2 - 34).toFixed(1)}Z"/>
    <rect class="saut__zone" x="${X0}" y="46" width="${(tard * U).toFixed(1)}" height="414"/>
    <polyline class="saut__un" points="${arc(0, 0, 50, duree1)}"/><polyline class="saut__chute" points="${arc(0, 0, 0, T)}"/><polyline class="saut__deux" points="${arc(tard, -chute, v2, duree2)}"/>
    ${perso(130, Y0, 'est-pale')}${perso(X0 - 4, Y0)}${perso(X0 + tard * U, Y0 + chute * U, 'est-tard')}
    <path class="saut__cote" d="M${(X0 + C * 0.2548 * U).toFixed(1)} ${sommet.toFixed(1)}V${Y0}"/>
    <text x="${(X0 + C * 0.2548 * U + 14).toFixed(1)}" y="322">Hauteur du saut</text>
    <text class="est-tard" x="${X0 + 6}" y="32">0,115 s</text>
    <text class="est-sol" x="24" y="${Y0 + 42}">Plateforme</text><text class="est-sol" x="${(x2 - 12).toFixed(1)}" y="${Y0 + 42}">Arrivée</text>
  </svg></div>
  <ul class="saut__cle"><li><i></i>Touche pressée au bord</li><li class="est-tard"><i></i>Touche pressée 0,115 s trop tard</li></ul>`;
};

const chaine = (titre, etapes, refus) => `<div class="chaine"><b>${titre}</b><ol>${etapes.map((e) => `<li>${e}</li>`).join('')}</ol><p>${refus}</p></div>`;
const controles = () => `<div class="chaines">${chaine('Temps d’un joueur', ['Course terminée', 'Enregistrement envoyé', 'Course rejouée', 'Classement'], 'Un temps qui ne correspond pas à la course rejouée est supprimé.')}${chaine('Niveau de la semaine', ['Génération', 'Test par un robot', 'Recherche de raccourcis', 'Mise en ligne le lundi'], 'Un niveau qui comporte un raccourci trop important est rejeté.')}</div>`;

export const SCHEMAS = { canons, vagues, saut, controles };
