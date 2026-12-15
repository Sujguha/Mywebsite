# Dynamic homepage touches — design

## Intent

Add motion, a navigation aid, and light personalization to the existing SG
Consulting homepage — without touching the approved design's layout,
wording, or hosting setup.

## Goals

- Sections fade/slide in as they scroll into view.
- Buttons and the existing tab controls get a subtle lift on hover.
- The header nav highlights whichever section is currently in view as you
  scroll.
- The go-live checklist (`#check`) remembers which items were ticked,
  across visits, using `localStorage` only.

## Non-goals / anti-goals

- No new copy, claims, or content beyond what already exists.
- No framework, no build step, no new dependencies.
- No server calls, no live/external data — ruled out during brainstorming:
  it conflicts with the static-assets-only Cloudflare Worker and the
  `connect-src 'self'` CSP already in place.
- Does not touch `wrangler.jsonc`, `public/_headers`, or any hosting config.
- Does not add the "which service fits?" quiz idea shown in the mockup —
  left out by the user's own pick.

## Constraints

- Must still pass: no console errors, no sideways scroll at 390/768/1440px,
  Lighthouse accessibility ≥95, `prefers-reduced-motion` respected (reveal
  and hover-lift motion disabled; scrollspy and persistence are unaffected
  since they involve no animation).
- Ships inside the existing `public/assets/site.css` / `site.js` — no new
  files unless something strictly needs isolating.
- Treat `public/index.html`'s wording and structure as approved: only add
  classes/attributes needed to hook the new behavior, never change visible
  text.

## Approaches considered

Three directions were shown as working mockups (motion, interactivity,
dynamic/live content). Per-category options and the one picked:

1. **Motion** — scroll-reveal + hover lift (picked) vs. a heavier
   scroll-triggered animation sequence (rejected: more motion than a
   B2B consulting site needs, more to keep reduced-motion-safe).
2. **Interactivity** — scrollspy nav (picked) vs. a "which service fits?"
   quiz (rejected for now: adds a decision flow the approved design never
   had; left out per the user's pick, not removed from consideration
   forever).
3. **Dynamic content** — client-side-only touches: persisted checklist +
   time-of-day greeting (greeting not picked; checklist persistence picked)
   vs. real live data from a backend (rejected: conflicts with the
   static-only hosting and CSP constraints above).

## Decided scope (the builder implements exactly this)

1. **Scroll-reveal + hover lift**: every `<section>` after the hero gets a
   `.reveal` class; an `IntersectionObserver` in `site.js` adds `.in` once
   each section is scrolled into view. `.btn`, `.tab`, and `.gate` get a
   small hover lift (`transform: translateY(-2px)`) via CSS transition.
2. **Scrollspy nav**: the header nav link whose section (`#services`,
   `#approach`, `#experience`, `#tools`, `#about`) is currently in view
   gets a visual "active" treatment (no layout shift).
3. **Persisted checklist**: the `#check` section's six gate buttons persist
   which ones are checked (keyed by each button's `data-todo` text) to
   `localStorage`, restored on load, with the verdict/reason text
   recomputed from the restored state. Fails silently if storage is
   unavailable (e.g. private browsing).

## Left to the builder

- Exact reveal timing/easing and `IntersectionObserver` threshold/margin
  (match the hero's existing `.draw` timing by feel).
- Scrollspy breakpoint/offset tuning.
- `localStorage` key name and exact restore-on-load wiring, as long as it
  degrades silently when storage throws or is unavailable.
