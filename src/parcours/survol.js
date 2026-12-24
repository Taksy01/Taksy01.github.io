// Le survol des étapes du parcours.
// Chaque ligne a son propre ressort (--s, de 0 à 1) : quand on passe à une autre, la première garde son élan et revient
// en douceur, au lieu d'être coupée. L'apparition au scroll joue sur d'autres éléments : les deux ne se gênent jamais.
export function creerSurvol({ lignes, reduit = false }) {
  const w = 9;                                                      // raideur : plus grand = plus vif
  const L = lignes.map((el) => {
    const l = { el, but: 0, x: 0, v: 0 };
    el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') l.but = 1; });
    el.addEventListener('pointerleave', () => { l.but = 0; });
    return l;
  });
  return {
    mesurer() {}, lacher() {},
    maj(y, v, t, dt) {
      for (const l of L) {
        if (l.x === l.but && !l.v) continue;
        const d = l.x - l.but, k = (l.v + w * d) * dt, e = Math.exp(-w * dt);
        l.v = (l.v - w * k) * e; l.x = l.but + (d + k) * e;
        if (reduit || (Math.abs(l.x - l.but) < 0.001 && Math.abs(l.v) < 0.01)) { l.x = l.but; l.v = 0; }
        l.el.style.setProperty('--s', l.x.toFixed(4));
      }
    },
  };
}
