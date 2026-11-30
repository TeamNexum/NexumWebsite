// Ciel « Aurora » : le même rideau d'aurore boréale que le thème Aurora de l'application
// (Nexum/apps/desktop/src/designs/aurora/AuroraSky.tsx), réduit à ce dont le site a besoin :
// un rideau continu à la teinte de la page, découpé en quelques tronçons qui s'allument et s'éteignent lentement,
// des rayons fins qui dérivent le long du bord inférieur, une lueur douce et quelques étoiles.
type RGB = [number, number, number];
type Palette = [RGB, RGB, RGB];

interface Stretch {
  cx: number;
  lift: number;
  glow: number;
  strength: number;
}

interface Scene {
  stretches: Stretch[];
  strip: HTMLCanvasElement;
  seed: number;
  speed: number;
}

const rgba = ([r, g, b]: RGB, a: number) => `rgba(${r},${g},${b},${a})`;

/** La teinte éclaircie en lumière : un bord inférieur pâle, la couleur pleine, un sommet plus profond. */
function paletteFrom(base: RGB): Palette {
  const k = 255 / Math.max(1, ...base);
  const mid = base.map((c) => Math.round(c * k)) as RGB;
  const foot = mid.map((c) => Math.round(c + (255 - c) * 0.5)) as RGB;
  const crown = mid.map((c) => Math.round(c * 0.72)) as RGB;
  return [foot, mid, crown];
}

/** La couleur d'un rayon de haut en bas, étirée dans chaque rayon dessiné. */
function rayStrip([foot, mid, crown]: Palette) {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 160;
  const g = c.getContext('2d');
  if (!g) return c;
  const grad = g.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, rgba(crown, 0));
  grad.addColorStop(0.28, rgba(crown, 0.22));
  grad.addColorStop(0.55, rgba(mid, 0.45));
  grad.addColorStop(0.84, rgba(mid, 0.85));
  grad.addColorStop(0.95, rgba(foot, 1));
  grad.addColorStop(0.985, rgba(crown, 0.35));
  grad.addColorStop(1, rgba(crown, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, 1, 160);
  return c;
}

/** Valeurs du rideau en x, fondues entre les tronçons voisins. */
function sampler(stretches: Stretch[]) {
  const out = { lift: 0, glow: 0, strength: 0 };
  return (x: number) => {
    const n = stretches.length;
    let a = stretches[0]!;
    let b = a;
    let f = 0;
    if (x >= stretches[n - 1]!.cx) a = b = stretches[n - 1]!;
    else if (x > a.cx) {
      let i = 0;
      while (i < n - 1 && stretches[i + 1]!.cx < x) i++;
      a = stretches[i]!;
      b = stretches[i + 1]!;
      f = (x - a.cx) / (b.cx - a.cx || 1);
      f = f * f * (3 - 2 * f);
    }
    out.lift = a.lift + (b.lift - a.lift) * f;
    out.glow = a.glow + (b.glow - a.glow) * f;
    out.strength = a.strength + (b.strength - a.strength) * f;
    return out;
  };
}

/** Étoiles fixes ; une sur quatre scintille lentement. */
function drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, t: number) {
  let s = 3637;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const count = Math.round((w * h) / (4200 * dpr * dpr));
  for (let i = 0; i < count; i++) {
    const base = 0.1 + rnd() * 0.45;
    const x = Math.floor(rnd() * w);
    const y = Math.floor(rnd() * h * 0.95);
    const phase = rnd() * 6.28;
    const tw = i % 4 === 0 ? 0.55 + 0.45 * Math.sin(t * (0.6 + phase * 0.15) + phase) : 1;
    ctx.fillStyle = `rgba(220,232,244,${base * tw})`;
    ctx.fillRect(x, y, dpr, dpr);
  }
}

/** Le rideau en u (0 à 1 de la largeur) : son bord inférieur, la longueur de ses rayons, son éclat. */
function curtainAt(u: number, h: number, t: number, sc: Scene, v: { lift: number; glow: number; strength: number }) {
  const s = sc.seed * 50;
  const tt = t * sc.speed;
  const edge =
    h * (0.62 + 0.08 * Math.sin(u * 3.4 + s + tt * 0.08) + 0.035 * Math.sin(u * 9.1 - tt * 0.15 + s * 0.6) + 0.01 * Math.sin(u * 23 + tt * 0.4));
  const tall = 0.5 + 0.5 * Math.sin(u * 2.9 + s * 1.3 + tt * 0.1);
  const len = Math.min(edge * 0.96, h * (0.24 + 0.34 * tall * tall + 0.08 * Math.sin(u * 7.9 - tt * 0.23)) * v.lift);
  const fold = 0.55 + 0.45 * Math.sin(u * 8.5 + s * 0.8 + tt * 0.16 + Math.sin(u * 2.6 + tt * 0.07) * 1.6);
  return { edge, len, bright: v.strength * v.glow * fold };
}

