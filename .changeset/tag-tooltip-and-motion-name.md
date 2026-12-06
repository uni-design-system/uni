---
'@uni-design-system/uni-angular': patch
'@uni-design-system/uni-core': patch
---

- `uni-tag`: an interactive chip with a `maxWidth` now shows its full label in
  a tooltip, on hover and on keyboard focus, in place of a native `title`. A
  static chip keeps the `title`, since it has no tab stop to show a tooltip
  from.
- `MotionName` now includes `snap`, which has been a base motion token since
  the slider used it.
- Docs: `ACCESSIBILITY.md` gains entries for Tabs and TagGroup, and the README
  and accessibility notes use `[formField]`, the Signal Forms directive's
  current name, where they still said `[field]`.
