import type { ChronicleChapterDef } from './types';

function makeRomeChapter(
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
    id: `rome_${chapterNum}`,
    faction: 'rome',
    chapterNum,
    subArc,
    title,
    puzzleTag,
    mapWidth: cfg.mapWidth || 1880,
    mapHeight: cfg.mapHeight || 980,
    tileKey: cfg.tileKey || 'road',
    playerStart: cfg.playerStart || { x: 160, y: 490 },
    goalPoint: cfg.goalPoint || { x: (cfg.mapWidth || 1880) - 160, y: 490, label: 'Gerbang Kekaisaran' },
    mustDefeatBoss: cfg.mustDefeatBoss,
    artilleryIntervalMs: cfg.artilleryIntervalMs ?? 3600,
    objectiveText: cfg.objectiveText,
    introDialogue: cfg.introDialogue,
    outroDialogue: cfg.outroDialogue,
    walls: cfg.walls || [],
    tablets: cfg.tablets || [],
    switches: cfg.switches || [],
    barrels: cfg.barrels || [],
    gates: cfg.gates || [],
    chests: cfg.chests || [{ id: `rom_c${chapterNum}`, x: 960, y: 210, gold: 560 + chapterNum * 90, gems: 55 + chapterNum * 6 }],
    spikeTraps: cfg.spikeTraps || [],
    poisonZones: cfg.poisonZones || [],
    totems: cfg.totems || [],
    enemies: cfg.enemies,
    allies: cfg.allies || [],
    rewardGold: cfg.rewardGold || 640 + chapterNum * 130,
    rewardGems: cfg.rewardGems || 65 + chapterNum * 10,
    rewardShards: cfg.rewardShards || 22 + chapterNum * 3,
    relicReward: cfg.relicReward,
  };
}

