/**
 * Guided tutorial steps for every game, grouped by screen. Each step points at
 * an element with a matching `data-tour` attribute; without a target the step
 * is shown in the middle of the screen.
 */

import { defineCopy } from "@/lib/copy";
import type { GameId } from "@/lib/games/registry";

export interface TourStep {
  target?: string;
  title: string;
  body: string;
}

type GameTour = Record<string, TourStep[]>;

/** Screens in play order. Reaching the final one completes the tour. */
export const FINAL_STAGE: Record<GameId, string> = {
  codebreakers: "guess",
  cipher: "reveal",
  impostor: "discuss",
  resonance: "reveal",
};

export const TOURS = defineCopy<Record<GameId, GameTour>>({
  en: {
    codebreakers: {
      lobby: [
        { target: "players", title: "Add players", body: "Type each name. Tap the colored badge to switch teams." },
        { target: "leader", title: "Choose Spymasters", body: "The crown marks each team's Spymaster. They give the clues." },
        { target: "settings", title: "Settings", body: "Pick a word deck, board size and timer. The defaults work well." },
        { target: "start", title: "Start", body: "Tap here when everyone is ready." },
      ],
      roles: [
        { target: "roles", title: "Secret roles", body: "Each player taps their name and holds to see their role alone." },
        { target: "roles-begin", title: "Begin", body: "Once everyone has looked, start the game." },
      ],
      handoff: [
        { target: "pass", title: "Pass the phone", body: "Give the phone to the Spymaster named here. Everyone else looks away." },
        { target: "hold", title: "Press and hold", body: "Hold to open the secret key. A quick tap does nothing." },
      ],
      spymaster: [
        { target: "key", title: "The secret key", body: "Red and blue are agents. Beige are villagers. The dark card is the Assassin." },
        { target: "clue", title: "One word clue", body: "Write one word that links several of your cards." },
        { target: "count", title: "How many?", body: "Pick how many cards the clue points to." },
        { target: "give", title: "Give the clue", body: "The key hides and your team sees the board." },
      ],
      guess: [
        { target: "clue-bar", title: "The clue", body: "Your Spymaster's word and number. You get one bonus guess." },
        { target: "board", title: "Tap twice", body: "Tap a card to select it, then tap again to flip it." },
        { target: "score", title: "Cards left", body: "The first team to find all its cards wins." },
        { target: "end-turn", title: "Stop early", body: "End the turn after at least one guess. Good luck!" },
      ],
    },
    cipher: {
      lobby: [
        { target: "players", title: "Two teams", body: "Type names and tap the badge to switch teams. Encoders rotate on their own." },
        { target: "settings", title: "Game length", body: "Choose how many rounds to play." },
        { target: "start", title: "Start", body: "Tap here when everyone is ready." },
      ],
      words: [
        { target: "pass", title: "Team only", body: "Only the named team looks. The other team turns away." },
        { target: "hold", title: "Press and hold", body: "Hold to see your team's secret words." },
      ],
      wordsOpen: [{ target: "words", title: "Your four words", body: "Remember the number of each word. Codes point to these numbers." }],
      handoff: [{ target: "hold", title: "The Encoder", body: "Only the Encoder holds to see this round's code." }],
      encode: [
        { target: "code", title: "Your code", body: "Give one clue per digit, hinting at the word with that number." },
        { target: "share", title: "Share", body: "Then read the clues aloud. Never say your words." },
      ],
      intercept: [
        { target: "clues", title: "Intercept", body: "The rival team guesses the code first, using these clues and old notes." },
        { target: "picker", title: "Pick digits", body: "Tap digits in order. Tap a slot to clear it." },
      ],
      decode: [{ target: "picker", title: "Decode", body: "Now the Encoder's team guesses its own code." }],
      reveal: [{ target: "score", title: "Tokens", body: "Gold tokens are interceptions, dark tokens are misses. Two of a kind decide the game." }],
    },
    impostor: {
      lobby: [
        { target: "players", title: "Players", body: "Type each name. Names appear when the phone is passed." },
        { target: "mode", title: "Impostor mode", body: "Twin gives the Impostor a similar word. Blind gives no word at all." },
        { target: "start", title: "Start", body: "Tap here when everyone is ready." },
      ],
      reveal: [
        { target: "pass", title: "Your secret", body: "Each player holds to see their word alone, then passes the phone on." },
        { target: "hold", title: "Press and hold", body: "A quick tap never reveals anything." },
      ],
      clues: [
        { target: "speaker", title: "Say one word", body: "Out loud, describe your secret with one word. Not too obvious." },
        { target: "note", title: "Note it", body: "Optional. Notes help everyone remember." },
      ],
      discuss: [
        { target: "log", title: "Discuss", body: "Who sounds off? Debate the clues." },
        { target: "vote", title: "Vote", body: "Start the vote when the table is ready." },
      ],
    },
    resonance: {
      lobby: [
        { target: "players", title: "Two teams", body: "Type names and tap the badge to switch teams. Seers rotate on their own." },
        { target: "settings", title: "Goal", body: "Choose the score needed to win." },
        { target: "start", title: "Start", body: "Tap here when everyone is ready." },
      ],
      handoff: [{ target: "hold", title: "The Seer", body: "Only the Seer holds to see the hidden target." }],
      seer: [
        { target: "dial", title: "The target", body: "The center band is worth 4 points, the outer bands 3 and 2." },
        { target: "redraw", title: "New card", body: "Tricky pair? Draw another one." },
        { target: "clue", title: "Your clue", body: "A word or phrase that sits right at the target between the two ideas." },
      ],
      guess: [
        { target: "dial", title: "Turn the dial", body: "Drag the needle to where you think the target is." },
        { target: "lock", title: "Lock it", body: "Lock when your team agrees." },
      ],
      rival: [{ target: "call", title: "Rival call", body: "The other team guesses left or right of the needle to steal a point." }],
      reveal: [{ target: "score", title: "Score", body: "Points go to the team. First to the goal wins." }],
    },
  },
  id: {
    codebreakers: {
      lobby: [
        { target: "players", title: "Tambah pemain", body: "Ketik nama tiap pemain. Ketuk lencana warna untuk pindah tim." },
        { target: "leader", title: "Pilih Spymaster", body: "Mahkota menandai Spymaster tiap tim. Merekalah pemberi petunjuk." },
        { target: "settings", title: "Pengaturan", body: "Pilih jenis kata, ukuran papan dan timer. Bawaannya sudah pas." },
        { target: "start", title: "Mulai", body: "Ketuk di sini saat semua siap." },
      ],
      roles: [
        { target: "roles", title: "Peran rahasia", body: "Tiap pemain mengetuk namanya lalu menahan tombol untuk melihat perannya sendiri." },
        { target: "roles-begin", title: "Mulai", body: "Setelah semua melihat, mulai permainan." },
      ],
      handoff: [
        { target: "pass", title: "Oper HP", body: "Berikan HP ke Spymaster yang disebut di sini. Yang lain jangan melihat." },
        { target: "hold", title: "Tekan dan tahan", body: "Tahan untuk membuka kunci rahasia. Ketukan singkat tidak membuka apa pun." },
      ],
      spymaster: [
        { target: "key", title: "Kunci rahasia", body: "Merah dan biru adalah agen. Krem adalah warga. Kartu gelap adalah Assassin." },
        { target: "clue", title: "Petunjuk satu kata", body: "Tulis satu kata yang menghubungkan beberapa kartumu." },
        { target: "count", title: "Berapa kartu?", body: "Pilih berapa kartu yang dimaksud petunjukmu." },
        { target: "give", title: "Kirim petunjuk", body: "Kunci tertutup dan timmu melihat papan." },
      ],
      guess: [
        { target: "clue-bar", title: "Petunjuk", body: "Kata dan angka dari Spymaster. Kamu dapat satu tebakan bonus." },
        { target: "board", title: "Ketuk dua kali", body: "Ketuk kartu untuk memilih, lalu ketuk lagi untuk membukanya." },
        { target: "score", title: "Sisa kartu", body: "Tim pertama yang menemukan semua kartunya menang." },
        { target: "end-turn", title: "Berhenti", body: "Akhiri giliran setelah minimal satu tebakan. Semoga beruntung!" },
      ],
    },
    cipher: {
      lobby: [
        { target: "players", title: "Dua tim", body: "Ketik nama dan ketuk lencana untuk pindah tim. Penyandi bergilir otomatis." },
        { target: "settings", title: "Durasi", body: "Pilih jumlah ronde." },
        { target: "start", title: "Mulai", body: "Ketuk di sini saat semua siap." },
      ],
      words: [
        { target: "pass", title: "Khusus tim", body: "Hanya tim yang disebut boleh melihat. Tim lain berbalik." },
        { target: "hold", title: "Tekan dan tahan", body: "Tahan untuk melihat kata rahasia timmu." },
      ],
      wordsOpen: [{ target: "words", title: "Empat katamu", body: "Ingat nomor tiap kata. Kode menunjuk nomor ini." }],
      handoff: [{ target: "hold", title: "Penyandi", body: "Hanya Penyandi yang menahan tombol untuk melihat kode ronde ini." }],
      encode: [
        { target: "code", title: "Kodemu", body: "Beri satu petunjuk per angka, mengarah ke kata bernomor itu." },
        { target: "share", title: "Bagikan", body: "Lalu bacakan petunjuknya. Jangan sebut katamu." },
      ],
      intercept: [
        { target: "clues", title: "Sadap", body: "Tim lawan menebak kodenya lebih dulu dari petunjuk dan catatan lama." },
        { target: "picker", title: "Pilih angka", body: "Ketuk angka berurutan. Ketuk slot untuk menghapus." },
      ],
      decode: [{ target: "picker", title: "Pecahkan", body: "Sekarang tim Penyandi menebak kodenya sendiri." }],
      reveal: [{ target: "score", title: "Token", body: "Token emas berarti sadapan, token gelap berarti salah paham. Dua token sejenis menentukan hasil." }],
    },
    impostor: {
      lobby: [
        { target: "players", title: "Pemain", body: "Ketik nama tiap pemain. Nama muncul saat HP dioper." },
        { target: "mode", title: "Mode Impostor", body: "Kembar memberi Impostor kata yang mirip. Buta tidak memberi kata sama sekali." },
        { target: "start", title: "Mulai", body: "Ketuk di sini saat semua siap." },
      ],
      reveal: [
        { target: "pass", title: "Rahasiamu", body: "Tiap pemain menahan tombol untuk melihat katanya sendiri, lalu mengoper HP." },
        { target: "hold", title: "Tekan dan tahan", body: "Ketukan singkat tidak membuka apa pun." },
      ],
      clues: [
        { target: "speaker", title: "Sebut satu kata", body: "Ucapkan satu kata tentang rahasiamu. Jangan terlalu jelas." },
        { target: "note", title: "Catat", body: "Opsional. Catatan membantu semua mengingat." },
      ],
      discuss: [
        { target: "log", title: "Diskusi", body: "Siapa yang terdengar aneh? Bahas petunjuknya." },
        { target: "vote", title: "Voting", body: "Mulai voting saat semua siap." },
      ],
    },
    resonance: {
      lobby: [
        { target: "players", title: "Dua tim", body: "Ketik nama dan ketuk lencana untuk pindah tim. Peramal bergilir otomatis." },
        { target: "settings", title: "Target skor", body: "Pilih skor untuk menang." },
        { target: "start", title: "Mulai", body: "Ketuk di sini saat semua siap." },
      ],
      handoff: [{ target: "hold", title: "Peramal", body: "Hanya Peramal yang menahan tombol untuk melihat target tersembunyi." }],
      seer: [
        { target: "dial", title: "Target", body: "Pita tengah bernilai 4 poin, pita luar 3 dan 2." },
        { target: "redraw", title: "Kartu baru", body: "Pasangannya sulit? Ambil yang lain." },
        { target: "clue", title: "Petunjukmu", body: "Kata atau frasa yang pas di titik target di antara dua ide." },
      ],
      guess: [
        { target: "dial", title: "Putar dial", body: "Geser jarum ke tempat yang kamu kira target." },
        { target: "lock", title: "Kunci", body: "Kunci saat timmu sepakat." },
      ],
      rival: [{ target: "call", title: "Tebakan lawan", body: "Tim lawan menebak kiri atau kanan jarum untuk mencuri poin." }],
      reveal: [{ target: "score", title: "Skor", body: "Poin masuk ke tim. Tim pertama yang mencapai target menang." }],
    },
  },
});

export const TOUR_UI = defineCopy({
  en: {
    next: "Next",
    back: "Back",
    done: "Got it",
    finish: "Finish",
    skip: "Skip tutorial",
    promptTitle: (game: string) => `New to ${game}?`,
    promptBody: "A quick guided tour shows each step on the real screen.",
    promptStart: "Start tutorial",
    promptSkip: "Skip, I know how to play",
  },
  id: {
    next: "Lanjut",
    back: "Kembali",
    done: "Paham",
    finish: "Selesai",
    skip: "Lewati tutorial",
    promptTitle: (game: string) => `Baru main ${game}?`,
    promptBody: "Tur singkat memandu tiap langkah langsung di layar permainan.",
    promptStart: "Mulai tutorial",
    promptSkip: "Lewati, aku sudah paham",
  },
});
