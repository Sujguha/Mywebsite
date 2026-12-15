# Dynamic Homepage Touches Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add scroll-reveal + hover-lift motion, scrollspy nav highlighting, and a persisted go-live checklist to the existing SG Consulting homepage, with no change to its layout, wording, or hosting setup.

**Architecture:** All three features live in the existing `public/assets/site.css` and `public/assets/site.js`, with `index.html` getting only new classes/attributes (no text changes). Each feature is driven by vanilla JS (`IntersectionObserver`, `localStorage`) with no new dependency.

**Tech Stack:** Plain HTML/CSS/JS (no framework, no build step), Playwright (pre-installed Chromium) for verification — this project has no unit-test framework; every change so far in this repo has been verified with one-off Playwright scripts in the scratchpad, screenshots, and Lighthouse, never committed test files. This plan follows that same pattern.

**Spec:** `sg-consulting/docs/superpowers/specs/2026-12-15-dynamic-homepage-touches-design.md`

## Global Constraints

- Treat `index.html`'s wording and visible structure as approved: only add classes/attributes, never change text (spec, Constraints).
- No new files beyond this plan's own, no framework, no build step, no new dependency (spec, Goals/Non-goals).
- No server calls, no live/external data (spec, Non-goals).
- Must not touch `wrangler.jsonc` or `public/_headers` (spec, Non-goals).
- Final state must still pass: no console errors, no sideways scroll at 390/768/1440px, Lighthouse accessibility ≥95, `prefers-reduced-motion` honored (spec, Constraints).

## Review Focus

- **Reduced motion left on mid-task**: a person with `prefers-reduced-motion: reduce` must see sections immediately visible (no fade-in) and no hover-lift transform — Task 1 covers this with an explicit check.
- **`localStorage` throwing** (Safari private browsing, storage disabled by policy): reading or writing must not throw an uncaught error that shows up as a console error — Task 3 covers this with a stubbed-failure check.
- **First load with nothing scrolled yet**: the hero section must not go through any fade-in (it was never given `.reveal`), and the first nav link/section should not flash as "active" before the user scrolls — Task 2's test checks the initial state before any scroll.
- **Keyboard-only activation of a gate button**: persistence must save state whether a gate was checked by mouse click or by keyboard (Enter/Space on a focused button) — Task 3's test uses keyboard activation, not just `.click()`.
- **A page landing mid-scroll (back-forward cache / anchor link)**: sections already in the viewport on load must end up revealed and the correct nav link marked active without requiring a scroll event first — Task 1 and Task 2 each check behavior right after `page.goto()`, before any scroll.

---

## Task 1: Scroll-reveal + hover lift

**Files:**
- Modify: `public/index.html` — add `class="reveal"` to the 9 non-hero `<section>` elements (the unlabelled "When to call us" section, and `#services`, `#approach`, `#check`, `#experience`, `#tools`, `#about`, `#faq`, `#contact`). The hero section (the first `<section>`, containing the `<h1>`) is left untouched.
- Modify: `public/assets/site.css` — add `.reveal` / `.reveal.in` rules, hover-lift rules for `.btn`, `.tab`, `.gate`, and reduced-motion overrides.
- Modify: `public/assets/site.js` — add an `IntersectionObserver` that adds `.in` to each `.reveal` element once it scrolls into view.
- Test (scratchpad, not committed): `/tmp/claude-0/s/911315136823/scratchpad/qa/reveal.spec.js`

**Interfaces:**
- Produces: a `.reveal` / `.reveal.in` CSS contract other tasks don't depend on. No shared JS function needed yet (Tasks 2 and 3 add their own independent `IntersectionObserver` instances / event listeners in the same file).

- [ ] **Step 1: Add `class="reveal"` to the 9 non-hero sections in `public/index.html`**

For the one unlabelled section, change `<section><div style=...` to `<section class="reveal"><div style=...`. For the other 8, add `class="reveal"` right after the existing `id="..."` attribute (e.g. `<section id="services" class="reveal" style="background: #EFF4F1">`). Do not touch any other attribute or any text.

- [ ] **Step 2: Add reveal + hover-lift CSS to `public/assets/site.css`**

```css
.reveal{opacity:0;transform:translateY(24px);transition:opacity .6s ease, transform .6s ease}
.reveal.in{opacity:1;transform:translateY(0)}
.btn,.tab,.gate{transition:transform .18s ease}
.btn:hover,.gate:hover{transform:translateY(-2px)}
```

Add to the existing `@media(prefers-reduced-motion:reduce){.draw{animation:none}.plus{transition:none}}` rule (first one, near the top) so reduced motion removes both the reveal animation and the hover lift:

```css
@media(prefers-reduced-motion:reduce){.draw{animation:none}.plus{transition:none}.reveal{opacity:1;transform:none;transition:none}.btn,.tab,.gate{transition:none}.btn:hover,.gate:hover{transform:none}}
```

- [ ] **Step 3: Add the reveal observer to `public/assets/site.js`**

Add near the top of the file, after the existing `all`/`byId` helpers:

