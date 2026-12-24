// La barre de gauche : des icônes, le nom de celle qu'on vise au survol, une case claire là où on est.
export function creerRail({ rail }) {
  const liste = rail.querySelector('.rail__liste'), liens = [...liste.querySelectorAll('.rail__i')], menu = rail.querySelector('.rail__menu');
  const ici = menu.querySelector('.rail__ici'), faire = (c) => { const e = document.createElement('span'); e.className = c; e.setAttribute('aria-hidden', 'true'); return e; };
  const cle = faire('rail__cle'), nom = faire('rail__nom'); liste.prepend(cle); rail.append(nom);

  let actif = null, vise = null, attente = 0;
  const poser = () => { if (actif) { cle.style.transform = `translateY(${actif.offsetTop}px)`; cle.style.height = `${actif.offsetHeight}px`; } };

  // le nom : il apparaît sur place, puis glisse tant qu'on reste sur la barre
  const montrer = (a) => {
    clearTimeout(attente);
    if (a === vise) return;
    const y = a.offsetTop + liste.offsetTop + a.offsetHeight / 2, neuf = !vise;
    vise = a; nom.textContent = a.textContent.trim();
    if (neuf) nom.style.transition = 'none';
    nom.style.setProperty('--y', `${y}px`);
    if (neuf) { nom.offsetWidth; nom.style.transition = ''; }
    nom.classList.add('on');
  };
  const cacher = (ms = 0) => { clearTimeout(attente); attente = setTimeout(() => { vise = null; nom.classList.remove('on'); }, ms); };
  for (const a of liens) {
    a.addEventListener('pointerenter', () => montrer(a));
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) montrer(a); });
    a.addEventListener('blur', () => cacher());
  }
  liste.addEventListener('pointerleave', (e) => cacher(e.pointerType === 'mouse' ? 60 : 1200));   // au doigt, le nom reste un instant

  const ouvrir = (o) => { rail.classList.toggle('is-ouvert', o); menu.setAttribute('aria-expanded', o); };
  menu.addEventListener('click', () => ouvrir(!rail.classList.contains('is-ouvert')));
  document.addEventListener('pointerdown', (e) => { if (!rail.contains(e.target)) ouvrir(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && rail.classList.contains('is-ouvert')) { ouvrir(false); menu.focus(); } });
  liens.forEach((a) => a.addEventListener('click', () => ouvrir(false)));
  new ResizeObserver(poser).observe(liste);

  return {
    aller(id) {
      const a = liens.find((l) => l.hash === '#' + id);
      if (!a || a === actif) return;
      actif?.removeAttribute('aria-current');
      actif = a; a.setAttribute('aria-current', 'true');
      ici.textContent = a.textContent.trim();
      poser(); cle.classList.add('on');
    },
    nom: (id) => liens.find((l) => l.hash === '#' + id)?.textContent.trim() || '',
  };
}
