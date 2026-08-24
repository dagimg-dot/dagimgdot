import type {
  Geometry,
  LineEndpoints,
  Pose,
  ScrollbarState,
  Size,
} from "./types";

const DEFAULT_AXIS_MARGIN_RIGHT = 32;
const DEFAULT_IDLE_TIP_MARGIN_BOTTOM = 36;
const SPLIT_DOT_LENGTH = 0.01; // Non-zero value so round stroke caps render circular dots

export const POSE_ORDER: readonly ScrollbarState[] = [
  "idle",
  "compressed",
  "extended",
  "split",
  "tracking",
] as const;

// Draw line as merge of short collinear lines
export const linePieces = (
  x: number,
  top: number,
  bottom: number,
  dotCount: number
): LineEndpoints[] => {
  const step = (bottom - top) / dotCount;
  return Array.from(
    { length: dotCount },
    (_, i): LineEndpoints => [x, top + i * step, x, top + (i + 1) * step]
  );
};

// Draw dotted line (split step)
export const dotPieces = (
  x: number,
  top: number,
  bottom: number,
  dotCount: number
): LineEndpoints[] => {
  const step = (bottom - top) / dotCount;
  return Array.from({ length: dotCount }, (_, i): LineEndpoints => {
    const center = top + (i + 0.5) * step;
    return [x, center - SPLIT_DOT_LENGTH / 2, x, center + SPLIT_DOT_LENGTH / 2];
  });
};

export const getPoses = (
  { width, height }: Size,
  geometry: Geometry
): Record<ScrollbarState, Pose> => {
  const isMobile = width < 640;
  const axisMarginRight = geometry.axisMarginRight ?? DEFAULT_AXIS_MARGIN_RIGHT;
  const idleTipMarginBottom =
    geometry.idleTipMarginBottom ?? DEFAULT_IDLE_TIP_MARGIN_BOTTOM;

  // Adapt margin and arrow scale on smaller screens
  const effectiveMarginRight = isMobile ? 8 : axisMarginRight;
  const effectiveIdleTipMarginBottom = isMobile ? 24 : idleTipMarginBottom;
  const effectiveArrowLength = isMobile ? 20 : geometry.arrowLength;
  const effectiveWingSpread = isMobile ? 5 : geometry.wingSpread;

  const verticalAxis = width - effectiveMarginRight;
  const bottomY = height - effectiveIdleTipMarginBottom;

  // On smaller viewport heights, adjust lineLength to fit comfortably
  const maxLineLength = Math.min(
    geometry.lineLength,
    Math.max(120, height - (isMobile ? 120 : 160))
  );
  const extendedLineTop = height / 2 - maxLineLength / 2;
  const extendedLineBottom = height / 2 + maxLineLength / 2;

  const shaftPieces = linePieces(
    verticalAxis,
    bottomY - effectiveArrowLength,
    bottomY,
    geometry.dotCount
  );

  const splitBottomDotCenter =
    extendedLineBottom - maxLineLength / geometry.dotCount / 2;

  const dotsPose: Pose = {
    leftWing: [
      verticalAxis,
      splitBottomDotCenter,
      verticalAxis,
      splitBottomDotCenter,
    ],
    rightWing: [
      verticalAxis,
      splitBottomDotCenter,
      verticalAxis,
      splitBottomDotCenter,
    ],
    pieces: dotPieces(
      verticalAxis,
      extendedLineTop,
      extendedLineBottom,
      geometry.dotCount
    ),
  };

  return {
    idle: {
      leftWing: [
        verticalAxis - effectiveWingSpread,
        bottomY - effectiveWingSpread,
        verticalAxis,
        bottomY,
      ],
      rightWing: [
        verticalAxis + effectiveWingSpread,
        bottomY - effectiveWingSpread,
        verticalAxis,
        bottomY,
      ],
      pieces: shaftPieces,
    },
    compressed: {
      leftWing: [verticalAxis, bottomY, verticalAxis, bottomY],
      rightWing: [verticalAxis, bottomY, verticalAxis, bottomY],
      pieces: shaftPieces,
    },
    extended: {
      leftWing: [
        verticalAxis,
        extendedLineBottom,
        verticalAxis,
        extendedLineBottom,
      ],
      rightWing: [
        verticalAxis,
        extendedLineBottom,
        verticalAxis,
        extendedLineBottom,
      ],
      pieces: linePieces(
        verticalAxis,
        extendedLineTop,
        extendedLineBottom,
        geometry.dotCount
      ),
    },
    split: dotsPose,
    tracking: dotsPose,
  };
};

export const getTargetForState = (state: ScrollbarState): number => {
  const i = POSE_ORDER.indexOf(state);
  return i === -1 ? POSE_ORDER.length - 1 : i;
};
