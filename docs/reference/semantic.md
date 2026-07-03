# Reference: `semantic.js` (Tier S) and `axname.js`

## `diffSemantic(baseline, candidate)`

Aligns `baseline.elements` and `candidate.elements` by `(tag|role)` LCS
(same alignment strategy as visual-diff's own Tier B), then for every aligned
pair diffs:

- **accessible name** (`accessibleName()`) — hard failure on mismatch
- **accessible name SOURCE** — a WARNING (not a failure) when the resolved
  name is identical but computed via a different mechanism on each side
- **accessible description** (`accessibleDescription()`) — hard failure on mismatch
- **accessible state** (`accessibleState()`, the `STATE_ATTRS` list) — hard
  failure on any attribute value mismatch, including present-vs-absent

**Returns**

```ts
{
  pass: boolean,
  deltas: Array<{ kind: 'accessible-name'|'accessible-description'|'accessible-state',
    tag, role, attr?, baseline, candidate }>,
  warnings: Array<{ kind: 'accessible-name-source', tag, role, name,
    baselineSource, candidateSource }>,
}
```

## `accessibleName(node, byId)`

A simplified [W3C accname](https://www.w3.org/TR/accname-1.2/) subset. Precedence:

1. `aria-labelledby` (resolved against `byId`, space-separated ids concatenated)
2. `aria-label`
3. `implicitLabelText` (native `<label>` self-labeling)
4. element text content — **only** for `button`/`a` tags
5. `title` attribute

**Known gap (found via `experiments/E-CDP-GROUND-TRUTH`):** this precedence
order is only correct for roles that participate in name-from-content/title in
real browsers (form controls, buttons, links, headings). For a plain
`role=generic` container, a real browser computes `title` (and even element
text content) as the accessible **description**, not the name, leaving name
empty. `axname.js` does not yet have a role-aware table for this — see
[Explanation: limitations](../explanation/limitations.md#axname-role-awareness).

## `accessibleDescription(node, byId)`

Same resolution as `aria-labelledby`, but for `aria-describedby` only (matches
the real accname description algorithm's simpler precedence).

## `accessibleState(node)`

Extracts only `STATE_ATTRS` (`aria-checked`, `aria-expanded`, `aria-selected`,
`aria-pressed`, `aria-current`, `aria-disabled`, `aria-hidden`, `aria-invalid`,
`aria-required`, `aria-readonly`, `aria-busy`) — never styling or layout attrs.
