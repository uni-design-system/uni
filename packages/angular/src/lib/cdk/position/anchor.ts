import { uniqueId } from '../a11y/a11y';

/**
 * Native CSS Anchor Positioning helpers (Baseline 2026). These replace the
 * former @floating-ui/dom dependency: the browser tracks the anchor natively
 * (no scroll/resize listeners), and `position-try-fallbacks` flips the panel
 * at viewport edges where supported (Chrome 125+, Firefox 147+, Safari 26+;
 * older Baseline browsers still position correctly but do not auto-flip).
 */

export type Placement =
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
  | 'top-start'
  | 'right-start'
  | 'bottom-start'
  | 'left-start'
  | 'top-end'
  | 'right-end'
  | 'bottom-end'
  | 'left-end';

/** Distances between the anchor and the positioned panel, in px. */
export interface AnchorOffset {
  /** Gap along the placement axis (anchor → panel). */
  mainAxis?: number;
  /** Shift along the cross axis, from the aligned edge. */
  alignmentAxis?: number;
}

/** Returns a document-unique dashed-ident usable as a CSS `anchor-name`. */
export function newAnchorName(): string {
  return `--${uniqueId('uni-anchor')}`;
}

const POSITION_AREA: Record<Placement, string> = {
  top: 'top',
  bottom: 'bottom',
  left: 'left',
  right: 'right',
  'top-start': 'top span-right',
  'top-end': 'top span-left',
  'bottom-start': 'bottom span-right',
  'bottom-end': 'bottom span-left',
  'left-start': 'left span-bottom',
  'left-end': 'left span-top',
  'right-start': 'right span-bottom',
  'right-end': 'right span-top',
};

const MAIN_MARGIN: Record<string, string> = {
  top: 'marginBottom',
  bottom: 'marginTop',
  left: 'marginRight',
  right: 'marginLeft',
};

/**
 * Emotion style object anchoring a panel to `anchor` at `placement`.
 * Spread into the panel's `css()` styles. The trigger element must carry
 * `anchor-name: <anchor>` (see `newAnchorName`).
 */
export function anchorStyles(
  anchor: string,
  placement: Placement,
  offset: AnchorOffset = {}
): Record<string, string | number> {
  const [side, align] = placement.split('-') as [string, string | undefined];

  const styles: Record<string, string | number> = {
    position: 'fixed',
    positionAnchor: anchor,
    positionArea: POSITION_AREA[placement],
    positionTryFallbacks: 'flip-block, flip-inline, flip-block flip-inline',
    // Popover UA styles set inset:0 + margin:auto; anchored elements must not
    inset: 'auto',
    margin: 0,
  };

  styles[MAIN_MARGIN[side]] = offset.mainAxis ?? 0;

  const cross = offset.alignmentAxis ?? 0;
  if (align && cross) {
    const horizontal = side === 'top' || side === 'bottom';
    const crossMargin = horizontal
      ? align === 'start'
        ? 'marginLeft'
        : 'marginRight'
      : align === 'start'
        ? 'marginTop'
        : 'marginBottom';
    styles[crossMargin] = cross;
  }

  return styles;
}

/**
 * The half of the arrow square kept by `clip-path`, in the square's local
 * (pre-rotation) coordinates: the outer triangle, cut exactly on the
 * panel-edge diagonal. Without the clip, the two bordered edges run the full
 * square and their strokes visibly cut into the panel surface. The diagonal
 * cut ends the strokes precisely at the panel edge, and the panel's own
 * border line — which sits just *outside* that edge — falls inside the kept
 * half, so the arrow background covers it and the base reads as an opening.
 * Keyed by the side of the anchor the panel sits on.
 *
 * A positive `overlap` extends the kept half past the diagonal INTO the
 * panel — only for borderless arrows that want anti-aliasing insurance along
 * the base; on a bordered arrow it turns the stroke ends into visible stubs
 * inside the panel body.
 */
