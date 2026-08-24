import type {
  Geometry,
  LineEndpoints,
  ScrollbarSettings,
  ScrollbarState,
} from "./types";
import {
  EASE_IN_OUT_CUBIC,
  EASE_OUT_CUBIC,
  lerp,
  mixColors,
  parseColor,
  resolveTransition,
  type Rgba,
} from "./transitions";
import { getPoses, getTargetForState, POSE_ORDER } from "./poses";

export const DEFAULT_SETTINGS: ScrollbarSettings = {
  arrow: {
    arrowLength: 26,
    wingSpread: 8,
    bobAmplitude: 3.5,
    bobPeriod: 2.2,
    hitPadding: 14,
  },
  line: {
    length: 360,
    dotSpacing: 10,
  },
  tracking: {
    maxExtension: 44,
    extensionFalloff: 0.62,
    colorFalloff: 0.32,
    smoothingTau: 0.05,
    hitPadding: 10,
  },
  timing: {
    compressed: { type: "easing", duration: 0.15, ease: EASE_OUT_CUBIC },
    extended: { type: "easing", duration: 0.35, ease: EASE_IN_OUT_CUBIC },
    split: { type: "easing", duration: 0.2, ease: EASE_OUT_CUBIC },
    tracking: { type: "easing", duration: 0.2, ease: EASE_OUT_CUBIC },
  },
  appearance: {
    strokeWidth: 3.5,
  },
};

const getStateForScroll = (scrollY: number): ScrollbarState =>
  scrollY > 0 ? "tracking" : "idle";

const getScrollFraction = (): number => {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  return maxScroll > 0
    ? Math.min(1, Math.max(0, window.scrollY / maxScroll))
    : 0;
};

const getFocusDot = (dotCount: number): number =>
  Math.round(getScrollFraction() * (dotCount - 1));

const getScrollPositionForDot = (dot: number, dotCount: number): number => {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = dotCount > 1 ? dot / (dotCount - 1) : 1;
  return fraction * maxScroll;
};

const scrollToDot = (dot: number, dotCount: number) => {
  const isReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  window.scrollTo({
    top: getScrollPositionForDot(dot, dotCount),
    behavior: isReduced ? "auto" : "smooth",
  });
};

const scrollDownOneViewport = () => {
  const isReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  window.scrollTo({
    top: window.scrollY + window.innerHeight,
    behavior: isReduced ? "auto" : "smooth",
  });
};

interface AnimState {
  current: number;
  target: number;
  rafId: number | null;
  lastTime: number;
  state: ScrollbarState;
}

export class ScrollbarController {
  private container: HTMLElement;
  private settings: ScrollbarSettings;
  private dotCount: number;

  private svg: SVGSVGElement | null = null;
  private leftWing: SVGLineElement | null = null;
  private rightWing: SVGLineElement | null = null;
  private pieceElements: SVGLineElement[] = [];
  private hitElements: SVGRectElement[] = [];
  private arrowHit: SVGRectElement | null = null;

  private anim: AnimState = {
    current: 0,
    target: 0,
    rafId: null,
    lastTime: 0,
    state: "idle",
  };

  private didEnter = false;
  private bobTime = 0;
  private extensions: Float64Array;

  private hoveredDot: number | null = null;
  private arrowHovered = false;

  private dotColor: Rgba = [168, 162, 158, 0.4];
  private hoverColor: Rgba = [249, 115, 22, 1];

  private resizeObserver: ResizeObserver | null = null;
  private themeObserver: MutationObserver | null = null;
  private cleanups: (() => void)[] = [];

  constructor(
    container: HTMLElement,
    customSettings?: Partial<ScrollbarSettings>
  ) {
    this.container = container;
    this.settings = { ...DEFAULT_SETTINGS, ...customSettings };
    this.dotCount = Math.max(
      1,
      Math.round(this.settings.line.length / this.settings.line.dotSpacing)
    );
    this.extensions = new Float64Array(this.dotCount);

    this.mount();
  }

  private updateColorsFromTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    const computed = window.getComputedStyle(document.documentElement);
    const cssDot = computed.getPropertyValue("--scrollbar-dot-color").trim();
    const cssHover = computed
      .getPropertyValue("--scrollbar-hover-color")
      .trim();

    if (cssDot) {
      this.dotColor = parseColor(cssDot);
    } else {
      this.dotColor = isDark
        ? [120, 113, 108, 1] // #78716c (stone-500)
        : [168, 162, 158, 1]; // #a8a29e (stone-400)
    }

