# NAKULA

Five party games inspired by Japanese festival nights. Sit together and pass **one phone** around, or play from afar with **everyone on their own phone**.

Live site: https://nakula.vercel.app

## Games

| # | Game | Players | What it is |
|---|------|---------|------------|
| 01 | **Codebreakers** | 4 to 12 | Two teams, a grid of words, one Spymaster each. Find your agents and avoid the Assassin. |
| 02 | **Cipher** | 4 to 12 | Each team hides four sigil words. Encoders give clues for a secret code while rivals try to intercept. |
| 03 | **The Impostor** | 3 to 12 | Everyone shares a secret word except the impostor. Give clues, debate and vote. |
| 04 | **Resonance** | 4 to 12 | A Seer sees a hidden target on a scale between two ideas. The team turns a dial to find it. |
| 05 | **Kitsune** | 2 to 8 | A shedding card game on lacquer cards: match the top card, bend the turn order, trade hands with Switch, set off Fireworks, ring the bell on your last card. |

The first four ask how you are playing: on one phone, or each on your own. Kitsune is played on everyone's own phone only.

## How one phone stays fair

* **Pass screens** name who should hold the phone next and ask everyone else to look away.
* **One tap** on the curtain opens a secret. Taps right after the curtain drops are ignored, so a stray one never reveals anything.
* **Clues are spoken**, never typed. The phone only keeps the count, the code or the target.
* **Public screens never receive secret data.** Each game engine exposes a public projection (`publicBoard`, `publicCipher`, `publicImp`, `publicRes`) and only that is passed to shared screens.
* **Secret screens close themselves** when the tab is hidden or the phone locks, and a refresh always resumes on a pass screen.
* **Local only.** Progress, history and settings live in `localStorage`. Secret fields are scrambled in storage. There are no accounts.

## How rooms work

One player opens a room and sends the link (`/r/CODE`) or reads out its four letters. No accounts, just a name.

* **The server referees.** It runs the same engines as the one phone mode and keeps the full game. Each phone receives only what its owner may know (`viewRoom` in `src/lib/rooms/room.ts`).
* **Live updates** arrive over one streamed response per phone, and moves go out as small POST requests. Two moves at the same moment cannot both win: every change has to name the revision it is based on.
* **Clues are typed**, team mates share a chat, see where the others point, and turn the same dial. Whoever holds a secret cannot write in the chat until it is out.
* **Nobody gets stuck.** A phone that goes away is marked, the host can pass over someone who takes too long, and the next player becomes host when the host leaves.
* **Rooms are temporary.** They disappear from the store a few hours after the last move.

### Kitsune tables

* **Seats fill themselves.** When a room has fewer players than seats, the table seats others one by one before the deal, and a player who leaves mid game keeps their seat, played on by the table. **Play now** puts a player at a table someone opened a moment ago, or opens one.
* **Those seats play fair.** `botMove` (`src/lib/games/kitsune/bot.ts`) only receives its own hand and the public table, the same as a person in that seat. Which seats they are, who sits down next and what they will do stays on the server (`src/lib/rooms/kitsune.ts`).
* **The server has no clock.** Each view carries `wake`, the next moment something is due, and phones nudge the server then. A nudge does one thing at most.
* **Quick match tables** keep chat closed, since strangers sit together.

Rooms need a Redis store with a REST API, such as Upstash for Redis from the Vercel Marketplace. Set `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or the `UPSTASH_REDIS_REST_*` pair) and build again. Without a store the site offers the one phone mode only. In `npm run dev` rooms live in memory. To try a production build the same way, set `NAKULA_ROOMS=memory` for both `next build` and `next start`.

## Tech

* [Next.js 16](https://nextjs.org) App Router with Cache Components, React 19, TypeScript
* Tailwind CSS 4, Motion for animation, Lucide icons
* Web Audio synthesized sound effects and optional ambient music (no audio files)
* Server-sent updates and Upstash Redis over plain `fetch` for rooms
* Vitest for engine and room tests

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
    (site)/            Landing, play (doors, history), winners, about
    play/<game>/       One route per game, full screen
    r/[code]/          A room, at the address that friends receive
    api/rooms/         Opening, joining, moves and the live line
    icon.svg, favicon.ico, apple-icon.png, opengraph-image.png, manifest.ts
  components/
    art/               Hand built SVG scenes, game key art and the global symbol sprite
    brand/             NAKULA wordmark and monogram paths
    game/              Shared game UI: frame, mode choice, lobby, pass screen, roster, results
    games/<game>/      Screens for each game. `parts.tsx` holds what both modes share
    room/              Lobby, chat and the own phone screens of each game
    landing/ valley/ site/ dashboard/ leaderboard/ about/
    ui/                Buttons, controls, modal
  lib/
    games/<game>/      Pure game engines (reducers with injected randomness)
    games/registry.ts  Titles, rules and metadata for every game
    rooms/             Rooms: server rules, what each phone may see, store, browser client
    storage.ts stats.ts settings.ts sound.ts
```

## Adding a game

1. Write a pure engine in `src/lib/games/<id>/engine.ts`: state type, `create` function, reducer, a `sanitize` function for restored sessions and a public projection that strips secrets. Add tests next to the other engine tests.
2. Register the game in `src/lib/games/registry.ts` (id, title, tagline, rules, players).
3. Build the screens in `src/components/games/<id>/` with `GameShell`, `LobbyFrame`, `PassScreen`, `useGameSession` and `ResultsHero`.
4. Add the route `src/app/play/<id>/page.tsx` (wrapped in `GameEntry`) and key art in `src/components/art/GameArt.tsx`.
5. For rooms, add the game to `src/lib/rooms/plays.ts` (its moves and what each phone sees) and a screen in `src/components/room/`.
6. Call `recordGame` once when the game ends so the dashboard and leaderboard update.

## Credits

All illustrations, word lists, spectrum cards and sounds were created for NAKULA.
