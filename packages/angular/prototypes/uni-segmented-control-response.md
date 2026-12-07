# Response: `uni-segmented-control`, and a tooltip directive that came out of it

**For:** Wellsourced
**From:** Uni Design System dev team
**Re:** `uni-segmented-control-cr.md`
**Date:** 2026-12-06

Accepted and built. `uni-segmented-control` ships in the next minor, 11.15.0,
for Angular. Every base requirement is in, and so is every motion suggestion.
The name is yours. Seven things differ from what you wrote, listed in §3, and
React parity is deferred.

Building it also exposed a problem in `uni-tooltip` that affects your 24 uses
of it, so §5 is worth reading even if you skip the rest.

---

## 1. What you get

```html
<uni-segmented-control
  label="Background"
  [options]="[
    { label: 'Photo', value: 'photo' },
    { label: 'On the paper', value: 'paper' },
    { label: 'Fade in', value: 'fade' }
  ]"
  [(value)]="background"
/>
```

`import { UniSegmentedControlComponent } from '@uni-design-system/uni-angular';`
It is also in `UNI_FORMS`.

| Requirement | Shipped |
|---|---|
| Options as `Option<T>` | Yes, plus `symbolName` and `labelHidden` per option (§3) |
| `value: T \| null` as `FormValueControl<T \| null>` | Yes: `[formField]` or `[(value)]` |
| `disabled` for the control and per option | Yes |
| Required `label`, with a way to keep it for assistive technology only | Yes: `labelHidden` |
| `radiogroup` / `radio` with `aria-checked` | Yes |
| Roving tabindex; first enabled option when nothing is chosen | Yes |
| Arrows move choice and focus, wrap; Home / End; disabled skipped; RTL | Yes. Left and Right mirror under `dir="rtl"`; Up and Down do not |
| Clicking the chosen option does nothing | Yes |
| Content-sized, never wider than the container | Yes |
| `fullWidth` with equal-width options | Yes |
| One line, ellipsis, full text as a tooltip, no wrap or scroll | Yes, with a real tooltip that keyboard users reach too (§3) |
| Leading symbol; icon-only options that need a label | Yes (§3) |
| `sm` and `md`, aligned with the input and the text button | `sm`, `md` and `lg` (§3) |
| Theme options | Yes (§4) |
| Label typeface as its own option | Yes: `typeface`, default `label` |
| Shared focus ring, on the focused option inside the track | Yes |
| Disabled through `disabled-surface` / `on-disabled-surface`, same size | Yes |

The value is matched to an option with `Object.is`. A value that matches no
option shows nothing chosen; the control never rewrites your model to fit the
options.

## 2. Motion

All of your suggestions, as written:

- **One thumb that slides**, `transform` and `width`, on the `control` token
  (300ms ease), the token the toggle's knob and the radio's dot use.
- **Label color crossfades** on the same token.
- **Hover** tint on an unchosen option on `snap` (120ms).
- **No ripple** in the track.
- **No motion on first paint**, and none for a change made while the control
  was not displayed.
- **Resize, font load and option changes** place the thumb at once.
- **`prefers-reduced-motion`** switches everything at once.
- **A held arrow key** queues nothing: the thumb is one element on a CSS
  transition, so each move retargets it from wherever it has got to.
- **The focus ring is not animated.** The transitions are scoped by property.

Until the thumb has been measured, the chosen option carries the same fill
itself, so there is never a frame without a selection.

Both tokens are theme options (`motion`, `hoverMotion`), so you can retime the
control without touching the shared tokens. `snap` is now in the `MotionName`
type as well; it was a base token already but missing from the type.

## 3. Where it differs from the request

| You asked for | Shipped | Why |
|---|---|---|
| `symbol` on the option | `symbolName` | The name alert, snackbar, menu item and tag already use |
| Icon-only options | `labelHidden: true` on an option that has a `symbolName` | `label` stays required by the type, so the accessible name cannot be left out. It is also the option's tooltip |
| `padding` | `inset` and `padding` | Two distances: track edge to thumb, and either side of a label |
| Tooltip on a truncated label | `uni-tooltip`, only while the label is cut | A native `title` never reaches keyboard users. It opens below the track when the control's label is drawn, above when it is hidden |
| Heights that match the input and the text button | `sm` 22 and `md` 26 match the button; `lg` 32 matches the input | The button's `lg` is 36 and the input is 32, so one size cannot match both. `lg` is the default |
| `thumbColor` | A theme option only; `variant` is not read | A default `variant` of `primary` would have made the theme option do nothing |
| React parity | Deferred | React has only the switch today |

Also added, unrequested: `thumbShadow` (for a `surface` thumb on a tinted
track), `labelTextRole`, `labelTextColor` and `labelGap` for the control's own
label.

## 4. Theming it to your look

Defaults, under `segmentedControl` in the theme:

