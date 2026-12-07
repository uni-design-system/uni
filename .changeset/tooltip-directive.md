---
'@uni-design-system/uni-angular': minor
---

New `[uni-tooltip]` directive: the tooltip as an attribute on the element
itself, `<button uni-tooltip="Saves without publishing">`.

- The element stays where it is in the layout and the DOM, so a tooltip can go
  on a flex or grid child, a button in a `uni-button-group`, or anywhere a
  wrapper element is not allowed.
- The bubble is built on first show, not kept in the DOM per tooltip, and is
  placed inside an enclosing dialog or popover so it works in a modal dialog.
- New `tooltipRole`: `description` (default), `label` for a control with no
  other name, or `none` when the control already says the same words.
- Other inputs: `tooltipPlacement`, `tooltipDelay`, `tooltipDisabled`,
  `tooltipInline`.
- The bubble can be hovered without closing, including across the gap between
  it and the element.
- A tooltip on a popover or dialog trigger stays hidden when that overlay
  closes and hands focus back, and one that is never enabled adds nothing to
  its element.

`<uni-tooltip>` is deprecated and will be removed in the next major version.
It keeps working on the same code. Two things change for it now: the bubble is
no longer a child of the wrapper (it is created on first show, in the top
layer's nearest container), and `aria-describedby` points at a hidden
description element instead of at the bubble.

`uni-segmented-control` uses the directive for truncated and symbol-only
options, so each option is again a direct child of the group.

cdk: `setAnchorName` now adds to an element's `anchor-name` list instead of
replacing it, and `clearAnchorName` takes the name to remove, so two panels
can anchor to one element. New `addDescription(element, text)` describes an
element through `aria-describedby` with text that is not on screen.
