// Le halo lumineux derrière les grands titres sombres : trois flous de couleurs différentes, comme une lumière dans la brume.
const ETIREMENTS = [
  [87.5, 'semi-condensed'],
  [100, 'normal'],
  [112.5, 'semi-expanded'],
  [125, 'expanded'],
  [150, 'extra-expanded'],
  [200, 'ultra-expanded'],
];
const etirementDe = (e) => {
  const t = parseFloat(e) || 100;
  return ETIREMENTS.reduce((e, n) => (Math.abs(n[0] - t) < Math.abs(e[0] - t) ? n : e))[1];
};
const HALO_PLEIN = 1.2;
function teinter(e, t) {
  const n = document.createElement('canvas');
  n.width = e.width;
  n.height = e.height;
  const r = n.getContext('2d');
  r.drawImage(e, 0, 0);
  r.globalCompositeOperation = 'multiply';
  r.fillStyle = `rgb(${t})`;
  r.fillRect(0, 0, n.width, n.height);
  r.globalCompositeOperation = 'destination-in';
  r.drawImage(e, 0, 0);
  return n;
}
// la valeur v (0..1.2) règle la force ; le halo n'est peint qu'une fois, à la première lueur
export function creerHalo(titre, { colorOf } = {}) {
  titre.classList.add('bloom');
  const lueur = document.createElement('canvas');
  lueur.className = 'bloom__glow';
  lueur.setAttribute('aria-hidden', 'true');
  let valeur = 0;
  let pret = false;
  const peindre = () => {
    document.body.classList.add('bloom-measure');
    const r = titre.getBoundingClientRect();
    const a = [];
    const o = document.createTreeWalker(titre, NodeFilter.SHOW_TEXT);
    const s = document.createRange();
    for (let e = o.nextNode(); e; e = o.nextNode()) {
      const n = e.parentElement;
      if (!n || n.closest('.bloom__glow')) {
        continue;
      }
      const i = getComputedStyle(n);
      const o = colorOf ? colorOf(n) : !!n.closest('.red, .is-hot');
      const c = i.textTransform;
      for (let t = 0; t < e.length; t++) {
        let n = e.data[t];
        if (!n.trim()) {
          continue;
        }
        if (c === 'uppercase') {
          n = n.toUpperCase();
        }
        s.setStart(e, t);
        s.setEnd(e, t + 1);
        const l = s.getBoundingClientRect();
        if (l.width) {
          a.push({ ch: n, x: l.left - r.left, y: l.top - r.top, cs: i, red: o });
        }
      }
    }
    document.body.classList.remove('bloom-measure');
    if (!a.length) {
      return;
    }
    const c = parseFloat(a[0].cs.fontSize) || 80;
    const l = Math.ceil(c * 1.5);
    const u = Math.min(1, 520 / c);
    const d = Math.ceil((r.width + l * 2) * u);
    const f = Math.ceil((r.height + l * 2) * u);
    const p = document.createElement('canvas');
    p.width = d;
    p.height = f;
    const m = p.getContext('2d');
    m.scale(u, u);
    m.textBaseline = 'alphabetic';
    for (const e of a) {
      m.font = `${e.cs.fontWeight} ${e.cs.fontSize} ${e.cs.fontFamily}`;
      m.fontStretch = etirementDe(e.cs.fontStretch);
      const t = m.measureText(e.ch);
      m.fillStyle = e.red ? 'rgb(255,64,40)' : 'rgb(255,246,238)';
      m.fillText(e.ch, l + e.x, l + e.y + (t.fontBoundingBoxAscent || c * 0.9));
    }
    lueur.width = d;
    lueur.height = f;
    const h = lueur.getContext('2d');
    h.clearRect(0, 0, d, f);
    h.globalCompositeOperation = 'lighter';
    const g = [
      [teinter(p, '255,214,190'), 0.3, 0.55],
      [teinter(p, '255,96,60'), 0.7, 0.6],
      [teinter(p, '150,170,255'), 1.2, 0.25],
    ];
    for (const [e, t, n] of g) {
      h.filter = `blur(${(c * t * u).toFixed(1)}px)`;
      h.globalAlpha = n;
      h.drawImage(e, 0, 0);
    }
    h.filter = 'none';
    h.globalAlpha = 1;
    h.globalCompositeOperation = 'source-over';
    Object.assign(lueur.style, { left: `${-l}px`, top: `${-l}px`, width: `${r.width + l * 2}px`, height: `${r.height + l * 2}px` });
    if (!lueur.isConnected) {
      titre.appendChild(lueur);
    }
    pret = true;
  };
  let minuterie;
  new ResizeObserver(() => {
    if (pret) {
      clearTimeout(minuterie);
      minuterie = setTimeout(peindre, 200);
    }
  }).observe(titre);
  return {
    get v() {
      return valeur;
    },
    set v(e) {
      valeur = e;
      if (e > 0.01 && !pret) {
        peindre();
      }
      lueur.style.opacity = Math.min(1, e / HALO_PLEIN).toFixed(3);
    },
  };
}
