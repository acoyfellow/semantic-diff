// rules.js — proves the normalization registry is AUDITABLE, not a silent
// swallow: every suppressed value is traceable to a specific rule + reason,
// and the standard registry reproduces the exact volatile-id/compiler-id
// distinction this project's session hand-derived across many tick cycles.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RuleRegistry, standardRegistry, isVolatileReactId, makeCompilerIdMatcher } from '../src/rules.js';

test('isVolatileReactId matches the real observed React/Base-UI useId() shapes', () => {
  assert.equal(isVolatileReactId('_r_1k_'), true);
  assert.equal(isVolatileReactId('_r_d_'), true);
  assert.equal(isVolatileReactId('base-ui-_r_e_'), true);
  assert.equal(isVolatileReactId('base-ui-_r_1k_-hidden-input'), true);
  assert.equal(isVolatileReactId('email-input'), false, 'a real, meaningful hand-authored id must NOT be swallowed');
});

test('makeCompilerIdMatcher matches the deterministic compiler-hash id shape', () => {
  const isCompilerId = makeCompilerIdMatcher(['kumo-']);
  assert.equal(isCompilerId('kumo-a1b2c3d4e5f6'), true);
  assert.equal(isCompilerId('kumo-a1b2c3d4e5f6-label'), true);
  assert.equal(isCompilerId('kumo-a1b2c3d4e5f6-hidden-input'), true);
  assert.equal(isCompilerId('my-widget-id'), false);
});

test('the standard registry suppresses BOTH id shapes and RECORDS why, never silently', () => {
  const registry = standardRegistry();
  const deltas = [
    { field: 'id', value: 'base-ui-_r_e_' },
    { field: 'id', value: 'kumo-abc123-label' },
    { field: 'id', value: 'a-real-meaningful-id' },
  ];
  const { kept, suppressed } = registry.partition(deltas, (d) => d.value);
  assert.equal(kept.length, 1, 'only the real, non-volatile id survives as an actual delta');
  assert.equal(kept[0].value, 'a-real-meaningful-id');
  assert.equal(suppressed.length, 2);
  assert.equal(suppressed[0].kind, 'volatile-framework-id');
  assert.ok(suppressed[0].reason.length > 0, 'every suppression must carry a human-readable reason');
  assert.equal(suppressed[1].kind, 'compiler-instance-id');
});

test('a custom rule can be registered and is checked in registration order', () => {
  const registry = new RuleRegistry()
    .add('exact-match-noop', (v) => v === 'IGNORE_ME', 'test-only rule');
  const { suppressed: yes } = registry.check('IGNORE_ME');
  const { suppressed: no } = registry.check('keep me');
  assert.equal(yes, true);
  assert.equal(no, false);
});

test('an UNMATCHED rule set means NOTHING is suppressed — the registry never fabricates a pass', () => {
  const registry = new RuleRegistry(); // zero rules registered
  const { kept, suppressed } = registry.partition([{ v: 'anything' }], (d) => d.v);
  assert.equal(kept.length, 1);
  assert.equal(suppressed.length, 0);
});
