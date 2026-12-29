// Les schémas des deux formations : le choix des spécialités et la NSI (lycée), les trois années et les six compétences (BUT).
// Les horaires et les compétences viennent des programmes officiels ; les projets sont rangés à la date de leur code.
const svg = (cl, boite, corps) => `<svg class="${cl}" viewBox="0 0 ${boite}" aria-hidden="true">${corps}</svg>`;

// ---- lycée : trois spécialités en Première, deux en Terminale
const MATIERES = {
  maths: ['Mathématiques', svg('spe__dessin', '160 96', '<path class="d-axe" d="M14 48h132M34 12v72"/><path class="d-vif d-trace" pathLength="1" d="M14 48C24 14 38 14 48 48s24 34 34 0 24-34 34 0 20 30 30 8"/>')],
  nsi: ['NSI', svg('spe__dessin', '160 96', '<rect class="d-fond" x="26" y="14" width="108" height="68" rx="8"/><path class="d-axe" d="M26 30h108"/><path class="d-vif" d="M42 46l10 8-10 8"/><path class="d-vif d-curseur" d="M60 62h16"/>')],
  physique: ['Physique-chimie', svg('spe__dessin', '160 96', '<path class="d-axe" d="M50 14h60"/><path class="d-axe d-pointille" d="M42 62a50 50 0 0 0 76 0"/><g class="d-pendule"><path class="d-trait" d="M80 14v52"/><circle class="d-plein" cx="80" cy="70" r="9"/></g>')],
};
const matiere = (id, heures) => `<div class="spe__carte">${MATIERES[id][1]}<p><b>${MATIERES[id][0]}</b><span>${heures}</span></p></div>`;
const specialites = () => `<div class="spe">
  <p class="spe__tete mono"><span>Première</span><span>Terminale</span></p>
  ${['maths', 'nsi'].map((id) => `<div class="spe__ligne">${matiere(id, '4 h par semaine')}<i class="spe__lien"></i>${matiere(id, '6 h par semaine')}</div>`).join('')}
  <div class="spe__ligne spe__ligne--fin">${matiere('physique', '4 h par semaine')}<i class="spe__lien"></i></div>
</div>`;

// ---- la NSI, en quatre dessins
const mot = (cl, t) => `<i class="${cl}">${t}</i>`;
const CODE = [`${mot('k', 'for')} ennemi ${mot('k', 'in')} ennemis:`, '  ennemi.avancer()', `  ${mot('k', 'if')} ennemi.touche(joueur):`, `    vies = vies - ${mot('n', '1')}`];
const POINTS = [[24, 74], [78, 28], [86, 104], [146, 62], [196, 22], [204, 106], [256, 60]];
const LIENS = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [3, 5], [4, 6], [5, 6]];
const CHEMIN = [0, 2, 3, 4, 6];
const chemin = svg('nsi__graphe', '280 132', `${LIENS.map(([a, b]) => `<path class="d-axe" d="M${POINTS[a]}L${POINTS[b]}"/>`).join('')}<path class="d-vif d-trace" pathLength="1" d="M${CHEMIN.map((k) => POINTS[k]).join('L')}"/>${POINTS.map(([x, y], k) => `<circle class="${CHEMIN.includes(k) ? 'd-plein' : 'd-noeud'}" cx="${x}" cy="${y}" r="${k === 0 || k === 6 ? 8 : 5.5}"/>`).join('')}`);
const LIGNES = [['Léa', '330'], ['Hugo', '280'], ['Inès', '210']];
const table = `<table class="nsi__table" aria-hidden="true"><thead><tr><th>Joueur</th><th>Score</th></tr></thead><tbody>${LIGNES.map(([a, b], k) => `<tr${k ? '' : ' class="est-lue"'}><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
const page = `<div class="nsi__page" aria-hidden="true"><p><i></i><i></i><i></i></p><div><b>Ma page</b><span></span><span></span><em>Bouton</em></div></div>`;
const NSI = [
  ['Programmer', 'Écrire des instructions que l’ordinateur exécute, en Python.', `<pre class="nsi__code" aria-hidden="true">${CODE.join('\n')}</pre>`],
  ['Résoudre un problème', 'Trouver une méthode étape par étape, par exemple pour chercher le chemin le plus court.', chemin],
  ['Organiser des données', 'Ranger des informations dans des tableaux, puis retrouver celles qu’on cherche.', table],
  ['Créer une page web', 'Construire une page, la mettre en forme et la rendre interactive.', page],
];
const nsi = () => `<ul class="nsi">${NSI.map(([titre, texte, dessin]) => `<li><div class="nsi__cadre">${dessin}</div><h4>${titre}</h4><p>${texte}</p></li>`).join('')}</ul>`;

