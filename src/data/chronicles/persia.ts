import type { ChronicleChapterDef } from './types';

function makePersiaChapter(
  chapterNum: number,
  subArc: string,
  title: string,
  puzzleTag: string,
  cfg: Partial<ChronicleChapterDef> & {
    objectiveText: string;
    introDialogue: ChronicleChapterDef['introDialogue'];
    outroDialogue: ChronicleChapterDef['outroDialogue'];
    enemies: ChronicleChapterDef['enemies'];
  }
): ChronicleChapterDef {
  return {
    id: `persia_${chapterNum}`,
    faction: 'persia',
    chapterNum,
    subArc,
    title,
    puzzleTag,
    mapWidth: cfg.mapWidth || 1860,
    mapHeight: cfg.mapHeight || 980,
    tileKey: cfg.tileKey || 'sand',
    playerStart: cfg.playerStart || { x: 160, y: 490 },
    goalPoint: cfg.goalPoint || { x: (cfg.mapWidth || 1860) - 160, y: 490, label: 'Gerbang Persepolis' },
    mustDefeatBoss: cfg.mustDefeatBoss,
    fogRadius: cfg.fogRadius,
    sandstormPushX: cfg.sandstormPushX ?? -42,
    campfires: [],
    watchtowers: cfg.watchtowers || [],
    objectiveText: cfg.objectiveText,
    introDialogue: cfg.introDialogue,
    outroDialogue: cfg.outroDialogue,
    walls: cfg.walls || [],
    tablets: cfg.tablets || [],
    switches: cfg.switches || [],
    barrels: cfg.barrels || [],
    gates: cfg.gates || [],
    chests: cfg.chests || [{ id: `per_c${chapterNum}`, x: 960, y: 210, gold: 480 + chapterNum * 80, gems: 48 + chapterNum * 6 }],
    spikeTraps: cfg.spikeTraps || [],
    poisonZones: cfg.poisonZones || [],
    totems: cfg.totems || [],
    enemies: cfg.enemies,
    allies: cfg.allies || [],
    rewardGold: cfg.rewardGold || 560 + chapterNum * 120,
    rewardGems: cfg.rewardGems || 58 + chapterNum * 10,
    rewardShards: cfg.rewardShards || 18 + chapterNum * 3,
    relicReward: cfg.relicReward,
  };
}

