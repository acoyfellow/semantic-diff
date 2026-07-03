// E-REAL-DEFECT — the strongest possible proof: reproduce the ACTUAL defects
// found and fixed by hand this session on the Kumo homepage (not synthetic
// examples) and confirm semantic-diff's Tier S/R catch every one, while
// confirming visual-diff's own A/B/C tiers (correctly) do NOT — proving this
// is a genuinely NEW capability, not a re-implementation of existing coverage.
//
// KEEP IF: every real defect below is (a) MISSED by visual-diff's A∧B∧C alone
// and (b) CAUGHT by the extended S∧R cascade. A single miss kills the claim
// that this tool adds real coverage.

import { cascade } from '@acoyfellow/visual-diff';
import { semanticCascade } from '../../src/cascade.js';

// --- Fixture 1: DropdownMenu trigger missing aria-expanded ---
// Real defect found this session: golden's Base-UI DropdownMenu trigger keeps
// aria-expanded="false" even when force-open; all 3 native emitters omitted
// the attribute entirely. Same tag, same class, same pixels.
const dropdown = {
  golden: {
    tagHistogram: { button: 1, svg: 1, path: 1, span: 1 },
    control: { tag: 'button', role: 'button', descendantCount: 3, tags: { svg: 1, path: 1, span: 1 } },
    hasSvg: true,
    elements: [{ tag: 'button', role: 'button', attrs: { type: 'button', 'aria-expanded': 'false' }, text: 'Add' }],
  },
  native: {
    tagHistogram: { button: 1, svg: 1, path: 1, span: 1 },
    control: { tag: 'button', role: 'button', descendantCount: 3, tags: { svg: 1, path: 1, span: 1 } },
    hasSvg: true,
    elements: [{ tag: 'button', role: 'button', attrs: { type: 'button' }, text: 'Add' }], // aria-expanded dropped
  },
};

// --- Fixture 2: Checkbox missing label<->control aria-labelledby linkage ---
// Real defect: golden's checkbox <label id> <-> <span role=checkbox
// aria-labelledby> linkage was entirely absent in native output (both nodes
// present, same classes, same pixels -- but functionally unlabeled for a11y).
const checkbox = {
  golden: {
    tagHistogram: { div: 1, label: 1, span: 1, svg: 1, path: 1, input: 1 },
    control: { tag: 'span', role: 'checkbox', descendantCount: 2, tags: { svg: 1, path: 1 } },
    hasSvg: true,
    elements: [
      { tag: 'label', role: null, id: 'l1', attrs: {} },
      { tag: 'span', role: 'checkbox', id: 'c1', attrs: { 'aria-labelledby': 'l1', 'aria-checked': 'true' } },
      { tag: 'input', role: 'checkbox', attrs: { type: 'checkbox' } },
    ],
  },
  native: {
    tagHistogram: { div: 1, label: 1, span: 1, svg: 1, path: 1, input: 1 },
    control: { tag: 'span', role: 'checkbox', descendantCount: 2, tags: { svg: 1, path: 1 } },
    hasSvg: true,
    elements: [
      { tag: 'label', role: null, id: 'l1', attrs: {} }, // no id needed since nothing else changed shape
      { tag: 'span', role: 'checkbox', id: 'c1', attrs: { 'aria-checked': 'true' } }, // linkage dropped
      { tag: 'input', role: 'checkbox', attrs: { type: 'checkbox' } },
    ],
  },
};

// --- Fixture 3: Dialog trigger missing aria-expanded (distinct component, same class of bug) ---
const dialog = {
  golden: {
    tagHistogram: { button: 1, span: 1 },
    control: { tag: 'button', role: 'button', descendantCount: 1, tags: { span: 1 } },
    hasSvg: false,
    elements: [{ tag: 'button', role: 'button', attrs: { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, text: 'Click me!' }],
  },
  native: {
    tagHistogram: { button: 1, span: 1 },
    control: { tag: 'button', role: 'button', descendantCount: 1, tags: { span: 1 } },
    hasSvg: false,
    elements: [{ tag: 'button', role: 'button', attrs: { type: 'button', 'aria-haspopup': 'dialog' }, text: 'Click me!' }],
  },
};

const fixtures = { dropdown, checkbox, dialog };

function main() {
  const rows = [];
  let allProved = true;

  for (const [name, { golden, native }] of Object.entries(fixtures)) {
    const visualOnly = cascade(golden, native);
    const extended = semanticCascade(golden, native);

    const visualDiffMissedIt = visualOnly.pass === true; // A/B/C alone says PASS -- misses the defect
    const semanticDiffCaughtIt = extended.pass === false; // S/R correctly fails it
    const proved = visualDiffMissedIt && semanticDiffCaughtIt;
    allProved = allProved && proved;

    rows.push({
      fixture: name,
      visualDiffAlone: visualOnly.pass ? 'PASS (missed it)' : 'FAIL (already caught by A/B/C)',
      semanticDiffExtended: extended.pass ? 'PASS' : 'FAIL (caught the defect)',
      newCoverageProved: proved,
      failingTiers: Object.entries(extended.tiers).filter(([, v]) => v === false).map(([k]) => k),
    });
  }

  const receipt = {
    experiment: 'E-REAL-DEFECT',
    criterion: 'every real Kumo-session defect is MISSED by visual-diff A/B/C alone and CAUGHT by semantic-diff S/R',
    rows,
    allProved,
  };
  console.log(JSON.stringify(receipt, null, 2));
  return receipt;
}

const receipt = main();
if (import.meta.url === `file://${process.argv[1]}`) {
  process.exit(receipt.allProved ? 0 : 1);
}
export { receipt };
