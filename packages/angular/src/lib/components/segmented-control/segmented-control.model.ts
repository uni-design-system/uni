import type {
  Border,
  ColorKey,
  Motion,
  OptionalSize,
  Radius,
  Shadow,
  Typeface,
} from '@uni-design-system/uni-core';
import type { Option } from '../../cdk';

/**
 * One choice in a `uni-segmented-control`: the `Option<T>` that `uni-select`
 * and `uni-combobox` take, plus an optional leading symbol.
 *
 * `label` stays required even for a symbol-only option, because it is the
 * option's accessible name. `description` and `labelStyle` are ignored: a
 * segment is one line in the theme's type.
 */
export interface UniSegmentedControlOption<T = unknown> extends Option<T> {
  /** Material Symbols name drawn before the label. Decorative; the label names the option. */
  symbolName?: string;
  /**
   * Draw only the symbol. The label stays in the DOM as the accessible name
   * and is shown as the option's tooltip. Ignored without a `symbolName`.
   */
  labelHidden?: boolean;
}

/**
 * Theme-level options for `uni-segmented-control`, resolved by token name.
 * Geometry (`height`, the label's side `padding`, an optional `fontSize`)
 * comes from the theme entry's `sizes` block.
 */
export interface UniSegmentedControlOptions {
  /** Track fill. */
  trackColor?: ColorKey;
  /** Track outline, as a border primitive token. */
  border?: Border;
  /** Corner radius of the track and of the thumb inside it. Defaults to `max`. */
  borderRadius?: Radius;
  /** Fill of the thumb behind the chosen option. Defaults to `primary`. */
  thumbColor?: ColorKey;
  /** Optional shadow under the thumb, as a shadow primitive token. */
  thumbShadow?: Shadow;
  /** Label color of the options that are not chosen. */
  textColor?: ColorKey;
  /** Label color of the chosen option; pair it with `thumbColor`. */
  activeTextColor?: ColorKey;
  /** Option label typography. Its own role, so it need not follow the button's. */
  typeface?: Typeface;
  /** Space between the track's edge and the thumb, as a spacing token. */
  inset?: OptionalSize;
  /**
   * Space either side of an option's label, as a spacing token. Unset reads
   * the active size's `padding` from the theme's `sizes` block.
   */
  padding?: OptionalSize;
  /** Space between options, as a spacing token. */
  gap?: OptionalSize;
  /** Motion token for the thumb's slide and the label color crossfade. Defaults to `control`. */
  motion?: Motion;
  /** Motion token for the hover tint on an option that is not chosen. Defaults to `snap`. */
  hoverMotion?: Motion;
  /** Typeface role for the control's own label, drawn above the track. Defaults to `label`. */
  labelTextRole?: Typeface;
  /** Ink for the control's own label. Unset inherits the surrounding on-color. */
  labelTextColor?: ColorKey;
  /** Space between the control's label and the track, as a spacing token. */
  labelGap?: OptionalSize;
}
