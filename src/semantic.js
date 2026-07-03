// Tier S — SEMANTIC (accessible name / description / state diff).
//
// Aligns two node lists by the same (tag|role) LCS alignment strategy as
// visual-diff's Tier B (style), then diffs the ACCESSIBLE identity of each
// aligned pair: name, name SOURCE, description, and aria/native state. This is
// the tier that catches "looks and structures identically, means something
// different to a screen reader" — the exact class of defect this project's
// session hit repeatedly (aria-expanded silently dropped, aria-checked
// flipped, a label's accessible name computed from the wrong source).
//
// Fail-closed AND term: pass requires every aligned pair's name+description+
// state to agree. A name-SOURCE mismatch (e.g. baseline resolves via
// aria-labelledby, candidate resolves the SAME literal text via title) is
// reported as a WARNING (not itself a pass/fail defect — the perceived name is
// identical) but is real, actionable drift worth surfacing.

import { accessibleName, accessibleDescription, accessibleState } from './axname.js';

const sig = (n) => `${n.tag}|${n.role || ''}`;

/** Same LCS alignment as visual-diff's Tier B — kept local to avoid a hard dependency. */
function alignLCS(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = sig(a[i]) === sig(b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (sig(a[i]) === sig(b[j])) { pairs.push([a[i], b[j]]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

function byIdMap(nodes) {
  const map = new Map();
  for (const n of nodes) if (n.id) map.set(n.id, n);
  return map;
}

/**
 * Tier S semantic diff.
 * @param {{elements:Array}} baseline  normalized render with per-node id/attrs/text
 * @param {{elements:Array}} candidate
 * @returns {{pass:boolean, deltas:Array, warnings:Array}}
 */
export function diffSemantic(baseline, candidate) {
  const a = baseline.elements || [];
  const b = candidate.elements || [];
  const byIdA = byIdMap(a);
  const byIdB = byIdMap(b);
  const pairs = alignLCS(a, b);

  const deltas = [];
  const warnings = [];

  for (const [ba, ca] of pairs) {
    const nameA = accessibleName(ba, byIdA);
    const nameB = accessibleName(ca, byIdB);
    if (nameA.name !== nameB.name) {
      deltas.push({
        kind: 'accessible-name', tag: ba.tag, role: ba.role,
        baseline: nameA.name, candidate: nameB.name,
      });
    } else if (nameA.name !== null && nameA.source !== nameB.source) {
      warnings.push({
        kind: 'accessible-name-source', tag: ba.tag, role: ba.role,
        name: nameA.name, baselineSource: nameA.source, candidateSource: nameB.source,
      });
    }

    const descA = accessibleDescription(ba, byIdA);
    const descB = accessibleDescription(ca, byIdB);
    if (descA.description !== descB.description) {
      deltas.push({
        kind: 'accessible-description', tag: ba.tag, role: ba.role,
        baseline: descA.description, candidate: descB.description,
      });
    }

    const stateA = accessibleState(ba);
    const stateB = accessibleState(ca);
    const keys = new Set([...Object.keys(stateA), ...Object.keys(stateB)]);
    for (const key of keys) {
      if (stateA[key] !== stateB[key]) {
        deltas.push({
          kind: 'accessible-state', tag: ba.tag, role: ba.role, attr: key,
          baseline: stateA[key] ?? '(absent)', candidate: stateB[key] ?? '(absent)',
        });
      }
    }
  }

  return { pass: deltas.length === 0, deltas, warnings };
}
