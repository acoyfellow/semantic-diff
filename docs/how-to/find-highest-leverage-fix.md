# How to find the highest-leverage next fix in a large tree diff

**Goal:** you have two large, structurally-diverging trees (a full page, not a
single component) and want to know which SINGLE fix will collapse the most
downstream noise — instead of chasing the first difference you happen to spot.

## The problem this solves

A naive "find the first divergence" scan treats every element AFTER a single
missing wrapper as a separate, unrelated mismatch. Fixing that one wrapper can
collapse hundreds of reported "differences" at once — but a prefix scan alone
never tells you that in advance.

## Steps

```js
import { rankByLeverage } from '@acoyfellow/semantic-diff';

const { totalEdits, totalRuns, ranked } = rankByLeverage(baselineElements, candidateElements);

console.log(`${totalEdits} node-level edits across ${totalRuns} distinct runs`);
console.log('Fix this first:', ranked[0]);
// { fingerprint: 'delete:[svg|<button,path|<svg]', count: 9, nodesPerRun: 2, sample: {...} }
```

`ranked[0]` is always the highest-leverage next fix: the run (a contiguous
delete/insert of one or more nodes sharing a document position) that recurs
most often across the whole tree, weighted by how many nodes it removes/adds
each time it occurs.

## Reading the fingerprint

`delete:[svg|<button,path|<svg]` means: baseline has a 2-node run — an
`<svg>` inside a `<button>`, containing a `<path>` inside that `<svg>` — that
is entirely absent from the candidate, and this SAME 2-node shape recurs
`count` times across the tree. Fix the one thing that stops your component
from ever emitting that subtree, and (in the common case) most of `totalEdits`
disappears in your next diff run.

## Known limitations (read before trusting bucket COUNTS blindly)

- **Adjacent distinct bugs can merge.** If two genuinely unrelated single-node
  defects happen to sit next to each other in document order with nothing
  matched between them, they bucket as one run. This never affects the overall
  pass/fail verdict, because both defects are still caught by the edit script,
  but the bucket count can undercount how many distinct fixes are needed. See
  [Explanation: leverage-ranking tradeoffs](../explanation/limitations.md#leverage-ranking).
- **Repeated same-signature siblings can misattribute WHICH one changed** when
  an insertion lands among several elements sharing a signature. The verdict
  stays correct; the specific delta reported may point at the wrong sibling.
  See the same limitations doc.

## See also

- [Reference: leverage.js](../reference/leverage.md)
- [Explanation: why leverage ranking, not first-divergence](../explanation/why-leverage-ranking.md)
