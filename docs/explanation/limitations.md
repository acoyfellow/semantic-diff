# Known limitations

Every item below was found by this repo's own hardening experiments
(`experiments/E-*`), not invented after the fact — each has a reproducible
receipt. Recording them here, honestly, is itself part of the "receipts, not
vibes" discipline this library follows: a tool that hides its own edge cases
is exactly the kind of false confidence it exists to prevent elsewhere.

## `axname.js` role-awareness {#axname-role-awareness}

**Found by:** `experiments/E-CDP-GROUND-TRUTH` (comparing the pure algorithm
against a real Chromium's `Accessibility.getPartialAXTree`).

`accessibleName()`'s precedence order (labelledby → aria-label → native-label
→ text-content-for-button/a → title) is correct for elements whose role
participates in name-from-content/title (form controls, buttons, links,
headings). For a plain `role=generic` container (an ordinary `<div>` with no
special role), a real browser computes `title` — and even the element's own
text content — as the accessible **description**, not the name, leaving the
computed name empty. `axname.js` does not yet have a role-aware table
distinguishing these cases; it currently applies one global precedence order
to every tag.

**Impact:** low for the tool's primary use case (comparing two renders of
KNOWN interactive/labeled elements — buttons, inputs, labeled controls), where
the precedence order is verified correct. It is a real gap for a caller who
also wants correct name computation on plain presentational containers.

**Tracked fix:** add a `role → does this role support title-as-name`
lookup table, sourced from the real accname spec's per-role behavior, verified
against more `E-CDP-GROUND-TRUTH` fixtures before merging.

## Leverage-ranking adjacency tradeoff {#leverage-ranking}

**Found by:** `experiments/E-ADVERSARIAL`, case A5.

`rankByLeverage()` clusters ADJACENT same-direction edit-script operations
into one "run" so that a genuine multi-node subtree bug (e.g. a missing icon
= `<svg><path>`) is correctly reported as ONE fingerprint instead of one
bucket per child tag. The unavoidable cost: two genuinely DISTINCT single-node
bugs that happen to sit next to each other in document order, with nothing
matched between them, ALSO merge into one run. There is no way to distinguish
"one 2-node bug" from "two adjacent 1-node bugs" using signature-only
information — that would require semantic knowledge the aligner does not have.

**Impact:** the OVERALL pass/fail verdict is never affected — both real
defects are still caught by the underlying edit script. Only the reported
bucket COUNT can undercount how many genuinely distinct fixes are needed.

**Mitigation:** treat `ranked[0].nodesPerRun > 1` as a signal to manually
inspect whether a multi-node run is really one bug or several adjacent ones,
rather than blindly trusting the bucket count for planning purposes.

## LCS alignment can misattribute WHICH sibling changed {#lcs-misattribution}

**Found by:** `experiments/E-ADVERSARIAL`, case A6.

Tier S's element alignment uses the same `(tag|role)`-signature LCS strategy
as `visual-diff`'s own Tier B. When candidate has an EXTRA element inserted
among several siblings sharing the same signature, the aligner can pair the
insertion with a legitimate sibling instead of correctly identifying it as a
pure insertion — producing a delta that names the wrong element as "changed."

**Impact:** the overall pass/fail verdict remains correct (a real difference
is never silently passed); the specific diagnostic (which tag/role reported
the delta) can be misleading in this specific shape of defect.

**Mitigation:** when a delta's `baseline`/`candidate` values look like
completely unrelated content for the SAME tag/role (e.g. two totally different
button labels), suspect an insertion-misalignment before assuming both sides
intentionally changed that specific element's content.

## Optional browser capabilities require a pinned Chromium

`axtree.js` (Tier X, the real-browser accessibility tree) and the
browser-driven example/experiment (`examples/self-proof.mjs`,
`experiments/E-CDP-GROUND-TRUTH`) need a pinned Playwright Chromium, exactly
like `visual-diff`'s own browser-dependent capabilities. They are optional and
lazy by design — the pure tiers (S, R, leverage ranking, the rule registry)
never require a browser. `E-CDP-GROUND-TRUTH` skips gracefully (exit 0, not a
failure) when no pinned Chromium is available.
