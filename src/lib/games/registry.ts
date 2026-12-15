/**
 * The NAKULA game library. Adding a new game starts here: give it an id,
 * metadata, copy in both languages and a route, then build its engine in
 * src/lib/games/<id>.
 */

import { defineCopy, type Lang } from "@/lib/copy";

export type GameId = "codebreakers" | "cipher" | "impostor" | "resonance";

export type GameStatus = "playable" | "soon";

export type CategoryKey = "strategy" | "communication" | "deduction" | "party";

export type DifficultyKey = "easy" | "medium" | "hard";

/** Language independent facts about a game. */
interface GameBase {
  id: GameId;
  index: string;
  title: string;
  categoryKey: CategoryKey;
  minPlayers: number;
  maxPlayers: number;
  minutes: number;
  difficultyKey: DifficultyKey;
  status: GameStatus;
  href: string;
  /** Accent used for glows and highlights on this game's surfaces. */
  accent: string;
}

interface GameText {
  tagline: string;
  description: string;
  rules: string[];
}

/** A game with its copy in one language. */
export interface GameMeta extends GameBase, GameText {
  category: string;
  players: string;
  duration: string;
  difficulty: string;
}

const BASE: GameBase[] = [
  {
    id: "codebreakers",
    index: "01",
    title: "Codebreakers",
    categoryKey: "strategy",
    minPlayers: 4,
    maxPlayers: 12,
    minutes: 15,
    difficultyKey: "medium",
    status: "playable",
    href: "/play/codebreakers",
    accent: "#E9B1D2",
  },
  {
    id: "cipher",
    index: "02",
    title: "Cipher",
    categoryKey: "communication",
    minPlayers: 4,
    maxPlayers: 12,
    minutes: 30,
    difficultyKey: "hard",
    status: "playable",
    href: "/play/cipher",
    accent: "#8FB8F5",
  },
  {
    id: "impostor",
    index: "03",
    title: "The Impostor",
    categoryKey: "deduction",
    minPlayers: 3,
    maxPlayers: 12,
    minutes: 10,
    difficultyKey: "easy",
    status: "playable",
    href: "/play/impostor",
    accent: "#F08C8C",
  },
  {
    id: "resonance",
    index: "04",
    title: "Resonance",
    categoryKey: "party",
    minPlayers: 4,
    maxPlayers: 12,
    minutes: 20,
    difficultyKey: "easy",
    status: "playable",
    href: "/play/resonance",
    accent: "#E7C58A",
  },
];