function render(ctx: CanvasRenderingContext2D, glow: HTMLCanvasElement, w: number, h: number, dpr: number, sc: Scene, t: number) {
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, w, h);
  drawStars(ctx, w, h, dpr, t);
  const at = sampler(sc.stretches);
  const tt = t * sc.speed;

  // Lumière douce : le rideau dessiné en petit puis étiré sur le ciel, ce qui le floute tout seul.
  const g = glow.getContext('2d');
  if (g) {
    const gw = glow.width;
    const k = w / gw;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, gw, glow.height);
    g.globalCompositeOperation = 'lighter';
    for (let gx = 0; gx < gw; gx++) {
      const x = gx * k;
      const { edge, len, bright } = curtainAt(x / w, h, t, sc, at(x));
      g.globalAlpha = Math.min(1, bright * 0.55);
      g.drawImage(sc.strip, gx, (edge - len * 1.1) / k, 1, (len * 1.14) / k);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    ctx.filter = `blur(${5 * dpr}px)`;
    ctx.drawImage(glow, 0, 0, w, h);
    ctx.filter = 'none';
  }

  // Rayons : des traits fins d'éclat inégal qui glissent le long du rideau.
  ctx.globalCompositeOperation = 'lighter';
  const step = dpr;
  for (let x = 0; x < w; x += step) {
    const u = x / w;
    const { edge, len, bright } = curtainAt(u, h, t, sc, at(x));
    const r1 = 0.5 + 0.5 * Math.sin(u * 230 + tt * 1.3 + Math.sin(u * 41 - tt * 0.7) * 2.4);
    const r2 = 0.5 + 0.5 * Math.sin(u * 117 - tt * 0.9 + sc.seed * 30);
    const rays = Math.pow(r1 * 0.55 + r2 * 0.45, 4);
    const alpha = bright * (0.08 + rays) * 0.55;
    if (alpha < 0.012) continue;
    const l = len * (0.75 + 0.25 * r2);
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sc.strip, x, edge - l, step, l * 1.03);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** Lit la teinte de la page (--tint : « r, g, b »). */
function pageTint(): RGB {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--tint');
  const parts = raw.split(',').map((p) => Number(p.trim()));
  return parts.length === 3 && parts.every((n) => Number.isFinite(n)) ? (parts as RGB) : [150, 90, 255];
}

/**
 * Anime le ciel dans `canvas` tant que `active()` est vrai et que l'onglet est visible.
 * Avec « réduire les animations », une seule image fixe est dessinée.
 */
export function initAurora(canvas: HTMLCanvasElement, reduce: boolean, active: () => boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { refresh() {} };

  // Quatre tronçons : chacun s'allume et s'éteint à son rythme, comme les actions d'un profil dans l'application.
  const pulses = [0.13, 0.09, 0.11, 0.07];
  const scene: Scene = {
    stretches: pulses.map(() => ({ cx: 0, lift: 1, glow: 1, strength: 1 })),
    strip: rayStrip(paletteFrom(pageTint())),
    seed: 0.37,
    speed: 1,
  };
  const glow = document.createElement('canvas');
  let w = 0;
  let h = 0;
  let dpr = 1;

  const measure = () => {
    dpr = Math.min(1.5, devicePixelRatio || 1);
    w = canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    h = canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    glow.width = Math.max(1, Math.ceil(w / (4 * dpr)));
    glow.height = Math.max(1, Math.ceil(h / (4 * dpr)));
    scene.stretches.forEach((s, i) => (s.cx = (w / scene.stretches.length) * (i + 0.5)));
  };

  const draw = (t: number) => {
    scene.stretches.forEach((s, i) => {
      const p = pulses[i]!;
      s.strength = 0.55 + 0.45 * Math.sin(t * p * 2 + i * 1.7);
      s.lift = 0.85 + 0.2 * Math.sin(t * p + i);
    });
    render(ctx, glow, w, h, dpr, scene, t);
  };

  let frame = 0;
  let last = 0;
  const start = performance.now();
  const loop = (now: number) => {
    frame = 0;
    if (!active() || document.hidden) return;
    if (now - last > 33) {
      last = now;
      draw((now - start) / 1000 + 20);
    }
    frame = requestAnimationFrame(loop);
  };

  const refresh = () => {
    if (!active()) return;
    measure();
    scene.strip = rayStrip(paletteFrom(pageTint()));
    if (reduce) draw(20);
    else if (!frame) frame = requestAnimationFrame(loop);
  };

  addEventListener('resize', () => {
    if (!active()) return;
    measure();
    if (reduce) draw(20);
  });
  document.addEventListener('visibilitychange', refresh);
  return { refresh };
}
