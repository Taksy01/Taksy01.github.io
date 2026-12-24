import { $ } from '../coeur/outils.js';

export const echapper = (e) => String(e).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// les passages entre crochets, encore à écrire, sont marqués
export const baliser = (e) => echapper(e).replace(/\[[^\]]*\]/g, (e) => `<span class="ph">${e}</span>`);
export const MODES = { projets: 'pixels', dossiers: 'folder', parcours: 'image' };

// un titre trop long pour l'écran : on réduit la taille juste ce qu'il faut
export function tenirTitre(e) {
  const t = e.querySelector('.line-mask > span');
  const n = e.clientWidth;
  if (!t || !n) {
    return;
  }
  const r = document.createRange();
  r.selectNodeContents(t);
  const i = Math.max(...[...r.getClientRects()].map((e) => e.right)) - e.getBoundingClientRect().left;
  if (i > n * 0.985) {
    e.style.fontSize = `${(parseFloat(getComputedStyle(e).fontSize) * n * 0.97) / i}px`;
  }
}

// une ligne = un masque, pour que les lettres montent ligne par ligne
export function couperLignes(e) {
  const t = $('.line-mask > span', e);
  const n = [];
  let r = null;
  [...t.childNodes].forEach((e) => {
    if (e.nodeType !== 1) {
      if (n.length) {
        n[n.length - 1].push(e);
      }
      return;
    }
    const t = e.offsetTop;
    if (r === null || Math.abs(t - r) > 2) {
      n.push([]);
      r = t;
    }
    n[n.length - 1].push(e);
  });
  if (!(n.length < 2)) {
    e.textContent = '';
    for (const t of n) {
      while (t.length && t[t.length - 1].nodeType !== 1) {
        t.pop();
      }
      const n = document.createElement('span');
      n.className = 'line-mask';
      const r = document.createElement('span');
      r.append(...t);
      n.append(r);
      e.append(n);
    }
  }
}
