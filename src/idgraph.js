// Tier R — RELATIONSHIP graph (id-ref SHAPE, never literal id strings).
//
// Two DOM trees link a label to its control via an id + a reference attribute
// (`for`, `aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-owns`).
// The LITERAL id value is almost never comparable across two independent
// renders: React/Base-UI's `useId()` mints a fresh non-deterministic string per
// render; a compiler emits its own deterministic hash; a hand-authored page
// might use "email-label". None of these will ever match char-for-char, and
// requiring them to would force a producer to fabricate a matching id purely to
// satisfy the comparison — that is gaming the tool, not fixing the UI.
//
// What actually matters, and what regressed repeatedly in the session this
// tool was built to formalize, is whether the REFERENCE EDGE exists at all:
// does *some* label reference *some* control, structurally, regardless of the
// literal string. This module builds that edge graph and diffs its SHAPE.

export const REFERENCE_ATTRS = ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns'];

/**
 * Assign every node a deterministic, order-stable SIGNATURE: `tag|role#n`,
 * where `n` is the occurrence index of that (tag,role) pair in document order.
 * Two structurally-corresponding nodes across independently-rendered trees get
 * the same signature as long as the trees have the same shape — which is
 * exactly the property Tier A (structure) already establishes upstream; this
 * reuses that same "compare by position-among-same-kind" idea for id edges.
 *
 * @param {Array<{tag:string, role?:string, id?:string}>} nodes
 * @returns {{sigs:string[], idToSig:Map<string,string>}}
 */
function signatureAll(nodes) {
  const counts = new Map();
  const sigs = [];
  const idToSig = new Map();
  for (const n of nodes) {
    const base = `${n.tag}|${n.role || ''}`;
    const idx = counts.get(base) || 0;
    counts.set(base, idx + 1);
    const sig = `${base}#${idx}`;
    sigs.push(sig);
    if (n.id) idToSig.set(n.id, sig);
  }
  return { sigs, idToSig };
}

/**
 * Build the reference-edge graph from a flat node list (document order).
 * @param {Array<{tag:string, role?:string, attrs?:Object, id?:string}>} nodes
 * @returns {{edges: Array<{from:string, attr:string, toSig:string}>,
 *   unresolvedRefs: Array<{from:string, attr:string, ref:string}>}}
 */
export function buildReferenceGraph(nodes) {
  const { sigs, idToSig } = signatureAll(nodes);
  const edges = [];
  const unresolvedRefs = [];
  nodes.forEach((n, i) => {
    const fromSig = sigs[i];
    const attrs = n.attrs || {};
    for (const attr of REFERENCE_ATTRS) {
      const raw = attrs[attr];
      if (!raw) continue;
      for (const ref of String(raw).trim().split(/\s+/).filter(Boolean)) {
        const toSig = idToSig.get(ref);
        if (toSig) edges.push({ from: fromSig, attr, toSig });
        else unresolvedRefs.push({ from: fromSig, attr, ref });
      }
    }
  });
  return { edges, unresolvedRefs };
}

/** Edge signature ignoring the literal target id — shape only. */
const edgeKey = (e) => `${e.from}--${e.attr}-->${e.toSig}`;

/**
 * Diff two reference graphs by SHAPE (from-signature, attr, to-signature),
 * never by literal id value. Both node lists must be in the SAME document
 * order convention (as produced by extract.js) for signatures to line up.
 *
 * @param {Array} nodesA @param {Array} nodesB
 * @returns {{pass:boolean, missingEdges:string[], extraEdges:string[],
 *   unresolvedInA:number, unresolvedInB:number}}
 */
export function diffReferenceGraph(nodesA, nodesB) {
  const ga = buildReferenceGraph(nodesA);
  const gb = buildReferenceGraph(nodesB);
  const keysA = new Set(ga.edges.map(edgeKey));
  const keysB = new Set(gb.edges.map(edgeKey));
  const missingEdges = [...keysA].filter((k) => !keysB.has(k));
  const extraEdges = [...keysB].filter((k) => !keysA.has(k));
  return {
    pass: missingEdges.length === 0 && extraEdges.length === 0,
    missingEdges,
    extraEdges,
    unresolvedInA: ga.unresolvedRefs.length,
    unresolvedInB: gb.unresolvedRefs.length,
  };
}
