// semantic.js — Tier S: the exact defect class this project's session found
// live and by hand (aria-expanded silently dropped on a DropdownMenu trigger,
// aria-checked flipped on a checkbox) must be caught even when structure and
// pixels are identical.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffSemantic } from '../src/semantic.js';

test('identical accessible name/state across aligned elements passes', () => {
  const baseline = { elements: [{ tag: 'button', role: 'button', attrs: { 'aria-expanded': 'false' }, text: 'Add' }] };
  const candidate = { elements: [{ tag: 'button', role: 'button', attrs: { 'aria-expanded': 'false' }, text: 'Add' }] };
  const r = diffSemantic(baseline, candidate);
  assert.equal(r.pass, true);
  assert.deepEqual(r.deltas, []);
});

test('a silently-dropped aria-expanded is caught as a real state delta (the DropdownMenu/Dialog defect)', () => {
  const baseline = { elements: [{ tag: 'button', role: 'button', attrs: { 'aria-expanded': 'false' }, text: 'Add' }] };
  const candidate = { elements: [{ tag: 'button', role: 'button', attrs: {}, text: 'Add' }] };
  const r = diffSemantic(baseline, candidate);
  assert.equal(r.pass, false);
  assert.equal(r.deltas.length, 1);
  assert.equal(r.deltas[0].kind, 'accessible-state');
  assert.equal(r.deltas[0].attr, 'aria-expanded');
  assert.equal(r.deltas[0].baseline, 'false');
  assert.equal(r.deltas[0].candidate, '(absent)');
});

test('a flipped aria-checked is caught even though the pair looks pixel-identical (the checkbox regression class)', () => {
  const baseline = { elements: [{ tag: 'span', role: 'checkbox', attrs: { 'aria-checked': 'true' } }] };
  const candidate = { elements: [{ tag: 'span', role: 'checkbox', attrs: { 'aria-checked': 'false' } }] };
  const r = diffSemantic(baseline, candidate);
  assert.equal(r.pass, false);
  assert.equal(r.deltas[0].kind, 'accessible-state');
});

test('accessible NAME mismatch is a hard fail-closed delta', () => {
  const baseline = { elements: [{ tag: 'button', role: 'button', attrs: {}, text: 'Email' }] };
  const candidate = { elements: [{ tag: 'button', role: 'button', attrs: {}, text: 'E-mail Address' }] };
  const r = diffSemantic(baseline, candidate);
  assert.equal(r.pass, false);
  assert.equal(r.deltas[0].kind, 'accessible-name');
});

test('same accessible NAME from a DIFFERENT source is a WARNING, not a failure (perceived name is identical)', () => {
  const byId = () => new Map();
  const baseline = { elements: [{ tag: 'div', attrs: { 'aria-labelledby': 'nope' }, implicitLabelText: 'What is Kumo?' }] };
  const candidate = { elements: [{ tag: 'div', attrs: { title: 'What is Kumo?' } }] };
  // Force the same resolved name via implicitLabelText path on baseline vs
  // title-attribute fallback on candidate.
  const b = { elements: [{ tag: 'div', attrs: {}, implicitLabelText: 'What is Kumo?' }] };
  const c = { elements: [{ tag: 'div', attrs: { title: 'What is Kumo?' } }] };
  const r = diffSemantic(b, c);
  assert.equal(r.pass, true, 'perceived name is identical -> must not fail the gate');
  assert.equal(r.warnings.length, 1);
  assert.equal(r.warnings[0].kind, 'accessible-name-source');
  assert.equal(r.warnings[0].baselineSource, 'native-label');
  assert.equal(r.warnings[0].candidateSource, 'title-attribute');
});

test('accessible DESCRIPTION mismatch is caught', () => {
  const baseline = { elements: [
    { tag: 'p', role: null, id: 'd1', text: 'Real error text' },
    { tag: 'input', role: 'textbox', attrs: { 'aria-describedby': 'd1' } },
  ] };
  const candidate = { elements: [
    { tag: 'p', role: null, id: 'd1', text: 'Real error text' },
    { tag: 'input', role: 'textbox', attrs: {} },
  ] };
  const r = diffSemantic(baseline, candidate);
  assert.equal(r.pass, false);
  assert.ok(r.deltas.some((d) => d.kind === 'accessible-description'));
});