const ARROW_CLIP: Record<string, (overlap: number) => string> = {
  // Arrow at the panel's top edge, borders top + left → keep the top-left half.
  bottom: (d) => `polygon(0 0, ${past(d)} 0, 0 ${past(d)})`,
  // Arrow at the panel's bottom edge, borders right + bottom.
  top: (d) => `polygon(${before(d)} 100%, 100% ${before(d)}, 100% 100%)`,
  // Arrow at the panel's right edge, borders right + top.
  left: (d) => `polygon(${before(d)} 0, 100% 0, 100% ${past(d)})`,
  // Arrow at the panel's left edge, borders left + bottom.
  right: (d) => `polygon(0 ${before(d)}, ${past(d)} 100%, 0 100%)`,
};

const past = (d: number): string => (d ? `calc(100% + ${d}px)` : '100%');
const before = (d: number): string => (d ? `calc(0% - ${d}px)` : '0');

/**
 * Absolute positioning for a rotated-square arrow sitting on the panel edge
 * that faces the anchor. Static per placement — and the browser may flip the
 * panel via position-try — so pass the placement the panel actually landed at
 * ({@link trackPlacement}), not the requested one, or a flipped panel carries
 * its arrow on the far edge, pointing away from the anchor.
 *
 * `overlap` (default 0 — cut exactly on the panel edge) extends the kept half
 * into the panel; see {@link ARROW_CLIP} for when that is ever wanted.
 */
export function anchorArrowStyles(
  placement: Placement,
  size = 8,
  overlap = 0
): Record<string, string | number> {
  const [side, align] = placement.split('-') as [string, string | undefined];
  const styles: Record<string, string | number> = {
    position: 'absolute',
    width: size,
    height: size,
    transform: 'rotate(45deg)',
    clipPath: ARROW_CLIP[side](overlap),
  };

  // Edge facing the anchor: half the square pokes out past the panel edge
  const facing: Record<string, string> = {
    top: 'bottom',
    bottom: 'top',
    left: 'right',
    right: 'left',
  };
  styles[facing[side]] = -(size / 2);

  // Cross-axis position along that edge
  const horizontal = side === 'top' || side === 'bottom';
  const crossProp = horizontal ? 'left' : 'top';
  const crossPropEnd = horizontal ? 'right' : 'bottom';
  if (!align) {
    styles[crossProp] = `calc(50% - ${size / 2}px)`;
  } else if (align === 'start') {
    styles[crossProp] = size * 1.5;
  } else {
    styles[crossPropEnd] = size * 1.5;
  }

  return styles;
}

export interface SpotlightOptions {
  /** Gap between the target's box and the hole edge, px. */
  pad?: number;
  /** Ring border width, px — border-color and radius come from the caller. */
  ringWidth?: number;
  /** Scrim paint; scheme-invariant by convention, like `::backdrop`. */
  scrimColor?: string;
  /**
   * Width of the fade at the hole's edge, px. 0 (the default) keeps the hard
   * edge. The scrim thins toward the target across this distance, so a value
   * near `pad` fades out just as it reaches the target's box.
   */
  feather?: number;
}

export interface SpotlightStyles {
  /** Paints the scrim + ring. `pointer-events: none` — purely visual. */
  window: Record<string, string | number>;
  /** Click-blockers surrounding the hole; the hole itself is genuinely empty. */
  strips: Record<'top' | 'bottom' | 'left' | 'right', Record<string, string | number>>;
  /** Hole-sized click-blocker, shown when the target must not be interactive. */
  cover: Record<string, string | number>;
}

