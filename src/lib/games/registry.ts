/**
 * The NAKULA game library. Adding a new game starts here: give it an id,
 * metadata and a route, then build its engine in src/lib/games/<id>.
 */

export type GameId = "codebreakers" | "cipher" | "impostor" | "resonance";

export type GameStatus = "playable" | "soon";

export interface GameMeta {
  id: GameId;
  index: string;
  title: string;
  category: string;
  categoryKey: "strategy" | "communication" | "deduction" | "party";
  tagline: string;
  description: string;
  players: string;
  minPlayers: number;
  maxPlayers: number;
  duration: string;
  difficulty: "Easy" | "Medium" | "Hard";
  status: GameStatus;
  href: string;
  /** Accent used for glows and highlights on this game's surfaces. */
  accent: string;
  rules: string[];
}

export const GAMES: GameMeta[] = [
  {
    id: "codebreakers",
    index: "01",
    title: "Codebreakers",
    category: "Team Strategy",
    categoryKey: "strategy",
    tagline: "One word. Many meanings. A single wrong card.",
    description:
      "A strategic word guessing game where two teams work together to identify hidden cards using secret clues.",
    players: "4 to 12",
    minPlayers: 4,
    maxPlayers: 12,
    duration: "15 min",
    difficulty: "Medium",
    status: "playable",
    href: "/play/codebreakers",
    accent: "#E9B1D2",
    rules: [
      "Split into the Red Team and the Blue Team. Each team picks one Spymaster.",
      "Only the Spymaster may look at the secret key. Pass the phone to them when it is their turn.",
      "The Spymaster gives one word and a number, such as OCEAN 2. The number says how many cards relate to the clue.",
      "Guessers tap cards they believe belong to their team. You may guess up to the number plus one.",
      "A neutral card or an opponent card ends your turn. The Assassin ends the whole game.",
      "The first team to reveal all of its cards wins.",
    ],
  },
  {
    id: "cipher",
    index: "02",
    title: "Cipher",
    category: "Communication Strategy",
    categoryKey: "communication",
    tagline: "Speak in riddles your rivals cannot read.",
    description:
      "A team based game where players exchange secret clues and attempt to decode messages before rivals intercept them.",
    players: "4 to 12",
    minPlayers: 4,
    maxPlayers: 12,
    duration: "30 min",
    difficulty: "Hard",
    status: "playable",
    href: "/play/cipher",
    accent: "#8FB8F5",
    rules: [
      "Each team receives four secret sigil words, numbered 1 to 4. Only that team may see them.",
      "Every round, one Encoder draws a secret three digit code, such as 3 1 4.",
      "The Encoder gives three clues, one for each digit, that point to the matching sigil words.",
      "From round two, the rival team tries to intercept the code first. Then your own team decodes it.",
      "Intercept twice and your team wins. Fail to decode your own code twice and your team loses.",
      "After eight rounds, the team with the best record wins.",
    ],
  },
  {
    id: "impostor",
    index: "03",
    title: "The Impostor",
    category: "Social Deduction",
    categoryKey: "deduction",
    tagline: "Everyone shares a secret. Almost everyone.",
    description:
      "Players receive secret words and must discover who holds a different identity before the impostor blends in.",
    players: "3 to 12",
    minPlayers: 3,
    maxPlayers: 12,
    duration: "10 min",
    difficulty: "Easy",
    status: "playable",
    href: "/play/impostor",
    accent: "#F08C8C",
    rules: [
      "Pass the phone around. Each player privately reads a secret word.",
      "Everyone shares the same word except the Impostor, who gets a different one or none at all.",
      "Take turns saying one word that describes your secret. Be subtle so the Impostor cannot copy you.",
      "Discuss, then vote. The player with the most votes is revealed.",
      "Civilians win by catching every Impostor. Impostors win by surviving until they match the civilians in number.",
    ],
  },
  {
    id: "resonance",
    index: "04",
    title: "Resonance",
    category: "Team Party",
    categoryKey: "party",
    tagline: "Read your friend's mind on a scale of moon to sun.",
    description:
      "Players interpret clues and estimate a hidden position on a conceptual scale. Close guesses score big.",
    players: "4 to 12",
    minPlayers: 4,
    maxPlayers: 12,
    duration: "20 min",
    difficulty: "Easy",
    status: "playable",
    href: "/play/resonance",
    accent: "#E7C58A",
    rules: [
      "Each turn, one Seer secretly sees a hidden target on a scale between two ideas, such as Cold and Hot.",
      "The Seer gives a clue that sits where the target is, for example Soup for something warm but not scorching.",
      "Their team turns the dial to where they think the target hides.",
      "The rival team then calls whether the target is further left or right.",
      "Hit the center for 4 points, nearby bands for 3 or 2. A correct rival call steals 1 point.",
      "The first team to reach the goal score wins.",
    ],
  },
];

export function getGame(id: GameId): GameMeta {
  const game = GAMES.find((g) => g.id === id);
  if (!game) throw new Error(`Unknown game ${id}`);
  return game;
}

export const CATEGORIES = [
  { key: "all", label: "All games" },
  { key: "strategy", label: "Team Strategy" },
  { key: "communication", label: "Communication" },
  { key: "deduction", label: "Social Deduction" },
  { key: "party", label: "Team Party" },
] as const;
