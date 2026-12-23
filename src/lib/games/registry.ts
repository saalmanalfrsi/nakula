/**
 * The NAKULA game library. Adding a new game starts here: give it an id,
 * metadata, copy in both languages and a route, then build its engine in
 * src/lib/games/<id>.
 */

import { defineCopy, type Lang } from "@/lib/copy";

export type GameId = "codebreakers" | "cipher" | "impostor" | "resonance" | "kitsune";

/** Language independent facts about a game. */
interface GameBase {
  id: GameId;
  title: string;
  minPlayers: number;
  maxPlayers: number;
  href: string;
}

interface GameText {
  tagline: string;
  rules: string[];
}

/** A game with its copy in one language. */
export interface GameMeta extends GameBase, GameText {
  players: string;
}

const BASE: GameBase[] = [
  {
    id: "codebreakers",
    title: "Codebreakers",
    minPlayers: 4,
    maxPlayers: 12,
    href: "/play/codebreakers",
  },
  {
    id: "cipher",
    title: "Cipher",
    minPlayers: 4,
    maxPlayers: 12,
    href: "/play/cipher",
  },
  {
    id: "impostor",
    title: "The Impostor",
    minPlayers: 3,
    maxPlayers: 12,
    href: "/play/impostor",
  },
  {
    id: "resonance",
    title: "Resonance",
    minPlayers: 4,
    maxPlayers: 12,
    href: "/play/resonance",
  },
  {
    id: "kitsune",
    title: "Kitsune",
    minPlayers: 2,
    maxPlayers: 8,
    href: "/play/kitsune",
  },
];

