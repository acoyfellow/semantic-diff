# Reference: `leverage.js`

## `editScript(a, b)`

Full LCS edit script (not prefix-scan) between two flat node lists, aligned by
`(tag|role)` signature.

**Returns** `Array<{ op: 'match'|'insert'|'delete', a?: Object, b?: Object }>`

- `match` — the same signature exists at corresponding positions in both lists
- `delete` — a node in `a` (baseline) with no correspondence in `b` (candidate is missing it)
- `insert` — a node in `b` (candidate) with no correspondence in `a` (candidate has an extra node)

## `rankByLeverage(a, b)`

Clusters adjacent same-direction ops from the FULL (unfiltered) edit script
into **runs** — a contiguous multi-node subtree removed/added as one unit
(e.g. an icon = `<svg><path>`) is one run, not one bucket per child tag.
Buckets runs by fingerprint (the ordered sequence of member signatures) and
ranks by total node coverage (`count * nodesPerRun`), descending.

**Returns**

```ts
{
  totalEdits: number,   // total node-level insert/delete operations
  totalRuns: number,    // total contiguous runs after clustering
  ranked: Array<{
    fingerprint: string,   // e.g. "delete:[svg|<button,path|<svg]"
    count: number,         // how many times this exact run recurs
    nodesPerRun: number,   // nodes covered per occurrence
    sample: { op: string, members: Object[] },
  }>,
}
```

`ranked[0]` is always the highest-leverage next fix.

## Known limitations

Adjacency clustering has a real, documented tradeoff — two genuinely distinct
single-node bugs sitting next to each other with nothing matched between them
merge into one run. See
[Explanation: limitations — leverage ranking](../explanation/limitations.md#leverage-ranking)
and the regression tests in `test/leverage.test.js` / adversarial case A5 in
`experiments/E-ADVERSARIAL/`.
