/**
 * Places park pins on the felt map (src/assets/maps/us-map-wide.webp).
 *
 * The art is drawn from real outlines, so a pin's position is its latitude and
 * longitude run through the same projection the artwork was drawn with: an
 * Albers projection per landmass, then scaled into that landmass's spot on the
 * map. The numbers below come from the script that drew the art
 * (docs/mocks/home/art-src/geo.py) and only change if the art is redrawn.
 *
 * Coordinates are in "map units": the main map is MAP_WIDTH x MAP_HEIGHT, and
 * the artwork carries on past it by MARGIN_X / MARGIN_Y on every side.
 */

export const MAP_WIDTH = 360;
export const MAP_HEIGHT = 740;
export const MARGIN_X = 180;
export const MARGIN_Y = 220;

interface Area {
  /** Albers cone constants; flat (lng/lat) when missing. */
  cone?: { n: number; c: number; r0: number; lng0: number };
  scale: number;
  x: number;
  y: number;
  stretch: number;
}

const AREAS: Record<'main' | 'alaska' | 'hawaii' | 'virgin' | 'samoa', Area> = {
  main: {
    cone: { n: 0.6028370046, c: 1.3512213254, r0: 1.303262427, lng0: -1.6755160819 },
    scale: 469.53173, x: 180.20281, y: 323.6977, stretch: 1.18,
  },
  alaska: {
    cone: { n: 0.8627299157, c: 1.7424038765, r0: 0.7517486604, lng0: -2.687807048 },
    scale: 275.918511, x: 97.57672, y: 541.30765, stretch: 1,
  },
  hawaii: {
    cone: { n: 0.2240950477, c: 1.0430068534, r0: 4.3314775586, lng0: -2.7401669256 },
    scale: 1075.634231, x: 233.11358, y: 628.39906, stretch: 1,
  },
  virgin: { scale: 48.153753, x: 3436.81361, y: 1396.40772, stretch: 1 },
  samoa: { scale: 32.363361, x: 5819.12817, y: 35.61549, stretch: 1 },
};

function areaFor(state: string) {
  if (state === 'Alaska') return AREAS.alaska;
  if (state === 'Hawaii') return AREAS.hawaii;
  // Not just "Virgin": that would sweep up Virginia and West Virginia.
  if (state.includes('Virgin Islands')) return AREAS.virgin;
  if (state.includes('Samoa')) return AREAS.samoa;
  return AREAS.main;
}

export function projectPark(lat: number, lng: number, state: string): { x: number; y: number } {
  const { cone, scale, x, y, stretch } = areaFor(state);
  let px = lng;
  let py = -lat * 1.06;
  if (cone) {
    const rad = Math.PI / 180;
    // The western Aleutians cross the date line.
    const lon = lng > 0 && lat > 40 ? lng - 360 : lng;
    const r = Math.sqrt(Math.max(0, cone.c - 2 * cone.n * Math.sin(lat * rad))) / cone.n;
    const t = cone.n * (lon * rad - cone.lng0);
    px = r * Math.sin(t);
    py = -(cone.r0 - r * Math.cos(t));
  }
  return { x: px * scale + x, y: py * stretch * scale + y };
}

/**
 * Where to draw pins of radius `r` so that none hides another, each as near its true spot as that allows
 * and none past `bounds`. Call again with a smaller `r` (zoomed in) and they settle closer to the truth.
 */
export function spreadPins(
  points: { x: number; y: number; r: number }[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number }
): { x: number; y: number }[] {
  const at = points.map((p) => ({ x: p.x, y: p.y }));
  for (let pass = 0; pass < 400; pass++) {
    // The pull home stops for the last stretch, so the final passes only clear what still touches.
    const pull = pass < 260 ? 0.03 : 0;
    at.forEach((p, i) => {
      p.x += (points[i].x - p.x) * pull;
      p.y += (points[i].y - p.y) * pull;
    });
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        const need = points[i].r + points[j].r;
        const dx = at[j].x - at[i].x || (j - i) * 0.01;
        const dy = at[j].y - at[i].y;
        const dist = Math.hypot(dx, dy);
        if (dist >= need) continue;
        const push = (need - dist) / 2 / dist;
        at[i].x -= dx * push;
        at[i].y -= dy * push;
        at[j].x += dx * push;
        at[j].y += dy * push;
      }
    }
    at.forEach((p, i) => {
      p.x = Math.min(bounds.maxX - points[i].r, Math.max(bounds.minX + points[i].r, p.x));
      p.y = Math.min(bounds.maxY - points[i].r, Math.max(bounds.minY + points[i].r, p.y));
    });
  }
  return at;
}

/**
 * Where a name can sit around its pin, best first: the side of the pin (x, y), then how far it
 * slides along that side, as a share of the tag's own width and height.
 */
