import type { EaseTransitionConfig } from "./types";

// Bezier control points for easing
export const EASE_OUT_CUBIC: [number, number, number, number] = [
  0.33, 1, 0.68, 1,
];
export const EASE_IN_OUT_CUBIC: [number, number, number, number] = [
  0.65, 0, 0.35, 1,
];

export type Ease = (t: number) => number;

export interface ResolvedTransition {
  duration: number;
  ease: Ease;
}

export const lerp = (a: number, b: number, t: number): number =>
  a + (b - a) * t;

// Cubic bezier curve solver
export const cubicBezier = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
): Ease => {
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 24; i++) {
      if (at(x1, x2, t) < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return at(y1, y2, t);
  };
};

export const resolveTransition = (
  config: EaseTransitionConfig
): ResolvedTransition => ({
  duration: config.duration,
  ease: cubicBezier(...config.ease),
});

export type Rgba = readonly [r: number, g: number, b: number, a: number];

export const parseColor = (color: string): Rgba => {
  const c = color.trim();
  if (c.startsWith("#")) {
    const digits = c.slice(1);
    const full =
      digits.length === 3
        ? [...digits].map((d) => d + d).join("")
        : digits.length === 4
          ? [...digits].map((d) => d + d).join("")
          : digits;
    const n = parseInt(full.slice(0, 6), 16);
    const alpha = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1;
    return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff, alpha];
  }
  const match = c.match(
    /rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/
  );
  if (match) {
    return [
      parseInt(match[1], 10),
      parseInt(match[2], 10),
      parseInt(match[3], 10),
      match[4] !== undefined ? parseFloat(match[4]) : 1,
    ];
  }
  return [160, 160, 160, 1];
};

export const mixColors = (from: Rgba, to: Rgba, t: number): string => {
  const r = Math.round(lerp(from[0], to[0], t));
  const g = Math.round(lerp(from[1], to[1], t));
  const b = Math.round(lerp(from[2], to[2], t));
  const a = lerp(from[3], to[3], t);
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
};