const TEXT = defineCopy<Record<GameId, GameText>>({
  en: {
    codebreakers: {
      tagline: "One word. Many meanings. One wrong card.",
      description: "Two teams race to find their agents on a grid of words, guided by one word clues.",
      rules: [
        "Split into Red and Blue. Each team picks a Spymaster.",
        "Only Spymasters see the secret key. Pass them the phone on their turn.",
        "The Spymaster gives one word and a number, like OCEAN 2.",
        "Guessers tap cards. A neutral or rival card ends the turn.",
        "Find all your cards first. Touch the Assassin and you lose.",
      ],
    },
    cipher: {
      tagline: "Speak in riddles your rivals cannot read.",
      description: "Send secret codes with clues only your team understands, while rivals try to intercept.",
      rules: [
        "Each team gets four secret words, numbered 1 to 4.",
        "Each round an Encoder sees a code like 3 1 4 and gives three clues.",
        "From round two, rivals try to intercept the code first.",
        "Then the Encoder's team decodes it.",
        "Two interceptions win. Two miscommunications lose.",
      ],
    },
    impostor: {
      tagline: "Everyone shares a secret. Almost everyone.",
      description: "Everyone gets the same secret word except the Impostor. Find them before they blend in.",
      rules: [
        "Pass the phone. Each player reads their secret word alone.",
        "The Impostor gets a different word, or none at all.",
        "Take turns saying one word about your secret.",
        "Discuss, then vote someone out.",
        "Catch every Impostor to win. Impostors win by outlasting you.",
      ],
    },
    resonance: {
      tagline: "Read your friend's mind on a scale of moon to sun.",
      description: "Give a clue, turn the dial and see how close your team gets to a hidden target.",
      rules: [
        "One Seer secretly sees a target on a scale, like Cold to Hot.",
        "They give a clue that sits right at the target.",
        "Their team turns the dial to find the spot.",
        "Rivals may call left or right to steal a point.",
        "The center is worth 4 points. First team to the goal wins.",
      ],
    },
  },
  id: {
    codebreakers: {
      tagline: "Satu kata. Banyak makna. Satu kartu salah.",
      description: "Dua tim berlomba menemukan agen mereka di papan kata, dipandu petunjuk satu kata.",
      rules: [
        "Bagi jadi Tim Merah dan Tim Biru. Tiap tim memilih satu Spymaster.",
        "Hanya Spymaster yang melihat kunci rahasia. Berikan HP saat gilirannya.",
        "Spymaster memberi satu kata dan satu angka, misalnya LAUT 2.",
        "Penebak mengetuk kartu. Kartu netral atau milik lawan mengakhiri giliran.",
        "Temukan semua kartu timmu lebih dulu. Sentuh Assassin dan kamu kalah.",
      ],
    },
    cipher: {
      tagline: "Bicara lewat sandi yang tak bisa dibaca lawan.",
      description: "Kirim kode rahasia lewat petunjuk yang hanya dipahami timmu, sementara lawan mencoba menyadap.",
      rules: [
        "Tiap tim mendapat empat kata rahasia bernomor 1 sampai 4.",
        "Tiap ronde, satu Penyandi melihat kode seperti 3 1 4 lalu memberi tiga petunjuk.",
        "Mulai ronde dua, tim lawan mencoba menyadap kodenya lebih dulu.",
        "Lalu tim Penyandi menebak kodenya sendiri.",
        "Dua kali menyadap berarti menang. Dua kali salah paham berarti kalah.",
      ],
    },
    impostor: {
      tagline: "Semua berbagi rahasia. Hampir semua.",
      description: "Semua pemain mendapat kata rahasia yang sama, kecuali Impostor. Temukan dia sebelum berbaur.",
      rules: [
        "Oper HP. Tiap pemain membaca kata rahasianya sendirian.",
        "Impostor mendapat kata yang berbeda, atau tidak sama sekali.",
        "Bergiliran sebut satu kata tentang rahasiamu.",
        "Diskusi, lalu pilih siapa yang dikeluarkan.",
        "Warga menang jika semua Impostor tertangkap. Impostor menang jika bertahan.",
      ],
    },
    resonance: {
      tagline: "Tebak isi kepala temanmu, dari bulan sampai matahari.",
      description: "Beri petunjuk, putar dial, dan lihat seberapa dekat timmu dengan target tersembunyi.",
      rules: [
        "Satu Peramal melihat target rahasia pada skala, misalnya Dingin ke Panas.",
        "Ia memberi petunjuk yang pas di titik target.",
        "Timnya memutar dial untuk menebak letaknya.",
        "Tim lawan boleh menebak kiri atau kanan untuk mencuri poin.",
        "Tepat di tengah bernilai 4 poin. Tim pertama yang mencapai target menang.",
      ],
    },
  },
});

const LABELS = defineCopy({
  en: {
    category: { strategy: "Team strategy", communication: "Secret messages", deduction: "Social deduction", party: "Team party" } as Record<CategoryKey, string>,
    difficulty: { easy: "Easy", medium: "Medium", hard: "Hard" } as Record<DifficultyKey, string>,
    players: (min: number, max: number) => `${min} to ${max}`,
    minutes: (n: number) => `${n} min`,
    all: "All games",
  },
  id: {
    category: { strategy: "Strategi tim", communication: "Pesan rahasia", deduction: "Deduksi sosial", party: "Pesta tim" },
    difficulty: { easy: "Mudah", medium: "Sedang", hard: "Sulit" },
    players: (min: number, max: number) => `${min} sampai ${max}`,
    minutes: (n: number) => `${n} mnt`,
    all: "Semua game",
  },
});

export function localizeGames(lang: Lang): GameMeta[] {
  const labels = LABELS[lang];
  return BASE.map((b) => ({
    ...b,
    ...TEXT[lang][b.id],
    category: labels.category[b.categoryKey],
    players: labels.players(b.minPlayers, b.maxPlayers),
    duration: labels.minutes(b.minutes),
    difficulty: labels.difficulty[b.difficultyKey],
  }));
}

const CACHE: Record<Lang, GameMeta[]> = { en: localizeGames("en"), id: localizeGames("id") };

export function gamesIn(lang: Lang): GameMeta[] {
  return CACHE[lang];
}

/** English copy, for code that runs without a language (metadata, sitemap). */
export const GAMES: GameMeta[] = CACHE.en;

export const GAME_IDS: GameId[] = BASE.map((b) => b.id);

export function getGame(id: GameId, lang: Lang = "en"): GameMeta {
  const game = CACHE[lang].find((g) => g.id === id);
  if (!game) throw new Error(`Unknown game ${id}`);
  return game;
}

export function categoriesIn(lang: Lang): { key: CategoryKey | "all"; label: string }[] {
  const labels = LABELS[lang];
  return [
    { key: "all", label: labels.all },
    ...(Object.keys(labels.category) as CategoryKey[]).map((key) => ({ key, label: labels.category[key] })),
  ];
}
