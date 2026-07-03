# semantic-diff

Two fail-closed **accessibility/semantic** tiers that extend
[`@acoyfellow/visual-diff`](https://github.com/acoyfellow/visual-diff)'s
3-tier structure/style/pixel cascade to a **5-tier "means the same thing"
verdict** — because two renders can be pixel-perfect and structurally
identical while being functionally opposite to a screen reader.

| Tier | Name | What it checks | What it catches |
|------|------|----------------|-----------------|
| A–C | *(from visual-diff)* | structure / style / pixel | missing elements, wrong sizing/color, literal 1:1 pixels |
| **S** | Semantic | accessible name / description / state | a `Dialog` trigger silently missing `aria-expanded`, a checkbox's `aria-checked` flipped — same tag, same class, same pixels |
| **R** | Reference graph | id-reference SHAPE (`for`/`aria-labelledby`/…) | a `<label>` that stopped linking to its control — regardless of what the (non-comparable, framework-generated) literal id strings are |

`PASS = A AND B AND C AND S AND R`. No tier alone is honest — see
[visual-diff's own methodology](https://github.com/acoyfellow/visual-diff#why-a-cascade-the-methodology)
for why a fail-closed AND of independent tiers beats any single check,
including a human eyeball-glance.

## Why this exists

Built directly out of a real cross-framework UI-porting project (React →
Svelte/Vue/Solid), where the SAME class of defect kept slipping past a
pixel/structure-only comparison: a compiler-generated component that looked
and structured identically to its React reference, but had silently dropped
an ARIA attribute or a label↔control link. Each occurrence was found by hand,
fixed at the source, and then re-discovered the next time a similar bug
shipped — because nothing made the check itself reusable and runnable. This
library is that check, formalized, tested, and hardened against its own
failure modes (see `docs/explanation/limitations.md` — every gap found while
building this was recorded, not hidden).

## Install

```sh
npm install @acoyfellow/semantic-diff
# Tier X (real browser accessibility tree) and the examples need a pinned Chromium:
npx playwright install chromium
```

## Quick look

```js
import { semanticCascade } from '@acoyfellow/semantic-diff';

const golden = { elements: [{ tag: 'button', role: 'button', attrs: { 'aria-expanded': 'false' }, text: 'Add' }] };
const native = { elements: [{ tag: 'button', role: 'button', attrs: {}, text: 'Add' }] }; // aria-expanded dropped

const result = semanticCascade(golden, native);
result.pass;          // false
result.tiers;         // { A: true, B: true, C: null, S: false, R: true }
result.S.deltas;      // [{ kind: 'accessible-state', attr: 'aria-expanded', baseline: 'false', candidate: '(absent)' }]
```

`A` and `B` both say `true` — this pair really is structurally and
style-identical. `visual-diff` alone would report `pass: true` on it. Tier S
is the new coverage.

## Documentation ([Diátaxis](https://diataxis.fr/)-shaped)

- **Tutorials** (learning, start here) — [Getting started](docs/tutorials/getting-started.md)
- **How-to guides** (a specific goal)
  - [Catch a real id-linkage defect](docs/how-to/catch-id-linkage-defects.md)
  - [Extend an existing visual-diff cascade](docs/how-to/extend-visual-diff-cascade.md)
  - [Find the highest-leverage next fix](docs/how-to/find-highest-leverage-fix.md)
- **Reference** (API lookup)
  - [`cascade.js`](docs/reference/cascade.md) · [`semantic.js`/`axname.js`](docs/reference/semantic.md) · [`idgraph.js`](docs/reference/idgraph.md) · [`leverage.js`](docs/reference/leverage.md) · [`rules.js`](docs/reference/rules.md)
- **Explanation** (why it works this way)
  - [Why a semantic tier](docs/explanation/why-a-semantic-tier.md) · [Why leverage ranking](docs/explanation/why-leverage-ranking.md) · [Why a normalization registry](docs/explanation/normalization-registry.md) · [Known limitations](docs/explanation/limitations.md)

## Proof, not just tests

- `npm test` — 39 unit tests across every module (`test/*.test.js`)
- `npm run experiments` — 5 hardening experiments, each with a committed
  receipt (`experiments/E-*/receipt.json`), designed to try to BREAK the
  tool, not just confirm it:
  - **E-REAL-DEFECT** — reproduces the actual Kumo-homepage defects this tool
    was built to formalize; proves `visual-diff` alone misses every one and
    `semantic-diff`'s S/R catches every one.
  - **E-ADVERSARIAL** — 6 cases designed to force false positives/negatives;
    found and honestly documented 2 real tradeoffs (see limitations doc)
    rather than hiding them.
  - **E-FALSE-POSITIVE** — stress-tests the id-normalization registry against
    22 real id strings observed in production; 0 false positives, 0 false
    negatives.
  - **E-LEVERAGE-SCALE** — reproduces the exact ~650-element homepage scale
    and failure shape from the source project; 100% top-bucket signal, 11ms.
  - **E-CDP-GROUND-TRUTH** — drives a real pinned Chromium and diffs the pure
    `axname.js` algorithm against the browser's own computed accessibility
    tree; found and documented a genuine role-awareness gap.
- `npm run proof` — drives a real browser end-to-end and emits a viewable
  `examples/out/REPORT.html`.

## Design principles (inherited from visual-diff, applied one tier up)

1. **Fail-closed AND.** A new tier joins the cascade as another hard
   requirement, never a soft score.
2. **Sanity-anchor everything.** Every capability ships proven against a
   known-pass AND a known-broken pair.
3. **Receipts, not vibes.** Every claim in this README is backed by a
   committed receipt or a passing test, not an assertion.
4. **Every suppression is logged.** The normalization registry never hides
   what it ignores or why.
5. **Framework-agnostic + lightweight.** Zero new required runtime
   dependencies beyond `@acoyfellow/visual-diff` itself; the browser tier is
   optional and lazy.

## License

MIT