/**
 * Scrim pieces that cut a spotlight hole around the element carrying
 * `anchor-name: <anchor>`. Every inset is `calc(anchor(<side>) ± px)`, so the
 * browser tracks the target through scroll/resize/layout with zero listeners.
 *
 * The window paints everything: its `border` is the focus ring and its huge
 * spread shadow is the scrim (an outer shadow of a rounded rect covers the
 * whole viewport except the rect, rounded corners included). It is
 * click-through; the four strips do the click-blocking, and the optional
 * cover blocks the hole itself. Callers append these to a fixed, transparent,
 * `pointer-events: none` full-viewport container (each piece is
 * `position: fixed`).
 *
 * `feather` softens the hole's edge with a second, inset shadow in the scrim
 * color. The outer shadow cannot do it: it is clipped at the box, so its blur
 * would only show at the far (200vmax) edge.
 */
export function spotlightStyles(anchor: string, options: SpotlightOptions = {}): SpotlightStyles {
  const pad = options.pad ?? 6;
  const ringWidth = options.ringWidth ?? 2;
  const scrimColor = options.scrimColor ?? 'rgba(0, 0, 0, 0.45)';
  const feather = Math.max(0, options.feather ?? 0);
  const scrim = `0 0 0 200vmax ${scrimColor}`;

  const holeInset = (extra: number): Record<string, string> =>
    Object.fromEntries(
      (['top', 'left', 'right', 'bottom'] as const).map((side) => [
        side,
        `calc(anchor(${side}) - ${pad + extra}px)`,
      ])
    );

  const piece = { position: 'fixed', positionAnchor: anchor } as const;
  const blocker = { ...piece, pointerEvents: 'auto', background: 'transparent' } as const;

  return {
    window: {
      ...piece,
      ...holeInset(ringWidth), // the ring sits outside the padded hole
      pointerEvents: 'none',
      borderWidth: ringWidth,
      borderStyle: 'solid',
      boxShadow: feather
        ? `${scrim}, inset 0 0 ${feather}px ${Math.round(feather * 0.4)}px ${scrimColor}`
        : scrim,
    },
    strips: {
      top: { ...blocker, top: 0, left: 0, right: 0, bottom: `calc(anchor(top) + ${pad}px)` },
      bottom: { ...blocker, bottom: 0, left: 0, right: 0, top: `calc(anchor(bottom) + ${pad}px)` },
      left: {
        ...blocker,
        left: 0,
        right: `calc(anchor(left) + ${pad}px)`,
        top: `calc(anchor(top) - ${pad}px)`,
        bottom: `calc(anchor(bottom) - ${pad}px)`,
      },
      right: {
        ...blocker,
        right: 0,
        left: `calc(anchor(right) + ${pad}px)`,
        top: `calc(anchor(top) - ${pad}px)`,
        bottom: `calc(anchor(bottom) - ${pad}px)`,
      },
    },
    cover: { ...blocker, ...holeInset(0) },
  };
}

