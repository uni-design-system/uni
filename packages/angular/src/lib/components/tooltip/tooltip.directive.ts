import { booleanAttribute, computed, Directive, input } from '@angular/core';
import { css } from '@emotion/css';
import type { Placement } from '../../cdk';
import { useTooltip } from './tooltip.controller';
import type { UniTooltipRole } from './tooltip.model';

/**
 * A brief message shown beside the element it is on, on hover and on keyboard
 * focus: `<button uni-tooltip="Save draft">`.
 *
 * An attribute, so the element stays exactly where it is: still the direct
 * child of its flex or grid parent, still a valid child of a table row, a
 * list or a button group. Nothing is added to the DOM until the tooltip is
 * first shown.
 *
 * Every input but the text is prefixed, because they share a namespace with
 * the element's own (`disabled` on a button is the button's).
 */
@Directive({
  selector: '[uni-tooltip]',
  host: { '[class]': 'className()' },
})
export class UniTooltipDirective {
  /** The text, via the selector attribute: `uni-tooltip="Save draft"`. */
  readonly label = input.required<string>({ alias: 'uni-tooltip' });

  /** Side of the element the bubble opens on; flips at the viewport's edge. */
  readonly tooltipPlacement = input<Placement>('top');

  /** Milliseconds the pointer must rest before the bubble shows. Keyboard focus shows it at once. */
  readonly tooltipDelay = input(500);

  /**
   * Turn the tooltip off without removing the attribute: nothing shows, and
   * the element is no longer described or named by it. For a tooltip that
   * applies only some of the time, such as the full text of a truncated label.
   */
  readonly tooltipDisabled = input(false, { transform: booleanAttribute });

  /**
   * What the text is to the element for assistive technology: its
   * `description` (default), its `label`, or `none` when the element already
   * says the same words.
   */
  readonly tooltipRole = input<UniTooltipRole>('description');

  /** Mark a phrase in running text as having a tooltip, with a dotted underline. */
  readonly tooltipInline = input(false, { transform: booleanAttribute });

  private readonly tooltip = useTooltip({
    label: this.label,
    placement: this.tooltipPlacement,
    hoverDelay: this.tooltipDelay,
    disabled: this.tooltipDisabled,
    role: this.tooltipRole,
  });

  /** The bubble's id. The bubble exists only once it has been shown. */
  readonly tooltipId = this.tooltip.tooltipId;

  protected readonly className = computed(() =>
    this.tooltipInline()
      ? css({ cursor: 'help', textDecoration: 'underline', textDecorationStyle: 'dotted' })
      : ''
  );

  showTooltip(): void {
    this.tooltip.show();
  }

  hideTooltip(): void {
    this.tooltip.hide();
  }
}
