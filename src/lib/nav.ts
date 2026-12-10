/**
 * Falošná navigácia po areáli UVLF. Súradnice sú v pixeloch mapy mapa.svg (354 × 330).
 * Trasy začínajú pri „Ty si tu“ (Komenského ulica) a idú po cestičkách areálu.
 */

export type Pt = [number, number];
export type DestKey = "male" | "kone" | "prezuvavce" | "osipane";

export const START: Pt = [58, 44];
/** Metre na 1 px mapy (kvôli textom v navigácii). */
export const M_PER_PX = 2.5;
/** Rýchlosť chôdze v m/s (pre zostávajúci čas). */
export const WALK = 1.3;
/** Koľko metrov „prejde“ simulácia za sekundu (zrýchlené, aby test netrval 3 minúty). */
export const SIM_SPEED = 12;

export const DESTS: Record<DestKey, { pin: Pt; route: Pt[]; pavilion: number }> = {
  male: { pin: [168, 80], pavilion: 12, route: [START, [70, 44], [70, 104], [88, 104]] },
  kone: { pin: [273, 69], pavilion: 5, route: [START, [205, 35], [205, 70], [222, 70]] },
  prezuvavce: { pin: [139, 185], pavilion: 7, route: [START, [70, 44], [70, 185], [88, 185]] },
  osipane: { pin: [130, 243], pavilion: 3, route: [START, [70, 44], [70, 243], [88, 243]] },
};

export const isDest = (k: unknown): k is DestKey => typeof k === "string" && k in DESTS;

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function segLens(route: Pt[]) {
  return route.slice(1).map((p, i) => dist(route[i], p));
}

export function routeLenPx(route: Pt[]) {
  return segLens(route).reduce((a, b) => a + b, 0);
}

export function routeMeters(route: Pt[]) {
  return Math.round((routeLenPx(route) * M_PER_PX) / 5) * 5;
}

export function walkMin(meters: number) {
  return Math.max(1, Math.round(meters / WALK / 60));
}

/** Bod na trase vo vzdialenosti d (px) + index úseku a smer (stupne, 0 = sever). */
export function pointAt(route: Pt[], d: number) {
  const lens = segLens(route);
  let rest = Math.max(0, d);
  for (let i = 0; i < lens.length; i++) {
    if (rest <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? Math.min(1, rest / lens[i]) : 1;
      const [a, b] = [route[i], route[i + 1]];
      const heading = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI;
      return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] as Pt, seg: i, toVertex: lens[i] - rest, heading };
    }
    rest -= lens[i];
  }
  return { p: route[route.length - 1], seg: lens.length - 1, toVertex: 0, heading: 0 };
}

export type Turn = "right" | "left" | "straight" | "dest";

/** Manéver na konci úseku i. */
export function turnAt(route: Pt[], i: number): Turn {
  if (i >= route.length - 2) return "dest";
  const [a, b, c] = [route[i], route[i + 1], route[i + 2]];
  const v1 = [b[0] - a[0], b[1] - a[1]];
  const v2 = [c[0] - b[0], c[1] - b[1]];
  const cross = v1[0] * v2[1] - v1[1] * v2[0];
  const ang = Math.abs(Math.atan2(cross, v1[0] * v2[0] + v1[1] * v2[1])) * (180 / Math.PI);
  if (ang < 25) return "straight";
  return cross > 0 ? "right" : "left";
}

export function compass(route: Pt[]): "n" | "s" | "e" | "w" {
  const [a, b] = [route[0], route[1]];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "e" : "w";
  return dy > 0 ? "s" : "n";
}

/** Zaokrúhlenie metrov tak, ako to robia navigácie. */
export function niceM(m: number) {
  if (m < 10) return Math.max(0, Math.round(m));
  if (m < 100) return Math.round(m / 5) * 5;
  return Math.round(m / 10) * 10;
}
