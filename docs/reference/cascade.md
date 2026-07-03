# Reference: `cascade.js`

## `semanticCascade(baseline, candidate, opts?)`

Runs `visual-diff`'s own `cascade()` (tiers A/B/C) plus two additional
fail-closed AND terms:

| Param | Type | Description |
|---|---|---|
| `baseline` | `Render` | normalized render (visual-diff shape + semantic-diff's `id`/`text`/`implicitLabelText` fields) |
| `candidate` | `Render` | same shape |
| `opts.baselinePng` | `PNG?` | forwarded to visual-diff's Tier C |
| `opts.candidatePng` | `PNG?` | forwarded to visual-diff's Tier C |
| `opts.style` | `Object?` | forwarded to visual-diff's Tier B |
| `opts.pixels` | `Object?` | forwarded to visual-diff's Tier C |

**Returns**

```ts
{
  pass: boolean,       // A && B && (C ?? true) && S && R
  A, B, C,              // visual-diff's own tier results, untouched
  S: { pass, deltas, warnings },
  R: { pass, missingEdges, extraEdges, unresolvedInA, unresolvedInB },
  tiers: { A: boolean, B: boolean, C: boolean|null, S: boolean, R: boolean },
}
```

## `semanticSanityCheck(anchors, opts?)`

Same shape and semantics as visual-diff's own `sanityCheck()`, applied to the
5-tier verdict.

```ts
anchors: Array<{
  name: string,
  expect: 'pass' | 'broken',
  baseline: Render, candidate: Render,
  baselinePng?: PNG, candidatePng?: PNG,
}>
```

**Returns** `{ ok: boolean, results: Array, violations: string[] }`.

## `visualSanityCheck`

Re-exported directly from `@acoyfellow/visual-diff` for convenience when a
caller wants the 3-tier-only sanity check without a second import.
