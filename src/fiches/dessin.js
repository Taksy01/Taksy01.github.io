// Peint la fiche telle qu'elle est à l'écran dans un canvas : c'est elle qu'on aperçoit entre les pixels pendant la plongée.
import { $, $$ } from '../coeur/outils.js';

function dessinerBlocs(e, t) {
  // les blocs du bas de la fiche : cadres, étiquettes du schéma, flèches, tirets de la liste
  const n = (t, n, r, i, a) => {
    e.beginPath();
    e.roundRect(t.left + 0.5, t.top + 0.5, t.width - 1, t.height - 1, n);
    e.fillStyle = r;
    e.fill();
    if (i) {
      e.strokeStyle = i;
      e.lineWidth = 1;
      e.stroke();
    }
  };
  const r = (e) => e.getBoundingClientRect();
  const i = (e) => {
    const t = r(e);
    if (t.width > 0 && t.bottom > 0 && t.top < innerHeight) {
      return t;
    } else {
      return null;
    }
  };
  const a = (e, r) =>
    $$(e, t).forEach((e) => {
      const t = i(e);
      if (t) {
        r(t, e);
      }
    });
  a('.pv__points', (e) => n(e, 18, '#c9d2dd0a', '#c9d2dd1a'));
  a('.pv__points li', (t) => {
    e.fillStyle = '#e2382a';
    e.fillRect(t.left, t.top + parseFloat(getComputedStyle($('.pv__points li', document)).fontSize) * 0.72, 12, 2);
  });
  a('.pv__fig', (t) => {
    n(t, 18, '#0d0f13', '#c9d2dd1a');
    e.fillStyle = '#c9d2dd14';
    for (let n = t.top + 8; n < t.bottom - 2; n += 16) {
      if (n > -4 && n < innerHeight + 4) {
        for (let r = t.left + 8; r < t.right - 2; r += 16) {
          e.beginPath();
          e.arc(r, n, 1.3, 0, 7);
          e.fill();
        }
      }
    }
  });
  a('.pv__node', (t, r) => {
    const i = !r.nextElementSibling;
    const a = e.createLinearGradient(0, t.top, 0, t.bottom);
    a.addColorStop(0, i ? '#e2382a' : '#1c2430');
    a.addColorStop(1, i ? '#e2382a' : '#121419');
    n(t, 10, a, i ? null : '#c9d2dd1f');
  });
  a('.pv__arrow', (t) => {
    e.fillStyle = getComputedStyle($('.pv__meta dt', document) || document.body).color;
    for (let n = 0; n < t.width; n += 8) {
      e.fillRect(t.left + n, t.top, Math.min(4, t.width - n), t.height);
    }
    e.beginPath();
    e.moveTo(t.right - 1, t.top - 3);
    e.lineTo(t.right + 4, t.top + t.height / 2);
    e.lineTo(t.right - 1, t.bottom + 3);
    e.fill();
  });
  a('.pv__next', (t, n) => {
    e.fillStyle = getComputedStyle(n).borderTopColor;
    e.fillRect(t.left, t.top, t.width, 1);
  });
}
export function dessinerFiche(e, t, n, full) {
  e.fillStyle = getComputedStyle($('.pv__bg', t)).backgroundColor || '#0a0b0e';
  e.fillRect(0, 0, innerWidth, innerHeight);
  const r = $('.pv__media', t).getBoundingClientRect();
  if (r.top < innerHeight && n) {
    const t = n.videoWidth || n.naturalWidth || n.width;
    const i = n.videoHeight || n.naturalHeight || n.height;
    if (t && i) {
      const a = Math.max(r.width / t, r.height / i);
      e.save();
      e.beginPath();
      e.rect(r.left, r.top, r.width, r.height);
      e.clip();
      try {
        e.drawImage(n, r.left + (r.width - t * a) / 2, r.top + (r.height - i * a) / 2, t * a, i * a);
      } catch {}
      e.restore();
    }
  }
  if (full) {
    dessinerBlocs(e, t);
  }
  $$('.pv__langages img', t).forEach((im) => {
    const b = im.getBoundingClientRect();
    if (im.complete && im.naturalWidth && b.width) {
      const k = Math.min(b.width / im.naturalWidth, b.height / im.naturalHeight);
      e.drawImage(im, b.left + (b.width - im.naturalWidth * k) / 2, b.top + (b.height - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
    }
  });
  $$(
    `.pv__kicker, .pv__title, .pv__pitch, .pv__meta dt, .pv__meta dd, .pv__langages span, .pv__langages b${full ? ', .pv__intro, .pv__text p, .pv__points li, .pv__node, .pv__fig figcaption, .pv__extra, .pv__next .mono, .pv__next b' : ''}`,
    t,
  ).forEach((t) => {
    const n = getComputedStyle(t);
    if (n.visibility === 'hidden' || +n.opacity == 0) {
      return;
    }
    const r = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
    const i = document.createRange();
    for (let t = r.nextNode(); t; t = r.nextNode()) {
      const n = t.parentElement;
      const r = getComputedStyle(n);
      e.font = `${r.fontStyle} ${r.fontWeight} ${r.fontSize} ${r.fontFamily}`;
      if ('fontStretch' in e) {
        const t = parseFloat(r.fontStretch);
        e.fontStretch = t >= 120 ? 'extra-expanded' : t >= 112 ? 'expanded' : t >= 105 ? 'semi-expanded' : 'normal';
      }
      if ('letterSpacing' in e) {
        e.letterSpacing = r.letterSpacing === 'normal' ? '0px' : r.letterSpacing;
      }
      e.fillStyle = r.color;
      e.textBaseline = 'alphabetic';
      e.textAlign = 'left';
      const a = r.textTransform === 'uppercase';
      const o = t.textContent;
      const s = /\S+/g;
      let c;
      while ((c = s.exec(o))) {
        i.setStart(t, c.index);
        i.setEnd(t, c.index + c[0].length);
        const n = i.getBoundingClientRect();
        if (!n.width || n.bottom < 0 || n.top > innerHeight) {
          continue;
        }
        const o = e.measureText('Hg');
        const s = o.fontBoundingBoxAscent ?? parseFloat(r.fontSize) * 0.8;
        const l = o.fontBoundingBoxDescent ?? parseFloat(r.fontSize) * 0.2;
        {
          const t = a ? c[0].toUpperCase() : c[0];
          const r = e.measureText(t).width || 1;
          e.save();
          e.translate(n.left, n.top + (n.height - s - l) / 2 + s);
          e.scale(n.width / r, 1);
          e.fillText(t, 0, 0);
          e.restore();
        }
      }
    }
  });
  if ('letterSpacing' in e) {
    e.letterSpacing = '0px';
  }
}
