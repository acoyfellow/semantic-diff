// leverage.js — proves the exact property this project's session discovered
// the hard way TWICE: a single wrapper/portal bug that shifts every downstream
// index must be identified as ONE high-leverage bucket, not hundreds of
// unrelated-looking prefix-scan deltas.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { editScript, rankByLeverage } from '../src/leverage.js';

const el = (tag, role = null, parentTag) => ({ tag, role, parentTag });

test('identical lists produce zero edits', () => {
  const a = [el('div'), el('span'), el('button')];
  const b = [el('div'), el('span'), el('button')];
  const { totalEdits } = rankByLeverage(a, b);
  assert.equal(totalEdits, 0);
});

test('a single missing wrapper element is ONE edit, not a cascade of unrelated diffs', () => {
  // baseline: div > [wrapper, a, b, c]      (4 elements)
  // candidate: div > [a, b, c]              (missing the wrapper, 3 elements)
  // A naive PREFIX-SCAN comparison would call every subsequent element a
  // "mismatch" once the wrapper shifts the index. The real edit distance is 1.
  const a = [el('div'), el('wrapper'), el('a'), el('b'), el('c')];
  const b = [el('div'), el('a'), el('b'), el('c')];
  const { totalEdits, ranked } = rankByLeverage(a, b);
  assert.equal(totalEdits, 1, 'edit distance must be exactly 1, not a cascade');
  assert.equal(ranked[0].fingerprint, 'delete:[wrapper|]');
  assert.equal(ranked[0].count, 1);
});

test('the SAME missing-icon bug repeated at every occurrence is ranked as ONE high-count bucket (the real leverage signal)', () => {
  // Three independent dropdown cells, each missing the SAME icon <svg>.
  const a = [
    el('button'), el('svg', null, 'button'), el('span'),
    el('button'), el('svg', null, 'button'), el('span'),
    el('button'), el('svg', null, 'button'), el('span'),
  ];
  const b = [
    el('button'), el('span'),
    el('button'), el('span'),
    el('button'), el('span'),
  ];
  const { ranked } = rankByLeverage(a, b);
  assert.equal(ranked[0].fingerprint, 'delete:[svg|<button]');
  assert.equal(ranked[0].count, 3, 'all 3 missing icons must bucket together as ONE fix, not 3 separate diffs');
});

test('editScript correctly classifies insert vs delete (not just "mismatch")', () => {
  const a = [el('div'), el('span')];
  const b = [el('div'), el('em'), el('span')]; // candidate has an EXTRA <em>
  const ops = editScript(a, b).filter((o) => o.op !== 'match');
  assert.equal(ops.length, 1);
  assert.equal(ops[0].op, 'insert');
  assert.equal(ops[0].b.tag, 'em');
});

test('a MULTI-NODE subtree bug (icon = svg+path together) repeated at multiple SEPARATED occurrences buckets as ONE fingerprint (regression test for a real clustering bug found while building this experiment)', () => {
  // Two occurrences of the SAME 2-node missing icon, separated by unrelated
  // matched content in between -- must NOT be treated as 4 separate 1-node
  // buckets, and must NOT be merged into one giant run across the matched gap.
  const a = [
    el('li'), el('button'), el('svg', null, 'button'), el('path', null, 'svg'), el('span'),
    el('li'), el('a'), // unrelated matched content in between
    el('li'), el('button'), el('svg', null, 'button'), el('path', null, 'svg'), el('span'),
  ];
  const b = [
    el('li'), el('button'), el('span'),
    el('li'), el('a'),
    el('li'), el('button'), el('span'),
  ];
  const { ranked, totalRuns } = rankByLeverage(a, b);
  assert.equal(totalRuns, 2, 'two SEPARATE occurrences of the run, not merged across the matched gap');
  assert.equal(ranked.length, 1, 'both occurrences of the identical 2-node subtree bucket into ONE fingerprint');
  assert.equal(ranked[0].count, 2);
  assert.equal(ranked[0].nodesPerRun, 2);
});

test('multiple DISTINCT bugs rank by their own leverage, highest first', () => {
  const a = [
    el('button'), el('svg', null, 'button'), // bug A: repeated 2x below
    el('button'), el('svg', null, 'button'),
    el('label'), el('input'),
  ];
  const b = [
    el('button'),
    el('button'),
    el('label'), el('input'), el('extra-span'), // bug B: 1 extra element
  ];
  const { ranked } = rankByLeverage(a, b);
  assert.equal(ranked[0].count, 2, 'the 2x-repeated svg bug must outrank the 1x extra-span bug');
  assert.ok(ranked[0].count >= ranked[1].count);
});
