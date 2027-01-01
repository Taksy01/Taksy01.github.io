# Portfolio

```
npm install
npm run dev      # travailler, avec rechargement automatique
npm run build    # fabrique le site dans dist/
```

Le contenu de `dist/` est ce qui va en ligne. On ne le modifie jamais à la main : on change `src/`, puis on relance `npm run build`.

Branches du dépôt : `source` contient ce projet, `main` contient le site en ligne (le contenu de `dist/`, plus le dossier `ancien/` à conserver).

## Où est quoi

| Dossier | Ce qu'il contient |
| --- | --- |
| `index.html` | tous les textes de la page |
| `src/main.js` | le démarrage, étape par étape |
| `src/coeur/` | ce que tout le monde partage : défilement, WebGL, boucle, **qualité** |
| `src/hero/`, `presentation/`, `parcours/`, `projets/`, `dossiers/`, `competences/`, `passions/`, `contact/` | une section = un dossier |
| `src/fiches/` | les fiches ; les textes sont dans `contenu.js` |
| `src/passages/` | les transitions entre sections (trame de points, onglets) |
| `src/navigation/` | la barre de gauche et l'écran noir entre deux sections |
| `src/effets/` | titres, curseur, halos, textures, moteur des peintures |
| `src/styles/` | une feuille par partie, dans l'ordre de `index.css` |
| `public/` | copié tel quel : images, vidéos, icônes, captures des projets (`captures/`), écran de chargement |

## La qualité (`src/coeur/qualite.js`)

Sur une machine à l'aise, tout est dessiné en pleine définition. Si une scène ralentit, elle seule est calculée avec moins de
pixels, jusqu'à redevenir fluide. Le niveau trouvé est retenu une semaine, donc la visite suivante démarre au bon niveau.

- `?qualite=0` à la fin de l'adresse force la qualité maximale, `?qualite=5` la plus légère.
- `__site.qualite()` dans la console donne le niveau de chaque scène.
- Une nouvelle scène lourde : `const q = reglerQualite('nom', { change })`, multiplier sa définition par `q.echelle`, et appeler
  `q.active()` à chaque image dessinée.

Les vidéos `*-leger.mp4` sont servies aux machines modestes. Si un montage change, refaire la version légère :
`ffmpeg -i reel-paysage.mp4 -an -vf "fps=30,scale=960:-2" -crf 22 -movflags +faststart reel-paysage-leger.mp4`

## La page Musique

- `src/musique/` : la page, la partition jouable (`partition.js`) et le son (`sons.js`). Sons dans `public/musique/`.
- Trompette : University of Iowa Musical Instrument Samples, utilisables sans restriction, une prise par demi-ton (copie montée par Virtual Playing Orchestra). Aucun effet.
- Prises d'instruments en CC0 : contrebasse et piano droit (Simon Dalzell, Ivy Audio) de VSCO 2 Community Edition (Versilian Studios), batterie de Virtuosity Drums. Mixées par `outils/musique/groupe.py`, les sept accords de la partie « Les degrés » par `outils/musique/degres.py`, découpées par `outils/musique/trompette.py`.
- Polices de la partition : extraits de Petaluma et Petaluma Script (Steinberg), licence SIL OFL (`src/polices/partition-LICENCE.txt`).

## CV et aperçu du lien

- `public/cv-alexandre-tricot.pdf` est le CV d’Alexandre, fait par lui sur Canva. Pour le changer, remplacer le fichier en gardant le nom.
- `public/apercu.jpg` (1200 × 630) est l’image affichée quand on partage l’adresse, déclarée dans `index.html` (`og:image`).
