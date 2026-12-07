import {
  afterRenderEffect,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { css, keyframes } from '@emotion/css';
import { fadeIn, fadeOut } from '@uni-design-system/uni-core';
import {
  addDescription,
  anchorArrowStyles,
  anchorStyles,
  clearAnchorName,
  FOCUSABLE_SELECTOR,
  newAnchorName,
  resolveFocusTarget,
  setAnchorName,
  trackPlacement,
  uniqueId,
  useTimer,
  type Placement,
} from '../../cdk';
import { ThemeService } from '../../theming';
import type { UniTooltipOptions, UniTooltipRole } from './tooltip.model';

export interface TooltipConfig {
  label: Signal<string>;
  placement: Signal<Placement>;
  hoverDelay: Signal<number>;
  disabled: Signal<boolean>;
  role: Signal<UniTooltipRole>;
}

export interface TooltipHandle {
  /** The bubble's id. The bubble exists only once it has been shown. */
  readonly tooltipId: string;
  /** Whether the bubble is shown, or fading out. */
  readonly visible: Signal<boolean>;
  show(): void;
  hide(): void;
  toggle(): void;
}

/**
 * Everything a tooltip does, attached to the element whose injection context
 * this is called in. `[uni-tooltip]` and the deprecated `<uni-tooltip>`
 * wrapper are both thin shells over it, so there is one behavior to maintain.
 *
 * The bubble is a manual popover built on first show, not one per trigger
 * kept in the DOM from render. It is appended to the nearest ancestor that is
 * itself in the top layer (a dialog or a popover), else to the body: beside
 * the trigger it would become a child of the trigger's layout parent, and
 * always on the body it would sit outside a modal dialog and be inert there.
 *
 * Because the bubble may not exist, the accessible relationship does not point
 * at it. See {@link UniTooltipRole}.
 */
export function useTooltip(config: TooltipConfig): TooltipHandle {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const theme = inject(ThemeService);
  const timer = useTimer();
  const options = theme.getComponentOptions<UniTooltipOptions>('tooltip');

  const tooltipId = uniqueId('uni-tooltip');
  const anchorName = newAnchorName();

  /** The pointer is over the trigger or over the bubble. */
  const pointerInside = signal(false);
  /**
   * Set when the wrapped control is activated: clicking a button is not a
   * request to see its tooltip, and re-showing it right away makes a
   * state-flipping label ("Expand" → "Collapse") blink back mid-interaction.
   * Re-arms when the pointer leaves or focus moves away.
   */
  const suppressed = signal(false);
  const state = signal<'closed' | 'open' | 'closing'>('closed');
  const visible = computed(() => state() !== 'closed');
  const bubble = signal<{ tip: HTMLElement; text: Text; arrow: HTMLElement } | null>(null);
  /** Where the bubble landed, once measured: the browser flips it at viewport edges. */
  const landed = signal<Placement | null>(null);
  /** The host was given a tab stop by us, so it is not a control in its own right. */
  let addedTabStop = false;

  const fadeInName = keyframes({ ...fadeIn });
  const fadeOutName = keyframes({ ...fadeOut });

  const motion = computed(() => theme.motion(options().motion ?? 'notification'));

  const tipClass = computed(() =>
    css({
      ...theme.colorPair(options().color),
      ...theme.radius(options().borderRadius),
      ...theme.boxShadow(options().shadow),
      ...theme.typeface(options().typeface),
      border: 'none',
      padding: 5,
      width: 'max-content',
      // The arrow is clipped to a triangle; anything else must not be.
      overflow: 'visible',
      ...anchorStyles(anchorName, config.placement(), { mainAxis: 6 }),
      '&[fade="in"]': {
        animation: `${fadeInName} ${motion().easing} ${motion().duration}ms`,
      },
      '&[fade="out"]': {
        animation: `${fadeOutName} ${motion().easing} ${motion().duration}ms`,
      },
    })
  );

  const arrowClass = computed(() =>
    css({
      ...theme.colorPair(options().color),
      ...anchorArrowStyles(landed() ?? config.placement()),
    })
  );

  const within = (parent: HTMLElement | undefined, node: EventTarget | null) =>
    !!parent && node instanceof Node && parent.contains(node);

  function build() {
    const tip = document.createElement('span');
    tip.setAttribute('popover', 'manual');
    tip.setAttribute('role', 'tooltip');
    tip.id = tooltipId;
    const text = document.createTextNode('');
    const arrow = document.createElement('span');
    tip.append(text, arrow);

    // The bubble can be hovered without it closing (WCAG 1.4.13). It is not a
    // descendant of the trigger, so moving between the two is a leave and an
    // enter; the pair below treats them as one region.
    tip.addEventListener('mouseenter', () => {
      pointerInside.set(true);
      show();
    });
    tip.addEventListener('mouseleave', (event) => {
      if (!within(host, event.relatedTarget)) pointerInside.set(false);
    });
    tip.addEventListener('animationend', (event) => {
      if (event.target !== tip || !event.animationName.includes(fadeOutName)) return;
      if (state() !== 'closing') return; // re-shown while fading
      tip.hidePopover();
      state.set('closed');
    });
    return { tip, text, arrow };
  }

  function show(): void {
    if (config.disabled() || state() === 'open') return;
    const parts = bubble() ?? build();
    if (!bubble()) bubble.set(parts);

    const home = host.closest<HTMLElement>('dialog, [popover]') ?? document.body;
    if (parts.tip.parentElement !== home) home.appendChild(parts.tip);
    // Styles are otherwise applied after render; a first show needs them now.
    parts.tip.className = untracked(tipClass);
    parts.text.data = untracked(config.label);

    if (state() === 'closed') parts.tip.showPopover();
    parts.tip.setAttribute('fade', 'in');
    state.set('open');
  }

  function hide(): void {
    if (state() !== 'open') return;
    bubble()?.tip.setAttribute('fade', 'out');
    state.set('closing');
  }

  // Hover: show once the delay has run out with the pointer still inside.
  effect(() => {
    const waiting = timer.isActive();
    const inside = pointerInside();
    const muted = suppressed();
    untracked(() => {
      if (!waiting && inside && !muted) show();
      else if (!inside) hide();
    });
  });

  effect(() => {
    if (config.disabled()) untracked(hide);
  });

  // Keep a built bubble in step with the theme, the label and where it landed.
  effect(() => {
    const parts = bubble();
    if (!parts) return;
    parts.tip.className = tipClass();
    parts.arrow.className = arrowClass();
    parts.text.data = config.label();
  });

  // The arrow follows the side the bubble actually landed on.
  effect((onCleanup) => {
    const parts = bubble();
    const placement = config.placement();
    if (!parts || !visible()) return;
    onCleanup(trackPlacement(parts.tip, host, placement, (at) => landed.set(at)));
  });

  // The relationship to the control. Re-made whenever what it says or how it
  // says it changes, and dropped while disabled: a control must not be
  // described by a tooltip that cannot appear.
  afterRenderEffect((onCleanup) => {
    const label = config.label();
    const role = config.role();
    if (config.disabled()) return;

    // A tooltip must be reachable by keyboard (WCAG 1.4.13): a host with
    // nothing focusable in it joins the tab sequence itself.
    if (!host.matches(FOCUSABLE_SELECTOR) && !host.querySelector(FOCUSABLE_SELECTOR)) {
      host.setAttribute('tabindex', '0');
      addedTabStop = true;
    }
    const target = resolveFocusTarget(host);

    if (role === 'description') {
      onCleanup(addDescription(target, label));
    } else if (role === 'label') {
      target.setAttribute('aria-label', label);
      onCleanup(() => {
        if (target.getAttribute('aria-label') === label) target.removeAttribute('aria-label');
      });
    }
    onCleanup(() => {
      if (!addedTabStop) return;
      host.removeAttribute('tabindex');
      addedTabStop = false;
    });
  });

  const listeners: [string, (event: Event) => void][] = [
    [
      'mouseenter',
      () => {
        pointerInside.set(true);
        timer.start(config.hoverDelay());
      },
    ],
    [
      'mouseleave',
      (event) => {
        if (within(bubble()?.tip, (event as MouseEvent).relatedTarget)) return;
        pointerInside.set(false);
        suppressed.set(false);
        timer.stop();
      },
    ],
    [
      'focusin',
      (event) => {
        // Only keyboard-driven focus shows the tooltip immediately; mouse
        // interaction keeps the hover-delay behavior.
        // Focus handed back by a closing popover or dialog is not the user
        // arriving at the control: they were just here, and opened it.
        if (overlayJustClosed()) return;
        if ((event.target as HTMLElement).matches(':focus-visible')) show();
      },
    ],
    [
      'focusout',
      () => {
        suppressed.set(false);
        if (!pointerInside()) hide();
      },
    ],
    [
      'keydown',
      (event) => {
        if ((event as KeyboardEvent).key !== 'Escape' || state() !== 'open') return;
        // Dismiss only the tooltip, not an enclosing dialog/popover
        event.stopPropagation();
        hide();
      },
    ],
    [
      'click',
      (event) => {
        // A click on a control is an activation of that control: hide the
        // bubble and stay hidden until re-armed. A click on a host that is
        // only focusable because of us (inline text) is a tap to toggle.
        const control = (event.target as HTMLElement).closest(FOCUSABLE_SELECTOR);
        if (!addedTabStop && control && host.contains(control)) {
          suppressed.set(true);
          timer.stop();
          hide();
        } else if (state() === 'open') hide();
        else show();
      },
    ],
  ];
  // Nothing touches the host until the tooltip is first enabled. A tooltip
  // that is off costs its host no listeners and no inline style, which is
  // what lets a control carry one "just in case" on every item of a long
  // list: only the truncated chips, say, ever pay for it. Once attached it
  // stays attached; `disabled` is checked where it matters, on show.
  let attached = false;
  effect(() => {
    if (attached || config.disabled()) return;
    attached = true;
    for (const [type, listener] of listeners) host.addEventListener(type, listener);
    setAnchorName(host, anchorName);
    watchOverlayCloses(host.ownerDocument);
  });

  inject(DestroyRef).onDestroy(() => {
    if (attached) {
      for (const [type, listener] of listeners) host.removeEventListener(type, listener);
      clearAnchorName(host, anchorName);
    }
    bubble()?.tip.remove();
  });

  return {
    tooltipId,
    visible,
    show,
    hide,
    toggle: () => (state() === 'open' ? hide() : show()),
  };
}

/** How long after an overlay closes a focus move still counts as its doing. */
const FOCUS_RETURN_WINDOW = 100;
const watched = new WeakSet<Document>();
let lastOverlayClose = -Infinity;

/**
 * One listener per document, shared by every tooltip, noting when a popover
 * or dialog closes. `beforetoggle` does not bubble, hence the capture; it
 * fires before the browser, or the component, hands focus back to the
 * trigger. A tooltip's own bubble closing is not an overlay the user was in.
 */
function watchOverlayCloses(doc: Document): void {
  if (watched.has(doc)) return;
  watched.add(doc);
  doc.addEventListener(
    'beforetoggle',
    (event) => {
      if ((event as ToggleEvent).newState !== 'closed') return;
      if ((event.target as Element | null)?.getAttribute?.('role') === 'tooltip') return;
      lastOverlayClose = performance.now();
    },
    { capture: true, passive: true }
  );
}

function overlayJustClosed(): boolean {
  return performance.now() - lastOverlayClose < FOCUS_RETURN_WINDOW;
}