```js
// Scroll reveal
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add('in'); });
  }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
  all('.reveal').forEach((el) => io.observe(el));
} else {
  all('.reveal').forEach((el) => el.classList.add('in'));
}
```

- [ ] **Step 4: Verify with a Playwright script**

Write `/tmp/claude-0/s/911315136823/scratchpad/qa/reveal.spec.js` (run with `node`, against the site served locally, e.g. `python3 -m http.server 8000 -d sg-consulting/public`):
- Load the page at the top: assert the hero section has no `.reveal` class, and no console errors were logged.
- `page.evaluate` to scroll to the `#about` section (`scrollIntoView`), wait briefly, assert `document.querySelector('#about').classList.contains('in')` is `true`.
- Hover a `.btn` element and assert its computed `transform` is no longer `"none"`.
- Emulate reduced motion (`page.emulateMedia({ reducedMotion: 'reduce' })`), reload, assert every `.reveal` element has computed `opacity: "1"` immediately (no scroll needed) and that hovering a `.btn` leaves computed `transform` as `"none"`.

Run: `node /tmp/claude-0/s/911315136823/scratchpad/qa/reveal.spec.js`
Expected: all four checks print pass, no console errors.

- [ ] **Step 5: Commit**

```bash
cd /home/user/mywebsite
git add sg-consulting/public/index.html sg-consulting/public/assets/site.css sg-consulting/public/assets/site.js
git commit -m "Add scroll-reveal and hover-lift motion to the homepage"
```

---

## Task 2: Scrollspy nav highlighting

**Files:**
- Modify: `public/assets/site.css` — add an `.active-link` style for nav `<a>` elements.
- Modify: `public/assets/site.js` — add a second `IntersectionObserver` over the 5 sections the nav links point to, toggling `.active-link` on the matching nav link.
- Test (scratchpad, not committed): `/tmp/claude-0/s/911315136823/scratchpad/qa/scrollspy.spec.js`

