import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  signal,
} from '@angular/core';
import { css } from '@emotion/css';
import type { Placement } from '../../cdk';
import { BaseComponent, COMPONENT_NAME } from '../base/base.component';
import { useTooltip } from './tooltip.controller';
import type { UniTooltipOptions, UniTooltipRole } from './tooltip.model';

/**
 * The wrapper form of the tooltip: `<uni-tooltip label="…">…</uni-tooltip>`.
 *
 * @deprecated Use the `[uni-tooltip]` attribute on the element itself
 * (`<button uni-tooltip="…">`). A wrapper becomes the child of the layout it
 * is placed in, in place of the control it wraps, and cannot go where the DOM
 * allows only certain children. It will be removed in the next major version.
 * The behavior is the same code as the directive's.
 */
@Component({
  selector: 'uni-tooltip',
  template: `<ng-content />`,
  providers: [{ provide: COMPONENT_NAME, useValue: 'tooltip' }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'className()' },
})
export class UniTooltipComponent extends BaseComponent<UniTooltipOptions> {
  hoverDelay = input<number>(500);
  label = input.required<string>();
  placement = input<Placement>('top');
  inlineText = input<boolean>(false);

  /**
   * Turn the tooltip off without unwrapping its content: nothing shows, and
   * the wrapped control is no longer described by it.
   */
  disabled = input(false, { transform: booleanAttribute });

  private readonly tooltip = useTooltip({
    label: this.label,
    placement: this.placement,
    hoverDelay: this.hoverDelay,
    disabled: this.disabled,
    role: signal<UniTooltipRole>('description'),
  });

  /** The bubble's id. The bubble exists only once it has been shown. */
  readonly tooltipId = this.tooltip.tooltipId;

  protected readonly className = computed(() =>
    css(
      { display: 'inline-flex' },
      this.inlineText() && {
        cursor: 'help',
        textDecoration: 'underline',
        textDecorationStyle: 'dotted',
      }
    )
  );

  showTooltip(): void {
    this.tooltip.show();
  }

  hideTooltip(): void {
    this.tooltip.hide();
  }

  toggleTooltip(): void {
    this.tooltip.toggle();
  }
}
