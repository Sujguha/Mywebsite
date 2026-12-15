# Task: put the SG Consulting website live

The `sg-consulting/` folder of this repository holds the approved homepage design for my consultancy, SG Consulting. Turn it into a finished website and roll it out to sg-consulting.store.

The rest of this repository is my personal portfolio, which GitHub Pages publishes from `main`. Change only files inside `sg-consulting/`. All paths below are relative to that folder.

## My details (ask me in the chat for anything in brackets)
- Contact email: [EMAIL, for example info@sg-consulting.store]
- Business address for the Impressum: [STREET, POSTCODE, CITY]
- Phone for the Impressum: [PHONE]
- Where the domain is registered: [REGISTRAR]
- Legal name: Sujoy Guha, trading as SG Consulting. Kleinunternehmer under § 19 UStG.

## What is already here
- `public/index.html`: the approved homepage. It is plain HTML and needs no build step.
- `public/assets/site.css` and `site.js`: styles and the three interactive parts (services, go-live check, Blue example).
- `public/assets/`: self-hosted font with its licence, and my photo.

Treat the design and wording as approved. Do not redesign, rewrite the text, add a framework, or add claims, client names, numbers or testimonials. If something looks wrong, tell me before changing it.

## What to do
1. Show me a short plan and ask for the missing details above. Wait for my answer.
2. Work on the branch `sg-consulting-website`. Do not merge into `main` or push to it without my yes.
3. Replace the Gmail address in every contact link with my contact email.
4. Add these pages in the same style, with the same header and footer:
   - `impressum.html` and `datenschutz.html`, in German. Base the privacy text only on what the site really does: hosting and server logs, contact by email, no cookies, no tracking. Mark both as drafts for legal review, and never invent legal details.
   - `404.html` with a link back to the homepage.
5. Add a favicon, a social sharing image, Open Graph tags, a canonical URL, `robots.txt` and `sitemap.xml`. Draw the favicon and sharing image from the green panel and converging lines in the hero.
6. Shrink the photo to the size it is shown at, with a sharp version for high-density screens.
7. Set up hosting as a static-assets-only Cloudflare Worker (no Worker script):
   - `wrangler.jsonc` with `assets.directory` set to `./public` and `not_found_handling` set to `404-page`.
   - A `public/_headers` file with security headers and caching. The page uses inline style attributes, so the content security policy must allow inline styles, but not inline scripts.
   - Check the current Cloudflare documentation before writing the configuration.

## Check before you show me
- Every service tab, all three go-live check results, the Blue example and the questions work with mouse and keyboard.
- No sideways scrolling at 390, 768 and 1440 px.
- No console errors, no broken links, and no requests to other domains when the page loads.
- Reduced-motion settings are respected, and Lighthouse accessibility is 95 or higher.

Show me the results and screenshots, not just "done".

## Rollout
1. Deploy to a `workers.dev` preview address first, set so search engines do not index it. Send me the link and stop.
2. Go to production only after I write "go live", and only when no bracketed placeholder is left on any page.
3. Then connect `sg-consulting.store` as a custom domain and redirect `www` to it. Before any DNS change, list the existing records and show me what will change. Keep email (MX, SPF, DKIM) records as they are.
4. Do not touch my other Cloudflare projects or domains, such as chartwright.de.
5. After going live, check HTTPS, the redirect and every page, remove the `noindex` tag from `index.html` and any no-index header from production, and tell me how to roll back.

Never ask me to paste passwords or API tokens into the chat. If you need access, tell me which login command to run myself.
