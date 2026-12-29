// Découper un texte en mots ou en lettres, et l'effet de texte brouillé qui se remet en place.
const SIGNES = '!<>-_\\/[]{}—=+*^?#01ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function brouiller(e, { duration = 0.7, delay = 0 } = {}) {
  const r = [...e.childNodes].find((e) => e.nodeType === 3 && e.textContent.trim());
  if (!r) {
    return;
  }
  const i = (e.__final ||= r.textContent);
  const a = i.length;
  const o = performance.now() + delay * 1000;
  cancelAnimationFrame(e.__raf);
  const s = (n) => {
    const c = Math.max(0, (n - o) / (duration * 1000));
    let l = '';
    for (let e = 0; e < a; e++) {
      const t = i[e];
      const n = c * (a + 6) - e;
      l += t === ' ' || n > 6 ? t : n > 0 || c > 0 ? SIGNES[(Math.random() * 46) | 0] : t === ' ' ? ' ' : '\xA0';
    }
    r.textContent = l;
    if (c < 1) {
      e.__raf = requestAnimationFrame(s);
    } else {
      r.textContent = i;
    }
  };
  e.__raf = requestAnimationFrame(s);
}
export function couperMots(e) {
  const t = (e) => {
    [...e.childNodes].forEach((e) => {
      if (e.nodeType === 3) {
        const t = document.createDocumentFragment();
        e.textContent.split(/([^\S\u00a0]+)/).forEach((e) => {
          if (e) {
            if (/^[^\S\u00a0]+$/.test(e)) {
              t.appendChild(document.createTextNode(e));
            } else {
              const n = document.createElement('span');
              n.className = 'wd';
              n.textContent = e;
              t.appendChild(n);
            }
          }
        });
        e.replaceWith(t);
      } else if (e.nodeType === 1) {
        t(e);
      }
    });
  };
  t(e);
  return [...e.querySelectorAll('.wd')];
}
export function couperLettres(e) {
  const t = (e) => {
    [...e.childNodes].forEach((e) => {
      if (e.nodeType === 3) {
        const t = document.createDocumentFragment();
        e.textContent.split(/([^\S\u00a0]+)/).forEach((e) => {
          if (!e) {
            return;
          }
          if (/^[^\S\u00a0]+$/.test(e)) {
            return t.appendChild(document.createTextNode(e));
          }
          const n = document.createElement('span');
          n.className = 'chw';
          for (const t of e) {
            const e = document.createElement('span');
            e.className = 'ch';
            e.textContent = t;
            n.appendChild(e);
          }
          t.appendChild(n);
        });
        e.replaceWith(t);
      } else if (e.nodeType === 1) {
        t(e);
      }
    });
  };
  t(e);
  return [...e.querySelectorAll('.ch')];
}
