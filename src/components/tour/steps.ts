/**
 * Guided tutorial steps for every game, grouped by screen. Each step points at
 * an element with a matching `data-tour` attribute; without a target the step
 * is shown in the middle of the screen. Screens whose name ends in "Typed"
 * belong to rooms, where clues are written instead of said.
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
  kitsune: "table",
};

export const TOURS = defineCopy<Record<GameId, GameTour>>({
  en: {
    codebreakers: {
      lobby: [
        { target: "players", title: "Add players", body: "Type each name. Tap the team color to switch sides." },
        { target: "leader", title: "Choose Spymasters", body: "The gold tag marks each team's Spymaster. They give the clues." },
        { target: "settings", title: "Settings", body: "Pick a word deck, board size and timer. The defaults work well." },
        { target: "start", title: "Start", body: "Tap here when everyone is ready." },
      ],
      handoff: [
        { target: "pass", title: "Pass the phone", body: "Give the phone to the Spymaster named here. Everyone else looks away." },
        { target: "open", title: "Open the key", body: "Only the Spymaster taps here." },
      ],
      spymaster: [
        { target: "key", title: "The secret key", body: "Red and blue are agents. Beige are villagers. The dark card is the Assassin." },
        { target: "clock", title: "The clock", body: "Give your clue before the incense burns out. Need longer? Add 30 seconds." },
        { target: "count", title: "Say one word", body: "Out loud, so everyone hears it. Then pick how many of your cards it points to." },
        { target: "give", title: "Hide the key", body: "The key closes and your team sees the board." },
      ],
      spymasterTyped: [
        { target: "key", title: "The secret key", body: "Red and blue are agents. Beige are villagers. The dark card is the Assassin." },
        { target: "clock", title: "The clock", body: "Give your clue before the incense burns out. Need longer? Add 30 seconds." },
        { target: "clue", title: "One word clue", body: "Write one word that links several of your cards." },
        { target: "count", title: "How many?", body: "Pick how many cards the clue points to." },
        { target: "give", title: "Give the clue", body: "It shows up on every phone at once." },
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
        { target: "players", title: "Two teams", body: "Type names and tap the team color to switch sides. Encoders rotate on their own." },
        { target: "settings", title: "Game length", body: "Choose how many rounds to play." },
        { target: "start", title: "Start", body: "Tap here when everyone is ready." },
      ],
      words: [
        { target: "pass", title: "Team only", body: "Only the named team looks. The other team turns away." },
        { target: "open", title: "Open together", body: "Tap once the whole team is looking." },
      ],
      wordsOpen: [{ target: "words", title: "Your four words", body: "Remember the number of each word. Codes point to these numbers." }],
      handoff: [{ target: "open", title: "The Encoder", body: "Only the Encoder sees this round's code." }],
      encode: [
        { target: "code", title: "Your code", body: "Say one clue out loud for each word, from top to bottom. Never say the words themselves." },
        { target: "share", title: "Hide the code", body: "Tap when everyone has heard all three." },
      ],
      encodeTyped: [
        { target: "code", title: "Your code", body: "Write one clue per digit, hinting at the word with that number." },
        { target: "share", title: "Share", body: "Both teams read your clues, so stay subtle." },
      ],
      intercept: [
        { target: "clues", title: "Intercept", body: "The rival team guesses the code first, from the clues and the earlier rounds." },
        { target: "picker", title: "Pick digits", body: "Tap digits in order. Tap a wheel to free it." },
      ],
      decode: [{ target: "picker", title: "Decode", body: "Now the Encoder's team guesses its own code." }],
      reveal: [{ target: "score", title: "Marks", body: "Gold marks are interceptions, black marks are misses. Two of a kind decide the game." }],
    },
    impostor: {
      lobby: [
        { target: "players", title: "Players", body: "Type each name. Names appear when the phone is passed." },
        { target: "mode", title: "Impostor mode", body: "Twin gives the Impostor a similar word. Blind gives no word at all." },
        { target: "start", title: "Start", body: "Tap here when everyone is ready." },
      ],
      reveal: [
        { target: "pass", title: "Your secret", body: "Each player looks at their word alone, then passes the phone on." },
        { target: "open", title: "Open the curtain", body: "Check that nobody is peeking, then tap." },
      ],
      clues: [
        { target: "speaker", title: "Say one word", body: "Out loud, describe your secret with one word. Not too obvious." },
      ],
      cluesTyped: [{ target: "clue", title: "One word", body: "Describe your secret with one word when it is your turn. Not too obvious." }],
      discuss: [
        { target: "log", title: "Discuss", body: "Who sounds off? Debate the clues." },
        { target: "vote", title: "Vote", body: "Start the vote when the table is ready." },
      ],
    },
    resonance: {
      lobby: [
        { target: "players", title: "Two teams", body: "Type names and tap the team color to switch sides. Seers rotate on their own." },
        { target: "settings", title: "Goal", body: "Choose the score needed to win." },
        { target: "start", title: "Start", body: "Tap here when everyone is ready." },
      ],
      handoff: [{ target: "open", title: "The Seer", body: "Only the Seer sees the hidden target." }],
      seer: [
        { target: "dial", title: "The target", body: "The center band is worth 4 points, the outer bands 3 and 2." },
        { target: "redraw", title: "New card", body: "Tricky pair? Draw another one." },
        { target: "clue", title: "Your clue", body: "Say something that sits right at the target between the two ideas, then hide it." },
      ],
      seerTyped: [
        { target: "dial", title: "The target", body: "The center band is worth 4 points, the outer bands 3 and 2." },
        { target: "redraw", title: "New card", body: "Tricky pair? Draw another one." },
        { target: "clue", title: "Your clue", body: "Write a word or phrase that sits right at the target between the two ideas." },
      ],
      guess: [
        { target: "dial", title: "Turn the dial", body: "Drag the needle to where you think the target is." },
        { target: "lock", title: "Lock it", body: "Lock when your team agrees." },
      ],
      rival: [{ target: "call", title: "Rival call", body: "The other team guesses left or right of the needle to steal a point." }],
      reveal: [{ target: "score", title: "Score", body: "Points go to the team. First to the goal wins." }],
    },
    kitsune: {
      table: [
        { target: "pile", title: "The top card", body: "Match its color, number or sign. The mat under it shows the color in force, and the fox fires circle the way the turns go." },
        { target: "hand", title: "Your cards", body: "Cards that fit stand taller on your turn. Tap one to play it." },
        { target: "deck", title: "The deck", body: "Tap it to draw, as often as you like. Then play a card that fits, or tap Done." },
        { target: "bell", title: "The bell", body: "Two cards left on your turn? Ring before you play. When someone else forgets, ring to catch them." },
      ],
    },
  },
  id: {
    codebreakers: {
      lobby: [
        { target: "players", title: "Tambah pemain", body: "Ketik nama tiap pemain. Ketuk warna tim untuk pindah." },
        { target: "leader", title: "Pilih Spymaster", body: "Label emas menandai Spymaster tiap tim. Merekalah pemberi petunjuk." },
        { target: "settings", title: "Pengaturan", body: "Pilih jenis kata, ukuran papan dan timer. Bawaannya sudah pas." },
        { target: "start", title: "Mulai", body: "Ketuk di sini saat semua siap." },
      ],
      handoff: [
        { target: "pass", title: "Oper HP", body: "Berikan HP ke Spymaster yang disebut di sini. Yang lain jangan melihat." },
        { target: "open", title: "Buka kuncinya", body: "Hanya Spymaster yang mengetuk ini." },
      ],
      spymaster: [
        { target: "key", title: "Kunci rahasia", body: "Merah dan biru adalah agen. Krem adalah warga. Kartu gelap adalah Assassin." },
        { target: "clock", title: "Waktu petunjuk", body: "Beri petunjuk sebelum dupanya habis. Kurang lama? Tambah 30 detik." },
        { target: "count", title: "Ucapkan satu kata", body: "Yang keras, biar semua dengar. Lalu pilih berapa kartu yang dimaksud." },
        { target: "give", title: "Tutup kuncinya", body: "Kunci tertutup dan timmu melihat papan." },
      ],
      spymasterTyped: [
        { target: "key", title: "Kunci rahasia", body: "Merah dan biru adalah agen. Krem adalah warga. Kartu gelap adalah Assassin." },
        { target: "clock", title: "Waktu petunjuk", body: "Beri petunjuk sebelum dupanya habis. Kurang lama? Tambah 30 detik." },
        { target: "clue", title: "Petunjuk satu kata", body: "Tulis satu kata yang menghubungkan beberapa kartumu." },
        { target: "count", title: "Berapa kartu?", body: "Pilih berapa kartu yang dimaksud petunjukmu." },
        { target: "give", title: "Kirim petunjuk", body: "Langsung muncul di semua HP." },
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
        { target: "players", title: "Dua tim", body: "Ketik nama dan ketuk warna tim untuk pindah. Penyandi bergilir otomatis." },
        { target: "settings", title: "Durasi", body: "Pilih jumlah ronde." },
        { target: "start", title: "Mulai", body: "Ketuk di sini saat semua siap." },
      ],
      words: [
        { target: "pass", title: "Khusus tim", body: "Hanya tim yang disebut boleh melihat. Tim lain berbalik." },
        { target: "open", title: "Buka bersama", body: "Ketuk saat satu tim sudah berkumpul." },
      ],
      wordsOpen: [{ target: "words", title: "Empat katamu", body: "Ingat nomor tiap kata. Kode menunjuk nomor ini." }],
      handoff: [{ target: "open", title: "Penyandi", body: "Hanya Penyandi yang melihat kode ronde ini." }],
      encode: [
        { target: "code", title: "Kodemu", body: "Ucapkan satu petunjuk untuk tiap kata, urut dari atas. Jangan sebut katanya." },
        { target: "share", title: "Tutup kodenya", body: "Ketuk saat semua sudah mendengar ketiganya." },
      ],
      encodeTyped: [
        { target: "code", title: "Kodemu", body: "Tulis satu petunjuk per angka, mengarah ke kata bernomor itu." },
        { target: "share", title: "Bagikan", body: "Kedua tim membaca petunjukmu, jadi jangan terlalu jelas." },
      ],
      intercept: [
        { target: "clues", title: "Sadap", body: "Tim lawan menebak kodenya lebih dulu dari petunjuk dan ronde sebelumnya." },
        { target: "picker", title: "Pilih angka", body: "Ketuk angka berurutan. Ketuk roda untuk mengosongkannya." },
      ],
      decode: [{ target: "picker", title: "Pecahkan", body: "Sekarang tim Penyandi menebak kodenya sendiri." }],
      reveal: [{ target: "score", title: "Tanda", body: "Tanda emas berarti sadapan, tanda hitam berarti salah paham. Dua tanda sejenis menentukan hasil." }],
    },
    impostor: {
      lobby: [
        { target: "players", title: "Pemain", body: "Ketik nama tiap pemain. Nama muncul saat HP dioper." },
        { target: "mode", title: "Mode Impostor", body: "Kembar memberi Impostor kata yang mirip. Buta tidak memberi kata sama sekali." },
        { target: "start", title: "Mulai", body: "Ketuk di sini saat semua siap." },
      ],
      reveal: [
        { target: "pass", title: "Rahasiamu", body: "Tiap pemain melihat katanya sendirian, lalu mengoper HP." },
        { target: "open", title: "Buka tirainya", body: "Pastikan tidak ada yang mengintip, lalu ketuk." },
      ],
      clues: [
        { target: "speaker", title: "Sebut satu kata", body: "Ucapkan satu kata tentang rahasiamu. Jangan terlalu jelas." },
      ],
      cluesTyped: [{ target: "clue", title: "Satu kata", body: "Saat giliranmu, tulis satu kata tentang rahasiamu. Jangan terlalu jelas." }],
      discuss: [
        { target: "log", title: "Diskusi", body: "Siapa yang terdengar aneh? Bahas petunjuknya." },
        { target: "vote", title: "Voting", body: "Mulai voting saat semua siap." },
      ],
    },
    resonance: {
      lobby: [
        { target: "players", title: "Dua tim", body: "Ketik nama dan ketuk warna tim untuk pindah. Peramal bergilir otomatis." },
        { target: "settings", title: "Target skor", body: "Pilih skor untuk menang." },
        { target: "start", title: "Mulai", body: "Ketuk di sini saat semua siap." },
      ],
      handoff: [{ target: "open", title: "Peramal", body: "Hanya Peramal yang melihat target tersembunyi." }],
      seer: [
        { target: "dial", title: "Target", body: "Pita tengah bernilai 4 poin, pita luar 3 dan 2." },
        { target: "redraw", title: "Kartu baru", body: "Pasangannya sulit? Ambil yang lain." },
        { target: "clue", title: "Petunjukmu", body: "Sebutkan sesuatu yang pas di titik target di antara dua ide, lalu tutup." },
      ],
      seerTyped: [
        { target: "dial", title: "Target", body: "Pita tengah bernilai 4 poin, pita luar 3 dan 2." },
        { target: "redraw", title: "Kartu baru", body: "Pasangannya sulit? Ambil yang lain." },
        { target: "clue", title: "Petunjukmu", body: "Tulis kata atau frasa yang pas di titik target di antara dua ide." },
      ],
      guess: [
        { target: "dial", title: "Putar dial", body: "Geser jarum ke tempat yang kamu kira target." },
        { target: "lock", title: "Kunci", body: "Kunci saat timmu sepakat." },
      ],
      rival: [{ target: "call", title: "Tebakan lawan", body: "Tim lawan menebak kiri atau kanan jarum untuk mencuri poin." }],
      reveal: [{ target: "score", title: "Skor", body: "Poin masuk ke tim. Tim pertama yang mencapai target menang." }],
    },
    kitsune: {
      table: [
        { target: "pile", title: "Kartu teratas", body: "Cocokkan warna, angka, atau simbolnya. Alas di bawahnya menunjukkan warna yang berlaku, dan api rubah berputar searah giliran." },
        { target: "hand", title: "Kartumu", body: "Saat giliranmu, kartu yang cocok berdiri lebih tinggi. Ketuk untuk memainkannya." },
        { target: "deck", title: "Tumpukan", body: "Ketuk untuk mengambil kartu, sesering yang kamu mau. Lalu mainkan yang cocok, atau ketuk Selesai." },
        { target: "bell", title: "Lonceng", body: "Tinggal dua kartu saat giliranmu? Bunyikan sebelum bermain. Kalau ada yang lupa, bunyikan untuk menangkapnya." },
      ],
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
