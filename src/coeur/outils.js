// Les petites fonctions que tout le monde partage.
export const $ = (sel, dans = document) => dans.querySelector(sel);
export const $$ = (sel, dans = document) => [...dans.querySelectorAll(sel)];

export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
export const melanger = (a, b, t) => a + (b - a) * t;
export const deuxChiffres = (n) => String(n).padStart(2, '0');

// pose un style seulement s'il change : le navigateur n'a rien à recalculer quand rien ne bouge
export const pose = (el, prop, val) => {
  if (prop[0] === '-') { if (el.style.getPropertyValue(prop) !== val) el.style.setProperty(prop, val); }
  else if (el.style[prop] !== val) el.style[prop] = val;
};

// même idée pour un élément qu'on est seul à piloter, image après image : on se souvient de ce qu'on a écrit
export const poseur = (el) => {
  const vu = {};
  return (prop, val) => { if (vu[prop] === val) return; vu[prop] = val; if (prop[0] === '-') el.style.setProperty(prop, val); else el.style[prop] = val; };
};

// distance entre le haut du document et un élément, sans ses transformations
export const hautDansPage = (el) => { let y = 0; for (let e = el; e && e !== document.body; e = e.offsetParent) y += e.offsetTop; return y; };

export const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const auPlus = (promesse, ms) => Promise.race([Promise.resolve(promesse).catch(() => {}), attendre(ms)]);
// l'image suivante, ou 100 ms si l'onglet est caché
export const imageSuivante = () => new Promise((ok) => {
  let fait = false; const finir = () => { if (!fait) { fait = true; setTimeout(ok, 0); } };
  requestAnimationFrame(finir); setTimeout(finir, 100);
});
