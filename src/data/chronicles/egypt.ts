import type { ChronicleChapterDef } from './types';

function makeEgyptChapter(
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
    id: `egypt_${chapterNum}`,
    faction: 'egypt',
    chapterNum,
    subArc,
    title,
    puzzleTag,
    mapWidth: cfg.mapWidth || 1860,
    mapHeight: cfg.mapHeight || 980,
    tileKey: cfg.tileKey || 'sand',
    playerStart: cfg.playerStart || { x: 160, y: 490 },
    goalPoint: cfg.goalPoint || { x: (cfg.mapWidth || 1860) - 160, y: 490, label: 'Pintu Kuil Ra' },
    mustDefeatBoss: cfg.mustDefeatBoss,
    fogRadius: cfg.fogRadius,
    curseDrainPct: cfg.curseDrainPct ?? 0.035,
    sunPillars: cfg.sunPillars || [
      { x: 320, y: 490, radius: 135 },
      { x: 960, y: 490, radius: 135 },
      { x: 1520, y: 490, radius: 135 },
    ],
    spawners: cfg.spawners || [],
    objectiveText: cfg.objectiveText,
    introDialogue: cfg.introDialogue,
    outroDialogue: cfg.outroDialogue,
    walls: cfg.walls || [],
    tablets: cfg.tablets || [],
    switches: cfg.switches || [],
    barrels: cfg.barrels || [],
    gates: cfg.gates || [],
    chests: cfg.chests || [{ id: `egy_c${chapterNum}`, x: 960, y: 210, gold: 520 + chapterNum * 85, gems: 52 + chapterNum * 6 }],
    spikeTraps: cfg.spikeTraps || [],
    poisonZones: cfg.poisonZones || [],
    totems: cfg.totems || [],
    enemies: cfg.enemies,
    allies: cfg.allies || [],
    rewardGold: cfg.rewardGold || 600 + chapterNum * 125,
    rewardGems: cfg.rewardGems || 62 + chapterNum * 10,
    rewardShards: cfg.rewardShards || 20 + chapterNum * 3,
    relicReward: cfg.relicReward,
  };
}

