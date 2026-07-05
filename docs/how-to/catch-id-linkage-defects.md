# How to catch a real id-linkage defect (label ↔ control)

**Goal:** confirm a `<label>` genuinely references its control (checkbox,
input, etc.) — regardless of what the literal id string is on either side.

## The problem this solves

Two independently-rendered trees (e.g. a React canonical vs a Svelte/Vue/Solid
port) will almost never share literal id strings: React/Base-UI's `useId()`
mints a fresh non-deterministic value every render (`_r_1k_`), while a
compiler typically emits its own deterministic hash (`kumo-a1b2c3-label`).
Comparing those strings literally is meaningless — but you still need to know
whether the LINK exists at all.

## Steps

1. Make sure your render's `elements` carry each node's own `id` (if it has
   one) and the reference attributes (`for`, `aria-labelledby`,
   `aria-describedby`, `aria-controls`, `aria-owns`):

   ```js
   const elements = [
     { tag: 'label', role: null, id: 'base-ui-_r_e_', attrs: {} },
     { tag: 'input', role: 'textbox', id: 'base-ui-_r_d_', attrs: { 'aria-labelledby': 'base-ui-_r_e_' } },
   ];
   ```

2. Diff the two trees' reference graphs directly:

   ```js
   import { diffReferenceGraph } from '@acoyfellow/semantic-diff';

   const result = diffReferenceGraph(goldenElements, nativeElements);
   // { pass, missingEdges: [...], extraEdges: [...], unresolvedInA, unresolvedInB }
   ```

3. Or let it ride inside the full cascade as Tier R (recommended — you get
   this check for free alongside every other tier):

   ```js
   import { semanticCascade } from '@acoyfellow/semantic-diff';
   const result = semanticCascade(golden, native);
   result.tiers.R; // false if the link is missing
   ```

## What counts as a match

`diffReferenceGraph` compares edges by **SHAPE**: `(from-node-signature,
reference-attribute, to-node-signature)`, where a signature is
`tag|role#occurrence-index` in document order — never the literal id string.
Two trees with completely different id values but the same label-to-control
link topology will pass.

## What counts as a real defect

- A `missingEdges` entry: golden links a label to a control; your candidate's
  matching label/control pair has no such reference at all.
- An `extraEdges` entry: your candidate references something golden does not
  (also worth investigating — it may be intentional, or it may be leftover
  cruft).

## Common mistake

Do not try to "fix" this by making your compiler emit the SAME literal id
string as the framework you're comparing against — that is architecturally
impossible when the other side uses a non-deterministic id generator, and
attempting it is exactly the kind of gaming this tool is designed to make
unnecessary. Fix the actual missing `for=`/`aria-labelledby=` attribute
instead; the literal string never needs to match.

## See also

- [Reference: idgraph.js](../reference/idgraph.md)
- [Explanation: why literal id comparison is impossible and wrong](../explanation/why-a-semantic-tier.md#id-comparison)