const TEXT = defineCopy<Record<GameId, GameText>>({
  en: {
    codebreakers: {
      tagline: "One word from your Spymaster. Find every card it points to.",
      rules: [
        "Split into Red and Blue. Each team picks a Spymaster.",
        "Only Spymasters see the secret key.",
        "The Spymaster gives one word and a number, like OCEAN 2.",
        "Guessers tap cards. A neutral or rival card ends the turn.",
        "Find all your cards first. Touch the Assassin and you lose.",
      ],
    },
    cipher: {
      tagline: "Pass your team a code. Keep the other team guessing.",
      rules: [
        "Each team gets four secret words, numbered 1 to 4.",
        "Each round an Encoder sees a code like 3 1 4 and gives three clues.",
        "From round two, rivals try to intercept the code first.",
        "Then the Encoder's team decodes it.",
        "Two interceptions win. Two miscommunications lose.",
      ],
    },
    impostor: {
      tagline: "One of you got a different word. Find them.",
      rules: [
        "Each player reads a secret word alone.",
        "The Impostor gets a different word, or none at all.",
        "Take turns giving one word about your secret.",
        "Discuss, then vote someone out.",
        "Catch every Impostor to win. Impostors win by outlasting you.",
      ],
    },
    resonance: {
      tagline: "A friend gives the clue. You turn the needle.",
      rules: [
        "One Seer secretly sees a target on a scale, like Cold to Hot.",
        "They give a clue that sits right at the target.",
        "Their team turns the dial to find the spot.",
        "Rivals may call left or right to steal a point.",
        "The center is worth 4 points. First team to the goal wins.",
      ],
    },
    kitsune: {
      tagline: "Match the top card. Empty your hand first.",
      rules: [
        "Everyone gets seven cards. Play one that matches the top card by color, number or symbol.",
        "Skip passes over the next player, Turn reverses the order and +2 makes the next player draw two and miss a turn.",
        "Switch trades your whole hand with a player you pick. Fireworks makes everyone else draw one.",
        "Wave passes every hand on one seat. Fan lays down all your numbers of its color with it. Again gives you another turn.",
        "The Fox goes on anything and names the next color. The Fox +4 also makes the next player draw four, but only when you hold nothing in the color on the table.",
        "On your turn draw as many cards as you like, one at a time. Then play one that fits, or tap Done.",
        "Ring the bell as you play your second to last card, or anyone can catch you and you draw two. First to empty their hand wins.",
      ],
    },
  },
  id: {
    codebreakers: {
      tagline: "Satu kata dari Spymaster. Cari semua kartunya.",
      rules: [
        "Bagi jadi Tim Merah dan Tim Biru. Tiap tim memilih satu Spymaster.",
        "Hanya Spymaster yang melihat kunci rahasia.",
        "Spymaster memberi satu kata dan satu angka, misalnya LAUT 2.",
        "Penebak mengetuk kartu. Kartu netral atau milik lawan mengakhiri giliran.",
        "Temukan semua kartu timmu lebih dulu. Sentuh Assassin dan kamu kalah.",
      ],
    },
    cipher: {
      tagline: "Kirim kode ke timmu. Jangan sampai lawan paham.",
      rules: [
        "Tiap tim mendapat empat kata rahasia bernomor 1 sampai 4.",
        "Tiap ronde, satu Penyandi melihat kode seperti 3 1 4 lalu memberi tiga petunjuk.",
        "Mulai ronde dua, tim lawan mencoba menyadap kodenya lebih dulu.",
        "Lalu tim Penyandi menebak kodenya sendiri.",
        "Dua kali menyadap berarti menang. Dua kali salah paham berarti kalah.",
      ],
    },
    impostor: {
      tagline: "Satu orang dapat kata yang beda. Cari dia.",
      rules: [
        "Tiap pemain membaca kata rahasianya sendirian.",
        "Impostor mendapat kata yang berbeda, atau tidak sama sekali.",
        "Bergiliran memberi satu kata tentang rahasiamu.",
        "Diskusi, lalu pilih siapa yang dikeluarkan.",
        "Warga menang jika semua Impostor tertangkap. Impostor menang jika bertahan.",
      ],
    },
    resonance: {
      tagline: "Temanmu kasih petunjuk. Kamu putar jarumnya.",
      rules: [
        "Satu Peramal melihat target rahasia pada skala, misalnya Dingin ke Panas.",
        "Ia memberi petunjuk yang pas di titik target.",
        "Timnya memutar dial untuk menebak letaknya.",
        "Tim lawan boleh menebak kiri atau kanan untuk mencuri poin.",
        "Tepat di tengah bernilai 4 poin. Tim pertama yang mencapai target menang.",
      ],
    },
    kitsune: {
      tagline: "Cocokkan kartu teratas. Habiskan kartumu duluan.",
      rules: [
        "Semua dapat tujuh kartu. Mainkan kartu yang cocok dengan kartu teratas, entah warna, angka, atau simbolnya.",
        "Lewati melompati pemain berikutnya, Putar membalik arah, dan +2 membuat pemain berikutnya mengambil dua kartu dan kehilangan giliran.",
        "Tukar menukar semua kartumu dengan pemain yang kamu pilih. Kembang Api membuat semua pemain lain mengambil satu kartu.",
        "Ombak memindahkan semua kartu di tangan ke kursi berikutnya. Kipas ikut menurunkan semua kartu angkamu yang warnanya sama. Lagi memberimu satu giliran lagi.",
        "Rubah bisa ditaruh di atas kartu apa pun dan memilih warna berikutnya. Rubah +4 juga membuat pemain berikutnya mengambil empat, tapi hanya boleh dimainkan kalau kamu tidak punya kartu berwarna sama dengan yang sedang berlaku.",
        "Saat giliranmu, ambil kartu sebanyak yang kamu mau, satu per satu. Lalu mainkan yang cocok, atau ketuk Selesai.",
        "Bunyikan lonceng saat memainkan kartu kedua terakhir. Kalau lupa, siapa pun bisa menangkapmu dan kamu mengambil dua kartu. Yang pertama menghabiskan kartu menang.",
      ],
    },
  },
});

const LABELS = defineCopy({
  en: {
    players: (min: number, max: number) => `${min} to ${max}`,
  },
  id: {
    players: (min: number, max: number) => `${min} sampai ${max}`,
  },
});

export function localizeGames(lang: Lang): GameMeta[] {
  const labels = LABELS[lang];
  return BASE.map((b) => ({
    ...b,
    ...TEXT[lang][b.id],
    players: labels.players(b.minPlayers, b.maxPlayers),
  }));
}

const CACHE: Record<Lang, GameMeta[]> = { en: localizeGames("en"), id: localizeGames("id") };

export function gamesIn(lang: Lang): GameMeta[] {
  return CACHE[lang];
}

/** English copy, for code that runs without a language (metadata, sitemap). */
export const GAMES: GameMeta[] = CACHE.en;

export function getGame(id: GameId, lang: Lang = "en"): GameMeta {
  const game = CACHE[lang].find((g) => g.id === id);
  if (!game) throw new Error(`Unknown game ${id}`);
  return game;
}
