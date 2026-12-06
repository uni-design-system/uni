# Segmented control — spec

- **Selector:** `uni-segmented-control`
- **Class:** `UniSegmentedControlComponent<T>`
- **Theme key:** `segmentedControl`
- **Source:** `src/lib/components/segmented-control/`
- **Requested by:** Wellsourced, `uni-segmented-control-cr.md` (2026-12-06)

## Where it sits

A radio group drawn as one pill: two to about six exclusive choices, side by
side, holding one value.

| Need | Component |
|---|---|
| Choose one value, short labels, one line | `uni-segmented-control` |
| Choose one value, long labels or many options | `uni-radio`, `uni-select` |
| Choose which panel is shown | `uni-tabs` (pill-shaped by theme if wanted) |
| Independent toggles or multiple selection | `uni-tag-group`, `uni-toggle` |

It is a new component and not a variant of `uni-radio`: radio is
`FormValueControl<string>` over native inputs, and the generic value, the
measured thumb and truncation do not fit that shape.

## Value model

- `options: readonly UniSegmentedControlOption<T>[]`, which is the cdk
  `Option<T>` plus `symbolName?` and `labelHidden?`. `description` and
  `labelStyle` are ignored.
- `value: T | null` as a `model`, matched to an option with `Object.is`.
  Implements `FormValueControl<T | null>`.
- A value that matches no option shows nothing chosen. The component never
  rewrites the value to fit the options; the model is the app's.
- Activating the chosen option does nothing. There is no way back to `null`
  from the UI.

## API

| Input | Type | Default | |
|---|---|---|---|
| `label` | `string` | required | Names the group; drawn above the track |
| `labelHidden` | `boolean` | `false` | Keep the name, do not draw it |
| `options` | `UniSegmentedControlOption<T>[]` | `[]` | |
| `value` | `T \| null` | `null` | Two-way |
| `size` | `'sm' \| 'md' \| 'lg'` | `'lg'` | 22 / 26 / 32px |
| `fullWidth` | `boolean` | `false` | Fill the container, equal-width options |
| `disabled` | `boolean` | `false` | |

Plus the standard form-control state block (`touched`, `touch`, `invalid`,
`dirty`, `required`, `ariaDescribedBy`).

## Interaction and ARIA

See the SegmentedControl entry in `ACCESSIBILITY.md`. In short: `radiogroup`
named by the label, `<button role="radio">` options, roving tabindex, arrows
choose and wrap, Home/End, disabled skipped, Left/Right mirrored in RTL.

## Motion

| What | Token | Notes |
|---|---|---|
| Thumb slide (`transform`, `width`) | `motion`, default `control` (300ms ease) | Same token as the toggle knob and radio dot |
| Label color | `motion` | Turns as the thumb arrives |
| Hover tint on an unchosen option | `hoverMotion`, default `snap` (120ms ease) | 8% of the label color |
| Focus ring | none | Transitions are scoped, never `all` |

- The thumb is one element placed by measuring the chosen option
  (`offsetLeft` / `offsetWidth`), so a second move retargets the first from
  wherever it has got to. A held arrow key queues nothing.
- Only a change of value slides. First render, a resize, a font load, new
  options, and a change made while the control was not displayed all place the
  thumb at once.
- All transitions sit behind `prefers-reduced-motion: no-preference`.
- Until the thumb is measured, the chosen option carries the same fill itself
  (`.unmeasured`), so there is no frame without a selection and the control
  still reads correctly where nothing can be measured.

## Where this differs from the change request

| Request | Shipped | Why |
|---|---|---|
| `symbol` on the option | `symbolName` | The name alert, snackbar, menu item and tag already use |
| Icon-only options | `labelHidden` on an option that has a `symbolName` | `label` stays required by the type, so the accessible name cannot be forgotten |
| `padding` theme option | `inset` (track edge to thumb) and `padding` (either side of a label) | Two different distances; `padding` defaults to the size block's value |
| Tooltip on truncated labels | `[uni-tooltip]` on every option, enabled only while the label is cut (and always for a symbol-only option), with `tooltipRole="none"` | Reaches keyboard users, which `title` does not, and the option already says the words so nothing is read twice |
| Heights line up with input and text button | `sm` 22 and `md` 26 match the button; `lg` 32 matches the input | The button's `lg` is 36 and the input is 32, so one size cannot match both |
| `thumbColor` | Theme option only; `variant` is not read | A default `variant` of `primary` would make the theme option inert, as it once did on the toggle |
| Not requested | `thumbShadow`, `hoverMotion`, `labelTextRole`, `labelTextColor`, `labelGap` | A `surface` thumb with a shadow is a common look; the rest follow radio and toggle |

## Out of scope

Multiple selection, a "none" option, vertical layout, per-instance color
inputs, React parity.
