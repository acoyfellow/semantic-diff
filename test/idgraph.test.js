// idgraph.js — Tier R proves it compares SHAPE, never literal id strings. This
// is the exact property this project's session needed and lacked: a label<->
// control link that exists identically in both trees but under two totally
// different literal id values must PASS, while a link that is structurally
// ABSENT on one side must FAIL — regardless of what the ids happen to be.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReferenceGraph, diffReferenceGraph } from '../src/idgraph.js';

test('an identical id-ref SHAPE passes even with completely different literal id strings', () => {
  const golden = [
    { tag: 'label', role: null, id: 'base-ui-_r_e_', attrs: {} },
    { tag: 'input', role: 'textbox', id: 'base-ui-_r_d_', attrs: { 'aria-labelledby': 'base-ui-_r_e_' } },
  ];
  const native = [
    { tag: 'label', role: null, id: 'kumo-abc123-label', attrs: {} },
    { tag: 'input', role: 'textbox', id: 'kumo-abc123', attrs: { 'aria-labelledby': 'kumo-abc123-label' } },
  ];
  const r = diffReferenceGraph(golden, native);
  assert.equal(r.pass, true, JSON.stringify(r));
});

test('a genuinely MISSING label<->control link fails, even though ids on the remaining nodes still match by shape', () => {
  const golden = [
    { tag: 'label', role: null, id: 'a', attrs: {} },
    { tag: 'input', role: 'textbox', id: 'b', attrs: { 'aria-labelledby': 'a' } },
  ];
  const brokenNative = [
    { tag: 'label', role: null, id: 'x', attrs: {} }, // label exists...
    { tag: 'input', role: 'textbox', id: 'y', attrs: {} }, // ...but nothing references it
  ];
  const r = diffReferenceGraph(golden, brokenNative);
  assert.equal(r.pass, false);
  assert.equal(r.missingEdges.length, 1);
  assert.equal(r.extraEdges.length, 0);
});

test('an EXTRA link the golden does not have is flagged too (not just missing)', () => {
  const golden = [
    { tag: 'span', role: 'checkbox', id: 'c1', attrs: {} },
  ];
  const nativeWithExtraLink = [
    { tag: 'label', role: null, id: 'lbl', attrs: {} },
    { tag: 'span', role: 'checkbox', id: 'c1', attrs: { 'aria-labelledby': 'lbl' } },
  ];
  const r = diffReferenceGraph(golden, nativeWithExtraLink);
  assert.equal(r.pass, false);
  assert.equal(r.extraEdges.length, 1);
});

test('multiple same-signature nodes are distinguished by document-order occurrence index', () => {
  const nodes = [
    { tag: 'label', role: null, id: 'l1', attrs: {} },
    { tag: 'input', role: 'textbox', id: 'i1', attrs: { 'aria-labelledby': 'l1' } },
    { tag: 'label', role: null, id: 'l2', attrs: {} },
    { tag: 'input', role: 'textbox', id: 'i2', attrs: { 'aria-labelledby': 'l2' } },
  ];
  const { edges } = buildReferenceGraph(nodes);
  assert.equal(edges.length, 2);
  // Second input references the SECOND label occurrence, not the first.
  assert.equal(edges[0].from, 'input|textbox#0');
  assert.equal(edges[0].toSig, 'label|#0');
  assert.equal(edges[1].from, 'input|textbox#1');
  assert.equal(edges[1].toSig, 'label|#1');
});

test('a reference to an id that does not exist anywhere is recorded as unresolved, not silently dropped', () => {
  const nodes = [{ tag: 'input', role: 'textbox', attrs: { 'aria-labelledby': 'ghost-id' } }];
  const { edges, unresolvedRefs } = buildReferenceGraph(nodes);
  assert.equal(edges.length, 0);
  assert.equal(unresolvedRefs.length, 1);
  assert.equal(unresolvedRefs[0].ref, 'ghost-id');
});
