import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { css, keyframes } from '@emotion/css';

import { BaseComponent } from '../base';
import { COMPONENT_NAME } from '../base/base.component';
import type { UniTooltipOptions } from './tooltip.model';
import { fadeIn, fadeOut } from '@uni-design-system/uni-core';
import {
  anchorArrowStyles,
  anchorStyles,
  newAnchorName,
  resolveFocusTarget,
  trackPlacement,
  uniqueId,
  useTimer,
  FOCUSABLE_SELECTOR,
  type Placement,
} from '../../cdk';

@Component({
  selector: 'uni-tooltip',
  imports: [],
  // The bubble lives declaratively in the template as a manual popover: the
  // top layer escapes any overflow context (which made appendToBody obsolete)
  // and native CSS anchor positioning keeps it attached to the host.
  template: `<ng-content></ng-content
    ><span
      #tip
      popover="manual"
      role="tooltip"
      [id]="tooltipId"
      [class]="tooltipClassName()"
      (mouseenter)="isMouseInside.set(true)"
      (mouseleave)="isMouseInside.set(false)"
      (animationend)="onAnimationEnd($event)"
      >{{ label() }}<span [class]="arrowClassName()"></span
    ></span>`,
  providers: [{ provide: COMPONENT_NAME, useValue: 'tooltip' }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'className()',
    '(click)': 'onClick($event)',
    '(mouseenter)': 'mouseenter()',
    '(mouseleave)': 'mouseleave()',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut()',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class UniTooltipComponent extends BaseComponent<UniTooltipOptions> {
  private elRef = inject(ElementRef);
  private renderer = inject(Renderer2);

  private timer = useTimer();
  isMouseInside = signal(false);

  /** Whether the bubble is currently shown (or fading out). */
  private readonly visible = signal(false);

  /**
   * Set when the wrapped control is activated: clicking a button is not a
   * request to toggle the bubble, and re-showing it right away makes a
   * state-flipping label ("Expand" → "Collapse") blink back mid-interaction.
   * Re-arms when the pointer leaves or focus moves away.
   */
  private readonly suppressed = signal(false);

  readonly tooltipId = uniqueId('uni-tooltip');
  private readonly anchorName = newAnchorName();

  hoverDelay = input<number>(500);
  label = input.required<string>();
  placement = input<Placement>('top');
  inlineText = input<boolean>(false);

  /**
   * Turn the tooltip off without unwrapping its content: nothing shows, and
   * the wrapped control is no longer described by the bubble. For a tooltip
   * that only applies some of the time, such as the full text of a label
   * while that label is truncated. Removing the wrapper instead would destroy
   * and recreate the control inside it, dropping its focus.
   */
  disabled = input(false, { transform: booleanAttribute });

  private tipRef = viewChild.required<ElementRef<HTMLElement>>('tip');

  /** Where the bubble landed, once measured: the browser flips it at viewport edges. */
  private readonly landed = signal<Placement | null>(null);

  constructor() {
    super();

    effect(() => {
      const timerActive = this.timer.isActive();
      const mouseInside = this.isMouseInside();

      // If the timer finished and the mouse is still inside, show tooltip
      if (!timerActive && mouseInside && !this.suppressed()) {
        this.showTooltip();
      }
      // If the mouse left and the timer is not running, hide tooltip
      else if (!mouseInside) {
        this.hideTooltip();
      }
    });

    // The arrow follows the side the bubble actually landed on.
    afterRenderEffect((onCleanup) => {
      const placement = this.placement();
      if (!this.visible()) return;
      onCleanup(
        trackPlacement(this.tipRef().nativeElement, this.elRef.nativeElement, placement, (at) =>
          this.landed.set(at)
        )
      );
    });

    // A tooltip must be reachable by keyboard (WCAG 1.4.13): when the
    // projected content has no focusable element, the host itself joins
    // the tab sequence. The bubble is always in the DOM, so the describedby
    // relationship is wired once, on the element that receives focus.
    afterNextRender(() => {
      const host = this.elRef.nativeElement as HTMLElement;
      if (!host.querySelector(FOCUSABLE_SELECTOR) && !host.matches(FOCUSABLE_SELECTOR)) {
        this.renderer.setAttribute(host, 'tabindex', '0');
      }
    });

    // The relationship follows `disabled`: a control must not be described by
    // a bubble that will never show. A bubble already open closes with it.
    afterRenderEffect(() => {
      const target = resolveFocusTarget(this.elRef.nativeElement as HTMLElement);
      if (this.disabled()) {
        if (target.getAttribute('aria-describedby') === this.tooltipId) {
          this.renderer.removeAttribute(target, 'aria-describedby');
        }
        untracked(() => this.hideTooltip());
      } else {
        this.renderer.setAttribute(target, 'aria-describedby', this.tooltipId);
      }
    });
  }

  onFocusIn(event: FocusEvent) {
    // Only keyboard-driven focus shows the tooltip immediately; mouse
    // interaction keeps the hover-delay behavior.
    if ((event.target as HTMLElement).matches(':focus-visible')) {
      this.showTooltip();
    }
  }

  onFocusOut() {
    this.suppressed.set(false);
    if (!this.isMouseInside()) {
      this.hideTooltip();
    }
  }

  onEscape(event: Event) {
    if (this.visible()) {
      // Dismiss only the tooltip, not an enclosing dialog/popover
      event.stopPropagation();
      this.hideTooltip();
    }
  }

  /**
   * A click on an interactive element inside the host is an activation of
   * that control — hide the bubble and stay suppressed until re-arm. A click
   * anywhere else (inline-text tooltips, tap on a non-interactive host)
   * keeps the tap-to-toggle behavior.
   */
  protected onClick(event: Event) {
    const host = this.elRef.nativeElement as HTMLElement;
    const control = (event.target as HTMLElement).closest(FOCUSABLE_SELECTOR);
    if (control && control !== host && host.contains(control)) {
      this.suppressed.set(true);
      this.hideTooltip();
    } else {
      this.toggleTooltip();
    }
  }

  toggleTooltip() {
    if (this.visible()) {
      this.hideTooltip();
    } else {
      this.showTooltip();
    }
  }

  mouseenter() {
    this.isMouseInside.set(true);
    this.timer.start(this.hoverDelay());
  }

  mouseleave() {
    this.isMouseInside.set(false);
    this.suppressed.set(false);
    this.timer.stop();
  }

  showTooltip() {
    if (this.visible() || this.disabled()) return;
    const tip = this.tipRef().nativeElement;
    tip.showPopover();
    this.renderer.setAttribute(tip, 'fade', 'in');
    this.visible.set(true);
  }

  hideTooltip() {
    if (!this.visible()) return;
    this.renderer.setAttribute(this.tipRef().nativeElement, 'fade', 'out');
  }

  protected onAnimationEnd(event: AnimationEvent) {
    if (event.target !== event.currentTarget) return; // bubbled from a child
    if (event.animationName.includes(this.tooltipFadeOut)) {
      this.tipRef().nativeElement.hidePopover();
      this.visible.set(false);
    }
  }

  /** Resolved from the component's `motion` option; `notification` by default. */
  private readonly motion = computed(() =>
    this.theme.motion(this.componentOptions().motion ?? 'notification')
  );

  protected readonly className = computed(() =>
    css(
      {
        display: 'inline-flex',
        anchorName: this.anchorName,
      },
      this.inlineText() && {
        cursor: 'help',
        textDecoration: 'underline',
        textDecorationStyle: 'dotted',
      }
    )
  );

  private tooltipFadeIn = keyframes({ ...fadeIn });
  private tooltipFadeOut = keyframes({ ...fadeOut });

  protected readonly tooltipClassName = computed(() =>
    css([
      {
        ...this.theme.colorPair(this.componentOptions().color),
        ...this.theme.radius(this.componentOptions().borderRadius),
        ...this.theme.boxShadow(this.componentOptions().shadow),
        ...this.theme.typeface(this.componentOptions().typeface),
        border: 'none',
        padding: 5,
        width: 'max-content',
        ...anchorStyles(this.anchorName, this.placement(), { mainAxis: 6 }),

        '&[fade="in"]': {
          animation: `${this.tooltipFadeIn} ${this.motion().easing} ${this.motion().duration}ms`,
        },

        '&[fade="out"]': {
          animation: `${this.tooltipFadeOut} ${this.motion().easing} ${this.motion().duration}ms`,
        },
      },
    ])
  );

  protected readonly arrowClassName = computed(() =>
    css({
      ...this.theme.colorPair(this.componentOptions().color),
      ...anchorArrowStyles(this.landed() ?? this.placement()),
    })
  );
}