**Interfaces:**
- Consumes: none from Task 1 (independent observer; `index.html`'s nav links and section ids are unchanged — `#services`, `#approach`, `#experience`, `#tools`, `#about` already exist).
- Produces: `.active-link` class, toggled on exactly one `nav a[href^="#"]` at a time (or none, before any section has been seen).

- [ ] **Step 1: Add the active-link style to `public/assets/site.css`**

```css
nav a.active-link{box-shadow:inset 0 -3px 0 #0F4A3A}
```

(An inset box-shadow avoids any layout shift, since the nav links already have `padding: 11px 0` below the text.)

- [ ] **Step 2: Add the scrollspy observer to `public/assets/site.js`**

```js
// Scrollspy nav
const navLinks = all('nav a[href^="#"]');
const spySections = navLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
if ('IntersectionObserver' in window && spySections.length) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const link = navLinks.find((a) => a.getAttribute('href') === '#' + entry.target.id);
      if (!link) return;
      navLinks.forEach((a) => a.classList.remove('active-link'));
      link.classList.add('active-link');
    });
  }, { threshold: 0, rootMargin: '-40% 0px -55% 0px' });
  spySections.forEach((s) => spy.observe(s));
}
```

- [ ] **Step 3: Verify with a Playwright script**

Write `/tmp/claude-0/s/911315136823/scratchpad/qa/scrollspy.spec.js`:
- Load the page at the top: assert no nav link has `.active-link` yet (hero isn't one of the 5 tracked sections).
- Scroll `#approach` into view; assert the `Approach` nav link has `.active-link` and no other nav link does.
- Scroll `#about` into view; assert the `About` link has `.active-link` and `Approach` no longer does.
- Assert no console errors throughout.

Run: `node /tmp/claude-0/s/911315136823/scratchpad/qa/scrollspy.spec.js`
Expected: all checks print pass.

- [ ] **Step 4: Commit**

```bash
cd /home/user/mywebsite
git add sg-consulting/public/assets/site.css sg-consulting/public/assets/site.js
git commit -m "Highlight the current section in the header nav while scrolling"
```

---

## Task 3: Persisted go-live checklist

**Files:**
- Modify: `public/assets/site.js` — refactor the existing gate-click handler's verdict computation into a reusable function, call it on load after restoring saved state, and save state on every click.
- Test (scratchpad, not committed): `/tmp/claude-0/s/911315136823/scratchpad/qa/persist.spec.js`

**Interfaces:**
- Consumes: the existing `.gate` buttons and their `data-todo` / `data-critical` attributes, and the existing `#verdict` / `#reason` elements (all already in `index.html`, unchanged).
- Produces: a `localStorage` key `"sg-golive-gates"` holding a JSON array of the `data-todo` strings of currently-checked gates. No other task reads or writes this key.

- [ ] **Step 1: Refactor the verdict computation in `public/assets/site.js`**

Replace the existing gate-click block with a named `updateVerdict()` function plus a thin click listener, so the same computation can run on load:

```js
const GATE_KEY = 'sg-golive-gates';
const readSaved = () => { try { return JSON.parse(localStorage.getItem(GATE_KEY) || '[]'); } catch { return []; } };
const writeSaved = (todos) => { try { localStorage.setItem(GATE_KEY, JSON.stringify(todos)); } catch {} };

function updateVerdict() {
  const open = all('.gate').filter((g) => g.getAttribute('aria-pressed') !== 'true');
  const critical = open.filter((g) => 'critical' in g.dataset);
  let verdict = 'Go';
  let reason = 'Everything on this list is in place. Record the decision and the evidence behind it.';
  if (critical.length) {
    verdict = 'Not yet';
    reason = 'Close ' + join(critical.map((g) => g.dataset.todo)) + ' before you commit to the date.';
  } else if (open.length) {
    verdict = 'Go, with conditions';
    reason = 'Agree an owner and a deadline for ' + join(open.map((g) => g.dataset.todo)) + '.';
  }
  byId('verdict').textContent = verdict;
  byId('reason').textContent = reason;
}

const saved = readSaved();
all('.gate').forEach((gate) => {
  if (saved.includes(gate.dataset.todo)) gate.setAttribute('aria-pressed', 'true');
  gate.addEventListener('click', () => {
    gate.setAttribute('aria-pressed', String(gate.getAttribute('aria-pressed') !== 'true'));
    writeSaved(all('.gate').filter((g) => g.getAttribute('aria-pressed') === 'true').map((g) => g.dataset.todo));
    updateVerdict();
  });
});
updateVerdict();
```

This replaces the whole existing "Go-live check" block (the `join` helper above it stays as-is). `updateVerdict()` is called once on load (after restoring `aria-pressed` from `saved`) so `#verdict`/`#reason` always match the checkboxes shown, whether restored or default.

- [ ] **Step 2: Verify with a Playwright script**

Write `/tmp/claude-0/s/911315136823/scratchpad/qa/persist.spec.js`:
- Load the page, click the "The scope is frozen" gate and the "Every dependency has a named owner" gate (both non-critical) with `page.click()`, then focus and activate "Support for the first weeks is staffed" with the keyboard (`Tab` to it or `page.focus()` + `page.keyboard.press('Enter')`) — confirm all three show `aria-pressed="true"`.
- Reload the page (`page.reload()`); assert the same three gates still show `aria-pressed="true"` and the other three do not, and that `#verdict`/`#reason` match (still "Not yet", since the three critical gates remain unchecked).
- With a fresh context, stub `localStorage.setItem` to throw (`page.addInitScript` overriding it before the page's own script runs), click a gate, and assert there is no console error and the UI still updates (`aria-pressed` toggles, verdict recomputes) even though persistence silently failed.

Run: `node /tmp/claude-0/s/911315136823/scratchpad/qa/persist.spec.js`
Expected: all checks print pass.

- [ ] **Step 3: Commit**

```bash
cd /home/user/mywebsite
git add sg-consulting/public/assets/site.js
git commit -m "Persist the go-live checklist across visits"
```

---

## Task 4: Regression QA pass

**Files:**
- Test (scratchpad, not committed): reuse/extend the existing local QA script pattern from this repo's earlier build (console errors, no sideways scroll at 390/768/1440, keyboard+mouse checks for tabs/gates/Blue demo/FAQ, reduced-motion, Lighthouse).
- No source files modified in this task — verification only, plus the push.

**Interfaces:**
- Consumes: the finished site from Tasks 1–3.

- [ ] **Step 1: Run the full local QA sweep**

Serve the site locally (`python3 -m http.server 8000 -d sg-consulting/public`) and run a Playwright script covering, on `index.html`:
- No console errors on load.
- No horizontal scroll at viewport widths 390, 768, 1440.
- Every service tab, all gate buttons (mouse and keyboard), the Blue demo buttons, and FAQ `<details>` toggles still work (unchanged from the earlier QA pass, now alongside the new reveal/scrollspy/persistence code).
- `prefers-reduced-motion: reduce` leaves every `.reveal` element at `opacity: 1` with no transform, hover lift inert, and `.draw`/`.plus` as before.

Expected: every check passes; note and fix anything that regressed before continuing.

- [ ] **Step 2: Run Lighthouse accessibility on the four pages**

```bash
CHROME_PATH=/opt/pw-browsers/chromium npx lighthouse@latest http://localhost:8000/ --only-categories=accessibility --chrome-flags="--headless --no-sandbox" --output=json --output-path=/tmp/claude-0/s/911315136823/scratchpad/qa/lh-index.json
```

(repeat for `impressum.html`, `datenschutz.html`, `404.html`)

Expected: accessibility score ≥95 on all four, same as the earlier pass (these pages' own content didn't change; only `index.html`'s and the shared `site.css`/`site.js` behavior did).

- [ ] **Step 3: Take screenshots at 390/768/1440 showing the reveal, hover, and scrollspy states, and share them plus the Lighthouse scores with the user**

- [ ] **Step 4: Push the branch**

```bash
cd /home/user/mywebsite
git push -u origin sg-consulting-website
```
