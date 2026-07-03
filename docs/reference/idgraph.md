# Reference: `idgraph.js` (Tier R)

## `REFERENCE_ATTRS`

`['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns']`

## `buildReferenceGraph(nodes)`

Assigns every node a deterministic **signature** (`tag|role#occurrence-index`,
where the index counts occurrences of that `(tag,role)` pair in document
order), then builds the set of reference edges by resolving each
`REFERENCE_ATTRS` value against nodes' own `id` fields.

**Returns**

```ts
{
  edges: Array<{ from: string, attr: string, toSig: string }>,
  unresolvedRefs: Array<{ from: string, attr: string, ref: string }>,
}
```

`unresolvedRefs` records any reference attribute whose target id does not
exist anywhere in the node list — never silently dropped.

## `diffReferenceGraph(nodesA, nodesB)`

Diffs two reference graphs by **edge shape** (`from-signature`, `attr`,
`to-signature`) — never by literal id string. Two trees with completely
different id values but the same label↔control link topology pass.

**Returns**

```ts
{
  pass: boolean,
  missingEdges: string[],   // edges present in A, absent in B
  extraEdges: string[],     // edges present in B, absent in A
  unresolvedInA: number,
  unresolvedInB: number,
}
```

## Why signature-based, not literal-id-based

React/Base-UI's `useId()` mints a fresh non-deterministic id per render; a
compiler's own deterministic per-instance hash has no possible literal
counterpart in a framework using non-deterministic ids. Requiring literal
match would force a producer to fabricate a matching string purely to satisfy
the comparison — see [Explanation: why a semantic tier](../explanation/why-a-semantic-tier.md#id-comparison).
