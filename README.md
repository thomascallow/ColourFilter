# Seasonal Colour Filter

Dim or hide products on shopping sites that fall outside your seasonal colour palette
(12-season system: Light/True/Bright Spring, Light/True/Soft Summer, Soft/True/Deep Autumn, Deep/True/Bright Winter).

This is a **proof of concept**. It works on any site using heuristics, reads colours from
swatches, product names and product photos, and runs entirely on your device with no data shared.

## Where it runs

| Platform | How | Notes |
|---|---|---|
| Chrome, Edge (desktop) | Extension | Load unpacked, or publish to the stores later |
| Safari (macOS) | Extension via Xcode converter | Needs a Mac + Xcode |
| Safari (iOS/iPadOS) | Extension via Xcode converter | Needs a Mac, Xcode, Apple Developer account ($99/yr) to install beyond your own devices |
| **Chrome on Android / iOS** | **Bookmarklet only** | Chrome mobile has no extension support. Edge mobile is the same. |

Both builds share the same code (`src/core`). The only UI is a floating button + panel inside the page, so desktop
and mobile behave identically. On desktop the toolbar icon also toggles the panel.

## Deploy with GitHub

1. Create a repo and push this folder to `main`.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. The workflow (`.github/workflows/build.yml`) runs tests, builds, deploys the site to
   `https://<you>.github.io/<repo>/`, and uploads `seasonal-colour-filter.zip` as a run artifact.
4. To publish the zip: create a **Release**; the workflow attaches the zip to it.

The Pages site contains the bookmarklet (`scf.js`), install instructions, a palette gallery and a colour tester.

## Install

**Chrome / Edge:** download and unzip the extension zip → `chrome://extensions` (or `edge://extensions`) →
enable Developer mode → *Load unpacked* → pick the unzipped folder.

**Safari (macOS and iOS):**
```bash
npm ci && npm run build
xcrun safari-web-extension-converter dist/extension --project-location safari-app
```
Open the generated Xcode project, choose the iOS and/or macOS target, run it, then enable the extension in
Safari settings and allow it on websites. See Apple's docs on Safari web extensions.

**Chrome on Android / iOS (bookmarklet):** open your Pages site, follow the "Add it on a phone" steps. Limits:
sites with a strict Content-Security-Policy may refuse to load the script; settings are stored per site; and
product photos can only be analysed when the image CDN sends CORS headers (the extension has no such limit).

## Develop

```bash
npm install
npm test          # 29 tests: colour maths, palettes, names, card detection, extraction, image analysis, end-to-end
npm run build     # -> dist/extension and dist/site
```

## How it works

1. **Find product cards** (`cards.js`): the smallest ancestor of a large image that also contains a price, kept only
   if 3+ elements share the same tag/class signature (so hero banners and single product pages are ignored).
   A `MutationObserver` picks up infinite scroll.
2. **Read colours** (`extract.js`), in priority order: swatches (small elements with a background colour, `data-color`
   attributes, swatch images) → colour words in title/alt/aria-label/URL slug (`names.js`) → the main photo.
3. **Image fallback** (`image.js`): downscale to 64px, drop a plain background detected from the border, weight the centre,
   k-means in OKLab, merge shading variants, take the dominant cluster. Low confidence → "unknown".
4. **Match** (`match.js`): distance in OKLab to the nearest swatch of your season.
   An item passes if *any* colour it's available in is in the palette. Tolerance: strict 4 / normal 6 / loose 9.
5. **Apply** (`engine.js`): dim or hide misses, badge matches (✓ from swatch/name, ≈ from photo), leave unknowns alone (or dim).

## Tuning

- **Palettes:** `src/core/palettes.js`. These are approximations, not an authoritative standard. Expect to curate them.
- **Tolerance:** `src/core/match.js`. `normal` was calibrated so each season matches roughly 9-27% of arbitrary colours.
- **Colour names:** `src/core/names.js`.

## What is currently possible with this extension

Verified in this repo: colour maths, palette integrity and selectivity, name parsing, card detection and swatch
extraction on synthetic pages (jsdom), image analysis on synthetic pixel data, and an end-to-end run of the full
pipeline and panel UI in jsdom. The bundles build and pass a syntax check.

## Known limitations

- Heuristic card detection will miss some sites and mis-detect others; per-site adapters are the next step.
- A listing usually shows one default colour per product; hidden variants are only seen if swatches are rendered.
- Models in photos (skin tones), patterns, and white-on-white items reduce image accuracy.
- Colour words can be ambiguous ("rose", "stone", "coffee" as non-colours).
- Product-page JSON-LD `color` data isn't used yet.
