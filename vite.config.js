import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// L'écran de chargement est servi tel quel (il se lance lui-même dans un worker) : on ajoute son empreinte à son adresse,
// pour que le navigateur recharge la nouvelle version après une mise à jour.
const chargement = {
  name: 'chargement',
  transformIndexHtml: (html) => html.replaceAll('./chargement.js', `./chargement.js?v=${createHash('sha256').update(readFileSync('public/chargement.js')).digest('hex').slice(0, 8)}`),
};

export default defineConfig({
  base: './',                                                       // fonctionne à la racine comme dans un sous-dossier
  plugins: [chargement],
  worker: { format: 'es' },
  build: { target: 'es2022', cssTarget: ['chrome111', 'safari16.4', 'firefox121'], assetsInlineLimit: 0, modulePreload: { polyfill: false }, chunkSizeWarningLimit: 700 },
});
