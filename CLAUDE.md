@AGENTS.md

# NAKULA project notes

* Brand: the platform name is always written NAKULA. The logo is the serif wordmark only (`src/components/brand`). Every page title is just "NAKULA".
* Copy rules for anything a visitor reads: natural, concise English. No em dashes and no hyphens used as punctuation.
* Palette lives in `src/app/globals.css` (`@theme`). Custom CSS must stay inside `@layer base` or `@layer components` so Tailwind utilities can override it.
* Privacy: never pass secret game state to a public screen. Use the engine's public projection. Secret screens only render after a `PassScreen` hold.
* Randomness: `cryptoRng()` only inside event handlers or effects, never during render (Cache Components prerenders client components). Use `mulberry32(seed)` for decorative layouts.
* SVG gradient ids must be unique per instance (`useUid`) because Next keeps hidden routes mounted.
* Checks: `npm run check`. On Windows run Vitest from PowerShell; Git Bash path casing can break it.
