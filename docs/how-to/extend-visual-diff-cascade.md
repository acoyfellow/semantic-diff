# How to extend an existing visual-diff cascade with semantic-diff

**Goal:** you already have `@acoyfellow/visual-diff` wired into a project
(a route-cascade, a CI reftest, a component sweep) and want the additional S/R
tiers without rewriting your extraction pipeline.

## 1. Extend your extraction to carry the extra fields

`semantic-diff`'s tiers need `id`, `text`, and `implicitLabelText` on top of
whatever `visual-diff`'s own `walkExpression()` already collects. The
shipped `semanticWalkExpression()` produces exactly those fields from the same
kind of in-page walk:

```js
import { semanticWalkExpression } from '@acoyfellow/semantic-diff';

const semanticResult = await browser.send('Runtime.evaluate', {
  expression: semanticWalkExpression('#mount'),
  returnByValue: true,
});

// Merge into the SAME render object visual-diff already produced:
const render = { ...visualDiffRender, elements: semanticResult.result.value.elements };
```

If you already have a custom extractor (not visual-diff's), just make sure it
attaches to each element in `elements`:

- `id` — the element's real DOM id, if any
- `text` — the element's own (non-descendant) text content
- `implicitLabelText` — set on a control when it is wrapped by a `<label>`
  (the accname "self-label" case)
- `attrs` — must include the reference attrs (`for`, `aria-labelledby`,
  `aria-describedby`, `aria-controls`, `aria-owns`) and the state attrs (see
  `STATE_ATTRS` in `axname.js`)

## 2. Swap `cascade()` for `semanticCascade()`

```diff
- import { cascade } from '@acoyfellow/visual-diff';
+ import { semanticCascade } from '@acoyfellow/semantic-diff';

- const result = cascade(baseline, candidate, opts);
+ const result = semanticCascade(baseline, candidate, opts);
```

The return shape is a strict superset — every field `cascade()` returned is
still there (`A`, `B`, `C`, `tiers.A/B/C`), plus `S`, `R`, and `tiers.S/R`.
Nothing that already read `result.pass` or `result.tiers.A` needs to change;
`result.pass` now additionally requires S and R to hold.

## 3. Extend your sanity-anchor set

If you already maintain a `sanityCheck()` anchor list, swap in
`semanticSanityCheck()` — same anchor shape, same `{ok, results, violations}`
return:

```diff
- import { sanityCheck } from '@acoyfellow/visual-diff';
+ import { semanticSanityCheck } from '@acoyfellow/semantic-diff';
```

Add at least one anchor per new tier so a regression in S or R fails your own
sanity check, not just silently ships:

```js
{ name: 'aria-expanded-regression', expect: 'broken', baseline: goldenBtn, candidate: brokenBtn }
```

## 4. Normalize framework-internal ids explicitly

If your project compares across frameworks that mint non-deterministic ids
(React/Base-UI's `useId()`), register the standard rule set so those literal
strings never produce a false failure, while every suppression stays logged
and auditable:

```js
import { standardRegistry } from '@acoyfellow/semantic-diff';
const registry = standardRegistry({ idPrefixes: ['kumo-', 'my-compiler-'] });
```

## See also

- [Reference: cascade.js](../reference/cascade.md)
- [Explanation: why a normalization registry, not ad-hoc string matching](../explanation/normalization-registry.md)
