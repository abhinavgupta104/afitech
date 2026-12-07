# AFI Technologies

Rebuild of [afitechnologies.co.in](https://afitechnologies.co.in) — the website of a
membrane keypad manufacturer in Kondhwa, Pune.

Static site built with Astro. The homepage's scroll choreography is pure CSS
scroll-driven animation; the only scripts on the site are the mobile navigation
toggle, the quote form, and analytics behind a cookie choice. One PHP file on
the host receives the quote form.

## Running it

```bash
npm install
npm run dev        # local dev server
npm run build      # static output to dist/
npm run preview    # serve the built site
```

## How it is organised

```
src/
  data/            every fact about the company lives here, once
    site.ts        name, address, contacts, ISO certificate, headline figures
    products.ts    the six product lines; slugs reproduce the old WordPress URLs
    specs.ts       technical specifications
    industries.ts  sectors served
    story.ts       the homepage narrative
  components/      header, footer, logo, CTA, cookie banner, the drawn SVG artwork
  layouts/Base.astro
  pages/           one file per route
  scripts/
    analytics.ts   Google Analytics 4 and Microsoft Clarity, behind the cookie choice
public/
  .htaccess        cache + security headers, applied by Hostinger; Vercel ignores it
  api/quote.php    receives the quote form and emails it (needs PHP: Hostinger)
```

Three rules worth keeping:

1. **Facts are imported, never retyped.** The old site said "over 12 years" in
   seven places and "over 15 years" in five. Anything a visitor reads about the
   company comes from `src/data/site.ts`.
2. **URLs are frozen.** Product slugs match the old WordPress paths exactly, so
   no inbound link or search ranking breaks in the migration. `trailingSlash` is
   set to `always` for the same reason.
3. **Test scripts under the real security headers.** `.htaccess` sends
   `script-src 'self'`, which blocks inline scripts, and `npm run preview` does
   not send it. `astro.config.mjs` keeps every script in its own file for this
   reason: inlined, the mobile menu stopped working on Hostinger and nowhere else.

## Accessibility and performance budget

Checked on every page at 1440px and 390px:

| | |
|---|---|
| Contrast failures | 0 |
| Tap targets under 24px | 0 |
| Horizontal page scroll | none |
| Runtime JavaScript | 2 small files |

All scroll animation sits behind `@supports (animation-timeline: view())` **and**
`prefers-reduced-motion: no-preference`. Without either, the page renders
complete and static — the tall pinned sections collapse rather than becoming
dead scroll space. The pinned sections also need 600px of height, so a phone in
landscape gets the same stacked layout as one held upright.

## Search

What every page carries, all from `src/layouts/Base.astro`:

- **Title** through `withBrand()` in `src/data/site.ts`: the search phrase
  first, the brand appended only while the whole title fits in 60 characters.
  Write titles as `withBrand('Tactile Membrane Keypad Manufacturer')`, never by
  hand.
- **Description** under 160 characters, written per page.
- **Canonical URL**, robots directives (`max-image-preview:large`), and
  `noindex` on the 404 page.
- **Share image** (`og:image`): product pages use their card in `public/og/`,
  CNC parts use their own main photo, everything else uses `default.jpg`.
  Cards are drawn by `scripts/og-cards.mjs` with headless Chrome; rerun it
  after changing a card's wording or adding a product (instructions in the
  file). Keep each card under 300 KB, or WhatsApp shows no preview.
- **Structured data**: Organization/LocalBusiness with logo, address, contact
  point and ISO credential; WebSite; WebPage; BreadcrumbList. Product lines are
  marked up as `Service` (made to drawing, no list price), CNC parts as
  `Product` with a priced `Offer`.

CNC part numbers are written as `A98L-0001-0298#T`, but search engines split
at the `#`, so a search for `A98L-0001-0298T` would miss the page. Each part
page also states the number without the `#`.

`public/.htaccess` maps the old WordPress URLs that Google may still request
(Rank Math sitemaps, `?p=` shortlinks, `/feed/`, `/author/`) to their new
pages, and strips `index.html` from URLs.

Fonts are self-hosted from `src/assets/fonts/` (see `src/styles/fonts.css`),
so text never waits on a third-party origin.

## Enquiries and measurement

**The quote form** (`src/components/QuoteForm.astro`) posts to
`public/api/quote.php` on the same host. The script emails the enquiry, with
up to five drawings (10 MB in all) attached, to `afitechnologies1@gmail.com`
from `noreply@afitechnologies.co.in`, with Reply-To set to the visitor, so
replying in Gmail answers the customer. Hostinger allows 100 such emails a
day. A private copy of each enquiry is kept in `quote-inbox/` beside
`public_html` (not downloadable) and deleted after 180 days; if an email ever
goes missing, it is there, under the reference the visitor was shown. Spam is
filtered by a hidden field and a limit of ten posts an hour per connection.
Without JavaScript the browser posts normally and lands on `/thank-you/`.