export const EGYPT_CHAPTERS: ChronicleChapterDef[] = [
  // ================= ARC I: NIL YANG MENGERING (Ch. 1–5) =================
  makeEgyptChapter(1, 'Arc I — Nil yang Mengering', 'Nisan Pertama di Tepi Nil', '⚰️ Undead Spawner + Curse', {
    curseDrainPct: 0.03,
    objectiveText: 'Hancurkan Nisan Spawner (⚰️) agar Skeleton berhenti bangkit & berlindung di Pilar Surya (☀️)!',
    introDialogue: [
      { speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Sungai Nil mengering dan kutukan gelap menguras jiwa kita! Berdirilah di dalam lingkaran Pilar Surya (☀️) untuk memulihkan diri!' },
      { speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Lihat Nisan Terkutuk itu! Selama belum dihancurkan, pasukan Skeleton akan terus bangkit tanpa henti!' },
    ],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Nisan pertama hancur! Tapi ratusan nisan lain menanti di Koridor Firaun.' }],
    spawners: [{ id: 'eg_sp1', x: 1020, y: 490, hp: 520, enemyId: 'raider', level: 2, intervalMs: 6500 }],
    tablets: [{ id: 'egy_tab_1', x: 340, y: 260, title: 'Prasasti Cahaya Ra', text: '“Kutukan makam menguras HP di ruang gelap. Pilar Surya (☀️) melindungimu — hancurkan Nisan Spawner secepat mungkin!”' }],
    enemies: [
      { id: 'e1_1', enemyId: 'enemy_necromancer', level: 3, x: 1220, y: 490 },
      { id: 'e1_2', enemyId: 'enemy_plague_archer', level: 3, x: 1420, y: 380 },
    ],
  }),

  makeEgyptChapter(2, 'Arc I — Nil yang Mengering', 'Pilar Kembar & Barel Pasir', '📦 Sokoban + Curse', {
    objectiveText: 'Dorong 2 Barel ke Lempeng Tekanan sambil berlindung di Pilar Surya!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Pintu makam terkunci! Dorong dua barel kuno ke lempeng tekanan sebelum kutukan menguras tenagamu.' }],
    outroDialogue: [{ speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Gerbang batu terbuka!' }],
    walls: [
      { x: 1180, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1180, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'eg2_s1', x: 960, y: 280, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'eg2_s2', x: 960, y: 700, symbol: '◆', color: '#3bb4f2', requiresBarrel: true },
    ],
    barrels: [{ id: 'eg2_b1', x: 520, y: 280 }, { id: 'eg2_b2', x: 520, y: 700 }],
    gates: [{ id: 'eg2_g', x: 1180, y: 400, w: 80, h: 180, requiredSwitchIds: ['eg2_s1', 'eg2_s2'] }],
    spawners: [{ id: 'eg_sp2', x: 820, y: 490, hp: 560, enemyId: 'raider', level: 3, intervalMs: 7000 }],
    enemies: [{ id: 'e2_1', enemyId: 'enemy_necromancer', level: 4, x: 1440, y: 490 }],
  }),

  makeEgyptChapter(3, 'Arc I — Nil yang Mengering', 'Lorong Duri & Dua Nisan', '⚰️ Dual Spawners + Spikes', {
    objectiveText: 'Hancurkan 2 Nisan Spawner di balik jebakan duri & tembus ke Kuil Firaun!',
    introDialogue: [{ speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Dua nisan sekaligus membangkitkan mayat hidup! Hancurkan keduanya segera!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Kerja bagus! Di depan ada Ruang Tiga Rune Surya.' }],
    spawners: [
      { id: 'eg_sp3a', x: 840, y: 260, hp: 600, enemyId: 'raider', level: 4, intervalMs: 7000 },
      { id: 'eg_sp3b', x: 840, y: 720, hp: 600, enemyId: 'raider', level: 4, intervalMs: 7000 },
    ],
    spikeTraps: [{ x: 600, y: 490, periodMs: 2000 }, { x: 1120, y: 490, periodMs: 2000, phaseOffsetMs: 1000 }],
    enemies: [{ id: 'e3_1', enemyId: 'enemy_shaman', level: 4, x: 1380, y: 490 }],
  }),

  makeEgyptChapter(4, 'Arc I — Nil yang Mengering', 'Sandi Tiga Mata Ra', '🧩 3-Rune + Curse', {
    objectiveText: 'Baca Prasasti Mata Ra & tekan 3 Saklar Rune sesuai urutan (☀️ → 🌙 → ⚡)!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Tiga Mata Ra mengunci ruang imam wabah! Baca prasasti di dekat pilar cahaya.' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Gerbang terbuka — Plague Priest menanti di dalam!' }],
    walls: [
      { x: 1200, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1200, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'egy_tab_4', x: 340, y: 240, title: 'Prasasti Mata Ra', text: '“Urutan suci: Pertama SURYA (☀️) di Utara, kedua BULAN (🌙) di Selatan, ketiga PETIR (⚡) di Tengah!”' }],
    switches: [
      { id: 'eg4_1', x: 780, y: 240, symbol: '☀️', color: '#ffd54f' },
      { id: 'eg4_2', x: 780, y: 740, symbol: '🌙', color: '#b565e8' },
      { id: 'eg4_3', x: 1000, y: 490, symbol: '⚡', color: '#3bb4f2' },
    ],
    gates: [{ id: 'eg4_g', x: 1200, y: 400, w: 80, h: 180, requiredSwitchIds: ['eg4_1', 'eg4_2', 'eg4_3'], sequenceOrder: ['eg4_1', 'eg4_2', 'eg4_3'] }],
    enemies: [{ id: 'e4_1', enemyId: 'enemy_necromancer', level: 5, x: 1460, y: 490 }],
  }),

  makeEgyptChapter(5, 'Arc I — Nil yang Mengering', 'MINI-BOSS: Imam Wabah Nil', '👑 Spawner + Totem Boss', {
    mustDefeatBoss: true,
    objectiveText: 'Hancurkan 2 Totem & Nisan Spawner lalu kalahkan Imam Wabah!',
    introDialogue: [{ speaker: 'Blood Shaman', spriteKey: 'enemy_shaman', text: 'Kutukan Sungai Nil akan menenggelamkan kalian semua!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Imam Wabah tumbang! Sekarang kita memasuki Koridor Ribuan Nisan!' }],
    totems: [
      { id: 'et5_1', x: 1020, y: 200, hp: 720, label: 'Totem Kutukan I' },
      { id: 'et5_2', x: 1020, y: 780, hp: 720, label: 'Totem Kutukan II' },
    ],
    spawners: [{ id: 'eg_sp5', x: 820, y: 490, hp: 620, enemyId: 'raider', level: 6, intervalMs: 7500 }],
    enemies: [{ id: 'e5_b', enemyId: 'enemy_shaman', level: 7, x: 1240, y: 490, isBoss: true, protectedByTotems: true }],
    rewardGold: 1250,
    rewardGems: 155,
    rewardShards: 36,
  }),

  // ================= ARC II: KORIDOR RIBUAN NISAN (Ch. 6–10) =================
  makeEgyptChapter(6, 'Arc II — Koridor Ribuan Nisan', 'Ladang Kegelapan', '⚰️ Curse + Fog', {
    fogRadius: 290,
    curseDrainPct: 0.045,
    objectiveText: 'Hancurkan 2 Nisan di dalam kabut gelap sambil bergerak antar Pilar Surya!',
    introDialogue: [{ speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Kutukan semakin kuat di koridor ini! Jangan jauh dari Pilar Surya!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Kita lolos dari ladang nisan pertama.' }],
    spawners: [
      { id: 'eg_sp6a', x: 760, y: 300, hp: 700, enemyId: 'raider', level: 7, intervalMs: 6500 },
      { id: 'eg_sp6b', x: 1240, y: 680, hp: 700, enemyId: 'raider', level: 7, intervalMs: 6500 },
    ],
    enemies: [{ id: 'e6_1', enemyId: 'enemy_necromancer', level: 7, x: 1460, y: 490 }],
  }),

  makeEgyptChapter(7, 'Arc II — Koridor Ribuan Nisan', 'Jembatan Oasis Terkutuk', '🌉 Cursed Bridges', {
    objectiveText: 'Seberangi jembatan di atas air terkutuk & aktifkan 2 saklar gerbang!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Dua jembatan kuno menghubungkan sisi timur kuil!' }],
    outroDialogue: [{ speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Jalan menuju katakombe terbuka!' }],
    walls: [
      { x: 760, y: 60, w: 120, h: 160, kind: 'water' },
      { x: 760, y: 340, w: 120, h: 300, kind: 'water' },
      { x: 760, y: 760, w: 120, h: 180, kind: 'water' },
      { x: 1320, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1320, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'eg7_1', x: 1080, y: 240, symbol: '☀️', color: '#ffd54f' },
      { id: 'eg7_2', x: 1080, y: 740, symbol: '☀️', color: '#3bb4f2' },
    ],
    gates: [{ id: 'eg7_g', x: 1320, y: 400, w: 80, h: 180, requiredSwitchIds: ['eg7_1', 'eg7_2'] }],
    spawners: [{ id: 'eg_sp7', x: 1080, y: 490, hp: 760, enemyId: 'raider', level: 8, intervalMs: 6500 }],
    enemies: [{ id: 'e7_1', enemyId: 'enemy_juggernaut', level: 8, x: 1520, y: 490 }],
  }),

  makeEgyptChapter(8, 'Arc II — Koridor Ribuan Nisan', 'Penyelamatan Penunggang Unta', '🛡️ Rescue + Spawners', {
    objectiveText: 'Tebas barikade, bebaskan 2 prajurit Mesir, & hancurkan Nisan Spawner!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Pasukan pengintai Mesir dikepung di balik barikade!' }],
    outroDialogue: [{ speaker: 'Dune Rider', spriteKey: 'camel_archer', text: 'Terima kasih! High Necromancer sedang memimpin ritual di ruang sebelah!' }],
    walls: [
      { x: 640, y: 180, w: 68, h: 160, kind: 'barricade', destructible: true },
      { x: 640, y: 640, w: 68, h: 160, kind: 'barricade', destructible: true },
    ],
    allies: [
      { id: 'ega8_1', heroId: 'camel_archer', x: 760, y: 260, name: 'Dune Rider' },
      { id: 'ega8_2', heroId: 'sky_guardian_egypt', x: 760, y: 720, name: 'Horus Guard' },
    ],
    spawners: [{ id: 'eg_sp8', x: 1120, y: 490, hp: 800, enemyId: 'raider', level: 9, intervalMs: 6200 }],
    enemies: [{ id: 'e8_1', enemyId: 'enemy_necromancer', level: 9, x: 1420, y: 490 }],
  }),

  makeEgyptChapter(9, 'Arc II — Koridor Ribuan Nisan', 'Empat Cermin Surya', '🧩 4-Rune + Curse', {
    curseDrainPct: 0.045,
    objectiveText: 'Baca Prasasti Cermin Surya & nyalakan 4 Saklar Rune dengan urutan tepat!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Empat cermin cahaya harus dinyalakan berurutan untuk mengusir kegelapan!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Cahaya Ra menyinari ruang High Necromancer!' }],
    walls: [
      { x: 1240, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1240, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'egy_tab_9', x: 340, y: 490, title: 'Prasasti Cermin Surya', text: '“Cahaya fajar: SELATAN (☀️) → BARAT (⚡) → UTARA (🔥) → TIMUR (🌙)!”' }],
    switches: [
      { id: 'eg9_s', x: 780, y: 760, symbol: '☀️', color: '#ffd54f' },
      { id: 'eg9_w', x: 540, y: 490, symbol: '⚡', color: '#3bb4f2' },
      { id: 'eg9_n', x: 780, y: 220, symbol: '🔥', color: '#ff6b6b' },
      { id: 'eg9_e', x: 1040, y: 490, symbol: '🌙', color: '#b565e8' },
    ],
    gates: [{ id: 'eg9_g', x: 1240, y: 400, w: 80, h: 180, requiredSwitchIds: ['eg9_s', 'eg9_w', 'eg9_n', 'eg9_e'], sequenceOrder: ['eg9_s', 'eg9_w', 'eg9_n', 'eg9_e'] }],
    enemies: [{ id: 'e9_1', enemyId: 'enemy_necromancer', level: 10, x: 1480, y: 490 }],
  }),

  makeEgyptChapter(10, 'Arc II — Koridor Ribuan Nisan', 'MID-BOSS: High Necromancer', '👑 Dual Spawner Boss', {
    mustDefeatBoss: true,
    curseDrainPct: 0.045,
    objectiveText: 'Hancurkan 2 Totem + 2 Nisan Spawner lalu kalahkan High Necromancer!',
    introDialogue: [{ speaker: 'Necromancer', spriteKey: 'enemy_necromancer', text: 'BANGKITLAH PASUKAN KEMATIAN! FIRAUN MILIK KAMI!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'High Necromancer hancur! Kini kita turun ke Katakombe Cermin Surya!' }],
    totems: [
      { id: 'et10_1', x: 1040, y: 200, hp: 960, label: 'Totem Kematian I' },
      { id: 'et10_2', x: 1040, y: 780, hp: 960, label: 'Totem Kematian II' },
    ],
    spawners: [{ id: 'eg_sp10', x: 780, y: 340, hp: 820, enemyId: 'raider', level: 10, intervalMs: 6500 }],
    enemies: [{ id: 'e10_b', enemyId: 'enemy_necromancer', level: 12, x: 1260, y: 490, isBoss: true, protectedByTotems: true }],
    rewardGold: 1500,
    rewardGems: 185,
    rewardShards: 44,
  }),

  // ================= ARC III: KATAKOMBE CERMIN SURYA (Ch. 11–15) =================
  makeEgyptChapter(11, 'Arc III — Katakombe Cermin Surya', 'Ruang Barel Katakombe', '📦 Sokoban + Spawner', {
    objectiveText: 'Hancurkan Nisan Spawner & dorong 2 Barel ke Lempeng Tekanan!',
    introDialogue: [{ speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Hancurkan nisan di tengah dulu supaya kau bisa mendorong barel dengan tenang!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Pintu katakombe lantai dua terbuka.' }],
    walls: [
      { x: 1200, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1200, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'eg11_1', x: 1020, y: 260, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'eg11_2', x: 1020, y: 720, symbol: '◆', color: '#3bb4f2', requiresBarrel: true },
    ],
    barrels: [{ id: 'eg11_b1', x: 480, y: 260 }, { id: 'eg11_b2', x: 480, y: 720 }],
    gates: [{ id: 'eg11_g', x: 1200, y: 400, w: 80, h: 180, requiredSwitchIds: ['eg11_1', 'eg11_2'] }],
    spawners: [{ id: 'eg_sp11', x: 760, y: 490, hp: 900, enemyId: 'raider', level: 11, intervalMs: 6000 }],
    enemies: [{ id: 'e11_1', enemyId: 'enemy_dark_herald', level: 12, x: 1480, y: 490 }],
  }),

  makeEgyptChapter(12, 'Arc III — Katakombe Cermin Surya', 'Peti Mimik Firaun', '🔍 Deduksi Peti', {
    objectiveText: 'Baca Prasasti untuk membedakan Peti Asli vs Peti Jebakan di dalam katakombe!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Makam Firaun penuh jebakan pencuri! Baca prasastinya dulu!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Harta suci berhasil diamankan!' }],
    walls: [
      { x: 1220, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1220, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'egy_tab_12', x: 340, y: 490, title: 'Prasasti Makam', text: '“Peti Utara dan Selatan menyimpan kutukan. Hanya PETI TENGAH yang suci!”' }],
    switches: [{ id: 'eg12_s', x: 980, y: 490, symbol: '🗝️', color: '#ffd54f' }],
    gates: [{ id: 'eg12_g', x: 1220, y: 400, w: 80, h: 180, requiredSwitchIds: ['eg12_s'] }],
    chests: [
      { id: 'eg12_ct', x: 760, y: 210, gold: 0, gems: 0, isTrap: true },
      { id: 'eg12_cm', x: 760, y: 490, gold: 1500, gems: 140, isTrap: false },
      { id: 'eg12_cb', x: 760, y: 770, gold: 0, gems: 0, isTrap: true },
    ],
    enemies: [{ id: 'e12_1', enemyId: 'enemy_necromancer', level: 13, x: 1480, y: 490 }],
  }),

  makeEgyptChapter(13, 'Arc III — Katakombe Cermin Surya', 'Tiga Nisan & Duri', '⚰️ Triple Spawners', {
    curseDrainPct: 0.05,
    objectiveText: 'Hancurkan 3 Nisan Spawner & hindari jebakan duri sebelum terkepung!',
    introDialogue: [{ speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Tiga nisan aktif bersamaan — hancurkan satu per satu dengan cepat!' }],
    outroDialogue: [{ speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Semua nisan telah rata dengan pasir!' }],
    spawners: [
      { id: 'eg_sp13a', x: 680, y: 240, hp: 920, enemyId: 'raider', level: 13, intervalMs: 6500 },
      { id: 'eg_sp13b', x: 980, y: 490, hp: 920, enemyId: 'raider', level: 13, intervalMs: 6500 },
      { id: 'eg_sp13c', x: 680, y: 740, hp: 920, enemyId: 'raider', level: 13, intervalMs: 6500 },
    ],
    spikeTraps: [{ x: 820, y: 360, periodMs: 1800 }, { x: 820, y: 620, periodMs: 1800, phaseOffsetMs: 900 }],
    enemies: [{ id: 'e13_1', enemyId: 'enemy_juggernaut', level: 14, x: 1440, y: 490 }],
  }),

  makeEgyptChapter(14, 'Arc III — Katakombe Cermin Surya', 'Lorong Barikade Kegelapan', '☠️ Curse + Barricades', {
    fogRadius: 300,
    curseDrainPct: 0.05,
    mapWidth: 2000,
    objectiveText: 'Tebas 3 lapis barikade di lorong gelap sambil singgah di Pilar Surya!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Bone Colossus menjaga pintu ruang takhta di ujung lorong ini!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Kita tiba di hadapan Bone Colossus!' }],
    walls: [
      { x: 600, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
      { x: 1120, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
      { x: 1520, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
    ],
    enemies: [
      { id: 'e14_1', enemyId: 'enemy_necromancer', level: 14, x: 880, y: 490 },
      { id: 'e14_2', enemyId: 'enemy_dark_herald', level: 15, x: 1360, y: 490 },
    ],
  }),

  makeEgyptChapter(15, 'Arc III — Katakombe Cermin Surya', 'GUARDIAN BOSS: Bone Colossus', '👑 3-Totem Undead Boss', {
    mustDefeatBoss: true,
    curseDrainPct: 0.05,
    objectiveText: 'Hancurkan 3 Totem Tulang & tumbangkan Bone Colossus!',
    introDialogue: [{ speaker: 'Siege Colossus', spriteKey: 'enemy_colossus', text: 'TULANG BELULANG FIRAUN AKAN MENGHANCURKAN KALIAN!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Katakombe berhasil ditembus! Kini kita naik menuju Ruang Takhta Ramses!' }],
    totems: [
      { id: 'et15_1', x: 960, y: 190, hp: 1250, label: 'Totem Tulang I' },
      { id: 'et15_2', x: 1380, y: 490, hp: 1250, label: 'Totem Tulang II' },
      { id: 'et15_3', x: 960, y: 790, hp: 1250, label: 'Totem Tulang III' },
    ],
    spawners: [{ id: 'eg_sp15', x: 760, y: 490, hp: 980, enemyId: 'raider', level: 15, intervalMs: 7000 }],
    enemies: [{ id: 'e15_b', enemyId: 'enemy_colossus', level: 16, x: 1180, y: 490, isBoss: true, protectedByTotems: true }],
    rewardGold: 1900,
    rewardGems: 230,
    rewardShards: 54,
  }),

  // ================= ARC IV: RUANG TAKHTA RA (Ch. 16–20) =================
  makeEgyptChapter(16, 'Arc IV — Ruang Takhta Ra', 'Halaman Kuil Surya', '⚰️ Heavy Curse', {
    curseDrainPct: 0.055,
    objectiveText: 'Hancurkan 2 Nisan Elit & bersihkan pasukan penjaga Kuil Surya!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Ramses mengunci dirinya di ruang dalam — kutukan Dark Herald sangat pekat di sini!' }],
    outroDialogue: [{ speaker: 'Horus Sentinel', spriteKey: 'sky_guardian_egypt', text: 'Halaman kuil bersih!' }],
    spawners: [
      { id: 'eg_sp16a', x: 860, y: 260, hp: 1100, enemyId: 'armoured_swordsman', level: 16, intervalMs: 7000 },
      { id: 'eg_sp16b', x: 860, y: 720, hp: 1100, enemyId: 'armoured_swordsman', level: 16, intervalMs: 7000 },
    ],
    enemies: [{ id: 'e16_1', enemyId: 'enemy_dark_herald', level: 17, x: 1420, y: 490 }],
  }),

  makeEgyptChapter(17, 'Arc IV — Ruang Takhta Ra', 'Koridor Pilar Terputus', '☠️ Spikes + Poison + Curse', {
    curseDrainPct: 0.055,
    objectiveText: 'Hindari duri & rawa racun sambil menjaga HP di Pilar Surya!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Gunakan Dash untuk melewati rawa & duri menuju ruang pilihan suci!' }],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Kita menemukan jiwa Firaun Ramses yang terbelah...' }],
    spikeTraps: [{ x: 640, y: 490, periodMs: 1650 }, { x: 1120, y: 490, periodMs: 1650, phaseOffsetMs: 825 }],
    poisonZones: [{ x: 800, y: 200, w: 220, h: 180 }, { x: 800, y: 600, w: 220, h: 180 }],
    enemies: [
      { id: 'e17_1', enemyId: 'enemy_pyromancer', level: 17, x: 960, y: 490 },
      { id: 'e17_2', enemyId: 'enemy_juggernaut', level: 18, x: 1460, y: 490 },
    ],
  }),

  makeEgyptChapter(18, 'Arc IV — Ruang Takhta Ra', 'Sumpah Jiwa Firaun', '⚖️ Pilihan Moral', {
    objectiveText: 'Pilih cara menyembuhkan Ramses, lalu kalahkan para Dark Herald!',
    introDialogue: [
      {
        speaker: 'Nefertari',
        spriteKey: 'priestess_egypt',
        text: 'Untuk menyadarkan Ramses, kita bisa mengorbankan harta kuil untuk ritual pemurnian murni, atau memaksanya sadar lewat pertarungan keras!',
        choices: [
          {
            label: '☀️ Ritual Pemurnian Ra (Aliansi Penuh Mesir)',
            choiceKey: 'egypt_ch18',
            choiceValue: 'purify',
            replyText: 'Nefertari: "Cahaya Ra menyambut ketulusanmu! Ramses akan pulih sepenuhnya!"',
            bonusGold: 600,
          },
          {
            label: '⚔️ Ambil Harta Kuil & Paksa Sadar (+1,400 Gold)',
            choiceKey: 'egypt_ch18',
            choiceValue: 'force',
            replyText: 'Horus Sentinel: "Biarlah kekuatan pedang yang menyadarkan Firaun!"',
            bonusGold: 1400,
          },
        ],
      },
    ],
    outroDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Tinggal Master Puzzle Gerbang Surya sebelum Ruang Takhta Ra!' }],
    enemies: [
      { id: 'e18_1', enemyId: 'enemy_dark_herald', level: 18, x: 880, y: 340 },
      { id: 'e18_2', enemyId: 'enemy_necromancer', level: 19, x: 1420, y: 490 },
    ],
  }),

  makeEgyptChapter(19, 'Arc IV — Ruang Takhta Ra', 'Master Puzzle Gerbang Surya', '🧠 Sokoban + Spawner + Rune', {
    mapWidth: 2020,
    curseDrainPct: 0.055,
    objectiveText: 'Hancurkan Nisan Spawner, dorong 2 Barel + tekan 2 Saklar Rune!',
    introDialogue: [{ speaker: 'Nefertari', spriteKey: 'priestess_egypt', text: 'Empat segel surya dan nisan terkutuk menjaga ruang Firaun Ramses!' }],
    outroDialogue: [{ speaker: 'Ramses', spriteKey: 'cmd_egypt', text: 'Masuklah... jika kalian sanggup mengalahkan kegelapan dalam diriku!' }],
    walls: [
      { x: 1340, y: 80, w: 80, h: 340, kind: 'stone' },
      { x: 1340, y: 600, w: 80, h: 340, kind: 'stone' },
    ],
    switches: [
      { id: 'eg19_b1', x: 760, y: 280, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'eg19_b2', x: 760, y: 740, symbol: '◆', color: '#3bb4f2', requiresBarrel: true },
      { id: 'eg19_r1', x: 1120, y: 260, symbol: '☀️', color: '#52f294' },
      { id: 'eg19_r2', x: 1120, y: 760, symbol: '⚡', color: '#ff6b6b' },
    ],
    barrels: [{ id: 'eg19_bar1', x: 480, y: 280 }, { id: 'eg19_bar2', x: 480, y: 740 }],
    gates: [{ id: 'eg19_g', x: 1340, y: 420, w: 80, h: 180, requiredSwitchIds: ['eg19_b1', 'eg19_b2', 'eg19_r1', 'eg19_r2'] }],
    spawners: [{ id: 'eg_sp19', x: 960, y: 490, hp: 1150, enemyId: 'armoured_swordsman', level: 19, intervalMs: 6500 }],
    enemies: [{ id: 'e19_1', enemyId: 'enemy_dark_herald', level: 20, x: 1620, y: 490 }],
  }),

  makeEgyptChapter(20, 'Arc IV — Ruang Takhta Ra', 'FINAL BOSS: Dark Herald of the Tomb', '👑 Final Boss + Relic', {
    mustDefeatBoss: true,
    curseDrainPct: 0.055,
    objectiveText: 'Hancurkan 3 Totem Kutukan & kalahkan Dark Herald untuk merebut Tongkat Surya Ra!',
    introDialogue: [
      { speaker: 'Dark Herald', spriteKey: 'enemy_dark_herald', text: 'MESIR DAN FIRAUNNYA SUDAH JATUH KE DALAM BAYANGAN!' },
      { speaker: 'Ramses', spriteKey: 'cmd_egypt', text: 'TIDAK! Cahaya Ra telah memulihkanku — hancurkan ketiga totemnya bersama-sama!' },
    ],
    outroDialogue: [
      { speaker: 'Ramses', spriteKey: 'cmd_egypt', text: 'Kutukan Mesir telah sirna! Terimalah Tongkat Surya Ra — kini seluruh pasukan Mesir berbaris menuju Roma!' },
    ],
    totems: [
      { id: 'et20_1', x: 1020, y: 190, hp: 1600, label: 'Totem Kutukan I' },
      { id: 'et20_2', x: 1420, y: 490, hp: 1600, label: 'Totem Kutukan II' },
      { id: 'et20_3', x: 1020, y: 790, hp: 1600, label: 'Totem Kutukan III' },
    ],
    spawners: [{ id: 'eg_sp20', x: 760, y: 490, hp: 1200, enemyId: 'armoured_swordsman', level: 20, intervalMs: 7000 }],
    enemies: [
      { id: 'e20_1', enemyId: 'enemy_necromancer', level: 20, x: 960, y: 340 },
      { id: 'e20_b', enemyId: 'enemy_dark_herald', level: 22, x: 1240, y: 490, isBoss: true, protectedByTotems: true },
    ],
    allies: [{ id: 'ega20', heroId: 'cmd_egypt', x: 320, y: 620, name: 'Pharaoh Ramses' }],
    rewardGold: 4200,
    rewardGems: 600,
    rewardShards: 120,
    relicReward: 'Tongkat Surya Ra',
  }),
];