export const ROME_CHAPTERS: ChronicleChapterDef[] = [
  // ================= ARC I: KONSPIRASI SENAT (Ch. 1–5) =================
  makeRomeChapter(1, 'Arc I — Konspirasi Senat', 'Hujan Artileri di Jalan Kembar', '☄️ Artillery Telegraph', {
    artilleryIntervalMs: 3800,
    objectiveText: 'Hindari lingkaran merah Hujan Artileri (☄️) dengan DASH & tembus barikade pemberontak!',
    introDialogue: [
      { speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Roma sedang dikepung dari dalam! Pengkhianat Senat mengarahkan ketapel kekaisaran ke jalan utama!' },
      { speaker: 'Aurelius', spriteKey: 'cavalry_rome', text: 'Waspadai lingkaran merah di tanah! Saat bola api jatuh, segera DASH keluar dari radius ledakan!' },
    ],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Barikade pertama jebol! Mari selamatkan gudang senjata Romawi!' }],
    walls: [
      { x: 660, y: 120, w: 80, h: 240, kind: 'stone' },
      { x: 660, y: 580, w: 80, h: 280, kind: 'stone' },
      { x: 660, y: 370, w: 72, h: 190, kind: 'barricade', destructible: true },
    ],
    tablets: [{ id: 'rom_tab_1', x: 340, y: 260, title: 'Dekrit Legiun I', text: '“Lingkaran merah menandakan tembakan ketapel! Bergerak atau tekan DASH (💨) sebelum ledakan terjadi!”' }],
    enemies: [
      { id: 'r1_1', enemyId: 'armoured_swordsman', level: 3, x: 520, y: 490 },
      { id: 'r1_2', enemyId: 'enemy_pyromancer', level: 3, x: 1120, y: 420 },
      { id: 'r1_3', enemyId: 'raider_cavalry', level: 4, x: 1380, y: 540 },
    ],
  }),

  makeRomeChapter(2, 'Arc I — Konspirasi Senat', 'Gudang Barel Legiun', '📦 Sokoban + Artillery', {
    artilleryIntervalMs: 3700,
    objectiveText: 'Dorong 2 Barel ke Lempeng Tekanan sambil menghindari hujan batu ketapel!',
    introDialogue: [{ speaker: 'Signifer', spriteKey: 'banner_bearer', text: 'Kunci gudang senjata butuh 2 barel — tetap bergerak agar tidak kena artileri!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Gudang senjata kembali ke tangan Legiun!' }],
    walls: [
      { x: 1180, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1180, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'r2_s1', x: 960, y: 280, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'r2_s2', x: 960, y: 700, symbol: '◆', color: '#ff6b6b', requiresBarrel: true },
    ],
    barrels: [{ id: 'r2_b1', x: 520, y: 280 }, { id: 'r2_b2', x: 520, y: 700 }],
    gates: [{ id: 'r2_g', x: 1180, y: 400, w: 80, h: 180, requiredSwitchIds: ['r2_s1', 'r2_s2'] }],
    enemies: [{ id: 'r2_1', enemyId: 'enemy_juggernaut', level: 4, x: 1440, y: 490 }],
  }),

  makeRomeChapter(3, 'Arc I — Konspirasi Senat', 'Barak Pemberontak', '🛡️ Rescue + Artillery', {
    artilleryIntervalMs: 3500,
    objectiveText: 'Tebas barikade, bebaskan 2 prajurit Legiun, & hancurkan pasukan pemberontak!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Prajurit setia kita disekap di barak utara & selatan! Bebaskan mereka!' }],
    outroDialogue: [{ speaker: 'Aurelius', spriteKey: 'cavalry_rome', text: 'Formasi Legiun kembali utuh!' }],
    walls: [
      { x: 640, y: 180, w: 68, h: 160, kind: 'barricade', destructible: true },
      { x: 640, y: 640, w: 68, h: 160, kind: 'barricade', destructible: true },
    ],
    allies: [
      { id: 'ra3_1', heroId: 'hoplite_rome', x: 760, y: 260, name: 'Legionary' },
      { id: 'ra3_2', heroId: 'cavalry_rome', x: 760, y: 720, name: 'Equites' },
    ],
    enemies: [
      { id: 'r3_1', enemyId: 'armoured_swordsman', level: 4, x: 1080, y: 380 },
      { id: 'r3_2', enemyId: 'enemy_pyromancer', level: 5, x: 1380, y: 540 },
    ],
  }),

  makeRomeChapter(4, 'Arc I — Konspirasi Senat', 'Sandi Tiga Elang Senat', '🧩 3-Rune + Artillery', {
    artilleryIntervalMs: 3600,
    objectiveText: 'Baca Dekrit Senat & aktifkan 3 Saklar Elang sesuai urutan (🏛️ → ⚔️ → 🔥)!',
    introDialogue: [{ speaker: 'Signifer', spriteKey: 'banner_bearer', text: 'Pintu ruang komandan pemberontak dikunci 3 segel Senat!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Gerbang terbuka — saatnya menghadapi pengkhianat Senat!' }],
    walls: [
      { x: 1200, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1200, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'rom_tab_4', x: 340, y: 240, title: 'Dekrit Tiga Elang', text: '“Urutan Senat: Pertama BENTENG (🏛️) di Tengah, kedua PEDANG (⚔️) di Utara, ketiga API (🔥) di Selatan!”' }],
    switches: [
      { id: 'r4_1', x: 960, y: 490, symbol: '🏛️', color: '#ffd54f' },
      { id: 'r4_2', x: 760, y: 240, symbol: '⚔️', color: '#3bb4f2' },
      { id: 'r4_3', x: 760, y: 740, symbol: '🔥', color: '#ff6b6b' },
    ],
    gates: [{ id: 'r4_g', x: 1200, y: 400, w: 80, h: 180, requiredSwitchIds: ['r4_1', 'r4_2', 'r4_3'], sequenceOrder: ['r4_1', 'r4_2', 'r4_3'] }],
    enemies: [{ id: 'r4_1', enemyId: 'enemy_scythe_chariot', level: 5, x: 1460, y: 490 }],
  }),

  makeRomeChapter(5, 'Arc I — Konspirasi Senat', 'MINI-BOSS: Rebel Centurion', '👑 Artillery Totem Boss', {
    mustDefeatBoss: true,
    artilleryIntervalMs: 3200,
    objectiveText: 'Hancurkan 2 Totem Artileri & kalahkan Rebel Centurion!',
    introDialogue: [{ speaker: 'Siege Warlord', spriteKey: 'siege_warlord', text: 'ROMA YANG LAMA SUDAH MATI, MAXIMUS!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Konspirasi Senat terbongkar! Sekarang kita kawal pasukan menuju Jalan Kembar!' }],
    totems: [
      { id: 'rt5_1', x: 1020, y: 200, hp: 760, label: 'Totem Meriam I' },
      { id: 'rt5_2', x: 1020, y: 780, hp: 760, label: 'Totem Meriam II' },
    ],
    enemies: [{ id: 'r5_b', enemyId: 'siege_warlord', level: 7, x: 1240, y: 490, isBoss: true, protectedByTotems: true }],
    rewardGold: 1300,
    rewardGems: 160,
    rewardShards: 38,
  }),

  // ================= ARC II: JALAN KEMBAR — TWIN ROADS (Ch. 6–10) =================
  makeRomeChapter(6, 'Arc II — Jalan Kembar', 'Konvoi Onager Prime', '☄️ Heavy Artillery', {
    artilleryIntervalMs: 2900,
    objectiveText: 'Terobos hujan artileri deras bersama Onager Prime & bersihkan jalan raya!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Artileri musuh semakin rapat! Tetap bergerak dan hancurkan garis depan mereka!' }],
    outroDialogue: [{ speaker: 'Aurelius', spriteKey: 'cavalry_rome', text: 'Jalan Kembar bagian barat aman!' }],
    allies: [{ id: 'ra6', heroId: 'mobile_catapult_rome', x: 340, y: 620, name: 'Onager Prime' }],
    enemies: [
      { id: 'r6_1', enemyId: 'enemy_scythe_chariot', level: 7, x: 860, y: 360 },
      { id: 'r6_2', enemyId: 'enemy_pyromancer', level: 8, x: 1220, y: 540 },
      { id: 'r6_3', enemyId: 'enemy_juggernaut', level: 8, x: 1480, y: 490 },
    ],
  }),

  makeRomeChapter(7, 'Arc II — Jalan Kembar', 'Jembatan Sungai Tiber', '🌉 Bridge + Artillery', {
    artilleryIntervalMs: 3200,
    objectiveText: 'Seberangi jembatan Tiber di bawah hujan bola api & aktifkan 2 saklar gerbang!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Jembatan Tiber dijaga ketat! Dash melewati duri dan bola api!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Sungai Tiber berhasil kita seberangi!' }],
    walls: [
      { x: 760, y: 60, w: 120, h: 160, kind: 'water' },
      { x: 760, y: 340, w: 120, h: 300, kind: 'water' },
      { x: 760, y: 760, w: 120, h: 180, kind: 'water' },
      { x: 1320, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1320, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'r7_1', x: 1080, y: 240, symbol: '🏛️', color: '#ffd54f' },
      { id: 'r7_2', x: 1080, y: 740, symbol: '🏛️', color: '#ff6b6b' },
    ],
    gates: [{ id: 'r7_g', x: 1320, y: 400, w: 80, h: 180, requiredSwitchIds: ['r7_1', 'r7_2'] }],
    spikeTraps: [{ x: 820, y: 280, periodMs: 1800 }, { x: 820, y: 700, periodMs: 1800, phaseOffsetMs: 900 }],
    enemies: [{ id: 'r7_1', enemyId: 'enemy_juggernaut', level: 8, x: 1520, y: 490 }],
  }),

  makeRomeChapter(8, 'Arc II — Jalan Kembar', 'Empat Segel Praetorian', '🧩 4-Rune + Artillery', {
    artilleryIntervalMs: 3300,
    objectiveText: 'Baca Dekrit Praetorian & nyalakan 4 Saklar Rune sambil menghindari artileri!',
    introDialogue: [{ speaker: 'Signifer', spriteKey: 'banner_bearer', text: 'Empat segel Praetorian mengunci benteng pengepungan!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Gerbang terbuka!' }],
    walls: [
      { x: 1240, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1240, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'rom_tab_8', x: 340, y: 490, title: 'Dekrit Praetorian', text: '“Urutan Legiun: TIMUR (🔥) → SELATAN (🛡️) → BARAT (⚔️) → UTARA (🏛️)!”' }],
    switches: [
      { id: 'r8_e', x: 1040, y: 490, symbol: '🔥', color: '#ff6b6b' },
      { id: 'r8_s', x: 780, y: 760, symbol: '🛡️', color: '#3bb4f2' },
      { id: 'r8_w', x: 540, y: 490, symbol: '⚔️', color: '#52f294' },
      { id: 'r8_n', x: 780, y: 220, symbol: '🏛️', color: '#ffd54f' },
    ],
    gates: [{ id: 'r8_g', x: 1240, y: 400, w: 80, h: 180, requiredSwitchIds: ['r8_e', 'r8_s', 'r8_w', 'r8_n'], sequenceOrder: ['r8_e', 'r8_s', 'r8_w', 'r8_n'] }],
    enemies: [{ id: 'r8_1', enemyId: 'enemy_pyromancer', level: 9, x: 1480, y: 490 }],
  }),

  makeRomeChapter(9, 'Arc II — Jalan Kembar', 'Terobosan Barikade Besi', '☄️ Barricades + Spikes', {
    artilleryIntervalMs: 3000,
    mapWidth: 2020,
    objectiveText: 'Tebas 3 lapis barikade di tengah hujan artileri & jebakan duri!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Maju terus! Jangan berhenti di tengah hujan bola api!' }],
    outroDialogue: [{ speaker: 'Aurelius', spriteKey: 'cavalry_rome', text: 'Battering Ram raksasa musuh terlihat di depan!' }],
    walls: [
      { x: 600, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
      { x: 1120, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
      { x: 1520, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
    ],
    spikeTraps: [{ x: 460, y: 490, periodMs: 1700 }, { x: 920, y: 490, periodMs: 1700, phaseOffsetMs: 850 }],
    enemies: [
      { id: 'r9_1', enemyId: 'enemy_juggernaut', level: 10, x: 880, y: 490 },
      { id: 'r9_2', enemyId: 'enemy_dark_herald', level: 10, x: 1720, y: 490 },
    ],
  }),

  makeRomeChapter(10, 'Arc II — Jalan Kembar', 'MID-BOSS: Siege Battering Ram', '👑 Siege Totem Boss', {
    mustDefeatBoss: true,
    artilleryIntervalMs: 2800,
    objectiveText: 'Hancurkan 2 Totem Pengepungan & tumbangkan Siege Juggernaut!',
    introDialogue: [{ speaker: 'Juggernaut', spriteKey: 'enemy_juggernaut', text: 'GERBANG ROMA AKAN RUNTUH HARI INI!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Jalan Kembar bersih! Sekarang kita bertahan di Pengepungan Agung!' }],
    totems: [
      { id: 'rt10_1', x: 1040, y: 200, hp: 1000, label: 'Totem Siege I' },
      { id: 'rt10_2', x: 1040, y: 780, hp: 1000, label: 'Totem Siege II' },
    ],
    enemies: [
      { id: 'r10_1', enemyId: 'enemy_pyromancer', level: 11, x: 900, y: 340 },
      { id: 'r10_b', enemyId: 'enemy_juggernaut', level: 12, x: 1260, y: 490, isBoss: true, protectedByTotems: true },
    ],
    rewardGold: 1550,
    rewardGems: 190,
    rewardShards: 46,
  }),

  // ================= ARC III: PENGEPUNGAN AGUNG (Ch. 11–15) =================
  makeRomeChapter(11, 'Arc III — Pengepungan Agung', 'Benteng Barel & Meriam', '📦 Sokoban + Heavy Artillery', {
    artilleryIntervalMs: 2800,
    objectiveText: 'Dorong 2 Barel ke Lempeng Tekanan sambil menghindari artileri cepat!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Kunci benteng dalam hanya bisa dibuka dengan 2 barel!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Pintu benteng dalam terbuka!' }],
    walls: [
      { x: 1200, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1200, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'r11_1', x: 1020, y: 260, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'r11_2', x: 1020, y: 720, symbol: '◆', color: '#ff6b6b', requiresBarrel: true },
    ],
    barrels: [{ id: 'r11_b1', x: 480, y: 260 }, { id: 'r11_b2', x: 480, y: 720 }],
    gates: [{ id: 'r11_g', x: 1200, y: 400, w: 80, h: 180, requiredSwitchIds: ['r11_1', 'r11_2'] }],
    enemies: [{ id: 'r11_1', enemyId: 'enemy_dark_herald', level: 12, x: 1480, y: 490 }],
  }),

  makeRomeChapter(12, 'Arc III — Pengepungan Agung', 'Peti Perbendaharaan Senat', '🔍 Deduksi Peti', {
    artilleryIntervalMs: 3200,
    objectiveText: 'Baca Prasasti Senat untuk membedakan Peti Asli vs Peti Jebakan!',
    introDialogue: [{ speaker: 'Signifer', spriteKey: 'banner_bearer', text: 'Dua peti diisi bahan peledak pengkhianat! Baca dekritnya dulu!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Dana perang kekaisaran aman!' }],
    walls: [
      { x: 1220, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1220, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'rom_tab_12', x: 340, y: 490, title: 'Dekrit Perbendaharaan', text: '“Peti Utara dan Tengah penuh jebakan! Hanya PETI SELATAN yang berisi emas Legiun!”' }],
    switches: [{ id: 'r12_s', x: 980, y: 490, symbol: '🗝️', color: '#ffd54f' }],
    gates: [{ id: 'r12_g', x: 1220, y: 400, w: 80, h: 180, requiredSwitchIds: ['r12_s'] }],
    chests: [
      { id: 'r12_ct', x: 760, y: 210, gold: 0, gems: 0, isTrap: true },
      { id: 'r12_cm', x: 760, y: 490, gold: 0, gems: 0, isTrap: true },
      { id: 'r12_cb', x: 760, y: 770, gold: 1600, gems: 150, isTrap: false },
    ],
    enemies: [{ id: 'r12_1', enemyId: 'enemy_juggernaut', level: 13, x: 1480, y: 490 }],
  }),

  makeRomeChapter(13, 'Arc III — Pengepungan Agung', 'Hujan Api di Gerbang Utara', '☄️ Extreme Artillery', {
    artilleryIntervalMs: 2300,
    objectiveText: 'Bertahan di bawah hujan artileri super cepat & hancurkan pasukan penyihir!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Hujan bola api tanpa henti — tetap Dash dan serang balik!' }],
    outroDialogue: [{ speaker: 'Aurelius', spriteKey: 'cavalry_rome', text: 'Meriam utara musuh berhasil dibungkam!' }],
    enemies: [
      { id: 'r13_1', enemyId: 'enemy_pyromancer', level: 13, x: 760, y: 340 },
      { id: 'r13_2', enemyId: 'enemy_pyromancer', level: 13, x: 1080, y: 640 },
      { id: 'r13_3', enemyId: 'enemy_dark_herald', level: 14, x: 1460, y: 490 },
    ],
  }),

  makeRomeChapter(14, 'Arc III — Pengepungan Agung', 'Serangan Balik Legiun', '⚔️ All-Out Battle', {
    artilleryIntervalMs: 2600,
    objectiveText: 'Maju bersama 2 sekutu Legiun & hancurkan barisan depan Siege Tower!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'FOR ROME! Kita balas gempuran mereka sekarang!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Menara Pengepungan raksasa ada tepat di depan!' }],
    allies: [
      { id: 'ra14_1', heroId: 'hoplite_rome', x: 340, y: 340, name: 'Legionary' },
      { id: 'ra14_2', heroId: 'cavalry_rome', x: 340, y: 640, name: 'Aurelius' },
    ],
    enemies: [
      { id: 'r14_1', enemyId: 'enemy_scythe_chariot', level: 14, x: 860, y: 380 },
      { id: 'r14_2', enemyId: 'enemy_juggernaut', level: 15, x: 1240, y: 560 },
      { id: 'r14_3', enemyId: 'enemy_frost_witch', level: 15, x: 1480, y: 490 },
    ],
  }),

  makeRomeChapter(15, 'Arc III — Pengepungan Agung', 'GUARDIAN BOSS: Imperial Siege Tower', '👑 3-Totem Siege Boss', {
    mustDefeatBoss: true,
    artilleryIntervalMs: 2500,
    objectiveText: 'Hancurkan 3 Totem Meriam & tumbangkan Siege Warlord!',
    introDialogue: [{ speaker: 'Siege Warlord', spriteKey: 'siege_warlord', text: 'MERIAM KAMI AKAN MERATAKAN ROMA!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Pengepungan Roma dipatahkan! Kini kelima peradaban bersatu menuju Kawah Obsidian!' }],
    totems: [
      { id: 'rt15_1', x: 960, y: 190, hp: 1300, label: 'Totem Meriam I' },
      { id: 'rt15_2', x: 1380, y: 490, hp: 1300, label: 'Totem Meriam II' },
      { id: 'rt15_3', x: 960, y: 790, hp: 1300, label: 'Totem Meriam III' },
    ],
    enemies: [{ id: 'r15_b', enemyId: 'siege_warlord', level: 16, x: 1180, y: 490, isBoss: true, protectedByTotems: true }],
    rewardGold: 2000,
    rewardGems: 240,
    rewardShards: 58,
  }),

  // ================= ARC IV: GERBANG BESI MENUJU KAWAH (Ch. 16–20) =================
  makeRomeChapter(16, 'Arc IV — Gerbang Besi', 'Barisan Lima Peradaban', '☄️ Grand March', {
    tileKey: 'volcanic',
    artilleryIntervalMs: 2400,
    objectiveText: 'Terobos jalan vulkanik di bawah hujan meteor & kalahkan pasukan elit!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Nusantara, Yunani, Persia, Mesir, dan Roma — hari ini kita maju sebagai satu pasukan!' }],
    outroDialogue: [{ speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: 'Garis luar kawah telah kita kuasai!' }],
    enemies: [
      { id: 'r16_1', enemyId: 'enemy_juggernaut', level: 17, x: 820, y: 380 },
      { id: 'r16_2', enemyId: 'enemy_dark_herald', level: 17, x: 1180, y: 560 },
      { id: 'r16_3', enemyId: 'enemy_pyromancer', level: 18, x: 1480, y: 490 },
    ],
  }),

  makeRomeChapter(17, 'Arc IV — Gerbang Besi', 'Jembatan Lava Kekaisaran', '🌉 Lava Bridge + Artillery', {
    tileKey: 'volcanic',
    artilleryIntervalMs: 2500,
    objectiveText: 'Seberangi 2 jembatan di atas lahar sambil menghindari duri & bola api!',
    introDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Jangan lengah di atas jembatan lahar!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Pengkhianat Senat terakhir tertangkap di depan kita...' }],
    walls: [
      { x: 600, y: 60, w: 110, h: 330, kind: 'water' },
      { x: 600, y: 590, w: 110, h: 330, kind: 'water' },
      { x: 1160, y: 60, w: 110, h: 330, kind: 'water' },
      { x: 1160, y: 590, w: 110, h: 330, kind: 'water' },
    ],
    spikeTraps: [{ x: 655, y: 490, periodMs: 1600 }, { x: 1215, y: 490, periodMs: 1600, phaseOffsetMs: 800 }],
    enemies: [{ id: 'r17_1', enemyId: 'enemy_dark_herald', level: 18, x: 1480, y: 490 }],
  }),

  makeRomeChapter(18, 'Arc IV — Gerbang Besi', 'Pengadilan Senat Terakhir', '⚖️ Pilihan Moral', {
    tileKey: 'volcanic',
    artilleryIntervalMs: 3000,
    objectiveText: 'Tentukan nasib Senator pengkhianat, lalu kalahkan pengawal gelapnya!',
    introDialogue: [
      {
        speaker: 'Maximus',
        spriteKey: 'cmd_rome',
        text: 'Senator pengkhianat memohon ampun dan menawarkan peta rahasia Kawah Obsidian. Ampuni demi intelijen, atau hukum demi keadilan?',
        choices: [
          {
            label: '⚖️ Hukum Demi Keadilan Roma (Aliansi Kehormatan)',
            choiceKey: 'rome_ch18',
            choiceValue: 'justice',
            replyText: 'Maximus: "Pengkhianatan tidak punya tempat di Roma! Kita tembus Kawah dengan kekuatan sendiri!"',
            bonusGold: 700,
          },
          {
            label: '🗺️ Terima Peta & Emas Tebusan (+1,500 Gold)',
            choiceKey: 'rome_ch18',
            choiceValue: 'ransom',
            replyText: 'Maximus: "Emasmu akan membiayai pasukan lima bangsa — sekarang menyingkirlah!"',
            bonusGold: 1500,
          },
        ],
      },
    ],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Gerbang Besi terakhir sudah di depan mata!' }],
    enemies: [
      { id: 'r18_1', enemyId: 'enemy_juggernaut', level: 19, x: 960, y: 360 },
      { id: 'r18_2', enemyId: 'enemy_dark_herald', level: 19, x: 1440, y: 490 },
    ],
  }),

  makeRomeChapter(19, 'Arc IV — Gerbang Besi', 'Master Puzzle Gerbang Besi', '🧠 Sokoban + 2-Rune + Artillery', {
    tileKey: 'volcanic',
    mapWidth: 2020,
    artilleryIntervalMs: 2600,
    objectiveText: 'Dorong 2 Barel + tekan 2 Saklar Rune di tengah hujan bola api!',
    introDialogue: [{ speaker: 'Signifer', spriteKey: 'banner_bearer', text: 'Empat kunci besi membuka jalan menuju Boss terakhir Roma!' }],
    outroDialogue: [{ speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Gerbang Besi runtuh! Imperial Dreadnought maju menghalangi kita!' }],
    walls: [
      { x: 1340, y: 80, w: 80, h: 340, kind: 'stone' },
      { x: 1340, y: 600, w: 80, h: 340, kind: 'stone' },
    ],
    switches: [
      { id: 'r19_b1', x: 760, y: 280, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'r19_b2', x: 760, y: 740, symbol: '◆', color: '#ff6b6b', requiresBarrel: true },
      { id: 'r19_r1', x: 1120, y: 260, symbol: '🏛️', color: '#52f294' },
      { id: 'r19_r2', x: 1120, y: 760, symbol: '⚔️', color: '#3bb4f2' },
    ],
    barrels: [{ id: 'r19_bar1', x: 480, y: 280 }, { id: 'r19_bar2', x: 480, y: 740 }],
    gates: [{ id: 'r19_g', x: 1340, y: 420, w: 80, h: 180, requiredSwitchIds: ['r19_b1', 'r19_b2', 'r19_r1', 'r19_r2'] }],
    enemies: [{ id: 'r19_1', enemyId: 'enemy_juggernaut', level: 20, x: 1620, y: 490 }],
  }),

  makeRomeChapter(20, 'Arc IV — Gerbang Besi', 'FINAL BOSS: Imperial Dreadnought', '👑 Final Boss + Relic', {
    tileKey: 'volcanic',
    mustDefeatBoss: true,
    artilleryIntervalMs: 2300,
    objectiveText: 'Hancurkan 3 Totem Besi & tumbangkan Imperial Colossus untuk merebut Panji Aquila!',
    introDialogue: [
      { speaker: 'Siege Colossus', spriteKey: 'enemy_colossus', text: 'TIADA LEGIUN YANG MAMPU MENEMBUS BESI OBSIDIAN!' },
      { speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'ROMA TIDAK PERNAH TUNDUK! Hancurkan ketiga totemnya dan rebut Panji Elang Aquila!' },
    ],
    outroDialogue: [
      { speaker: 'Maximus', spriteKey: 'cmd_rome', text: 'Panji Elang Aquila kembali berkibar! Kelima Segel Peradaban telah bersatu — gerbang menuju ACT VI: TAKHTA OBSIDIAN kini terbuka!' },
    ],
    totems: [
      { id: 'rt20_1', x: 1020, y: 190, hp: 1650, label: 'Totem Besi I' },
      { id: 'rt20_2', x: 1420, y: 490, hp: 1650, label: 'Totem Besi II' },
      { id: 'rt20_3', x: 1020, y: 790, hp: 1650, label: 'Totem Besi III' },
    ],
    enemies: [
      { id: 'r20_1', enemyId: 'enemy_pyromancer', level: 20, x: 960, y: 340 },
      { id: 'r20_b', enemyId: 'enemy_colossus', level: 23, x: 1240, y: 490, isBoss: true, protectedByTotems: true },
    ],
    allies: [{ id: 'ra20', heroId: 'cmd_rome', x: 320, y: 620, name: 'Centurion Maximus' }],
    rewardGold: 4500,
    rewardGems: 650,
    rewardShards: 130,
    relicReward: 'Panji Elang Aquila',
  }),
];
