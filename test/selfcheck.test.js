// selfcheck.js — proves the SSR-vs-hydration precondition gate: a framework
// whose SSR snapshot disagrees with its own live post-hydration DOM must be
// flagged BEFORE it is ever trusted as ground truth for a cross-framework
// comparison. This directly formalizes a real mistake made twice in the
// session that motivated this tool.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selfCheckHydration } from '../src/selfcheck.js';

function render(elements, tagHistogram, controlTags = {}) {
  return {
    tagHistogram,
    hasSvg: !!tagHistogram.svg,
    control: { tag: elements[0]?.tag, role: elements[0]?.role, descendantCount: Object.keys(controlTags).length, tags: controlTags },
    elements,
  };
}

test('SSR snapshot that matches live hydrated DOM is trustworthy', () => {
  const els = [{ tag: 'label', role: null, id: 'l1', attrs: {} }, { tag: 'input', role: 'textbox', id: 'i1', attrs: { 'aria-labelledby': 'l1' } }];
  const ssr = render(els, { label: 1, input: 1 });
  const hydrated = render(els, { label: 1, input: 1 });
  const r = selfCheckHydration({ ssr, hydrated });
  assert.equal(r.pass, true);
  assert.equal(r.verdict, 'trustworthy-ssr');
});

test('SSR snapshot missing the id-linkage the LIVE hydrated DOM actually has -- the real Base-UI useId() timing gap this session hit -- must FAIL, not be trusted', () => {
  const ssrEls = [{ tag: 'label', role: null, attrs: {} }, { tag: 'input', role: 'textbox', attrs: {} }]; // no ids yet (pre-hydration)
  const hydratedEls = [{ tag: 'label', role: null, id: 'l1', attrs: {} }, { tag: 'input', role: 'textbox', id: 'i1', attrs: { 'aria-labelledby': 'l1' } }];
  const ssr = render(ssrEls, { label: 1, input: 1 });
  const hydrated = render(hydratedEls, { label: 1, input: 1 });
  const r = selfCheckHydration({ ssr, hydrated });
  assert.equal(r.pass, false, 'must NOT treat this SSR snapshot as trustworthy ground truth');
  assert.equal(r.verdict, 'ssr-diverges-from-hydration');
  assert.equal(r.reference.pass, false, 'the id-reference SHAPE only exists post-hydration -- Tier R must catch it');
});

test('a genuinely broken hydration (missing element) also fails via the reused structure tier', () => {
  const ssr = render(
    [{ tag: 'span', role: 'checkbox', attrs: {} }, { tag: 'svg' }],
    { span: 1, svg: 1 },
    { span: 1, svg: 1 },
  );
  const hydrated = render(
    [{ tag: 'span', role: 'checkbox', attrs: {} }],
    { span: 1 },
    { span: 1 },
  );
  const r = selfCheckHydration({ ssr, hydrated });
  assert.equal(r.pass, false);
  assert.equal(r.structure.missingSvg, true);
});
