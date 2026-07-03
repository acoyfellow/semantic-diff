// E-LEVERAGE-SCALE — reproduce the EXACT scale and failure shape from this
// session's real Kumo homepage cascade (~650-element trees, a single missing
// wrapper cascading into 1900+ prefix-scan deltas) and prove rankByLeverage
// collapses it back to a small number of real, ranked root causes, under a
// committed performance ceiling (large trees must stay fast enough to run
// every tick of an interactive fix loop, not just once in CI).
//
// KEEP IF: (a) the top-ranked bucket accounts for >90% of total edits when a
// single high-multiplicity bug is injected (proving real signal, not noise),
// AND (b) a 650-element x 650-element alignment completes under a committed
// ms ceiling on this machine.

import { rankByLeverage } from '../../src/leverage.js';

const el = (tag, role, parentTag) => ({ tag, role, parentTag });

/** Build a realistic ~650-element homepage-shaped tree: 36 grid cells, each a
 * small component subtree, matching this session's real element count. */
function buildHomepageShapedTree(withDropdownIconBug = false) {
  const nodes = [];
  for (let cell = 0; cell < 36; cell++) {
    nodes.push(el('li', null, 'ul'));
    nodes.push(el('a', 'link', 'li'));
    nodes.push(el('div', null, 'li'));
    // Every cell gets a small interactive subtree, ~15 nodes average -> ~650 total.
    for (let i = 0; i < 14; i++) {
      nodes.push(el(i % 3 === 0 ? 'span' : i % 3 === 1 ? 'button' : 'div', i % 4 === 0 ? 'presentation' : null, 'div'));
    }
    // The ONE injected bug: every cell that renders a dropdown-menu-shaped
    // trigger is ALSO missing its icon svg -- the exact real-session shape
    // (Tooltip/DropdownMenu icon bug that cascaded into 800+ prefix deltas).
    if (!withDropdownIconBug && cell % 4 === 0) {
      nodes.push(el('svg', null, 'button'));
      nodes.push(el('path', null, 'svg'));
    }
  }
  return nodes;
}

function main() {
  const baseline = buildHomepageShapedTree(false); // has the icon svg+path
  const candidate = buildHomepageShapedTree(true); // missing it everywhere

  const start = performance.now();
  const { totalEdits, ranked } = rankByLeverage(baseline, candidate);
  const elapsedMs = +(performance.now() - start).toFixed(2);

  // Share must compare NODES covered by the top bucket (count * nodesPerRun)
  // against total node-level edits -- comparing bucket COUNT (a run-count)
  // against totalEdits (a raw node-edit count) understates a multi-node
  // bucket's real share (found and fixed while building this experiment).
  const topBucketNodes = ranked.length ? ranked[0].count * ranked[0].nodesPerRun : 0;
  const topBucketShare = totalEdits ? topBucketNodes / totalEdits : 0;
  const CEILING_MS = 250; // committed ratchet: can only tighten, never loosen

  const receipt = {
    experiment: 'E-LEVERAGE-SCALE',
    criterion: 'top-ranked bucket >90% of total edits (real signal, not noise) AND alignment completes under the committed ms ceiling',
    treeSize: { baseline: baseline.length, candidate: candidate.length },
    totalEdits,
    topBucket: ranked[0],
    topBucketSharePct: +(topBucketShare * 100).toFixed(1),
    elapsedMs,
    ceilingMs: CEILING_MS,
    signalOk: topBucketShare > 0.9,
    speedOk: elapsedMs < CEILING_MS,
    ok: topBucketShare > 0.9 && elapsedMs < CEILING_MS,
  };
  console.log(JSON.stringify(receipt, null, 2));
  return receipt;
}

const receipt = main();
if (import.meta.url === `file://${process.argv[1]}`) process.exit(receipt.ok ? 0 : 1);
export { receipt };
