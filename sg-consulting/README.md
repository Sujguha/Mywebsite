# SG Consulting website

The company website for SG Consulting, planned for sg-consulting.store. It is separate from the portfolio in the root of this repository.

- `public/`: the site itself. Plain HTML, CSS and JavaScript, no build step.
- `PROMPT.md`: instructions for Claude Code to finish the site and roll it out.

To view it locally, run `python3 -m http.server 8000 -d sg-consulting/public` from the repository root and open http://localhost:8000.

Still missing before go-live: Impressum, Datenschutz, final contact email and hosting. Until then `index.html` carries a `noindex` tag.