    if (cssHover) {
      this.hoverColor = parseColor(cssHover);
    } else {
      this.hoverColor = isDark
        ? [255, 255, 255, 1] // #ffffff (text-white)
        : [0, 0, 0, 1]; // #000000 (text-black)
    }
  }

  private mount() {
    this.updateColorsFromTheme();

    // Create SVG element
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "scrollbar");
    svg.setAttribute("data-state", "idle");
    svg.setAttribute("aria-hidden", "true");
    svg.style.setProperty(
      "--stroke-width",
      String(this.settings.appearance.strokeWidth)
    );

    const leftWing = document.createElementNS(svgNS, "line");
    const rightWing = document.createElementNS(svgNS, "line");
    svg.appendChild(leftWing);
    svg.appendChild(rightWing);

    this.pieceElements = [];
    this.hitElements = [];

    for (let i = 0; i < this.dotCount; i++) {
      const piece = document.createElementNS(svgNS, "line");
      svg.appendChild(piece);
      this.pieceElements.push(piece);
    }

    for (let i = 0; i < this.dotCount; i++) {
      const hit = document.createElementNS(svgNS, "rect");
      hit.setAttribute("class", "hit-area");
      const onDotClick = () => scrollToDot(i, this.dotCount);
      hit.addEventListener("click", onDotClick);
      this.cleanups.push(() => hit.removeEventListener("click", onDotClick));
      svg.appendChild(hit);
      this.hitElements.push(hit);
    }

    const arrowHit = document.createElementNS(svgNS, "rect");
    arrowHit.setAttribute("class", "arrow-hit");
    const onArrowClick = () => scrollDownOneViewport();
    arrowHit.addEventListener("click", onArrowClick);
    this.cleanups.push(() =>
      arrowHit.removeEventListener("click", onArrowClick)
    );
    svg.appendChild(arrowHit);

    this.container.appendChild(svg);

    this.svg = svg;
    this.leftWing = leftWing;
    this.rightWing = rightWing;
    this.arrowHit = arrowHit;

    this.setupInteractions();
  }

  private setupInteractions() {
    if (!this.svg || !this.leftWing || !this.rightWing || !this.arrowHit)
      return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = window.matchMedia("(hover: hover)");

    const transitions = [
      resolveTransition(this.settings.timing.compressed),
      resolveTransition(this.settings.timing.extended),
      resolveTransition(this.settings.timing.split),
      resolveTransition(this.settings.timing.tracking),
    ];

    const geometry: Geometry = {
      arrowLength: this.settings.arrow.arrowLength,
      wingSpread: this.settings.arrow.wingSpread,
      lineLength: this.settings.line.length,
      dotCount: this.dotCount,
    };

    let poses = getPoses(this.svg.getBoundingClientRect(), geometry);

    const isMobile = () => window.innerWidth < 640;

    const getExtensionLength = (dot: number, focusDot: number): number => {
      const maxExt = isMobile() ? 12 : this.settings.tracking.maxExtension;
      return (
        maxExt *
        this.settings.tracking.extensionFalloff ** Math.abs(dot - focusDot)
      );
    };

    const placeHitAreas = () => {
      const spacing = this.settings.line.length / this.dotCount;
      const maxExt = isMobile() ? 12 : this.settings.tracking.maxExtension;
      const hitPad = isMobile() ? 4 : this.settings.tracking.hitPadding;
      const arrowHitPad = isMobile() ? 6 : this.settings.arrow.hitPadding;
      const wingSpread = isMobile() ? 5 : this.settings.arrow.wingSpread;
      const arrowLength = isMobile() ? 20 : this.settings.arrow.arrowLength;

      this.hitElements.forEach((el, i) => {
        const [x, y1, , y2] = poses.split.pieces[i];
        el.setAttribute("x", String(x - maxExt - hitPad));
        el.setAttribute("y", String((y1 + y2) / 2 - spacing / 2));
        el.setAttribute("width", String(maxExt + 2 * hitPad));
        el.setAttribute("height", String(spacing));
      });

      const [, , verticalAxis, bottomY] = poses.idle.leftWing;
      const arrowHitTop =
        bottomY - arrowLength - this.settings.arrow.bobAmplitude - arrowHitPad;
      const arrowHitBottom =
        bottomY + this.settings.arrow.bobAmplitude + arrowHitPad;

      this.arrowHit?.setAttribute(
        "x",
        String(verticalAxis - wingSpread - arrowHitPad)
      );
      this.arrowHit?.setAttribute("y", String(arrowHitTop));
      this.arrowHit?.setAttribute(
        "width",
        String(2 * (wingSpread + arrowHitPad))
      );
      this.arrowHit?.setAttribute(
        "height",
        String(arrowHitBottom - arrowHitTop)
      );
    };

    const applyHoverColors = () => {
      const arrowStroke = this.arrowHovered
        ? "var(--scrollbar-hover-color, #ffffff)"
        : "";
      if (this.leftWing) this.leftWing.style.stroke = arrowStroke;
      if (this.rightWing) this.rightWing.style.stroke = arrowStroke;

      this.pieceElements.forEach((el, i) => {
        if (this.arrowHovered) {
          el.style.stroke = arrowStroke;
        } else if (this.hoveredDot === null) {
          el.style.stroke = "";
        } else {
          const t =
            this.settings.tracking.colorFalloff **
            Math.abs(i - this.hoveredDot);
          el.style.stroke = mixColors(this.dotColor, this.hoverColor, t);
        }
      });
    };

    const advanceExtensions = (dt: number): boolean => {
      const focusDot = getFocusDot(this.dotCount);
      const alpha = reduceMotion.matches
        ? 1
        : 1 - Math.exp(-dt / this.settings.tracking.smoothingTau);

      let settled = true;
      for (let i = 0; i < this.dotCount; i++) {
        const targetLength = getExtensionLength(i, focusDot);
        const frameLength =
          this.extensions[i] + (targetLength - this.extensions[i]) * alpha;
        if (Math.abs(targetLength - frameLength) < 0.05) {
          this.extensions[i] = targetLength;
        } else {
          this.extensions[i] = frameLength;
          settled = false;
        }
      }
      return settled;
    };

    const setLine = (
      el: SVGLineElement,
      f: LineEndpoints,
      g: LineEndpoints,
      s: number,
      extendLeft = 0,
      offsetY = 0
    ) => {
      el.setAttribute("x1", String(lerp(f[0], g[0], s) - extendLeft));
      el.setAttribute("y1", String(lerp(f[1], g[1], s) + offsetY));
      el.setAttribute("x2", String(lerp(f[2], g[2], s)));
      el.setAttribute("y2", String(lerp(f[3], g[3], s) + offsetY));
    };

    const applyGeometry = (t: number) => {
      const segment = Math.min(
        Math.max(Math.floor(t), 0),
        transitions.length - 1
      );
      const from = poses[POSE_ORDER[segment]];
      const to = poses[POSE_ORDER[segment + 1]];
      const local = transitions[segment].ease(t - segment);
      const trackingExtensionScale =
        segment === transitions.length - 1 ? local : 0;
      const idleBobScale = segment === 0 ? 1 - local : 0;
      const bobOffset =
        idleBobScale *
        this.settings.arrow.bobAmplitude *
        Math.sin((2 * Math.PI * this.bobTime) / this.settings.arrow.bobPeriod);

      if (this.leftWing) {
        setLine(this.leftWing, from.leftWing, to.leftWing, local, 0, bobOffset);
      }
      if (this.rightWing) {
        setLine(
          this.rightWing,
          from.rightWing,
          to.rightWing,
          local,
          0,
          bobOffset
        );
      }

      this.pieceElements.forEach((el, i) =>
        setLine(
          el,
          from.pieces[i],
          to.pieces[i],
          local,
          trackingExtensionScale * this.extensions[i],
          bobOffset
        )
      );
    };

    const syncState = () => {
      const next = getStateForScroll(window.scrollY);
      if (next !== this.anim.state) {
        this.anim.state = next;
        if (this.svg) this.svg.dataset.state = next;
        if (next !== "tracking" && this.hoveredDot !== null) {
          this.hoveredDot = null;
          applyHoverColors();
        }
        if (next !== "idle" && this.arrowHovered) {
          this.arrowHovered = false;
          applyHoverColors();
        }
      }
    };

    const advance = (dt: number) => {
      if (reduceMotion.matches) {
        this.anim.current = this.anim.target;
        return;
      }
      let remaining = dt;
      while (remaining > 0 && this.anim.current !== this.anim.target) {
        const dir = this.anim.target > this.anim.current ? 1 : -1;
        const segment =
          dir > 0
            ? Math.min(Math.floor(this.anim.current), transitions.length - 1)
            : Math.max(Math.ceil(this.anim.current) - 1, 0);

        const boundary = dir > 0 ? segment + 1 : segment;
        const stop =
          dir > 0
            ? Math.min(this.anim.target, boundary)
            : Math.max(this.anim.target, boundary);

        const { duration } = transitions[segment];
        const timeToStop = Math.abs(stop - this.anim.current) * duration;
        if (timeToStop <= remaining) {
          this.anim.current = stop;
          remaining -= timeToStop;
        } else {
          this.anim.current += (remaining / duration) * dir;
          remaining = 0;
        }
      }
    };

    const step = (now: number) => {
      const dt = Math.min((now - this.anim.lastTime) / 1000, 0.1);
      this.anim.lastTime = now;
      advance(dt);
      const extensionsSettled = advanceExtensions(dt);
      if (!reduceMotion.matches) this.bobTime += dt;
      applyGeometry(this.anim.current);

      const bobbing = this.anim.current === 0 && !reduceMotion.matches;
      if (
        this.anim.current === this.anim.target &&
        extensionsSettled &&
        !bobbing
      ) {
        this.anim.rafId = null;
        return;
      }
      this.anim.rafId = requestAnimationFrame(step);
    };

    const kick = () => {
      if (this.anim.rafId === null) {
        this.anim.lastTime = performance.now();
        this.anim.rafId = requestAnimationFrame(step);
      }
    };

    const onScroll = () => {
      syncState();
      this.anim.target = getTargetForState(this.anim.state);
      kick();
    };

    syncState();
    this.anim.target = getTargetForState(this.anim.state);

    if (!this.didEnter) {
      this.anim.current = reduceMotion.matches
        ? this.anim.target
        : Math.max(this.anim.target - 1, 0);
      this.didEnter = true;
    }

    const mountFocusDot = getFocusDot(this.dotCount);
    for (let i = 0; i < this.dotCount; i++) {
      this.extensions[i] = getExtensionLength(i, mountFocusDot);
    }

    applyGeometry(this.anim.current);
    placeHitAreas();
    kick();

    // Resize observer
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.svg) return;
      poses = getPoses(this.svg.getBoundingClientRect(), geometry);
      applyGeometry(this.anim.current);
      placeHitAreas();
    });
    this.resizeObserver.observe(this.svg);

    // Theme mutation observer (observes class attribute on <html>)
    this.themeObserver = new MutationObserver(() => {
      this.updateColorsFromTheme();
      applyHoverColors();
    });
    this.themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // Hit area hover listeners
    this.hitElements.forEach((el, i) => {
      const enter = () => {
        if (!canHover.matches) return;
        this.hoveredDot = i;
        applyHoverColors();
      };
      const leave = () => {
        if (this.hoveredDot !== i) return;
        this.hoveredDot = null;
        applyHoverColors();
      };
      el.addEventListener("mouseenter", enter);
      el.addEventListener("mouseleave", leave);
      this.cleanups.push(() => {
        el.removeEventListener("mouseenter", enter);
        el.removeEventListener("mouseleave", leave);
      });
    });

    // Arrow hit hover listener
    if (this.arrowHit) {
      const arrowEnter = () => {
        if (!canHover.matches) return;
        this.arrowHovered = true;
        applyHoverColors();
      };
      const arrowLeave = () => {
        this.arrowHovered = false;
        applyHoverColors();
      };
      this.arrowHit.addEventListener("mouseenter", arrowEnter);
      this.arrowHit.addEventListener("mouseleave", arrowLeave);
      this.cleanups.push(() => {
        this.arrowHit?.removeEventListener("mouseenter", arrowEnter);
        this.arrowHit?.removeEventListener("mouseleave", arrowLeave);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    this.cleanups.push(() => window.removeEventListener("scroll", onScroll));
  }

  public destroy() {
    if (this.anim.rafId !== null) {
      cancelAnimationFrame(this.anim.rafId);
      this.anim.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.themeObserver?.disconnect();
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];

    if (this.svg && this.svg.parentElement) {
      this.svg.parentElement.removeChild(this.svg);
    }
    this.svg = null;
    this.leftWing = null;
    this.rightWing = null;
    this.pieceElements = [];
    this.hitElements = [];
    this.arrowHit = null;
  }
}

let currentInstance: ScrollbarController | null = null;

export const initScrollbar = () => {
  const container = document.getElementById("cool-scrollbar-container");
  if (!container) return;
  if (currentInstance) {
    currentInstance.destroy();
    currentInstance = null;
  }
  currentInstance = new ScrollbarController(container);
};

export const destroyScrollbar = () => {
  if (currentInstance) {
    currentInstance.destroy();
    currentInstance = null;
  }
};
