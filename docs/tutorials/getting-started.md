# Getting started: catch your first "looks fine, means something different" bug

This tutorial walks through comparing two hand-written HTML snippets and watching
`semantic-diff` catch a defect that a pixel/structure-only tool would miss
entirely. By the end you will have run the full 5-tier cascade once, seen it
PASS on an identical pair, and seen it FAIL on a pair that is pixel-perfect but
accessibility-broken.

## 1. Install

```sh
npm install @acoyfellow/semantic-diff
# Tier C (pixels) and the browser extractor need a pinned Chromium:
npx playwright install chromium
```

## 2. Write two "renders"

A render is a plain object — `elements` is a flat list of nodes in document
order. You do not need a browser or a framework for this first pass:

```js
// baseline.js
export const baseline = {
  tagHistogram: { button: 1, span: 1 },
  control: { tag: 'button', role: 'button', descendantCount: 1, tags: { span: 1 } },
  hasSvg: false,
  elements: [
    { tag: 'button', role: 'button', attrs: { 'aria-expanded': 'false' }, text: 'Add' },
  ],
};
```

```js
// candidate.js — SAME class, SAME text, SAME pixels... but aria-expanded got dropped
export const candidate = {
  tagHistogram: { button: 1, span: 1 },
  control: { tag: 'button', role: 'button', descendantCount: 1, tags: { span: 1 } },
  hasSvg: false,
  elements: [
    { tag: 'button', role: 'button', attrs: {}, text: 'Add' },
  ],
};
```

## 3. Run the cascade

```js
import { semanticCascade } from '@acoyfellow/semantic-diff';
import { baseline } from './baseline.js';
import { candidate } from './candidate.js';

const result = semanticCascade(baseline, candidate);
console.log(result.tiers);
// { A: true, B: true, C: null, S: false, R: true }
console.log(result.pass); // false
console.log(result.S.deltas);
// [{ kind: 'accessible-state', tag: 'button', role: 'button',
//    attr: 'aria-expanded', baseline: 'false', candidate: '(absent)' }]
```

Notice: **A and B both say `true`** (structure and style are identical — this
IS a legitimately pixel-perfect pair). If you had only used `visual-diff`
directly, this pair would report `pass: true`. `semantic-diff`'s Tier S is what
catches the real defect.

## 4. Run it for real, in a browser

For a full worked example that drives an actual pinned Chromium, renders real
HTML, and produces a viewable `REPORT.html`, run the shipped self-proof:

```sh
npm run proof
open examples/out/REPORT.html
```

## Next steps

- [How to catch a real "id-linkage" defect](../how-to/catch-id-linkage-defects.md)
- [How to extend visual-diff's cascade with semantic-diff](../how-to/extend-visual-diff-cascade.md)
- [Reference: the 5-tier cascade](../reference/cascade.md)
- [Explanation: why accessible-name computation needs its own tier](../explanation/why-a-semantic-tier.md)