/** The rect fields the origin computation reads — satisfied by DOMRect. */
export interface AnchorRect {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Transform origin for a panel's open/close scale animation, derived from
 * where the panel **actually** rendered relative to its anchor — not from the
 * requested placement. `position-try-fallbacks` lets the browser flip a panel
 * at viewport edges, and a statically mapped origin then animates from the
 * wrong corner (a `bottom-end` picker flipped above its field would still
 * scale from `top right`). Measure after the popover is shown and apply the
 * result as an inline style.
 *
 * Returns keyword pairs like `'top right'` / `'bottom center'`, or `null`
 * when the panel has no box yet (e.g. `display: none`, or jsdom).
 */
export function transformOriginFor(panel: AnchorRect, trigger: AnchorRect): string | null {
  if (!panel.width && !panel.height) return null;

  // Which side of the trigger the panel sits on wins; when it overlaps on an
  // axis (aligned placements), the closer-aligned edge is the anchored one.
  const axis = (
    panelStart: number,
    panelEnd: number,
    triggerStart: number,
    triggerEnd: number
  ): 'start' | 'end' | 'center' => {
    if (panelStart >= triggerEnd) return 'start'; // panel after the trigger: grows away from its start edge
    if (panelEnd <= triggerStart) return 'end'; // panel before the trigger: grows toward its end edge
    const startGap = Math.abs(panelStart - triggerStart);
    const endGap = Math.abs(panelEnd - triggerEnd);
    if (Math.abs(startGap - endGap) <= 1) return 'center';
    return startGap < endGap ? 'start' : 'end';
  };

  const y = axis(panel.top, panel.bottom, trigger.top, trigger.bottom);
  const x = axis(panel.left, panel.right, trigger.left, trigger.right);
  const vertical = y === 'start' ? 'top' : y === 'end' ? 'bottom' : 'center';
  const horizontal = x === 'start' ? 'left' : x === 'end' ? 'right' : 'center';
  return `${vertical} ${horizontal}`;
}

/**
 * The placement a panel **actually** landed at, given the one that was asked
 * for. `position-try-fallbacks` flips a panel across its anchor at viewport
 * edges (`flip-block`, `flip-inline`, or both); a flip never swaps the axes,
 * so the requested placement fixes which axis is the main one and the two
 * rects decide the rest: the side is where the panel's center sits relative
 * to the anchor's, and a `-start` / `-end` alignment is whichever pair of
 * cross-axis edges ended up closer together.
 *
 * Returns `requested` unchanged when the panel has no box yet (`display:
 * none`, or jsdom).
 */
export function resolvedPlacement(
  requested: Placement,
  panel: AnchorRect,
  anchor: AnchorRect
): Placement {
  if (!panel.width && !panel.height) return requested;

  const [requestedSide, requestedAlign] = requested.split('-') as [string, string | undefined];
  const vertical = requestedSide === 'top' || requestedSide === 'bottom';
  const center = (rect: AnchorRect, onY: boolean) =>
    onY ? rect.top + rect.height / 2 : rect.left + rect.width / 2;

  const before = center(panel, vertical) < center(anchor, vertical);
  const side = vertical ? (before ? 'top' : 'bottom') : before ? 'left' : 'right';
  if (!requestedAlign) return side;

  const startGap = vertical ? panel.left - anchor.left : panel.top - anchor.top;
  const endGap = vertical ? panel.right - anchor.right : panel.bottom - anchor.bottom;
  // A tie (panel and anchor equally wide) keeps what was asked for.
  const align =
    Math.abs(Math.abs(startGap) - Math.abs(endGap)) <= 1
      ? requestedAlign
      : Math.abs(startGap) < Math.abs(endGap)
        ? 'start'
        : 'end';
  return `${side}-${align}` as Placement;
}

/**
 * Reports where `panel` landed relative to `anchor` — now, and again whenever
 * a scroll, a viewport resize or a change in either box could have made the
 * browser flip it. Anchor positioning itself needs no listeners; these exist
 * only for the parts styled per placement (the arrow), which CSS cannot key
 * off the fallback that was applied. Call once the panel is shown and its
 * anchored styles are rendered; the returned function stops the tracking.
 */
export function trackPlacement(
  panel: HTMLElement,
  anchor: HTMLElement,
  requested: Placement,
  report: (placement: Placement) => void
): () => void {
  let frame = 0;
  const read = () =>
    report(
      resolvedPlacement(requested, panel.getBoundingClientRect(), anchor.getBoundingClientRect())
    );
  // Read on this frame and again on the next. The browser can apply a
  // fallback a frame after the scroll that called for it, and nothing fires
  // when it does: a single read then reports the side the panel just left,
  // and the arrow stays there until the next scroll.
  const measure = () => {
    read();
    frame = requestAnimationFrame(() => {
      frame = 0;
      read();
    });
  };
  // One measurement per frame however many scroll events land in it.
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(measure);
  };

  read();
  schedule();
  window.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', schedule);
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
  sizes?.observe(panel);
  sizes?.observe(anchor);

  return () => {
    if (frame) cancelAnimationFrame(frame);
    window.removeEventListener('scroll', schedule, { capture: true });
    window.removeEventListener('resize', schedule);
    sizes?.disconnect();
  };
}
