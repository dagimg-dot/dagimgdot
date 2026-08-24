export type ScrollbarState =
  | "idle" // arrow hint at the bottom right
  | "compressed" // arrow folded into a single rounded line
  | "extended" // line grown to full track height
  | "split" // line broken into a column of dots
  | "tracking"; // dots extend left near the current page position

export type LineEndpoints = readonly [
  x1: number,
  y1: number,
  x2: number,
  y2: number,
];

export type Pose = {
  leftWing: LineEndpoints;
  rightWing: LineEndpoints;
  pieces: readonly LineEndpoints[];
};

export type Size = { width: number; height: number };

export type Geometry = {
  arrowLength: number;
  wingSpread: number;
  lineLength: number;
  dotCount: number;
  axisMarginRight?: number;
  idleTipMarginBottom?: number;
};

export interface EaseTransitionConfig {
  type: "easing";
  duration: number;
  ease: [number, number, number, number];
}

export interface ScrollbarSettings {
  arrow: {
    arrowLength: number;
    wingSpread: number;
    bobAmplitude: number;
    bobPeriod: number;
    hitPadding: number;
  };
  line: {
    length: number;
    dotSpacing: number;
  };
  tracking: {
    maxExtension: number;
    extensionFalloff: number;
    colorFalloff: number;
    smoothingTau: number;
    hitPadding: number;
  };
  timing: {
    compressed: EaseTransitionConfig;
    extended: EaseTransitionConfig;
    split: EaseTransitionConfig;
    tracking: EaseTransitionConfig;
  };
  appearance: {
    strokeWidth: number;
  };
}