// ---- BUT : les trois années, et l'alternance dessous
const ANNEES = [
  ['1ʳᵉ année', '2024 – 2025', [['sabot-de-venus', 'Le Sabot de Vénus'], ['nuit-info', 'Nuit de l’Info'], ['californyan', '24h du Code']]],
  ['2ᵉ année', '2025 – 2026', [['morpion', 'Morpion'], ['musicode', 'Musicode'], ['shape-madness', 'Shape Madness']]],
  ['3ᵉ année', '2026 – 2027', []],
];
const annees = () => `<div class="ans"><ol>${ANNEES.map(([nom, dates, projets]) => `<li class="ans__un${projets.length ? '' : ' est-en-cours'}"><h4>${nom}</h4><p class="mono">${dates}</p>${projets.length ? `<ul>${projets.map(([id, titre]) => `<li><img src="./captures/${id}-1-mini.webp" alt="" width="360" height="225" loading="lazy" /><span>${titre}</span></li>`).join('')}</ul>` : '<div class="ans__vide"><i></i><span>Année en cours</span></div>'}</li>`).join('')}</ol>
  <div class="ans__alternance"><p><b>Alternance chez Valeo</b><span>2025 – 2027</span></p></div></div>`;

// ---- les six compétences du BUT Informatique
const ico = (d) => svg('comp__dessin', '64 64', d);
const COMPETENCES = [
  ['Réaliser', 'Créer une application, de l’idée jusqu’au résultat.', ico('<rect class="d-trait" x="8" y="12" width="48" height="40" rx="5"/><path class="d-trait" d="M8 23h48"/><path class="d-vif" d="M25 31l-7 6 7 6M39 31l7 6-7 6"/>')],
  ['Optimiser', 'La rendre plus rapide et plus économe.', ico('<path class="d-trait" d="M10 46a22 22 0 1 1 44 0"/><path class="d-trait" d="M14 33l4 2M32 24v4M50 33l-4 2"/><path class="d-vif" d="M32 46l11-13"/><circle class="d-plein" cx="32" cy="46" r="3.500"/>')],
  ['Administrer', 'Installer des serveurs et des réseaux, et les faire fonctionner.', ico('<rect class="d-trait" x="10" y="10" width="44" height="13" rx="3"/><rect class="d-trait" x="10" y="26" width="44" height="13" rx="3"/><rect class="d-trait" x="10" y="42" width="44" height="13" rx="3"/><path class="d-vif" d="M17 16.500h5M17 32.500h5M17 48.500h5"/><path class="d-trait" d="M32 16.500h15M32 32.500h15M32 48.500h15"/>')],
  ['Gérer', 'Concevoir des bases de données et les interroger.', ico('<ellipse class="d-trait" cx="32" cy="15" rx="19" ry="6.500"/><path class="d-trait" d="M13 15v34c0 3.600 8.500 6.500 19 6.500S51 52.600 51 49V15"/><path class="d-vif" d="M13 32c0 3.600 8.500 6.500 19 6.500S51 35.600 51 32"/>')],
  ['Conduire', 'Comprendre un besoin, puis organiser le projet qui y répond.', ico('<path class="d-trait" d="M10 10v44h46"/><path class="d-trait" d="M18 19h16M36 45h14"/><path class="d-vif" d="M25 32h20"/>')],
  ['Collaborer', 'Travailler en équipe et partager le même code.', ico('<circle class="d-vif" cx="32" cy="20" r="7"/><path class="d-vif" d="M19 47c0-8 5.500-13 13-13s13 5 13 13"/><path class="d-trait" d="M17 29a5.500 5.500 0 1 1 1-10.500M47 29a5.500 5.500 0 1 0-1-10.500M7 48c0-6 3-10 7.500-11.500M57 48c0-6-3-10-7.500-11.500"/>')],
];
const competences = () => `<ul class="comp">${COMPETENCES.map(([titre, texte, dessin]) => `<li>${dessin}<div><h4>${titre}</h4><p>${texte}</p></div></li>`).join('')}</ul>`;

export const FORMATIONS = { specialites, nsi, annees, competences };