```ts
options: {
  trackColor: 'surface-variant',
  border: undefined,
  borderRadius: 'max',
  thumbColor: 'primary',
  thumbShadow: undefined,
  textColor: 'on-surface-variant',
  activeTextColor: 'on-primary',
  typeface: 'label',
  inset: 'xxs',
  gap: 'none',
  motion: 'control',
  hoverMotion: 'snap',
  labelTextRole: 'label',
  labelGap: 'xs',
},
sizes: {
  sm: { height: 22, padding: 10, fontSize: 12 },
  md: { height: 26, padding: 12, fontSize: 13 },
  lg: { height: 32, padding: 14 },
},
```

For your 13px sentence case: `md` is already 13px, and `typeface` is its own
role, so nothing inherits the button's capitalization. If you want 13px at
`lg` as well, add `fontSize: 13` to that size, or point `typeface` at a role
of your own.

## 5. Tooltip: use the attribute

Putting a tooltip on each option showed what the wrapper costs: a
`<uni-tooltip>` element becomes the child of whatever layout it is in, in place
of the control it wraps, and it cannot go where the DOM allows only certain
children. So there is now a directive:

```html
<!-- before -->
<uni-tooltip label="Duplicate" placement="bottom" [hoverDelay]="300">
  <button icon-button symbolName="content_copy"></button>
</uni-tooltip>

<!-- after -->
<button icon-button symbolName="content_copy"
  uni-tooltip="Duplicate" tooltipPlacement="bottom" [tooltipDelay]="300"></button>
```

| Wrapper input | Directive |
|---|---|
| `label` | the value of `uni-tooltip` |
| `placement` | `tooltipPlacement` |
| `hoverDelay` | `tooltipDelay` |
| `inlineText` | `tooltipInline` |
| (new) | `tooltipDisabled` |
| (new) | `tooltipRole`: `description` (default), `label`, `none` |

`tooltipRole="label"` is the one to look at for your icon-only buttons: the
tooltip becomes the button's accessible name instead of a description added
to one.

**`<uni-tooltip>` still works in 11.15.0 and is deprecated; it goes in the next
major.** It now runs on the directive's code, which changes two things you
could notice today:

- The bubble is created when first shown and is no longer a child of the
  wrapper. A test that looks for `[role="tooltip"]` inside the wrapper needs
  to look in the document instead.
- `aria-describedby` points at a hidden description element, not at the
  bubble. The text announced is the same.

Three things the directive does that the wrapper never did, and the wrapper
now does too:

- **It stays hidden when a popover or dialog hands focus back.** A tooltip on
  the button that opens an overlay no longer reappears when the overlay closes
  and focus returns to that button. Hovering it, or tabbing away and back,
  shows it again. This applies to any native popover or dialog, including
  `uni-popover`, the dropdowns and `uni-dialog`.
- **It can share a trigger.** A tooltip and a popover or dropdown on the same
  element each keep their own anchor, so both position correctly, and both can
  be open at once.
- **A tooltip that is off costs nothing.** While `tooltipDisabled` has never
  been false, the element gets no listeners and no inline style. Putting one
  on every row or chip "in case it truncates" is fine.

Two related changes in the same release:

- **`uni-tag`:** an interactive tag with a `maxWidth` now shows its full label
  in a tooltip, on hover and on keyboard focus, in place of a native `title`.
  A static tag keeps the `title`, because it has no tab stop to show a tooltip
  from.
- **A fix:** after a scroll flipped a tooltip, popover or tour callout to its
  other side, the arrow could stay on the old side until the next scroll. It
  now follows on the next frame.

## 6. Replacing your three stand-ins

1. **`app-pill-select` (six uses):** a direct swap. Delete the component.
2. **The inspector's `role="radio"` groups and Pages | Items:** one
   `uni-segmented-control` per group. The label you already show beside each
   group becomes `label` with `labelHidden`. For Pages | Items, give each
   option a `symbolName` if you want the icons.
3. **Rows of `variant="segmented"` buttons with `aria-pressed`:** replace where
   the row is one choice. Keep `segmented` for true on/off toggles, as you
   planned.

In the inspector's narrow panel, `fullWidth` gives every option the same
width; `sm` or `md` is the size to use there.

## 7. What was and was not verified

Unit-tested: the ARIA contract, pointer and keyboard behavior including RTL,
the thumb's placement and when it animates, replacing the options array,
truncation tooltips, the motion tokens and the reduced-motion guard, and a
`[formField]` binding (value, touched, required).

Checked in Chrome:

- First paint without animation, the slide, and retargeting under repeated
  arrow keys.
- The 240px truncation case and its tooltips, below the track with the label
  drawn and above it with `labelHidden`.
- Resizing a `fullWidth` control with the middle option chosen: the thumb
  matched the option at each width, without animating.
- A tooltip on a `uni-popover` trigger: both anchored correctly, and no
  tooltip when the popover closed and focus came back.
- The tag tooltip on a truncated interactive tag.

Not verified, and worth running on your side:

- A screen reader: your "radio, 2 of 3, checked" check, and the three
  `tooltipRole` values if you adopt `label` on icon-only buttons.
- A tooltip on a button that opens a `uni-dialog`. The rule that keeps it
  hidden when focus returns was checked with a popover only.
- `disabled` coming from a field. It is tested as an input, not through
  `[formField]`.
- RTL in a real right-to-left page.
