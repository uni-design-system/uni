import type {
  Border,
  ContainerColorToken,
  Motion,
  Radius,
  Shadow,
  TextRole,
} from '@uni-design-system/uni-core';

export interface UniTooltipOptions {
  /** Named motion primitive for the fade in and out. Defaults to `notification`. */
  motion?: Motion;
  color?: ContainerColorToken;
  border?: Border;
  borderRadius?: Radius;
  shadow?: Shadow;
  typeface: TextRole;
}

/**
 * What a tooltip is to the control it sits on, for assistive technology.
 *
 * - `description` (default): the text describes the control, in addition to
 *   its name. Right for a hint: "Save draft" on a button labeled "Save".
 * - `label`: the text *is* the control's name. Right for an icon-only button
 *   that has no other name.
 * - `none`: sighted users only. Right when the control already says the same
 *   words — a truncated label shown in full — where a description would only
 *   make a screen reader say it twice.
 */
export type UniTooltipRole = 'description' | 'label' | 'none';
