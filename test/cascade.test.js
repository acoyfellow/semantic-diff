// cascade.js — proves semanticCascade is genuinely ADDITIVE: it never weakens
// visual-diff's own A/B/C verdict, and a pair that passes A/B/C but fails on
// accessible semantics must still fail the OVERALL cascade (the exact gap this
// tool exists to close — visual-diff alone would have said PASS).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { semanticCascade, semanticSanityCheck } from '../src/cascade.js';

function baseRender(overrides = {}) {
  return {
    tagHistogram: { button: 1 },
    roles: { button: 1 },
    hasSvg: false,
    control: { tag: 'button', role: 'button', descendantCount: 0, tags: {} },
    elements: [{ tag: 'button', role: 'button', attrs: { 'aria-expanded': 'false' }, text: 'Add' }],
    ...overrides,
  };
}

test('an identical pair passes ALL FIVE tiers', () => {
  const r = semanticCascade(baseRender(), baseRender());
  assert.equal(r.pass, true);
  assert.deepEqual(r.tiers, { A: true, B: true, C: null, S: true, R: true });
});

test('A/B/C-identical but aria-expanded silently dropped: visual-diff alone would PASS, semanticCascade must FAIL', () => {
  const baseline = baseRender();
  const candidate = baseRender({
    elements: [{ tag: 'button', role: 'button', attrs: {}, text: 'Add' }], // aria-expanded missing
  });
  const r = semanticCascade(baseline, candidate);
  assert.equal(r.tiers.A, true, 'structure (tag histogram) is untouched by this defect');
  assert.equal(r.tiers.B, true, 'no style properties changed');
  assert.equal(r.tiers.S, false, 'Tier S must catch the dropped aria-expanded');
  assert.equal(r.pass, false, 'the OVERALL cascade must fail even though A/B/C alone would not catch this');
});

test('a broken id-reference SHAPE fails Tier R even when every other tier passes', () => {
  const baseline = baseRender({
    elements: [
      { tag: 'label', role: null, id: 'l1', attrs: {} },
      { tag: 'input', role: 'textbox', id: 'i1', attrs: { 'aria-labelledby': 'l1' } },
    ],
    tagHistogram: { label: 1, input: 1 },
    control: { tag: 'input', role: 'textbox', descendantCount: 0, tags: {} },
  });
  const candidate = baseRender({
    elements: [
      { tag: 'label', role: null, id: 'x1', attrs: {} },
      { tag: 'input', role: 'textbox', id: 'x2', attrs: {} }, // link dropped
    ],
    tagHistogram: { label: 1, input: 1 },
    control: { tag: 'input', role: 'textbox', descendantCount: 0, tags: {} },
  });
  const r = semanticCascade(baseline, candidate);
  assert.equal(r.tiers.R, false);
  assert.equal(r.pass, false);
});

test('semanticSanityCheck holds on a known-pass anchor and a known-broken anchor', () => {
  const identicalPair = baseRender();
  const brokenPair = baseRender({ elements: [{ tag: 'button', role: 'button', attrs: {}, text: 'Add' }] });
  const { ok, results } = semanticSanityCheck([
    { name: 'identical', expect: 'pass', baseline: identicalPair, candidate: identicalPair },
    { name: 'dropped-aria-expanded', expect: 'broken', baseline: identicalPair, candidate: brokenPair },
  ]);
  assert.equal(ok, true, JSON.stringify(results));
});

test('semanticSanityCheck FAILS CLOSED when an anchor expectation is violated (the sanity check itself must not lie)', () => {
  const identicalPair = baseRender();
  const { ok, violations } = semanticSanityCheck([
    // Wrong expectation on purpose: an identical pair claimed as "broken".
    { name: 'mislabeled', expect: 'broken', baseline: identicalPair, candidate: identicalPair },
  ]);
  assert.equal(ok, false);
  assert.equal(violations.length, 1);
});
