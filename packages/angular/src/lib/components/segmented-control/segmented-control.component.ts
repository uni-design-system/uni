import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { css } from '@emotion/css';
import type { StyleExpression } from '@uni-design-system/uni-core';
import { motionSafe, uniqueId, visuallyHidden } from '../../cdk';
import { BaseComponent, COMPONENT_NAME } from '../base/base.component';
import { UniSymbolComponent } from '../symbol/symbol.component';
import { UniTextDirective } from '../text/text.directive';
import { UniTooltipComponent } from '../tooltip/tooltip.component';
import type {
  UniSegmentedControlOption,
  UniSegmentedControlOptions,
} from './segmented-control.model';

/** Where the thumb sits inside the track, and whether the move there is animated. */
interface ThumbPlacement {
  x: number;
  width: number;
  animate: boolean;
}

/**
 * A radio group drawn as one pill: a short set of exclusive choices side by
 * side, with a single thumb that slides to the chosen one.
 *
 * WAI-ARIA radio group: roving tabindex, arrow keys move the choice and the
 * focus together and wrap, Home/End, disabled options skipped. Once a value is
 * set there is no way back to none, so activating the chosen option does
 * nothing.
 *
 * The thumb is one element placed by measuring the chosen option, which is
 * what lets it slide rather than fade out in one place and in at another. A
 * move is animated only when the value changed; a resize, a font load, new
 * options or a first render all place it at once. Until it has been measured
 * (first render, or while the control is not displayed) the chosen option
 * wears the same fill itself, so the control is never drawn without a
 * selection.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'uni-segmented-control',
  imports: [UniSymbolComponent, UniTextDirective, UniTooltipComponent],
  providers: [{ provide: COMPONENT_NAME, useValue: 'segmentedControl' }],
  host: { '[class]': 'hostClass()' },
  template: `
    @if (labelHidden()) {
      <span [class]="srOnlyClass" [id]="labelId">{{ label() }}</span>
    } @else {
      <span
        uni-text
        [typeface]="componentOptions().labelTextRole ?? 'label'"
        [color]="componentOptions().labelTextColor"
        [id]="labelId"
        >{{ label() }}</span
      >
    }
    <!-- Roving-tabindex composite: focus lives on the options; keydown bubbles
         to the group, which itself must stay out of the tab order. -->
    <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
    <div
      #track
      role="radiogroup"
      [class]="trackClass()"
      [class.unmeasured]="!thumb()"
      [attr.aria-labelledby]="labelId"
      [attr.aria-invalid]="showError() ? true : null"
      [attr.aria-required]="required() ? true : null"
      [attr.aria-disabled]="disabled() ? true : null"
      [attr.aria-describedby]="ariaDescribedBy() || null"
      (keydown)="onKeydown($event)"
      (focusout)="onFocusOut($event)"
    >
      @if (thumb(); as placement) {
        <span
          class="thumb"
          aria-hidden="true"
          [style.transform]="'translateX(' + placement.x + 'px)'"
          [style.width.px]="placement.width"
          [style.transition]="placement.animate ? null : 'none'"
        ></span>
      }
      @for (option of options(); track $index; let i = $index) {
        <!-- Always wrapped, and switched by the tooltip's disabled input:
             wrapping only while a label is cut short would recreate the
             option and drop its focus. -->
        <!-- Below the track: above it would cover the control's own label. -->
        <uni-tooltip [label]="option.label" placement="bottom" [disabled]="!tips()[i]">
          <button
            #segment
            type="button"
            role="radio"
            class="segment"
            [class.checked]="i === selectedIndex()"
            [attr.aria-checked]="i === selectedIndex()"
            [attr.tabindex]="i === tabStopIndex() ? 0 : -1"
            [disabled]="disabled() || !!option.disabled"
            (click)="select(i)"
          >
            @if (option.symbolName; as symbolName) {
              <uni-symbol [name]="symbolName" [opticalSize]="symbolSize()" />
            }
            @if (option.symbolName && option.labelHidden) {
              <span [class]="srOnlyClass">{{ option.label }}</span>
            } @else {
              <span class="label">{{ option.label }}</span>
            }
          </button>
        </uni-tooltip>
      }
    </div>
  `,
})
export class UniSegmentedControlComponent<T = unknown>
  extends BaseComponent<UniSegmentedControlOptions>
  implements FormValueControl<T | null>
{
  // --- REQUIRED SIGNALS (populated by FormValueControl) ---
  /** The chosen option's value, or `null` while nothing is chosen. */
  readonly value = model<T | null>(null);
  readonly disabled = input(false);
  readonly touched = model(false);
  /**
   * Angular 22 marks the bound field touched through this output; the
   * `touched` model above is bound inward by the directive and no longer
   * propagates back out.
   */
  readonly touch = output<void>();
  readonly invalid = input(false);
  readonly dirty = input(false);

  /** Synced from required() validators by the Signal Forms [formField] directive. */
  readonly required = input(false);

  /**
   * Id(s) of external element(s) describing this control — typically your
   * app-rendered error message — exposed as aria-describedby.
   */
  readonly ariaDescribedBy = input<string>();

  // --- CONFIGURATION ---
  /** The choices, in order. Meant for two to about six, each a word or two. */
  readonly options = input<readonly UniSegmentedControlOption<T>[]>([]);

  /** The question the options answer. Names the group and is drawn above the track. */
  readonly label = input.required<string>();

  /**
   * Keep `label` as the group's accessible name, but do not draw it: for a
   * control whose question is already on screen beside it.
   */
  readonly labelHidden = input(false, { transform: booleanAttribute });

  /** Fill the container, with every option the same width. */
  readonly fullWidth = input(false, { transform: booleanAttribute });

  protected readonly labelId = uniqueId('uni-segmented-control-label');
  protected readonly srOnlyClass = css(visuallyHidden);

  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  private readonly segments = viewChildren<ElementRef<HTMLButtonElement>>('segment');

  // Only show errors if the user has actually interacted with the field
  protected readonly showError = computed(() => this.invalid() && (this.touched() || this.dirty()));

  /** The option holding the current value; -1 when the value matches none of them. */
  protected readonly selectedIndex = computed(() => {
    const value = this.value();
    return this.options().findIndex((option) => Object.is(option.value, value));
  });

  /** The group's one tab stop: the chosen option, else the first enabled one. */
  protected readonly tabStopIndex = computed(() => {
    const options = this.options();
    const selected = this.selectedIndex();
    if (selected !== -1 && !options[selected].disabled) return selected;
    return options.findIndex((option) => !option.disabled);
  });

  /** Null until measured, and whenever there is nothing to sit behind. */
  protected readonly thumb = signal<ThumbPlacement | null>(null);

  /** Which labels are cut short by the track's width, by option index. */
  private readonly truncated = signal<readonly boolean[]>([]);

  /** Which options show their label in a tooltip: a truncated one, and a symbol-only one. */
  protected readonly tips = computed(() => {
    const truncated = this.truncated();
    return this.options().map(
      (option, index) => !!(option.symbolName && option.labelHidden) || !!truncated[index]
    );
  });

  constructor() {
    super();

    let observer: ResizeObserver | undefined;
    inject(DestroyRef).onDestroy(() => observer?.disconnect());

    // Anything that moves an option without the value changing lands here: the
    // container resizing, a font arriving, the control being shown after it
    // was hidden. Each option is observed as well as the track, because a
    // label can change width while the track's own box stays the same.
    afterRenderEffect(() => {
      const track = this.track()?.nativeElement;
      const segments = this.segments();
      untracked(() => {
        observer?.disconnect();
        if (!track || typeof ResizeObserver === 'undefined') return;
        observer ??= new ResizeObserver(() => this.measure(false));
        observer.observe(track);
        for (const segment of segments) observer.observe(segment.nativeElement);
      });
    });

    let rendered = false;
    let lastValue: T | null = null;
    let lastOptions: readonly UniSegmentedControlOption<T>[] | undefined;
    afterRenderEffect(() => {
      const value = this.value();
      const options = this.options();
      // Read for the dependency: each of these can move the chosen option.
      this.segments();
      this.size();
      this.fullWidth();
      this.componentTheme();
      untracked(() => {
        // Only a change of value slides. New options are a different control
        // as far as the eye is concerned, and the first render has no "from".
        const animate = rendered && options === lastOptions && !Object.is(value, lastValue);
        rendered = true;
        lastValue = value;
        lastOptions = options;
        this.measure(animate);
      });
    });
  }

  markAsTouched(): void {
    this.touched.set(true);
    this.touch.emit();
  }

  protected select(index: number): void {
    const option = this.options()[index];
    if (!option || option.disabled || this.disabled()) return;
    // A radio group has no "none" once a value is set.
    if (index === this.selectedIndex()) return;
    this.value.set(option.value);
    this.markAsTouched();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled() || event.altKey || event.ctrlKey || event.metaKey) return;
    const options = this.options();
    const enabled = options.map((_, index) => index).filter((index) => !options[index].disabled);
    if (enabled.length === 0) return;

    const segments = this.segments();
    const focused = segments.findIndex((segment) => segment.nativeElement === event.target);
    const position = Math.max(enabled.indexOf(focused === -1 ? this.tabStopIndex() : focused), 0);
    const track = this.track()?.nativeElement;
    const forward = track && getComputedStyle(track).direction === 'rtl' ? -1 : 1;

    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = enabled[(position + forward + enabled.length) % enabled.length];
        break;
      case 'ArrowLeft':
        next = enabled[(position - forward + enabled.length) % enabled.length];
        break;
      case 'ArrowDown':
        next = enabled[(position + 1) % enabled.length];
        break;
      case 'ArrowUp':
        next = enabled[(position - 1 + enabled.length) % enabled.length];
        break;
      case 'Home':
        next = enabled[0];
        break;
      case 'End':
        next = enabled[enabled.length - 1];
        break;
      default:
        return;
    }
    event.preventDefault();
    this.select(next);
    segments[next]?.nativeElement.focus();
  }

  /** Focus leaving the group, not moving between its options, is what "touched" means here. */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.track()?.nativeElement.contains(next)) return;
    this.markAsTouched();
  }

  /**
   * Places the thumb behind the chosen option and notes which labels are cut
   * short. `offsetLeft`/`offsetWidth` rather than client rects: they are layout
   * values, so an ancestor's transform (a scaled preview, a dialog growing into
   * place) cannot skew them.
   */
  private measure(animate: boolean): void {
    const track = this.track()?.nativeElement;
    const segments = this.segments().map((segment) => segment.nativeElement);

    const truncated = segments.map((segment) => {
      const label = segment.querySelector<HTMLElement>('.label');
      return !!label && label.scrollWidth > label.clientWidth;
    });
    const known = this.truncated();
    if (truncated.length !== known.length || truncated.some((cut, i) => cut !== known[i])) {
      this.truncated.set(truncated);
    }

    const current = this.thumb();
    const chosen = segments[this.selectedIndex()];
    // No width means not displayed: there is nothing to measure, and a move
    // made while hidden must not play when the control is shown again.
    if (!track || !chosen || track.offsetWidth === 0) {
      if (current) this.thumb.set(null);
      return;
    }
    const x = chosen.offsetLeft;
    const width = chosen.offsetWidth;
    if (current && current.x === x && current.width === width) return;
    this.thumb.set({ x, width, animate: animate && current !== null });
  }

  /** Geometry for the active `size`, read out of the theme's `sizes` block as data. */
  private readonly sizeStyle = computed(
    () => (this.componentTheme().sizes?.[this.size()] ?? {}) as StyleExpression
  );

  private readonly height = computed(() => Number(this.sizeStyle()['height'] ?? 32));

  protected readonly symbolSize = computed(() => Math.max(14, Math.round(this.height() * 0.56)));

  protected readonly hostClass = computed(() =>
    css({
      display: this.fullWidth() ? 'flex' : 'inline-flex',
      flexDirection: 'column',
      // Content-sized unless asked to fill: without this the track would
      // stretch to a label wider than its options.
      alignItems: this.fullWidth() ? 'stretch' : 'flex-start',
      width: this.fullWidth() ? '100%' : undefined,
      maxWidth: '100%',
      minWidth: 0,
      ...this.theme.gap(this.labelHidden() ? undefined : this.componentOptions().labelGap),
    })
  );

  protected readonly trackClass = computed(() => {
    const options = this.componentOptions();
    const colors = this.theme.colors();
    const size = this.sizeStyle();
    const disabled = this.disabled();
    const radius = this.theme.radius(options.borderRadius ?? 'max');
    const inset = this.theme.getSpacing(options.inset ?? 'xxs');
    const padding = options.padding
      ? this.theme.getSpacing(options.padding)
      : Number(size['padding'] ?? 12);

    const thumbFill = colors[disabled ? 'disabled' : (options.thumbColor ?? 'primary')];
    const ink =
      colors[disabled ? 'on-disabled-surface' : (options.textColor ?? 'on-surface-variant')];
    const activeInk = colors[disabled ? 'on-disabled' : (options.activeTextColor ?? 'on-primary')];

    const motion = this.theme.motion(options.motion ?? 'control');
    const hover = this.theme.motion(options.hoverMotion ?? 'snap');
    const slide = `${motion.duration}ms ${motion.easing}`;

    return css({
      position: 'relative',
      display: 'flex',
      alignItems: 'stretch',
      boxSizing: 'border-box',
      height: this.height(),
      maxWidth: '100%',
      minWidth: 0,
      padding: inset,
      ...this.theme.gap(options.gap),
      ...this.theme.backgroundColor(
        disabled ? 'disabled-surface' : (options.trackColor ?? 'surface-variant')
      ),
      ...this.theme.border(options.border),
      ...radius,

      '& .thumb': {
        position: 'absolute',
        top: inset,
        bottom: inset,
        left: 0,
        pointerEvents: 'none',
        backgroundColor: thumbFill,
        ...radius,
        ...this.theme.boxShadow(options.thumbShadow),
        ...motionSafe({ transition: `transform ${slide}, width ${slide}` }),
      },

      // Each option sits in a tooltip wrapper, so the wrapper is the track's
      // flex item: it takes the sizing, and the option fills it.
      '& uni-tooltip': {
        flex: this.fullWidth() ? '1 1 0' : '0 1 auto',
        minWidth: 0,
      },

      '& .segment': {
        // Positioned, so the labels paint over the thumb that precedes them.
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: this.theme.getSpacing('xs'),
        flex: '1 1 auto',
        minWidth: 0,
        margin: 0,
        border: 0,
        paddingBlock: 0,
        paddingInline: padding,
        appearance: 'none',
        background: 'transparent',
        cursor: 'pointer',
        userSelect: 'none',
        whiteSpace: 'nowrap',
        ...this.theme.typeface(options.typeface ?? 'label'),
        ...(size['fontSize'] ? { fontSize: size['fontSize'] as string | number } : {}),
        // One line that must fit every size's height, whatever the role's leading.
        lineHeight: 1.3,
        color: ink,
        ...radius,
        // Scoped, never `all`: the focus ring must appear at once.
        ...motionSafe({
          transition: `color ${slide},` + ` background-color ${hover.duration}ms ${hover.easing}`,
        }),

        '& .label': {
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        },
        '& uni-symbol': { flexShrink: 0 },

        '&:hover:not(:disabled):not(.checked)': {
          backgroundColor: 'color-mix(in srgb, currentColor 8%, transparent)',
        },
        '&:disabled': {
          color: colors['on-disabled-surface'],
          cursor: 'not-allowed',
        },
        '&.checked': { color: activeInk },
        '&:focus-visible': {
          ...this.theme.focusRingStyle(thumbFill),
          zIndex: 1,
        },
      },

      // Not measured yet, or not displayed: the chosen option carries the fill.
      '&.unmeasured .segment.checked': {
        backgroundColor: thumbFill,
        ...this.theme.boxShadow(options.thumbShadow),
      },
    });
  });
}
