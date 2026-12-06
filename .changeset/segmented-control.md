---
'@uni-design-system/uni-angular': minor
'@uni-design-system/uni-core': minor
---

New `uni-segmented-control`: a radio group drawn as one pill, for a short set
of exclusive choices shown side by side.

- Takes `options` as `Option<T>` (plus an optional `symbolName`, and
  `labelHidden` for a symbol-only option) and holds one `value` of `T | null`.
  It implements `FormValueControl<T | null>`, so it binds with `[formField]` or
  `[(value)]`.
- A `role="radiogroup"` named by its required `label` (`labelHidden` keeps the
  name without drawing it), with one tab stop. Arrow keys move the choice and
  the focus together and wrap, Home and End go to the ends, disabled options
  are skipped, and Left / Right follow `dir="rtl"`.
- One thumb slides to the chosen option on the `control` motion token and the
  label color turns with it. It is placed without animation on first render, on
  resize, when the options change, and under reduced motion.
- `fullWidth` fills the container with equal-width options. Labels never wrap:
  when the track cannot fit they truncate and show their full text in a
  `uni-tooltip`, on hover and on keyboard focus.
- Sizes `sm`, `md` and `lg` (22, 26 and 32px): the text button's heights at
  `sm` and `md`, the input's at `lg`.
- New `segmentedControl` theme entry in uni-core: `trackColor`, `border`,
  `borderRadius`, `thumbColor`, `thumbShadow`, `textColor`, `activeTextColor`,
  `typeface`, `inset`, `padding`, `gap`, `motion`, `hoverMotion`,
  `labelTextRole`, `labelTextColor` and `labelGap`.

`uni-tooltip`: new `disabled` input. While set, nothing shows and the wrapped
control is no longer described by the bubble, so a tooltip that applies only
some of the time can stay wrapped around its control.
