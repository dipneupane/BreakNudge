# BreakNudge Website

Marketing landing page + privacy policy for the **BreakNudge** Chrome extension,
built with Next.js (App Router) and exported as a fully static site.

## Pages

- `/` — landing page (features, how it works, privacy callout)
- `/privacy/` — the privacy policy required for the Chrome Web Store listing

## Editing content

Almost everything editable lives in one file: [`lib/site.ts`](lib/site.ts).

- `extensionName`, `tagline`, `description`
- `developer`, `email`, `website`
- `chromeStoreUrl` — set this once the extension is published; the hero button
  automatically switches to "Add to Chrome" and links to the store.
- `privacyLastUpdated` — the date shown at the top of the privacy policy.
- `features[]` — the feature cards on the landing page.

The privacy policy text itself is in
[`app/privacy/page.tsx`](app/privacy/page.tsx).

## Develop

```bash
npm install
npm run dev
```

Then open http://localhost:3000

## Build a static site

```bash
npm run build
```

This produces a static export in the `out/` directory (configured via
`output: "export"` in `next.config.mjs`). Upload the contents of `out/` to any
static host — GitHub Pages, Netlify, Vercel, Cloudflare Pages, etc.

The privacy policy will be available at `https://<your-domain>/privacy/` — use
that URL in the Chrome Web Store "Privacy policy URL" field.
