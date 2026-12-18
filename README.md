<div align="center">

<img src=".github/banner.jpg" alt="BreakNudge: rest your eyes, stretch, and hydrate on your coding rhythm" width="100%" />

# BreakNudge Website

**The landing page and privacy policy for [BreakNudge](#about-breaknudge), an idle-aware break-reminder Chrome extension.**

[![Live site](https://img.shields.io/badge/live-break--nudge--website.vercel.app-000?logo=vercel)](https://break-nudge-website.vercel.app)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=fff)
![Static export](https://img.shields.io/badge/output-static%20HTML-success)

[Live site](https://break-nudge-website.vercel.app) ·
[Privacy policy](https://break-nudge-website.vercel.app/privacy/) ·
[Quick start](#quick-start) · [Editing content](#editing-content) · [Deploy](#deploy)

</div>

---

## About BreakNudge

BreakNudge is a Manifest V3 Chrome extension that reminds developers and desk workers to rest their eyes, stretch,
drink water and focus with a built-in Pomodoro timer. Its timers **pause when you step away**, so it never nudges an
empty chair, and it keeps everything in your browser: no accounts, no analytics, no network calls.

> **Chrome Web Store:** coming soon. Once the listing is live, the site's hero button switches to **Add to Chrome**
> automatically (see [`chromeStoreUrl`](#editing-content)).

This repository is only the website. It doesn't contain the extension's source code.

## What's on the site

| Route       | What it shows                                                                           |
| ----------- | --------------------------------------------------------------------------------------- |
| `/`         | Landing page: hero, feature cards, "how it works" steps and a privacy callout           |
| `/privacy/` | Full privacy policy, used as the **Privacy policy URL** on the Chrome Web Store listing |

The site is a **fully static export**: no server, no API routes, no tracking scripts. It can be hosted anywhere that
serves HTML.

## Tech stack

- **[Next.js 16](https://nextjs.org/)** (App Router) with `output: "export"` for static HTML
- **React 19** and **TypeScript**
- **Plain CSS** in a single `app/globals.css`, with no UI framework or CSS-in-JS
- `trailingSlash: true`, so `/privacy/` is emitted as `privacy/index.html` and works on any static host

## Quick start

Requires **Node.js 20.9 or later**.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script          | What it does                                     |
| --------------- | ------------------------------------------------ |
| `npm run dev`   | Start the dev server with hot reload             |
| `npm run build` | Build the static site into `out/`                |
| `npm run start` | Not used: a static export has no server to start |

To preview the production build locally, serve the `out/` folder with any static server, for example
`npx serve out`.

## Project structure

```
app/
├─ layout.tsx          # <html> shell, site-wide metadata, header and footer
├─ page.tsx            # landing page (/)
├─ privacy/page.tsx    # privacy policy (/privacy/)
└─ globals.css         # all styles
lib/
└─ site.ts             # every editable detail: name, copy, links, feature cards
next.config.mjs        # static export + trailing-slash config
```

## Editing content

Almost everything you'd want to change lives in **[`lib/site.ts`](lib/site.ts)**, so you rarely need to touch the
pages.

| Field                                     | Used for                                                                    |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| `extensionName`, `tagline`, `description` | Page titles, metadata and hero copy                                         |
| `developer`, `email`, `website`           | Footer, contact links and the privacy policy                                |
| `chromeStoreUrl`                          | Leave empty until published; then the hero button becomes **Add to Chrome** |
| `privacyLastUpdated`                      | The "Last updated" date at the top of the privacy policy                    |
| `features[]`                              | The feature cards on the landing page (`icon`, `title`, `description`)      |

The privacy policy text itself is in [`app/privacy/page.tsx`](app/privacy/page.tsx). When you change it, update
`privacyLastUpdated` too.

## Deploy

```bash
npm run build      # → out/
```

Upload the contents of `out/` to any static host. The live site runs on **Vercel**, which detects Next.js and needs no
extra configuration. It also works on GitHub Pages, Netlify and Cloudflare Pages.

After deploying, use `https://<your-domain>/privacy/` as the **Privacy policy URL** in the Chrome Web Store developer
dashboard.

## Publishing checklist

- [ ] Set `chromeStoreUrl` in `lib/site.ts` to the Web Store listing URL
- [ ] Make sure `website` in `lib/site.ts` matches the deployed domain
- [ ] Confirm the feature cards match what the released extension does
- [ ] Re-check the privacy policy against the extension's permissions, and bump `privacyLastUpdated`
