import { borne } from '../coeur/outils.js';
import { FOND, REGLAGES } from './reglages.js';

// Poussée d'Archimède sur la partie immergée, eau entraînée avec lui (c'est elle qui le freine quand il entre), frottements
// de l'eau et de l'air, rotation, et une peau élastique qui s'écrase aux chocs.
export function creerBallon() {
  const R = REGLAGES, EAU = 1 / R.densite;
  const b = { x: 0, y: FOND, vx: 0, vy: 0, w: [0, 0.12, 0], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], q: 0, qv: 0, axe: [0, 1], tenu: null, libre: false, niveau: 0, mur: 4, plafond: 4, choc: null };
  const part = (y) => { const d = borne(1 - (y - b.niveau), 0, 2); return d * d * (3 - d) / 4; };                    // part du volume sous l'eau
  const ecraser = (ax, ay, v) => { if (Math.abs(v) < 1.2) return; if (Math.abs(b.q) < 0.03) b.axe = [ax, ay]; b.qv -= Math.min(Math.abs(v), 15) * 0.27; };
  let f = part(b.y), masse = 1 + 0.5 * EAU * f;
  b.pas = (dt, t) => {
    b.niveau = 0.028 * Math.sin(t * 1.15) + 0.016 * Math.sin(t * 1.9 + 1);
    if (!b.libre) { b.vx = b.vy = 0; b.y = FOND; f = part(b.y); masse = 1 + 0.5 * EAU * f; return; }
    const v = Math.hypot(b.vx, b.vy), surface = 4 * f * (1 - f), frein = 0.05 + 0.03 * v + f * (1.2 + 1.0 * v) + surface * 2;
    let fx = -frein * b.vx, fy = -frein * b.vy - R.gravite + EAU * R.gravite * f;
    if (!b.tenu) fx -= b.x * 0.55 * Math.min(1, f * 5);                                                          // un léger courant le ramène au centre
    else {
      const c = 1.8 * Math.sqrt(R.main * masse); let hx = (b.tenu.x - b.x) * R.main - b.vx * c, hy = (b.tenu.y - b.y) * R.main - b.vy * c; const h = Math.hypot(hx, hy), max = 420;
      if (h > max) { hx *= max / h; hy *= max / h; }
      fx += hx; fy += hy;
      const [ox, oy] = b.tenu.prise, oz = -Math.sqrt(Math.max(0, 1 - ox * ox - oy * oy)), g = dt * 0.35;             // la main tire sur la peau : ça le fait tourner
      b.w[0] += (oy * 0 - oz * hy) * g; b.w[1] += (oz * hx) * g; b.w[2] += (ox * hy - oy * hx) * g;
    }
    b.vx += fx / masse * dt; b.vy += fy / masse * dt;
    const vm = Math.hypot(b.vx, b.vy); if (vm > 26) { b.vx *= 26 / vm; b.vy *= 26 / vm; }
    const y0 = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
    // l'eau qu'il met en mouvement en entrant lui prend son élan
    f = part(b.y); const m = 1 + 0.5 * EAU * f; if (m > masse && !b.tenu) { b.vx *= masse / m; b.vy *= masse / m; } masse = m;
    const bas0 = y0 - b.niveau - 1, bas1 = b.y - b.niveau - 1;
    if (bas0 >= 0 && bas1 < 0) { ecraser(0, 1, b.vy); b.choc?.('entre', -b.vy); }
    if (bas0 < 0 && bas1 >= 0) b.choc?.('sort', b.vy);
    if (y0 - b.niveau + 1 < 0.15 && b.y - b.niveau + 1 >= 0.15) b.choc?.('perce', b.vy);
    // les bords de l'écran
    if (Math.abs(b.x) > b.mur) { const s = Math.sign(b.x); b.x = s * b.mur; if (b.vx * s > 0) { ecraser(1, 0, b.vx); b.w[2] += s * b.vy * 0.5; b.vx *= -R.rebond; b.vy *= 0.96; } }
    if (b.y > b.plafond) { b.y = b.plafond; if (b.vy > 0) { ecraser(0, 1, b.vy); b.vy *= -0.5; } }
    if (b.y < -3.4) { b.y = -3.4; if (b.vy < 0) b.vy *= -0.3; }
    // la peau
    b.qv += (-900 * b.q - 13 * b.qv) * dt; b.q = borne(b.q + b.qv * dt, -0.17, 0.17);
    // la rotation
    const am = Math.exp(-dt * (0.25 + 1.5 * f + (b.tenu ? 5 : 0))); b.w[0] *= am; b.w[1] = 0.12 + (b.w[1] - 0.12) * am; b.w[2] = b.w[2] * am + (-b.vx * 0.8 - b.w[2]) * f * dt * 1.4;
    const wn = Math.hypot(...b.w); if (wn > 16) b.w = b.w.map((n) => n * 16 / wn);
    tourner(b.rot, b.w, dt);
  };
  b.reposer = () => { Object.assign(b, { x: 0, y: FOND, vx: 0, vy: 0, q: 0, qv: 0, libre: false, tenu: null }); f = part(b.y); masse = 1 + 0.5 * EAU * f; };
  return b;
}
// matrice (colonnes) tournée de w * dt, puis redressée
function tourner(m, w, dt) {
  for (let c = 0; c < 9; c += 3) { const x = m[c], y = m[c + 1], z = m[c + 2]; m[c] += (w[1] * z - w[2] * y) * dt; m[c + 1] += (w[2] * x - w[0] * z) * dt; m[c + 2] += (w[0] * y - w[1] * x) * dt; }
  const n = (a) => { const l = Math.hypot(m[a], m[a + 1], m[a + 2]) || 1; m[a] /= l; m[a + 1] /= l; m[a + 2] /= l; };
  n(0); const d = m[0] * m[3] + m[1] * m[4] + m[2] * m[5]; for (let i = 0; i < 3; i++) m[3 + i] -= d * m[i]; n(3);
  m[6] = m[1] * m[5] - m[2] * m[4]; m[7] = m[2] * m[3] - m[0] * m[5]; m[8] = m[0] * m[4] - m[1] * m[3];
}
