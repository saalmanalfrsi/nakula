# NAKULA

A fantasy party game platform where the whole table plays on **one phone**. Pass the device around, keep your secrets, and play four original games inspired by Japanese festival nights.

Live site: https://nakula.vercel.app

## Games

| # | Game | Players | What it is |
|---|------|---------|------------|
| 01 | **Codebreakers** | 4 to 12 | Two teams, a grid of words, one Spymaster each. Find your agents and avoid the Assassin. |
| 02 | **Cipher** | 4 to 12 | Each team hides four sigil words. Encoders give clues for a secret code while rivals try to intercept. |
| 03 | **The Impostor** | 3 to 12 | Everyone shares a secret word except the impostor. Give clues, debate and vote. |
| 04 | **Resonance** | 4 to 12 | A Seer sees a hidden target on a scale between two ideas. The team turns a dial to find it. |

All four are fully playable on a single device.

## How one phone stays fair

* **Pass screens** name who should hold the phone next and ask everyone else to look away.
* **Press and hold** is required before any secret appears, so a stray tap never reveals anything.
* **Public screens never receive secret data.** Each game engine exposes a public projection (`publicBoard`, `publicCipher`, `publicImp`, `publicRes`) and only that is passed to shared screens.
* **Secret screens close themselves** when the tab is hidden or the phone locks, and a refresh always resumes on a pass screen.
* **Local only.** Progress, history and settings live in `localStorage`. Secret fields are scrambled in storage. There are no accounts and no servers.

## Tech

* [Next.js 16](https://nextjs.org) App Router with Cache Components, React 19, TypeScript
* Tailwind CSS 4, Motion for animation, Lucide icons
* Web Audio synthesized sound effects and optional ambient music (no audio files)
* Vitest for engine tests

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Quality checks:

```bash
npm run typecheck  # route types + TypeScript
npm run lint       # ESLint
npm run test       # Vitest engine tests
npm run build      # production build
npm run check      # all of the above
```

## Project structure

```
src/
  app/
    (site)/            Landing, play (doors, history, settings), winners, about
    play/<game>/       One route per game, full screen
    icon.svg, favicon.ico, apple-icon.png, opengraph-image.png, manifest.ts
  components/
    art/               Hand built SVG scenes, game key art and the global symbol sprite
    brand/             NAKULA wordmark and monogram paths
    game/              Shared game UI: shell, lobby frame, pass screen, roster, results
    games/<game>/      Screens for each game
    landing/ valley/ site/ dashboard/ leaderboard/ about/
    ui/                Glass buttons, controls, modal, hold button
  lib/
    games/<game>/      Pure game engines (reducers with injected randomness)
    games/registry.ts  Titles, rules and metadata for every game
    storage.ts stats.ts settings.ts sound.ts
```

## Adding a game

1. Write a pure engine in `src/lib/games/<id>/engine.ts`: state type, `create` function, reducer, a `sanitize` function for restored sessions and a public projection that strips secrets. Add tests next to the other engine tests.
2. Register the game in `src/lib/games/registry.ts` (id, title, tagline, rules, players).
3. Build the screens in `src/components/games/<id>/` with `GameShell`, `LobbyFrame`, `PassScreen`, `useGameSession` and `ResultsHero`.
4. Add the route `src/app/play/<id>/page.tsx` and key art in `src/components/art/GameArt.tsx`.
5. Call `recordGame` once when the game ends so the dashboard and leaderboard update.

## Credits

All illustrations, word lists, spectrum cards and sounds were created for NAKULA.