The domain's mail (MX) still points at the old host, so any
`@afitechnologies.co.in` mailboxes live there, not on Hostinger; the form
needs none. Do not move MX without checking what is on the old host first. If
an enquiry email lands in spam, mark it "Not spam" once in Gmail.

**Analytics** (`src/scripts/analytics.ts`), both on the business's Google
account:

- Google Analytics 4, measurement ID `G-KG2BJ7RG7B`: data kept 14 months,
  linked to Search Console. It counts four lead actions: `generate_lead` (quote
  form sent), `click_to_call`, `whatsapp_click` and `email_click`, each with
  where the link sat (`header`, `footer`, `page`).
- Microsoft Clarity, project `zpe57f8lxp`: session replays and heatmaps. It
  masks what visitors type.

The cookie banner (`src/components/ConsentBanner.astro`) follows Google
Consent Mode v2: analytics starts denied for visitors from the EEA, the UK and
Switzerland and allowed elsewhere; anyone can decline, and "Cookie settings"
in the footer reopens it. Tags load only on `afitechnologies.co.in`, never on
localhost or previews. `/privacy-policy/` describes all of this: change it
when the code changes.

**IndexNow**: `public/e6eeea48e8b59d6c1bb5f4267f1951a2.txt` is the site's
key. After publishing new or changed pages, submit their URLs to
`https://api.indexnow.org/indexnow` with that key, and Bing (and the other
IndexNow engines) re-crawl them within hours.

### For the site owner to do

These cannot be done from the code:

1. **Google Search Console.** Done 7 Dec 2026: domain property verified by DNS
   TXT record, owned by the developer's Google account and the business
   account that manages the Business Profile; `sitemap-index.xml` submitted
   (read successfully, 47 pages); indexing requested for the main pages. Still
   to do: check the Page indexing report after two to four weeks.
2. **Bing Webmaster Tools.** Done 7 Dec 2026: imported from Search Console
   under the business account, sitemap submitted, homepage live-tested
   (Bingbot fetches it fine) and submitted. Check Search Performance and
   AI Performance (how often Copilot and Bing answers cite the site) monthly.
3. **Google Business Profile.** The single biggest lever for "membrane keypad
   manufacturer in Pune". Managed from the business's own Google account. On 7
   Dec 2026 the wrong categories (software, telecoms) were replaced, the
   description rewritten, hours set to match the site and the four missing
   product lines added. Still to do: the phone number is rejected by Google
   under its misrepresentation policy (twice), so appeal it with proof that
   the number belongs to the business; add real photos (outside, signage, the
   shop floor); reply to every new review. The site links to the listing
   through `mapUrl` in `src/data/site.ts`.
4. **Same name, address and phone everywhere**: IndiaMART, ExportersIndia,
   JustDial, TradeIndia. Mismatches dilute local ranking.
5. **A LinkedIn company page**, then update `site.social.linkedin`.
6. **Optional, for CNC rich results:** a shipping and returns policy. Google
   recommends both on a priced product and flags their absence as warnings
   (not errors); once written, they can be added to the CNC `Offer` markup.

## Still needs the client to confirm

Values marked `VERIFY` in `src/data/site.ts`:

- **12 or 15 years?** The old site claimed both. Currently 15+.
- **Activation force for non-tactile** was published as `125–250 MGS`
  (milligrams). Corrected to grams in `src/data/specs.ts`; needs an engineer to
  confirm.
- **Team size.** The site says "20+ on the technical team"; the company's
  IndiaMART profile says "Upto 10 People".
- **Email.** `afitechnologies1@gmail.com` — a domain address reads better on a
  quotation.
- **LinkedIn** currently points at a personal profile, not a company page.
- **No logo exists.** Checked the old site, its favicon (the stock WordPress
  "W"), YouTube, IndiaMART, ExportersIndia and the ISO certificate. The header
  and footer render a wordmark until real artwork arrives — see
  `src/components/Logo.astro` for the drop-in point.

## Photography

Three process photographs are frames from AFI's own YouTube videos and are low
resolution. Four process steps have no photograph at all and use technical
drawings instead (`src/components/StepArt.astro`), clearly marked to be replaced.
Product cutouts top out around 700px, so they are displayed at sizes that do not
upscale.

A reshoot — the products on a consistent background, plus the drawing desk, the
die-cutting press and a lamination press closing — is the single biggest visual
upgrade still available.

## Not in this repo

`_audit/` holds the analysis of the previous site: scraped pages, screenshots
and measurements. It is kept out of version control deliberately — working
notes rather than site source, and around 7 MB of it.
