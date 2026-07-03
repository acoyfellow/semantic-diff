// Minimal, dependency-free HTML report for the 5-tier cascade — mirrors
// visual-diff's report.js shape so a caller can render both side by side.

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function tierBadge(name, ok) {
  if (ok === null) return `<span class="tier tier-skip">${name}: —</span>`;
  return `<span class="tier ${ok ? 'tier-pass' : 'tier-fail'}">${name}: ${ok ? 'PASS' : 'FAIL'}</span>`;
}

function suppressedTable(suppressed) {
  if (!suppressed?.length) return '';
  const rows = suppressed.map((s) => `<tr><td>${esc(s.kind)}</td><td>${esc(JSON.stringify(s.delta))}</td><td>${esc(s.reason)}</td></tr>`).join('');
  return `<h3>Suppressed (normalized, not counted as a defect)</h3>
<table><thead><tr><th>rule</th><th>value</th><th>reason</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/**
 * Render a single-page HTML report for one or more named semantic-cascade
 * results.
 * @param {Array<{name:string, result:Object, suppressed?:Array}>} entries
 * @returns {string} HTML document
 */
export function renderSemanticReport(entries) {
  const sections = entries.map(({ name, result, suppressed }) => `
    <section>
      <h2>${esc(name)} — <strong class="${result.pass ? 'ok' : 'bad'}">${result.pass ? '1:1 PASS' : 'BROKEN'}</strong></h2>
      <p>
        ${tierBadge('A structure', result.tiers.A)}
        ${tierBadge('B style', result.tiers.B)}
        ${tierBadge('C pixel', result.tiers.C)}
        ${tierBadge('S semantic', result.tiers.S)}
        ${tierBadge('R reference', result.tiers.R)}
      </p>
      ${result.S?.deltas?.length ? `<h3>Semantic deltas (Tier S)</h3><pre>${esc(JSON.stringify(result.S.deltas, null, 2))}</pre>` : ''}
      ${result.S?.warnings?.length ? `<h3>Semantic warnings (name-source drift, not a failure)</h3><pre>${esc(JSON.stringify(result.S.warnings, null, 2))}</pre>` : ''}
      ${result.R?.missingEdges?.length || result.R?.extraEdges?.length ? `<h3>Reference-graph deltas (Tier R)</h3><pre>${esc(JSON.stringify({ missing: result.R.missingEdges, extra: result.R.extraEdges }, null, 2))}</pre>` : ''}
      ${suppressedTable(suppressed)}
    </section>`).join('\n');

  return `<!doctype html><html><head><meta charset="utf-8"><title>semantic-diff report</title>
<style>
body{font:14px/1.5 -apple-system,sans-serif;margin:2rem;color:#111}
.tier{display:inline-block;margin-right:.5rem;padding:.15rem .5rem;border-radius:.25rem;font-family:monospace}
.tier-pass{background:#dcfce7;color:#166534}
.tier-fail{background:#fee2e2;color:#991b1b}
.tier-skip{background:#f3f4f6;color:#6b7280}
.ok{color:#166534}.bad{color:#991b1b}
table{border-collapse:collapse;width:100%;margin:.5rem 0}
th,td{border:1px solid #e5e7eb;padding:.4rem;text-align:left;vertical-align:top;font-size:12px}
pre{background:#f9fafb;padding:.75rem;border-radius:.5rem;overflow:auto;font-size:12px}
section{margin-bottom:2rem;border-bottom:1px solid #e5e7eb;padding-bottom:1rem}
</style></head><body>
<h1>semantic-diff report</h1>
${sections}
</body></html>`;
}