export const NAME_SPOTS = [
  [0, 1, 0, 0], [0, -1, 0, 0], [1, 0, 0, 0], [-1, 0, 0, 0],
  [1, 1, 0, 0], [-1, 1, 0, 0], [1, -1, 0, 0], [-1, -1, 0, 0],
  [0, 1, 0.3, 0], [0, 1, -0.3, 0], [0, -1, 0.3, 0], [0, -1, -0.3, 0],
  [1, 0, 0, 0.35], [1, 0, 0, -0.35], [-1, 0, 0, 0.35], [-1, 0, 0, -0.35],
  [0, 1, 0.5, 0], [0, 1, -0.5, 0], [0, -1, 0.5, 0], [0, -1, -0.5, 0],
] as const;

export interface NameBox {
  width: number;
  height: number;
}

/** A marked park's status badge, at its pin's bottom right. Both are shares of the pin's radius. */
export const BADGE = { offset: 0.72, radius: 0.53 };

/** How far a name's middle sits from its pin's middle, for a pin of radius `half`. */
export function nameOffset(spot: number, half: number, box: NameBox, badged: boolean) {
  'worklet';
  const [dx, dy, sx, sy] = NAME_SPOTS[spot];
  // On a diagonal the tag can tuck in, because the pin is round. Where a badge is, it stands further out.
  const reach = half * (badged && dx >= 0 && dy >= 0 ? BADGE.offset + BADGE.radius : dx && dy ? 0.72 : 1) + 1;
  return { x: dx * (reach + box.width / 2) + sx * box.width, y: dy * (reach + box.height / 2) + sy * box.height };
}

/** A name's spot and which of its boxes (one line or two) goes there. */
export interface Placement {
  spot: number;
  shape: number;
}

/**
 * Picks a place for each name so that it covers no pin, badge or other name, and stays inside the map.
 * All in screen points. Earlier pins get first pick, `prefer` keeps a name where it already was, and
 * a name with no free place is left out of the result.
 */
export function placeNames(
  pins: { x: number; y: number; shapes: NameBox[]; badged: boolean }[],
  half: number,
  bounds: { width: number; height: number },
  prefer: Map<number, Placement> = new Map()
): Map<number, Placement> {
  const circles = pins.flatMap((p) => [
    { x: p.x, y: p.y, r: half + 0.75 },
    ...(p.badged ? [{ x: p.x + half * BADGE.offset, y: p.y + half * BADGE.offset, r: half * BADGE.radius + 0.5 }] : []),
  ]);
  const options = pins.map((pin, i) => {
    const first = prefer.get(i);
    const found: (Placement & { left: number; top: number; right: number; bottom: number })[] = [];
    // Only what is close enough to touch one of this pin's boxes is worth checking against.
    const reach = half * 2 + 2 * Math.max(0, ...pin.shapes.map((b) => b.width + b.height));
    const near = circles.filter((c) => Math.abs(c.x - pin.x) < reach && Math.abs(c.y - pin.y) < reach);
    pin.shapes.forEach((box, shape) => {
      NAME_SPOTS.forEach((_, spot) => {
        const offset = nameOffset(spot, half, box, pin.badged);
        const left = pin.x + offset.x - box.width / 2;
        const top = pin.y + offset.y - box.height / 2;
        const right = left + box.width;
        const bottom = top + box.height;
        if (left < 0 || top < 0 || right > bounds.width || bottom > bounds.height) return;
        if (near.some((c) => Math.hypot(c.x - Math.min(right, Math.max(left, c.x)), c.y - Math.min(bottom, Math.max(top, c.y))) < c.r)) return;
        found.push({ spot, shape, left, top, right, bottom });
      });
    });
    const kept = (o: Placement) => Number(o.spot === first?.spot && o.shape === first.shape);
    return first ? found.sort((a, b) => kept(b) - kept(a)) : found;
  });

  let order = pins.map((_, i) => i).filter((i) => options[i].length);
  let best = new Map<number, Placement>();
  // A name that found no room goes to the front of the queue and everyone tries again,
  // until that stops helping.
  for (let attempt = 0, stale = 0; attempt < 40 && stale < 8; attempt++, stale++) {
    const taken: (typeof options)[number] = [];
    const found = new Map<number, Placement>();
    const missed: number[] = [];
    for (const i of order) {
      const free = options[i].find((b) => !taken.some((t) => b.left < t.right && b.right > t.left && b.top < t.bottom && b.bottom > t.top));
      if (!free) missed.push(i);
      else {
        taken.push(free);
        found.set(i, { spot: free.spot, shape: free.shape });
      }
    }
    if (found.size > best.size) {
      best = found;
      stale = 0;
    }
    if (!missed.length) break;
    order = [...missed, ...order.filter((i) => !missed.includes(i))];
  }
  return best;
}
