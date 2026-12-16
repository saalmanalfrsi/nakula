@AGENTS.md

# NAKULA project notes

* Brand: the platform name is always written NAKULA. The logo is the serif wordmark only (`src/components/brand`). Every page title is just "NAKULA".
* Copy rules for anything a visitor reads: natural, concise English. No em dashes and no hyphens used as punctuation.
* Look: every screen is an object made of washi, lacquer, wood or cloth (doors, curtains, scrolls, lanterns, streamers), never a generic card grid. No eyebrow labels, pills, icon boxes, glow blobs, emoji, decorative icons or tilted elements. Say a thing once, and leave out what players can already see.
* Palette lives in `src/app/globals.css` (`@theme`). Page styles sit next to it: `valley.css` (landing, footer), `doors.css` (play page), `game.css` (game screens), `pages.css` (winners, about, 404). Custom CSS must stay inside `@layer base` or `@layer components` so Tailwind utilities can override it.
* Fonts are local files in `src/app/fonts`.
* The `short:` variant targets a phone on its side. Check screens at 390x844, 375x667, 844x390 and 1440x810.
* Privacy: never pass secret game state to a public screen. Use the engine's public projection. Secret screens only render after a `PassScreen` hold, and close again when the phone locks (`useCloseWhenHidden`).
* Randomness: `cryptoRng()` only inside event handlers or effects, never during render (Cache Components prerenders client components). Use `mulberry32(seed)` for decorative layouts.
* SVG gradient ids must be unique per instance (`useUid`) because Next keeps hidden routes mounted.
* Checks: `npm run check`. On Windows run Vitest from PowerShell; Git Bash path casing can break it.
