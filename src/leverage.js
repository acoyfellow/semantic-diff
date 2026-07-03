// Leverage ranking — "which single fix collapses the most downstream noise?"
//
// A prefix-scan structural diff (find the FIRST divergence, stop) is what this
// project used by hand for most of a session (classify-deltas.mjs) and it
// worked, but it has a real failure mode: ONE wrapper-node bug (a missing
// portal, an extra div) shifts every subsequent index, making a single root
// cause look like hundreds of unrelated deltas. Twice this session, fixing one
// real structural bug collapsed 800+ line-item deltas into a handful.
//
// This module properly ALIGNS two node lists with an LCS edit script (insert /
// delete / match — not prefix-only), finds every real edit, then buckets edits
// by their STRUCTURAL FINGERPRINT (tag|role|parentTag) and ranks buckets by
// total downstream size. The top bucket is the highest-leverage next fix.

const sig = (n) => `${n.tag}|${n.role || ''}`;

/**
 * Full LCS edit script between two flat node lists (document order).
 * @returns {Array<{op:'match'|'insert'|'delete', a?:Object, b?:Object}>}
 *   insert = present only in `b` (candidate has an extra node);
 *   delete = present only in `a` (candidate is missing a node from baseline).
 */
export function editScript(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = sig(a[i]) === sig(b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (sig(a[i]) === sig(b[j])) { ops.push({ op: 'match', a: a[i], b: b[j] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ op: 'delete', a: a[i] }); i++; }
    else { ops.push({ op: 'insert', b: b[j] }); j++; }
  }
  while (i < n) { ops.push({ op: 'delete', a: a[i] }); i++; }
  while (j < m) { ops.push({ op: 'insert', b: b[j] }); j++; }
  return ops;
}

/**
 * A coarse "structural fingerprint" for a delete/insert op: the node's own
 * signature plus its `parentTag` if the extractor supplied one. Two edits
 * sharing a fingerprint are very likely the SAME root-cause bug repeated at
 * every occurrence (e.g. every dropdown's missing icon <svg>).
 */
function fingerprintOf(op) {
  const n = op.a || op.b;
  return `${op.op}:${sig(n)}${n.parentTag ? `<${n.parentTag}` : ''}`;
}

/**
 * CLUSTER adjacent same-direction ops into one "edit run" before fingerprinting.
 * A real root cause is very often a small SUBTREE removed/added as one unit
 * (e.g. an icon = <svg><path>), which the edit script naturally emits as
 * ADJACENT delete/insert ops of DIFFERENT (tag|role|parent) signatures. Fixing
 * one bug fixes the whole run, so the run — not each individual node inside
 * it — is the unit of leverage. A run's fingerprint is the ordered sequence of
 * its member signatures, so two occurrences of the SAME multi-node subtree
 * bug (e.g. every dropdown's missing svg+path) still bucket together.
 *
 * MUST be called on the FULL (unfiltered) edit script — `match` ops are the
 * separators that keep two structurally-DISTANT occurrences of the same
 * single-node bug from being merged into one giant run just because nothing
 * else changed between them. Filtering matches out first (a bug found and
 * fixed while building this experiment) destroys exactly that separation.
 *
 * @param {Array<{op:string, a?:Object, b?:Object}>} fullOps  includes 'match'
 * @returns {Array<{op:string, members:Array<Object>}>} only non-match runs
 */
function clusterAdjacentRuns(fullOps) {
  const runs = [];
  let current = null;
  for (const op of fullOps) {
    if (op.op === 'match') { current = null; continue; }
    if (current && current.op === op.op) {
      current.members.push(op.a || op.b);
    } else {
      current = { op: op.op, members: [op.a || op.b] };
      runs.push(current);
    }
  }
  return runs;
}

function runFingerprint(run) {
  return `${run.op}:[${run.members.map((n) => `${sig(n)}${n.parentTag ? `<${n.parentTag}` : ''}`).join(',')}]`;
}

/**
 * Rank edit-script buckets by size, descending — the highest-leverage next fix
 * is always ranked[0]. Adjacent same-direction edits are clustered into runs
 * first (see clusterAdjacentRuns), so a multi-node subtree bug (e.g. a missing
 * icon = svg+path together) is reported as ONE fingerprint, not split across
 * as many buckets as it has distinct child tags.
 *
 * @param {Array} a @param {Array} b
 * @returns {{totalEdits:number, totalRuns:number,
 *   ranked:Array<{fingerprint:string, count:number, nodesPerRun:number, sample:Object}>}}
 */
export function rankByLeverage(a, b) {
  const fullOps = editScript(a, b);
  const ops = fullOps.filter((o) => o.op !== 'match');
  const runs = clusterAdjacentRuns(fullOps);
  const buckets = new Map();
  for (const run of runs) {
    const fp = runFingerprint(run);
    if (!buckets.has(fp)) buckets.set(fp, { fingerprint: fp, count: 0, nodesPerRun: run.members.length, sample: run });
    buckets.get(fp).count++;
  }
  const ranked = [...buckets.values()].sort((x, y) => y.count * y.nodesPerRun - x.count * x.nodesPerRun);
  return { totalEdits: ops.length, totalRuns: runs.length, ranked };
}
