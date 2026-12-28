import type { ChronicleChapterDef } from './types';

function makeFinalChapter(
  chapterNum: number,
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
    id: `universal_${chapterNum}`,
    faction: 'universal',
    chapterNum,
    subArc: 'ACT VI — Takhta Obsidian & The Astral Rift',
    title,
    puzzleTag,
    mapWidth: cfg.mapWidth || 1960,
    mapHeight: cfg.mapHeight || 1000,
    tileKey: 'volcanic',
    playerStart: { x: 160, y: 500 },
    goalPoint: { x: (cfg.mapWidth || 1960) - 160, y: 500, label: 'Portal Rift' },
    mustDefeatBoss: cfg.mustDefeatBoss,
    fogRadius: cfg.fogRadius,
    frostRate: cfg.frostRate,
    sandstormPushX: cfg.sandstormPushX,
    curseDrainPct: cfg.curseDrainPct,
    artilleryIntervalMs: cfg.artilleryIntervalMs,
    campfires: cfg.campfires || [],
    sunPillars: cfg.sunPillars || [],
    watchtowers: cfg.watchtowers || [],
    spawners: cfg.spawners || [],
    objectiveText: cfg.objectiveText,
    introDialogue: cfg.introDialogue,
    outroDialogue: cfg.outroDialogue,
    walls: cfg.walls || [],
    tablets: cfg.tablets || [],
    switches: cfg.switches || [],
    barrels: cfg.barrels || [],
    gates: cfg.gates || [],
    chests: cfg.chests || [{ id: `fin_c${chapterNum}`, x: 980, y: 200, gold: 1200 + chapterNum * 180, gems: 120 + chapterNum * 15 }],
    spikeTraps: cfg.spikeTraps || [],
    poisonZones: cfg.poisonZones || [],
    totems: cfg.totems || [],
    enemies: cfg.enemies,
    allies: cfg.allies || [],
    rewardGold: cfg.rewardGold || 1800 + chapterNum * 300,
    rewardGems: cfg.rewardGems || 180 + chapterNum * 30,
    rewardShards: cfg.rewardShards || 50 + chapterNum * 8,
    relicReward: cfg.relicReward,
  };
}

