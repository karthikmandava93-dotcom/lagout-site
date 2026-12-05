# LagOut Technologies - Marketing Site (`lagoutsite.pages.dev`)

Single-page marketing website for **LagOut Technologies** ("Work Without the Wait."), built with semantic HTML5, inline critical CSS, and minimal vanilla JavaScript - zero frameworks, zero build step, deployed on **Cloudflare Pages**.

## File Structure

```text
Lagout-site/
|-- index.html                        # Main landing page (inline CSS + JS, JSON-LD, GSC meta tag)
|-- privacy.html                      # Privacy Policy page
|-- terms.html                        # Terms of Service page
|-- robots.txt                        # Crawler rules + sitemap pointer
|-- sitemap.xml                       # Canonical URLs for search indexing
|-- googlee430f807bdb08fad.html       # Google Search Console verification file (DO NOT DELETE)
|-- functions/
|   `-- api/
|       |-- contact.js                # Cloudflare Pages Function for "Book a demo" form
|       `-- waitlist.js               # Cloudflare Pages Function for LagOut Labs early access
`-- assets/
    |-- lagout-profile.png            # Studio circular icon & favicon
    |-- lagout-banner.png             # Studio social OG banner
    |-- humavelios-logo.png           # HumaveliOS app icon
    `-- humavelios-banner.png         # HumaveliOS product banner
```

## Deploy Steps (Cloudflare Pages via Git)

1. Extract all files into your `Lagout-site` repository root (keeping your existing `assets/` folder).
2. Commit and push to `main`:
   ```powershell
   git add .
   git commit -m "Deploy redesigned LagOut Technologies website and Pages Functions"
   git push
   ```
3. Cloudflare Pages automatically detects the push and deploys within 30-60 seconds.
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/` *(or `.`)*
   - Cloudflare automatically compiles `functions/api/contact.js` and `functions/api/waitlist.js` into serverless endpoints at `/api/contact` and `/api/waitlist`.
4. **Connect Form Delivery (Pick One in Cloudflare Pages -> Settings -> Environment Variables):**
   - `FORMSPREE_URL` = `https://formspree.io/f/your_form_id` (and optional `FORMSPREE_WAITLIST_URL`)
   - **OR** `RESEND_API_KEY` = `re_xxxxxxxxx` (forwards demo emails directly to `hello@lagout.tech`)
   - **OR** bind a Cloudflare KV namespace named `LEADS_KV` to store submissions directly in Cloudflare.

## Checklist of Placeholders to Replace with Real Content

- [ ] **Proof Strip Stats (`index.html` -> `#proof-strip`):** Replace `[X]%` onboarding reduction and `[X] hrs/wk` saved with verified metrics once pilot numbers are ready.
- [ ] **About / Team (`index.html` -> `#about-heading`):** Replace `[Founder Name]`, `[Co-Builder / Advisor Name]`, roles, real portrait photos (WebP/AVIF recommended), and real LinkedIn profile URLs.
- [ ] **Social Links (`index.html` -> Footer & JSON-LD):** Verify or update `https://www.linkedin.com/company/lagout-technologies` and `https://x.com/lagouttech` with your exact handles.
- [ ] **Testimonials / Customer Logos (`index.html` -> `#social-proof`):** Section is currently `hidden`. Add real customer quotes/logos and remove the `hidden` attribute when ready.
- [ ] **Privacy-Friendly Analytics (`index.html` bottom comment):** Enable Cloudflare Web Analytics in your Cloudflare dashboard and uncomment the `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" ...>` snippet with your real beacon token.
- [ ] **Image Optimization (Optional):** Convert PNGs in `assets/` to WebP/AVIF for maximum Lighthouse performance while keeping `lagout-profile.png` / `lagout-banner.png` referenced in meta tags.
