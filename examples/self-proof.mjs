// SELF-PROOF: drive the 5-tier cascade (visual-diff's A/B/C + semantic-diff's
// S/R) through a pinned Playwright Chromium and emit a human-viewable
// REPORT.html. The sanity-anchor pattern applied to this library itself:
//
//   - "identical"        : byte-for-byte the baseline           -> expect PASS
//   - "a11y-broken"       : LOOKS pixel-identical, dropped aria-expanded
//                           (visual-diff alone would say PASS)  -> expect BROKEN
//   - "unlinked-checkbox" : LOOKS pixel-identical, missing the
//                           label<->checkbox aria-labelledby link -> expect BROKEN
//
// The proof exits non-zero unless every anchor's verdict matches its
// expectation. Framework-agnostic — plain HTML, no framework involved.

import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openBrowser, loadAndExtract } from '@acoyfellow/visual-diff';
import { semanticCascade } from '../src/cascade.js';
import { semanticWalkExpression } from '../src/extract.js';
import { renderSemanticReport } from '../src/report.js';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const TMP = fileURLToPath(new URL('./out/.tmp/', import.meta.url));
mkdirSync(OUT, { recursive: true });

const VIEW = { width: 360, height: 140 };

// A dropdown-trigger-shaped card: real defect class found and fixed on the
// Kumo homepage this tool was built to formalize.
const BASELINE = `
<div style="font-family:sans-serif;display:inline-flex;align-items:center;gap:8px;padding:12px 16px">
  <button type="button" aria-haspopup="menu" aria-expanded="false" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;border:1px solid #d0d7de;background:#fff;font-size:14px">
    <svg width="14" height="14" viewBox="0 0 256 256" aria-hidden="true"><path d="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z" fill="#1f2328"/></svg>
    <span>Add</span>
  </button>
</div>`;

const IDENTICAL = BASELINE;

// LOOKS pixel-identical (same class, same box, same text) -- aria-expanded is
// silently missing. visual-diff's A/B/C alone cannot see this; Tier S must.
const A11Y_BROKEN = `
<div style="font-family:sans-serif;display:inline-flex;align-items:center;gap:8px;padding:12px 16px">
  <button type="button" aria-haspopup="menu" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;border:1px solid #d0d7de;background:#fff;font-size:14px">
    <svg width="14" height="14" viewBox="0 0 256 256" aria-hidden="true"><path d="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z" fill="#1f2328"/></svg>
    <span>Add</span>
  </button>
</div>`;

// A checkbox card exercising Tier R: LOOKS pixel-identical, but the
// label<->control aria-labelledby link is missing (functionally unlabeled).
const CHECKBOX_BASELINE = `
<div style="font-family:sans-serif;display:inline-flex;align-items:center;gap:8px;padding:12px 16px">
  <label id="lbl1" style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
    <span role="checkbox" aria-checked="true" aria-labelledby="lbl1" style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:5px;background:#2563eb">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6 L5 9 L10 3" fill="none" stroke="#fff" stroke-width="2"/></svg>
    </span>
    <span>Max bandwidth</span>
  </label>
</div>`;

const CHECKBOX_UNLINKED = `
<div style="font-family:sans-serif;display:inline-flex;align-items:center;gap:8px;padding:12px 16px">
  <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
    <span role="checkbox" aria-checked="true" style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:5px;background:#2563eb">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6 L5 9 L10 3" fill="none" stroke="#fff" stroke-width="2"/></svg>
    </span>
    <span>Max bandwidth</span>
  </label>
</div>`;

async function extractSemantic(browser, html, name) {
  const { struct, png } = await loadAndExtract(browser, html, { tmpDir: TMP, name, viewport: VIEW });
  const semanticResult = await browser.send('Runtime.evaluate', {
    expression: semanticWalkExpression('#mount'),
    returnByValue: true,
  });
  return { render: { ...struct, elements: semanticResult.result.value.elements }, png };
}

async function main() {
  const browser = await openBrowser({ viewport: VIEW });
  const cards = [];
  const anchors = [];
  try {
    const base = await extractSemantic(browser, BASELINE, 'baseline');

    for (const [name, html, expect] of [
      ['identical (expect PASS)', IDENTICAL, 'pass'],
      ['a11y-broken: aria-expanded silently dropped, pixel-identical (expect BROKEN)', A11Y_BROKEN, 'broken'],
    ]) {
      const cand = await extractSemantic(browser, html, name.split(' ')[0]);
      const result = semanticCascade(base.render, cand.render, { baselinePng: base.png, candidatePng: cand.png });
      cards.push({ name, result });
      anchors.push({ name, expect, verdict: result.pass ? 'pass' : 'broken' });
      console.log(`${name} -> ${result.pass ? '1:1 PASS' : 'BROKEN'}  tiers=${JSON.stringify(result.tiers)}`);
    }

    const cbBase = await extractSemantic(browser, CHECKBOX_BASELINE, 'checkbox-baseline');
    for (const [name, html, expect] of [
      ['checkbox unlinked: aria-labelledby dropped, pixel-identical (expect BROKEN)', CHECKBOX_UNLINKED, 'broken'],
    ]) {
      const cand = await extractSemantic(browser, html, name.split(' ')[0]);
      const result = semanticCascade(cbBase.render, cand.render, { baselinePng: cbBase.png, candidatePng: cand.png });
      cards.push({ name, result });
      anchors.push({ name, expect, verdict: result.pass ? 'pass' : 'broken' });
      console.log(`${name} -> ${result.pass ? '1:1 PASS' : 'BROKEN'}  tiers=${JSON.stringify(result.tiers)}`);
    }
  } finally {
    browser.close();
  }

  const html = renderSemanticReport(cards);
  const reportPath = `${OUT}/REPORT.html`;
  writeFileSync(reportPath, html);
  console.log(`\nReport: ${reportPath}`);

  const violations = anchors.filter((a) => a.verdict !== a.expect);
  if (violations.length) {
    console.error('SELF-PROOF FAILED — anchors did not hold:');
    for (const v of violations) console.error(`  ${v.name}: expected ${v.expect}, got ${v.verdict}`);
    process.exit(1);
  }
  console.log('SELF-PROOF OK — identical PASSED; both a11y-only and reference-only defects were FLAGGED even though visual-diff\'s own A/B/C alone would have missed them.');
}

main().catch((e) => { console.error(e.stack || e); process.exit(1); });
