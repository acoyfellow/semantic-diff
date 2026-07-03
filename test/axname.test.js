// axname.js — accname precedence order, verified against the exact defects
// this project's session hit: aria-labelledby resolution, native label
// self-labeling, and the "title used as if it were a label" misranking.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accessibleName, accessibleDescription, accessibleState } from '../src/axname.js';

test('aria-labelledby wins over everything else and resolves to the referenced text', () => {
  const byId = new Map([['lbl1', { text: 'Email' }]]);
  const node = { tag: 'input', attrs: { 'aria-labelledby': 'lbl1', 'aria-label': 'ignored', title: 'also ignored' } };
  const { name, source } = accessibleName(node, byId);
  assert.equal(name, 'Email');
  assert.equal(source, 'aria-labelledby');
});

test('aria-labelledby resolves MULTIPLE space-separated ids, concatenated in order', () => {
  const byId = new Map([
    ['a', { text: 'First' }],
    ['b', { text: 'Second' }],
  ]);
  const node = { tag: 'input', attrs: { 'aria-labelledby': 'a b' } };
  assert.equal(accessibleName(node, byId).name, 'First Second');
});

test('aria-label is used when no aria-labelledby is present', () => {
  const node = { tag: 'button', attrs: { 'aria-label': 'Close dialog' } };
  const { name, source } = accessibleName(node, new Map());
  assert.equal(name, 'Close dialog');
  assert.equal(source, 'aria-label');
});

test('native <label> self-labeling: implicitLabelText wins over element text', () => {
  const node = { tag: 'span', implicitLabelText: 'Max bandwidth', text: 'ignored' };
  const { name, source } = accessibleName(node, new Map());
  assert.equal(name, 'Max bandwidth');
  assert.equal(source, 'native-label');
});

test('button/link text content is used as a last-resort real name', () => {
  const node = { tag: 'button', attrs: {}, text: 'Click me!' };
  const { name, source } = accessibleName(node, new Map());
  assert.equal(name, 'Click me!');
  assert.equal(source, 'text-content');
});

test('title is ranked LAST — the real misranking this tool must be able to name', () => {
  // A div with ONLY a title attribute (no labelledby/label/text) falls back to
  // title, correctly ranked below every real labeling mechanism.
  const node = { tag: 'div', attrs: { title: 'What is Kumo?' } };
  const { name, source } = accessibleName(node, new Map());
  assert.equal(name, 'What is Kumo?');
  assert.equal(source, 'title-attribute');
});

test('no labeling mechanism present -> name is null, not a fabricated guess', () => {
  const node = { tag: 'div', attrs: {} };
  assert.deepEqual(accessibleName(node, new Map()), { name: null, source: null });
});

test('accessibleDescription resolves aria-describedby the same way as labelledby', () => {
  const byId = new Map([['desc1', { text: 'Must be a valid email address' }]]);
  const node = { tag: 'input', attrs: { 'aria-describedby': 'desc1' } };
  assert.deepEqual(accessibleDescription(node, byId), { description: 'Must be a valid email address', source: 'aria-describedby' });
});

test('accessibleState extracts only the ARIA/native STATE attrs, not styling', () => {
  const node = { tag: 'button', attrs: { 'aria-expanded': 'false', 'aria-checked': 'true', class: 'ignored', style: 'ignored' } };
  assert.deepEqual(accessibleState(node), { 'aria-expanded': 'false', 'aria-checked': 'true' });
});