export const ACT6_CHAPTERS: ChronicleChapterDef[] = [
  makeFinalChapter(1, 'Ambang Kawah Obsidian', '🌫️ Fog + ☄️ Artillery', {
    fogRadius: 310,
    artilleryIntervalMs: 2800,
    objectiveText: 'Tembus kabut vulkanik di bawah hujan meteor menuju Jantung Kawah!',
    introDialogue: [
      { speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: 'Inilah Act VI — Takhta Obsidian! Seluruh hazard dari lima peradaban menyatu di tempat ini!' },
    ],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Pintu pertama Rift terbuka!' }],
    enemies: [
      { id: 'f1_1', enemyId: 'enemy_dark_herald', level: 21, x: 880, y: 380 },
      { id: 'f1_2', enemyId: 'enemy_juggernaut', level: 21, x: 1380, y: 540 },
    ],
  }),

  makeFinalChapter(2, 'Ujian Api & Es', '❄️ Frost + ☄️ Artillery', {
    frostRate: 9.5,
    artilleryIntervalMs: 2900,
    campfires: [{ x: 340, y: 500, radius: 135 }, { x: 980, y: 500, radius: 135 }, { x: 1580, y: 500, radius: 135 }],
    objectiveText: 'Bertahan dari Badai Beku sekaligus Hujan Artileri di celah dimensi!',
    introDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Api dan es bercampur di dalam Rift! Jaga Frost Meter sembari menghindari meteor!' }],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Tidak ada badai yang bisa menghentikan kita!' }],
    enemies: [
      { id: 'f2_1', enemyId: 'enemy_frost_witch', level: 22, x: 900, y: 340 },
      { id: 'f2_2', enemyId: 'enemy_pyromancer', level: 22, x: 1360, y: 560 },
    ],
  }),

  makeFinalChapter(3, 'Labirin Bayangan & Kutukan', '👁️ Stealth + ⚰️ Spawner', {
    curseDrainPct: 0.045,
    sunPillars: [{ x: 340, y: 500, radius: 140 }, { x: 1020, y: 500, radius: 140 }, { x: 1620, y: 500, radius: 140 }],
    watchtowers: [{ id: 'fw3_1', x: 760, y: 340, hp: 900, visionRange: 240, sweepSpeed: 1.2 }],
    spawners: [{ id: 'fs3_1', x: 1220, y: 660, hp: 1200, enemyId: 'armoured_swordsman', level: 22, intervalMs: 6500 }],
    objectiveText: 'Hancurkan Menara Pengintai & Nisan Spawner sambil menjaga cahaya Pilar Surya!',
    introDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Menara bayangan Persia dan Nisan Mesir bergabung di sini!' }],
    outroDialogue: [{ speaker: 'Ramses', spriteKey: 'cmd_egypt', text: 'Cahaya Ra menembus kegelapan Rift!' }],
    enemies: [{ id: 'f3_1', enemyId: 'enemy_necromancer', level: 23, x: 1520, y: 500 }],
  }),

  makeFinalChapter(4, 'Master Sokoban Lima Segel', '🧠 Dual Barrel + 3-Rune', {
    sandstormPushX: -55,
    objectiveText: 'Dorong 2 Barel melawan badai pasir & tekan 3 Saklar Rune untuk membuka Gerbang Astral!',
    introDialogue: [{ speaker: 'Dewi Tara', spriteKey: 'priestess_nusantara', text: 'Lima kunci kuno menguji kecerdasan kita sebelum Boss Rush dimulai!' }],
    outroDialogue: [{ speaker: 'Dewi Tara', spriteKey: 'priestess_nusantara', text: 'Gerbang Astral terbuka lebar!' }],
    walls: [
      { x: 1340, y: 80, w: 80, h: 330, kind: 'stone' },
      { x: 1340, y: 590, w: 80, h: 330, kind: 'stone' },
    ],
    switches: [
      { id: 'f4_b1', x: 760, y: 280, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'f4_b2', x: 760, y: 720, symbol: '◆', color: '#3bb4f2', requiresBarrel: true },
      { id: 'f4_r1', x: 1120, y: 240, symbol: '☀️', color: '#52f294' },
      { id: 'f4_r2', x: 1120, y: 500, symbol: '🔥', color: '#ff6b6b' },
      { id: 'f4_r3', x: 1120, y: 760, symbol: '🌙', color: '#b565e8' },
    ],
    barrels: [{ id: 'f4_bar1', x: 480, y: 280 }, { id: 'f4_bar2', x: 480, y: 720 }],
    gates: [{ id: 'f4_g', x: 1340, y: 410, w: 80, h: 180, requiredSwitchIds: ['f4_b1', 'f4_b2', 'f4_r1', 'f4_r2', 'f4_r3'] }],
    enemies: [{ id: 'f4_1', enemyId: 'enemy_dark_herald', level: 23, x: 1620, y: 500 }],
  }),

  makeFinalChapter(5, 'BOSS RUSH I: Awakened Warlords', '👑 Dual Bosses', {
    mustDefeatBoss: true,
    artilleryIntervalMs: 2600,
    objectiveText: 'Hancurkan 2 Totem & kalahkan Raider Warlord + Siege Warlord bersamaan!',
    introDialogue: [{ speaker: 'Raider Warlord', spriteKey: 'raider_warlord', text: 'KAMI BANGKIT KEMBALI DI DALAM RIFT!' }],
    outroDialogue: [{ speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: 'Dua Warlord tumbang! Lanjut ke lantai terdalam!' }],
    totems: [
      { id: 'ft5_1', x: 1020, y: 200, hp: 1600, label: 'Totem Rift I' },
      { id: 'ft5_2', x: 1020, y: 800, hp: 1600, label: 'Totem Rift II' },
    ],
    enemies: [
      { id: 'f5_1', enemyId: 'raider_warlord', level: 23, x: 1220, y: 360, isBoss: true, protectedByTotems: true },
      { id: 'f5_2', enemyId: 'siege_warlord', level: 23, x: 1220, y: 640, isBoss: true, protectedByTotems: true },
    ],
  }),

  makeFinalChapter(6, 'Lorong Retakan Waktu', '☠️ Poison + Spikes + Illusion', {
    artilleryIntervalMs: 2400,
    objectiveText: 'Temukan dinding ilusi, hindari duri & racun, dan kalahkan pasukan bayangan!',
    introDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Dinding ilusi menyembunyikan jalan pintas di tengah lorong!' }],
    outroDialogue: [{ speaker: 'Hassan', spriteKey: 'assassin_persia', text: 'Kita semakin dekat ke Takhta Obsidian!' }],
    walls: [
      { x: 860, y: 80, w: 80, h: 330, kind: 'stone' },
      { x: 860, y: 410, w: 80, h: 180, kind: 'illusion' },
      { x: 860, y: 590, w: 80, h: 330, kind: 'stone' },
    ],
    spikeTraps: [{ x: 640, y: 500, periodMs: 1600 }, { x: 1180, y: 500, periodMs: 1600, phaseOffsetMs: 800 }],
    poisonZones: [{ x: 1020, y: 220, w: 220, h: 180 }],
    enemies: [
      { id: 'f6_1', enemyId: 'enemy_assassin', level: 24, x: 1120, y: 500 },
      { id: 'f6_2', enemyId: 'enemy_dark_herald', level: 24, x: 1520, y: 500 },
    ],
  }),

  makeFinalChapter(7, 'BOSS RUSH II: Dragon & Frost', '👑 Wyvern + Blizzard', {
    mustDefeatBoss: true,
    frostRate: 10,
    campfires: [{ x: 420, y: 500, radius: 150 }, { x: 1040, y: 500, radius: 150 }],
    objectiveText: 'Hancurkan 3 Totem & kalahkan Awakened Dread Wyvern di tengah badai es!',
    introDialogue: [{ speaker: 'Dread Wyvern', spriteKey: 'enemy_wyvern', text: 'API DAN ES RIFT AKAN MELAHAP KALIAN!' }],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Naga itu akhirnya takhluk selamanya!' }],
    totems: [
      { id: 'ft7_1', x: 1020, y: 190, hp: 1750, label: 'Totem Naga I' },
      { id: 'ft7_2', x: 1420, y: 500, hp: 1750, label: 'Totem Naga II' },
      { id: 'ft7_3', x: 1020, y: 810, hp: 1750, label: 'Totem Naga III' },
    ],
    enemies: [
      { id: 'f7_1', enemyId: 'enemy_frost_witch', level: 24, x: 960, y: 340 },
      { id: 'f7_b', enemyId: 'enemy_wyvern', level: 25, x: 1260, y: 500, isBoss: true, protectedByTotems: true },
    ],
  }),

  makeFinalChapter(8, 'Sejarah Mahkota Keenam', '🧩 4-Rune Final Cipher', {
    curseDrainPct: 0.05,
    sunPillars: [{ x: 340, y: 500, radius: 145 }, { x: 1020, y: 500, radius: 145 }],
    objectiveText: 'Baca Prasasti Mahkota Keenam & tekan 4 Saklar Rune untuk membuka ruang Dark Herald!',
    introDialogue: [{ speaker: 'Ramses', spriteKey: 'cmd_egypt', text: 'Di sinilah kebenaran tentang peradaban keenam yang hilang terukir...' }],
    outroDialogue: [{ speaker: 'Shah Cyrus', spriteKey: 'cmd_persia', text: 'Segalanya kini jelas. Saatnya mengakhiri Dark Herald!' }],
    walls: [
      { x: 1320, y: 80, w: 80, h: 330, kind: 'stone' },
      { x: 1320, y: 590, w: 80, h: 330, kind: 'stone' },
    ],
    tablets: [{ id: 'fin_tab_8', x: 340, y: 300, title: 'Prasasti Mahkota Keenam', text: '“Lima bangsa bersatu: UTARA (🐉) → TIMUR (🛡️) → SELATAN (🌙) → BARAT (☀️)!”' }],
    switches: [
      { id: 'f8_n', x: 820, y: 220, symbol: '🐉', color: '#52f294' },
      { id: 'f8_e', x: 1100, y: 500, symbol: '🛡️', color: '#3bb4f2' },
      { id: 'f8_s', x: 820, y: 780, symbol: '🌙', color: '#b565e8' },
      { id: 'f8_w', x: 560, y: 500, symbol: '☀️', color: '#ffd54f' },
    ],
    gates: [{ id: 'f8_g', x: 1320, y: 410, w: 80, h: 180, requiredSwitchIds: ['f8_n', 'f8_e', 'f8_s', 'f8_w'], sequenceOrder: ['f8_n', 'f8_e', 'f8_s', 'f8_w'] }],
    enemies: [{ id: 'f8_1', enemyId: 'enemy_dark_herald', level: 25, x: 1620, y: 500 }],
  }),

  makeFinalChapter(9, 'BOSS RUSH III: Dark Herald Supreme', '👑 Supreme Herald', {
    mustDefeatBoss: true,
    artilleryIntervalMs: 2200,
    spawners: [{ id: 'fs9_1', x: 760, y: 500, hp: 1400, enemyId: 'armoured_swordsman', level: 25, intervalMs: 6500 }],
    objectiveText: 'Hancurkan 3 Totem & tumbangkan Dark Herald sebelum ia membangkitkan Colossus!',
    introDialogue: [{ speaker: 'Dark Herald', spriteKey: 'enemy_dark_herald', text: 'LIMA PERADABAN KALIAN AKAN LENYAP SEPERTI PERADABANKU DULU!' }],
    outroDialogue: [{ speaker: 'Dark Herald', spriteKey: 'enemy_dark_herald', text: 'Tidak... meski aku tumbang, OBSIDIAN COLOSSUS telah bangkit di Takhta Akhir!' }],
    totems: [
      { id: 'ft9_1', x: 1020, y: 190, hp: 1850, label: 'Totem Bayangan I' },
      { id: 'ft9_2', x: 1420, y: 500, hp: 1850, label: 'Totem Bayangan II' },
      { id: 'ft9_3', x: 1020, y: 810, hp: 1850, label: 'Totem Bayangan III' },
    ],
    enemies: [{ id: 'f9_b', enemyId: 'enemy_dark_herald', level: 26, x: 1240, y: 500, isBoss: true, protectedByTotems: true }],
  }),

  makeFinalChapter(10, 'GRAND FINALE: Awakened Obsidian Colossus', '👑 TRUE FINAL BOSS', {
    mustDefeatBoss: true,
    artilleryIntervalMs: 2100,
    curseDrainPct: 0.04,
    sunPillars: [{ x: 420, y: 500, radius: 155 }, { x: 1040, y: 500, radius: 155 }],
    objectiveText: 'PERTEMPURAN TERAKHIR: Hancurkan 3 Totem Obsidian & tumbangkan Awakened Obsidian Colossus!',
    introDialogue: [
      { speaker: 'Obsidian Colossus', spriteKey: 'enemy_colossus', text: 'AKULAH AKHIR DARI LIMA PERADABAN!' },
      { speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: 'Maximus! Leonidas! Cyrus! Ramses! Satukan semua Relic — hari ini kita menulis legenda abadi!' },
    ],
    outroDialogue: [
      { speaker: 'Dewi Tara', spriteKey: 'priestess_nusantara', text: 'Gerhana Obsidian sirna... Matahari kembali menyinari Nusantara, Yunani, Persia, Mesir, dan Roma!' },
      { speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Mahkota Surya telah utuh kembali! Namamu akan dikenang selamanya sebagai Legenda Citadel!' },
    ],
    totems: [
      { id: 'ft10_1', x: 1040, y: 190, hp: 2200, label: 'Totem Obsidian I' },
      { id: 'ft10_2', x: 1460, y: 500, hp: 2200, label: 'Totem Obsidian II' },
      { id: 'ft10_3', x: 1040, y: 810, hp: 2200, label: 'Totem Obsidian III' },
    ],
    allies: [
      { id: 'fa10_1', heroId: 'cmd_rome', x: 300, y: 360, name: 'Maximus' },
      { id: 'fa10_2', heroId: 'cmd_greece', x: 300, y: 640, name: 'Leonidas' },
    ],
    enemies: [
      { id: 'f10_1', enemyId: 'enemy_pyromancer', level: 26, x: 960, y: 340 },
      { id: 'f10_2', enemyId: 'enemy_frost_witch', level: 26, x: 960, y: 660 },
      { id: 'f10_b', enemyId: 'enemy_colossus', level: 28, x: 1260, y: 500, isBoss: true, protectedByTotems: true },
    ],
    rewardGold: 10000,
    rewardGems: 1500,
    rewardShards: 300,
    relicReward: 'Mahkota Surya (Mythic)',
  }),
];
