# Why a semantic tier, on top of structure/style/pixel

`visual-diff`'s own A/B/C cascade answers "does this look and structure like
the reference?" It does not, and by design cannot, answer "does this MEAN the
same thing to a screen reader, or to keyboard/AT navigation?" Two renders can
be structurally and visually identical while being functionally opposite:

- A DropdownMenu trigger with `aria-expanded="false"` vs the same trigger with
  the attribute silently absent — same tag, same class, same pixels, same
  structure. A screen reader announces "collapsed" in one case and nothing (or
  an ambiguous default) in the other.
- A checkbox `<span role="checkbox">` that IS linked to its `<label>` via
  `aria-labelledby` vs the identical-looking span with the link silently
  dropped — visually and structurally indistinguishable, functionally
  unlabeled.

Both defects were found and fixed BY HAND, repeatedly, across many iterations
of a real cross-framework porting project before this tool existed. Each time,
the fix was: notice the defect (by eyeball or accident), verify it against the
live DOM, patch the compiler, move on — with no reusable, runnable check that
would catch the NEXT occurrence of the same class of bug automatically. This
tool formalizes that recurring manual step into two fail-closed AND tiers.

## Tier S: accessible name / description / state

Computes (a simplified subset of) the real
[accname algorithm](https://www.w3.org/TR/accname-1.2/) and diffs the result —
not the raw attributes, the COMPUTED accessible identity — across aligned
elements. See `docs/reference/semantic.md`.

## Tier R: id-reference graph shape {#id-comparison}

A label-to-control relationship is expressed via an id plus a reference attribute.
The literal id value is architecturally incomparable across independently
rendered trees (one side's id generator is non-deterministic per render, the
other is a compile-time hash) — so Tier R compares the graph's SHAPE
(does a link of this kind exist between corresponding elements) rather than
the literal string. Fabricating a matching literal id purely to satisfy a
naive comparison would be gaming the tool, not fixing the UI; Tier R makes
that unnecessary by design.

## Why these join as fail-closed AND terms, not a soft score

Following `visual-diff`'s own stated invariant: a new tier is either a hard
requirement for the "1:1" verdict, or it is not part of the verdict at all — a
soft "mostly accessible" score would recreate the exact "class was right, the
element was gone" failure mode this whole line of tooling exists to prevent.