export const PERSIA_CHAPTERS: ChronicleChapterDef[] = [
  // ================= ARC I: BAZAR MIRAGE OASIS (Ch. 1–5) =================
  makePersiaChapter(1, 'Arc I — Bazar Mirage Oasis', 'Menara Pengintai Bazar', '👁️ Stealth Watchtower', {
    sandstormPushX: -28,
    objectiveText: 'Hindari sorot lampu Menara Pengintai (atau hancurkan dari belakang) agar alarm tidak berbunyi!',
    introDialogue: [
      { speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Selamat datang di Mirage Oasis. Menara pengintai sindikat menyapu jalanan — jika tertangkap sorotnya, alarm akan memanggil pasukan elit!' },
      { speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Amati putaran lampunya, menyelinap di celah gelap, atau hancurkan menaranya dari belakang!' },
    ],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Sempurna! Tanpa jejak — mari masuk lebih dalam ke bazar.' }],
    watchtowers: [
      { id: 'pw1_1', x: 760, y: 490, hp: 420, visionRange: 250, sweepSpeed: 0.9, startAngle: 0 },
      { id: 'pw1_2', x: 1280, y: 360, hp: 420, visionRange: 240, sweepSpeed: -0.85, startAngle: 2.2 },
    ],
    tablets: [{ id: 'per_tab_1', x: 320, y: 260, title: 'Sandi Bayangan I', text: '“Sorot menara merah memanggil bala bantuan! Gunakan DASH untuk melintas cepat atau hancurkan menara dari belakang!”' }],
    enemies: [
      { id: 'p1_1', enemyId: 'enemy_assassin', level: 2, x: 960, y: 660 },
      { id: 'p1_2', enemyId: 'enemy_plague_archer', level: 3, x: 1460, y: 520 },
    ],
  }),

  makePersiaChapter(2, 'Arc I — Bazar Mirage Oasis', 'Tembok Ilusi Bazar', '✨ Illusion Wall', {
    sandstormPushX: -32,
    objectiveText: 'Temukan Dinding Ilusi (berkilau ungu) yang bisa ditembus untuk melewati jalan buntu!',
    introDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Di Persia, tidak semua tembok itu nyata! Dekati dinding berkilau ungu — itu dinding ilusi!' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Jalan rahasia sindikat berhasil kita tembus!' }],
    walls: [
      { x: 820, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 820, y: 400, w: 80, h: 180, kind: 'illusion' },
      { x: 820, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    watchtowers: [{ id: 'pw2_1', x: 1220, y: 490, hp: 460, visionRange: 240, sweepSpeed: 1.0 }],
    enemies: [
      { id: 'p2_1', enemyId: 'raider_cavalry', level: 3, x: 560, y: 490 },
      { id: 'p2_2', enemyId: 'enemy_pyromancer', level: 3, x: 1420, y: 490 },
    ],
  }),

  makePersiaChapter(3, 'Arc I — Bazar Mirage Oasis', 'Sandi Tiga Obor Oasis', '🧩 3-Rune + Stealth', {
    sandstormPushX: -35,
    objectiveText: 'Baca Prasasti Oasis & nyalakan 3 Saklar Obor sesuai urutan sambil hindari Menara Pengintai!',
    introDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Tiga obor mengunci gerbang bazar. Amati menara di tengah sebelum menekan saklar!' }],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Gerbang terbuka — gudang barel sindikat ada di depan.' }],
    walls: [
      { x: 1220, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1220, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'per_tab_3', x: 340, y: 240, title: 'Sandi Obor Oasis', text: '“Nyalakan dari SELATAN (🌙), lalu UTARA (☀️), terakhir TENGAH (🔥)!”' }],
    switches: [
      { id: 'p3_s', x: 760, y: 740, symbol: '🌙', color: '#b565e8' },
      { id: 'p3_n', x: 760, y: 240, symbol: '☀️', color: '#ffd54f' },
      { id: 'p3_m', x: 1020, y: 490, symbol: '🔥', color: '#ff6b6b' },
    ],
    gates: [{ id: 'p3_g', x: 1220, y: 400, w: 80, h: 180, requiredSwitchIds: ['p3_s', 'p3_n', 'p3_m'], sequenceOrder: ['p3_s', 'p3_n', 'p3_m'] }],
    watchtowers: [{ id: 'pw3_1', x: 760, y: 490, hp: 500, visionRange: 230, sweepSpeed: 0.95 }],
    enemies: [{ id: 'p3_1', enemyId: 'enemy_assassin', level: 4, x: 1460, y: 490 }],
  }),

  makePersiaChapter(4, 'Arc I — Bazar Mirage Oasis', 'Gudang Barel Gurun', '📦 Sokoban + Sandstorm', {
    sandstormPushX: -52,
    objectiveText: 'Dorong 2 Barel ke Lempeng Tekanan melawan embusan Badai Pasir!',
    introDialogue: [{ speaker: 'Cataphract', spriteKey: 'cavalry_persia', text: 'Badai pasir mendorong kita ke barat! Dorong barel dengan mantap ke timur!' }],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Pemimpin Sindikat Assassin menunggu di halaman istana bazar!' }],
    walls: [
      { x: 1180, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1180, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'p4_s1', x: 960, y: 280, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'p4_s2', x: 960, y: 700, symbol: '◆', color: '#b565e8', requiresBarrel: true },
    ],
    barrels: [{ id: 'p4_b1', x: 520, y: 280 }, { id: 'p4_b2', x: 520, y: 700 }],
    gates: [{ id: 'p4_g', x: 1180, y: 400, w: 80, h: 180, requiredSwitchIds: ['p4_s1', 'p4_s2'] }],
    enemies: [
      { id: 'p4_1', enemyId: 'enemy_pyromancer', level: 5, x: 780, y: 490 },
      { id: 'p4_2', enemyId: 'enemy_assassin', level: 5, x: 1440, y: 490 },
    ],
  }),

  makePersiaChapter(5, 'Arc I — Bazar Mirage Oasis', 'MINI-BOSS: Ketua Sindikat Bayangan', '👑 Stealth + Totem Boss', {
    mustDefeatBoss: true,
    sandstormPushX: -45,
    objectiveText: 'Hancurkan 2 Totem Bayangan & kalahkan Ketua Sindikat Assassin!',
    introDialogue: [{ speaker: 'Night Stalker', spriteKey: 'enemy_assassin', text: 'Kalian berani mengusik Bazar Mirage?! Rasakan bilah gurun!' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Sindikat tumbang! Mereka menyebut Siege Warlord sedang bersembunyi di balik Labirin Gumuk Pasir.' }],
    totems: [
      { id: 'pt5_1', x: 1020, y: 210, hp: 680, label: 'Totem Pasir I' },
      { id: 'pt5_2', x: 1020, y: 770, hp: 680, label: 'Totem Pasir II' },
    ],
    watchtowers: [{ id: 'pw5_1', x: 740, y: 490, hp: 520, visionRange: 210, sweepSpeed: 1.0 }],
    enemies: [
      { id: 'p5_1', enemyId: 'enemy_plague_archer', level: 6, x: 900, y: 340 },
      { id: 'p5_b', enemyId: 'enemy_assassin', level: 7, x: 1220, y: 490, isBoss: true, protectedByTotems: true },
    ],
    rewardGold: 1150,
    rewardGems: 145,
    rewardShards: 34,
  }),

  // ================= ARC II: LABIRIN GUMUK PASIR (Ch. 6–10) =================
  makePersiaChapter(6, 'Arc II — Labirin Gumuk Pasir', 'Badai Pasir & Kabut Gurun', '🌪️ Sandstorm + Fog', {
    sandstormPushX: -68,
    fogRadius: 290,
    objectiveText: 'Lawan dorongan badai pasir di tengah kabut debu & temukan jalan keluar labirin!',
    introDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Badai pasir memuncak! Gunakan Dash untuk menerobos angin kencang!' }],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Kita menemukan reruntuhan menara pengintai ganda di depan.' }],
    walls: [
      { x: 560, y: 120, w: 90, h: 360, kind: 'stone' },
      { x: 1060, y: 500, w: 90, h: 360, kind: 'stone' },
    ],
    enemies: [
      { id: 'p6_1', enemyId: 'raider_cavalry', level: 7, x: 760, y: 540 },
      { id: 'p6_2', enemyId: 'enemy_scythe_chariot', level: 7, x: 1360, y: 420 },
    ],
  }),

  makePersiaChapter(7, 'Arc II — Labirin Gumuk Pasir', 'Penyusupan Menara Ganda', '👁️ Dual Watchtower', {
    sandstormPushX: -48,
    objectiveText: 'Lewati 3 Menara Pengintai berputar & aktifkan 2 saklar gerbang!',
    introDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Tiga menara pengintai saling bersilangan! Pilih timing tepat atau hancurkan satu per satu.' }],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Luar biasa, pos penjagaan mereka berhasil ditembus!' }],
    walls: [
      { x: 1260, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1260, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'p7_s1', x: 960, y: 240, symbol: '🌙', color: '#b565e8' },
      { id: 'p7_s2', x: 960, y: 740, symbol: '🌙', color: '#ffd54f' },
    ],
    gates: [{ id: 'p7_g', x: 1260, y: 400, w: 80, h: 180, requiredSwitchIds: ['p7_s1', 'p7_s2'] }],
    watchtowers: [
      { id: 'pw7_1', x: 640, y: 320, hp: 560, visionRange: 230, sweepSpeed: 1.0 },
      { id: 'pw7_2', x: 640, y: 660, hp: 560, visionRange: 230, sweepSpeed: -1.0 },
      { id: 'pw7_3', x: 1060, y: 490, hp: 560, visionRange: 230, sweepSpeed: 1.1 },
    ],
    enemies: [{ id: 'p7_1', enemyId: 'enemy_pyromancer', level: 8, x: 1500, y: 490 }],
  }),

  makePersiaChapter(8, 'Arc II — Labirin Gumuk Pasir', 'Pembebasan Kavaleri Persia', '🛡️ Rescue + Illusion', {
    sandstormPushX: -45,
    objectiveText: 'Temukan dinding ilusi, bebaskan 2 Kavaleri Persia, & kalahkan penjaga!',
    introDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Pasukan Cataphract kita disembunyikan di balik dinding ilusi utara & selatan!' }],
    outroDialogue: [{ speaker: 'Cataphract', spriteKey: 'cavalry_persia', text: 'Kavaleri Abadi kembali melayani Baginda!' }],
    walls: [
      { x: 640, y: 180, w: 68, h: 160, kind: 'illusion' },
      { x: 640, y: 640, w: 68, h: 160, kind: 'illusion' },
    ],
    allies: [
      { id: 'pa8_1', heroId: 'cavalry_persia', x: 760, y: 260, name: 'Cataphract I' },
      { id: 'pa8_2', heroId: 'cavalry_persia', x: 760, y: 720, name: 'Cataphract II' },
    ],
    enemies: [
      { id: 'p8_1', enemyId: 'enemy_scythe_chariot', level: 9, x: 1120, y: 380 },
      { id: 'p8_2', enemyId: 'enemy_pyromancer', level: 9, x: 1360, y: 560 },
    ],
  }),

  makePersiaChapter(9, 'Arc II — Labirin Gumuk Pasir', 'Empat Rune Fatamorgana', '🧩 4-Rune + Sandstorm', {
    sandstormPushX: -60,
    objectiveText: 'Baca Prasasti Fatamorgana & aktifkan 4 Rune sesuai urutan di tengah badai pasir!',
    introDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Empat rune kuno mengunci gerbang lintasan kereta perang!' }],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Suara roda besi mendekat... Scythe Chariot melesat ke arah kita!' }],
    walls: [
      { x: 1240, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1240, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'per_tab_9', x: 340, y: 490, title: 'Prasasti Fatamorgana', text: '“Urutan angin gurun: UTARA (☀️) → TIMUR (🔥) → SELATAN (🌙) → BARAT (⚡)!”' }],
    switches: [
      { id: 'p9_n', x: 780, y: 220, symbol: '☀️', color: '#ffd54f' },
      { id: 'p9_e', x: 1040, y: 490, symbol: '🔥', color: '#ff6b6b' },
      { id: 'p9_s', x: 780, y: 760, symbol: '🌙', color: '#b565e8' },
      { id: 'p9_w', x: 540, y: 490, symbol: '⚡', color: '#3bb4f2' },
    ],
    gates: [{ id: 'p9_g', x: 1240, y: 400, w: 80, h: 180, requiredSwitchIds: ['p9_n', 'p9_e', 'p9_s', 'p9_w'], sequenceOrder: ['p9_n', 'p9_e', 'p9_s', 'p9_w'] }],
    enemies: [
      { id: 'p9_1', enemyId: 'enemy_assassin', level: 9, x: 780, y: 490 },
      { id: 'p9_2', enemyId: 'enemy_pyromancer', level: 10, x: 1480, y: 490 },
    ],
  }),

  makePersiaChapter(10, 'Arc II — Labirin Gumuk Pasir', 'MID-BOSS: Scythe Chariot Gurun', '👑 Sandstorm Totem Boss', {
    mustDefeatBoss: true,
    sandstormPushX: -65,
    objectiveText: 'Hancurkan 2 Totem Gurun & tumbangkan Scythe Chariot di tengah badai pasir!',
    introDialogue: [{ speaker: 'Scythe Chariot', spriteKey: 'enemy_scythe_chariot', text: 'RODA SABIT AKAN MELINDAS KALIAN DI ATAS PASIR!' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Labirin Gumuk Pasir telah kita taklukkan! Kini kita menuju Benteng Tanpa Cahaya.' }],
    totems: [
      { id: 'pt10_1', x: 1020, y: 200, hp: 920, label: 'Totem Gurun I' },
      { id: 'pt10_2', x: 1020, y: 780, hp: 920, label: 'Totem Gurun II' },
    ],
    enemies: [
      { id: 'p10_1', enemyId: 'raider_cavalry', level: 10, x: 880, y: 340 },
      { id: 'p10_b', enemyId: 'enemy_scythe_chariot', level: 12, x: 1240, y: 490, isBoss: true, protectedByTotems: true },
    ],
    rewardGold: 1400,
    rewardGems: 175,
    rewardShards: 42,
  }),

  // ================= ARC III: BENTENG TANPA CAHAYA (Ch. 11–15) =================
  makePersiaChapter(11, 'Arc III — Benteng Tanpa Cahaya', 'Koridor Tiga Menara', '👁️ Triple Stealth', {
    sandstormPushX: -35,
    fogRadius: 310,
    objectiveText: 'Menyusup melewati 3 menara pengintai di lorong gelap menuju ruang barel!',
    introDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Benteng ini gelap gulita, hanya lampu menara pengintai yang menyala!' }],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Hening dan mematikan!' }],
    watchtowers: [
      { id: 'pw11_1', x: 560, y: 490, hp: 620, visionRange: 250, sweepSpeed: 1.1 },
      { id: 'pw11_2', x: 1020, y: 320, hp: 620, visionRange: 250, sweepSpeed: -1.1 },
      { id: 'pw11_3', x: 1360, y: 620, hp: 620, visionRange: 250, sweepSpeed: 1.15 },
    ],
    enemies: [
      { id: 'p11_1', enemyId: 'enemy_assassin', level: 11, x: 840, y: 660 },
      { id: 'p11_2', enemyId: 'enemy_pyromancer', level: 12, x: 1540, y: 490 },
    ],
  }),

  makePersiaChapter(12, 'Arc III — Benteng Tanpa Cahaya', 'Sokoban & Sorot Menara', '📦 Sokoban + Stealth', {
    sandstormPushX: -40,
    objectiveText: 'Dorong 2 Barel ke Lempeng Tekanan sambil menghindari sorot Menara Pengintai!',
    introDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Hancurkan menara di tengah dulu atau dorong barel saat lampunya berpaling!' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Gerbang ruang harta ilusi terbuka!' }],
    walls: [
      { x: 1200, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1200, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'p12_s1', x: 1020, y: 260, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'p12_s2', x: 1020, y: 720, symbol: '◆', color: '#b565e8', requiresBarrel: true },
    ],
    barrels: [{ id: 'p12_b1', x: 480, y: 260 }, { id: 'p12_b2', x: 480, y: 720 }],
    gates: [{ id: 'p12_g', x: 1200, y: 400, w: 80, h: 180, requiredSwitchIds: ['p12_s1', 'p12_s2'] }],
    watchtowers: [{ id: 'pw12_1', x: 760, y: 490, hp: 650, visionRange: 240, sweepSpeed: 1.0 }],
    enemies: [{ id: 'p12_1', enemyId: 'enemy_juggernaut', level: 13, x: 1480, y: 490 }],
  }),

  makePersiaChapter(13, 'Arc III — Benteng Tanpa Cahaya', 'Ruang Harta Fatamorgana', '🔍 Peti Ilusi', {
    sandstormPushX: -30,
    objectiveText: 'Tembus dinding ilusi, baca Prasasti untuk Peti Asli, dan buka Gerbang!',
    introDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Hanya satu peti yang asli — dua lainnya jebakan penyihir api!' }],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Emas kekaisaran berhasil direbut kembali!' }],
    walls: [
      { x: 520, y: 80, w: 70, h: 820, kind: 'illusion' },
      { x: 1220, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1220, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'per_tab_13', x: 340, y: 490, title: 'Prasasti Ilusi', text: '“Peti Utara dan Tengah penuh api jebakan. Hanya PETI SELATAN yang menyimpan emas sejati!”' }],
    switches: [{ id: 'p13_s', x: 980, y: 490, symbol: '🗝️', color: '#ffd54f' }],
    gates: [{ id: 'p13_g', x: 1220, y: 400, w: 80, h: 180, requiredSwitchIds: ['p13_s'] }],
    chests: [
      { id: 'p13_ct', x: 780, y: 210, gold: 0, gems: 0, isTrap: true },
      { id: 'p13_cm', x: 780, y: 490, gold: 0, gems: 0, isTrap: true },
      { id: 'p13_cb', x: 780, y: 770, gold: 1400, gems: 130, isTrap: false },
    ],
    enemies: [{ id: 'p13_1', enemyId: 'enemy_pyromancer', level: 14, x: 1480, y: 490 }],
  }),

  makePersiaChapter(14, 'Arc III — Benteng Tanpa Cahaya', 'Lorong Api & Barikade', '🔥 Barricade + Spikes', {
    sandstormPushX: -55,
    mapWidth: 2000,
    objectiveText: 'Tebas 3 barikade kayu sambil menghindari duri & badai pasir!',
    introDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Dewan Pyromancer ada di ujung lorong ini — terobos semuanya!' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Kita tiba di Ruang Dewan Pyromancer!' }],
    walls: [
      { x: 600, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
      { x: 1120, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
      { x: 1520, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
    ],
    spikeTraps: [{ x: 460, y: 490, periodMs: 1700 }, { x: 900, y: 490, periodMs: 1700, phaseOffsetMs: 850 }],
    enemies: [
      { id: 'p14_1', enemyId: 'enemy_pyromancer', level: 14, x: 860, y: 360 },
      { id: 'p14_2', enemyId: 'enemy_dark_herald', level: 15, x: 1360, y: 540 },
      { id: 'p14_3', enemyId: 'enemy_juggernaut', level: 15, x: 1720, y: 490 },
    ],
  }),

  makePersiaChapter(15, 'Arc III — Benteng Tanpa Cahaya', 'GUARDIAN BOSS: Pyromancer Council', '👑 3-Totem Fire Boss', {
    mustDefeatBoss: true,
    sandstormPushX: -50,
    objectiveText: 'Hancurkan 3 Totem Api & kalahkan Pemimpin Pyromancer Council!',
    introDialogue: [{ speaker: 'Pyromancer', spriteKey: 'enemy_pyromancer', text: 'API PERSEPOLIS AKAN MEMBAKAR KALIAN MENJADI ABU!' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Dewan Api runtuh! Kini tinggal Menara Api Persepolis dan Siege Warlord!' }],
    totems: [
      { id: 'pt15_1', x: 960, y: 190, hp: 1200, label: 'Totem Api I' },
      { id: 'pt15_2', x: 1380, y: 490, hp: 1200, label: 'Totem Api II' },
      { id: 'pt15_3', x: 960, y: 790, hp: 1200, label: 'Totem Api III' },
    ],
    enemies: [
      { id: 'p15_1', enemyId: 'enemy_pyromancer', level: 15, x: 1080, y: 340 },
      { id: 'p15_b', enemyId: 'enemy_pyromancer', level: 16, x: 1200, y: 560, isBoss: true, protectedByTotems: true },
    ],
    rewardGold: 1800,
    rewardGems: 220,
    rewardShards: 52,
  }),

  // ================= ARC IV: MENARA API PERSEPOLIS (Ch. 16–20) =================
  makePersiaChapter(16, 'Arc IV — Menara Api Persepolis', 'Serangan Fajar Persepolis', '🌪️ Sandstorm Siege', {
    sandstormPushX: -72,
    objectiveText: 'Terjang badai pasir terkuat & bersihkan pasukan berkuda musuh!',
    introDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Seluruh pasukan Abadi, rebut kembali Menara Api Persepolis!' }],
    outroDialogue: [{ speaker: 'Cataphract', spriteKey: 'cavalry_persia', text: 'Gerbang luar menara telah dikuasai!' }],
    allies: [{ id: 'pa16', heroId: 'cavalry_persia', x: 360, y: 640, name: 'Cataphract' }],
    enemies: [
      { id: 'p16_1', enemyId: 'enemy_scythe_chariot', level: 16, x: 760, y: 360 },
      { id: 'p16_2', enemyId: 'enemy_pyromancer', level: 17, x: 1180, y: 540 },
      { id: 'p16_3', enemyId: 'enemy_juggernaut', level: 17, x: 1480, y: 490 },
    ],
  }),

  makePersiaChapter(17, 'Arc IV — Menara Api Persepolis', 'Menara Pengintai Terakhir', '👁️ Stealth + Spikes', {
    sandstormPushX: -55,
    objectiveText: 'Lewati 3 Menara Pengintai & jebakan duri menuju ruang rahasia Dark Herald!',
    introDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Hati-hati — sorot menara di lantai ini berputar lebih cepat!' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Kita menemukan gulungan rahasia tentang Mahkota Keenam...' }],
    watchtowers: [
      { id: 'pw17_1', x: 640, y: 360, hp: 720, visionRange: 250, sweepSpeed: 1.25 },
      { id: 'pw17_2', x: 1040, y: 620, hp: 720, visionRange: 250, sweepSpeed: -1.25 },
      { id: 'pw17_3', x: 1380, y: 420, hp: 720, visionRange: 250, sweepSpeed: 1.3 },
    ],
    spikeTraps: [{ x: 840, y: 490, periodMs: 1650 }],
    enemies: [{ id: 'p17_1', enemyId: 'enemy_dark_herald', level: 18, x: 1580, y: 490 }],
  }),

  makePersiaChapter(18, 'Arc IV — Menara Api Persepolis', 'Rahasia Mahkota Keenam', '⚖️ Pilihan Moral', {
    sandstormPushX: -45,
    objectiveText: 'Pilih nasib Gulungan Rahasia Persia, lalu bersihkan penjaga elit!',
    introDialogue: [
      {
        speaker: 'Shah Cyrus',
        spriteKey: 'cmd_persia',
        text: 'Gulungan ini mencatat rahasia Dark Herald — ia dulunya Penjaga Mahkota Keenam. Bagikan rahasia ini ke semua faksi, atau simpan demi Persia?',
        choices: [
          {
            label: '☀️ Bagikan Rahasia ke Aliansi 5 Bangsa (Kepercayaan Penuh)',
            choiceKey: 'persia_ch18',
            choiceValue: 'share_scroll',
            replyText: 'Shah Cyrus: "Kebenaran adalah cahaya yang akan menyatukan lima bangsa!"',
            bonusGold: 600,
          },
          {
            label: '🌙 Simpan Gulungan untuk Strategi Rahasia (+1,300 Gold)',
            choiceKey: 'persia_ch18',
            choiceValue: 'keep_scroll',
            replyText: 'Hassan: "Pengetahuan tersembunyi adalah senjata paling tajam di gurun."',
            bonusGold: 1300,
          },
        ],
      },
    ],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Kini tinggal Master Puzzle Gerbang Api sebelum Siege Warlord!' }],
    enemies: [
      { id: 'p18_1', enemyId: 'enemy_assassin', level: 18, x: 860, y: 340 },
      { id: 'p18_2', enemyId: 'enemy_pyromancer', level: 18, x: 1120, y: 640 },
      { id: 'p18_3', enemyId: 'enemy_dark_herald', level: 19, x: 1460, y: 490 },
    ],
  }),

  makePersiaChapter(19, 'Arc IV — Menara Api Persepolis', 'Master Puzzle Gerbang Api', '🧠 Sokoban + Stealth + Rune', {
    sandstormPushX: -55,
    mapWidth: 2020,
    objectiveText: 'Dorong 2 Barel + tekan 2 Saklar Rune sambil menghindari Menara Pengintai!',
    introDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Ujian terakhir di Persia: barel, rune, dan menara pengintai sekaligus!' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Pintu puncak terbuka — Siege Warlord telah menanti!' }],
    walls: [
      { x: 1340, y: 80, w: 80, h: 340, kind: 'stone' },
      { x: 1340, y: 600, w: 80, h: 340, kind: 'stone' },
    ],
    switches: [
      { id: 'p19_b1', x: 760, y: 280, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'p19_b2', x: 760, y: 740, symbol: '◆', color: '#b565e8', requiresBarrel: true },
      { id: 'p19_r1', x: 1120, y: 260, symbol: '🌙', color: '#52f294' },
      { id: 'p19_r2', x: 1120, y: 760, symbol: '🔥', color: '#ff6b6b' },
    ],
    barrels: [{ id: 'p19_bar1', x: 480, y: 280 }, { id: 'p19_bar2', x: 480, y: 740 }],
    gates: [{ id: 'p19_g', x: 1340, y: 420, w: 80, h: 180, requiredSwitchIds: ['p19_b1', 'p19_b2', 'p19_r1', 'p19_r2'] }],
    watchtowers: [{ id: 'pw19_1', x: 960, y: 490, hp: 780, visionRange: 230, sweepSpeed: 1.15 }],
    enemies: [{ id: 'p19_1', enemyId: 'enemy_juggernaut', level: 20, x: 1620, y: 490 }],
  }),

  makePersiaChapter(20, 'Arc IV — Menara Api Persepolis', 'FINAL BOSS: Siege Warlord Inferno', '👑 Final Boss + Relic', {
    mustDefeatBoss: true,
    sandstormPushX: -65,
    tileKey: 'volcanic',
    objectiveText: 'Hancurkan 3 Totem Api & tumbangkan Siege Warlord untuk merebut Lentera Persepolis!',
    introDialogue: [
      { speaker: 'Siege Warlord', spriteKey: 'siege_warlord', text: 'MENARA INI AKAN MENJADI KUBURAN BAGI SHAH CYRUS DAN SEMUA SEKUTUNYA!' },
      { speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Demi kejayaan Persia! Hancurkan ketiga totem apinya dan akhiri terornya!' },
    ],
    outroDialogue: [
      { speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Siege Warlord tumbang! Lentera Persepolis kini di tanganmu — cahayanya akan menyingkap semua rahasia dunia!' },
    ],
    totems: [
      { id: 'pt20_1', x: 1020, y: 190, hp: 1550, label: 'Totem Inferno I' },
      { id: 'pt20_2', x: 1420, y: 490, hp: 1550, label: 'Totem Inferno II' },
      { id: 'pt20_3', x: 1020, y: 790, hp: 1550, label: 'Totem Inferno III' },
    ],
    watchtowers: [{ id: 'pw20_1', x: 720, y: 490, hp: 820, visionRange: 200, sweepSpeed: 1.0 }],
    enemies: [
      { id: 'p20_1', enemyId: 'enemy_pyromancer', level: 20, x: 960, y: 340 },
      { id: 'p20_2', enemyId: 'enemy_assassin', level: 20, x: 960, y: 640 },
      { id: 'p20_b', enemyId: 'siege_warlord', level: 22, x: 1240, y: 490, isBoss: true, protectedByTotems: true },
    ],
    allies: [{ id: 'pa20', heroId: 'cavalry_persia', x: 320, y: 620, name: 'Cataphract' }],
    rewardGold: 4000,
    rewardGems: 580,
    rewardShards: 115,
    relicReward: 'Lentera Persepolis',
  }),
];
