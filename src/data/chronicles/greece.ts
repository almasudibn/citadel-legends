import type { ChronicleChapterDef } from './types';

function makeGreeceChapter(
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
    id: `greece_${chapterNum}`,
    faction: 'greece',
    chapterNum,
    subArc,
    title,
    puzzleTag,
    mapWidth: cfg.mapWidth || 1840,
    mapHeight: cfg.mapHeight || 980,
    tileKey: cfg.tileKey || 'highland',
    playerStart: cfg.playerStart || { x: 160, y: 490 },
    goalPoint: cfg.goalPoint || { x: (cfg.mapWidth || 1840) - 160, y: 490, label: 'Gerbang Olympia' },
    mustDefeatBoss: cfg.mustDefeatBoss,
    fogRadius: cfg.fogRadius,
    frostRate: cfg.frostRate ?? 6.5,
    iceSlippery: cfg.iceSlippery,
    campfires: cfg.campfires || [
      { x: 300, y: 490, radius: 130 },
      { x: 920, y: 490, radius: 130 },
      { x: 1480, y: 490, radius: 130 },
    ],
    watchtowers: cfg.watchtowers || [],
    objectiveText: cfg.objectiveText,
    introDialogue: cfg.introDialogue,
    outroDialogue: cfg.outroDialogue,
    walls: cfg.walls || [],
    tablets: cfg.tablets || [],
    switches: cfg.switches || [],
    barrels: cfg.barrels || [],
    gates: cfg.gates || [],
    chests: cfg.chests || [{ id: `grk_c${chapterNum}`, x: 920, y: 210, gold: 450 + chapterNum * 75, gems: 45 + chapterNum * 6 }],
    spikeTraps: cfg.spikeTraps || [],
    poisonZones: cfg.poisonZones || [],
    totems: cfg.totems || [],
    enemies: cfg.enemies,
    allies: cfg.allies || [],
    rewardGold: cfg.rewardGold || 520 + chapterNum * 115,
    rewardGems: cfg.rewardGems || 55 + chapterNum * 10,
    rewardShards: cfg.rewardShards || 16 + chapterNum * 3,
    relicReward: cfg.relicReward,
  };
}

export const GREECE_CHAPTERS: ChronicleChapterDef[] = [
  // ================= ARC I: DUEL DI GERBANG SPARTAN (Ch. 1–5) =================
  makeGreeceChapter(1, 'Arc I — Duel di Gerbang Spartan', 'Pendaratan di Pelabuhan Es', '❄️ Frost & Api Unggun', {
    objectiveText: 'Berteduhlah di dekat Api Unggun (🔥) agar Frost Meter tidak mencapai 100%, lalu capai Gerbang!',
    frostRate: 6,
    introDialogue: [
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Siapa kalian yang berani berlayar ke Olympia di tengah Badai Beku ini?!' },
      { speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: 'Kami membawa kabar dari Wilwatikta! Badai ini buatan Frost Witch — ayo buktikan niat kita dengan menembus barikade es!' },
    ],
    outroDialogue: [
      { speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Mereka bukan musuh, Strategos! Tapi badai di utara makin ganas — api unggun adalah satu-satunya penyelamat!' },
    ],
    walls: [
      { x: 640, y: 120, w: 80, h: 250, kind: 'stone' },
      { x: 640, y: 580, w: 80, h: 280, kind: 'stone' },
      { x: 640, y: 380, w: 72, h: 180, kind: 'barricade', destructible: true },
    ],
    tablets: [{ id: 'grk_tab_1', x: 340, y: 260, title: 'Prasasti Api Olympia', text: '“Di tanah beku, dingin akan memperlambat langkahmu. Dekati Api Unggun (🔥) untuk mencairkan Frost Meter!”' }],
    enemies: [
      { id: 'g1_1', enemyId: 'raider', level: 2, x: 500, y: 490 },
      { id: 'g1_2', enemyId: 'enemy_frost_witch', level: 2, x: 1080, y: 420 },
      { id: 'g1_3', enemyId: 'armoured_swordsman', level: 2, x: 1320, y: 540 },
    ],
  }),

  makeGreeceChapter(2, 'Arc I — Duel di Gerbang Spartan', 'Lantai Es & Barel Phalanx', '🧊 Ice-Slide Sokoban', {
    objectiveText: 'Dorong 2 Barel meluncur di lantai es ke Lempeng Tekanan sambil jaga Frost Meter di Api Unggun!',
    iceSlippery: true,
    frostRate: 7,
    introDialogue: [
      { speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Lantai di sini membeku! Barel yang kamu dorong akan meluncur lebih jauh di atas es — manfaatkan untuk mengunci gerbang!' },
    ],
    outroDialogue: [
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Cerdik! Pasukanmu punya kecerdasan taktis yang tajam.' },
    ],
    walls: [
      { x: 1120, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1120, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'g2_s1', x: 960, y: 280, symbol: '◆', color: '#3bb4f2', requiresBarrel: true },
      { id: 'g2_s2', x: 960, y: 700, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
    ],
    barrels: [
      { id: 'g2_b1', x: 520, y: 280 },
      { id: 'g2_b2', x: 520, y: 700 },
    ],
    gates: [{ id: 'g2_g1', x: 1120, y: 400, w: 80, h: 180, requiredSwitchIds: ['g2_s1', 'g2_s2'] }],
    campfires: [
      { x: 280, y: 490, radius: 135 },
      { x: 740, y: 490, radius: 135 },
      { x: 1420, y: 490, radius: 135 },
    ],
    enemies: [
      { id: 'g2_1', enemyId: 'sky_raider', level: 3, x: 680, y: 360 },
      { id: 'g2_2', enemyId: 'enemy_frost_witch', level: 3, x: 1360, y: 490 },
    ],
  }),

  makeGreeceChapter(3, 'Arc I — Duel di Gerbang Spartan', 'Tebing Angin & Duri Es', '❄️ Blizzard + Spikes', {
    objectiveText: 'Lewati koridor duri es dengan DASH sambil singgah di 3 Api Unggun agar tidak membeku!',
    frostRate: 8,
    introDialogue: [
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Badai salju menguat! Jangan terlalu lama di luar kehangatan api — atur ritme Dash melewati duri!' },
    ],
    outroDialogue: [
      { speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Di depan terlihat Kuil Tiga Dewa dengan prasasti urutan rune.' },
    ],
    walls: [
      { x: 460, y: 80, w: 720, h: 200, kind: 'stone' },
      { x: 460, y: 700, w: 720, h: 200, kind: 'stone' },
    ],
    spikeTraps: [
      { x: 620, y: 420, periodMs: 2000 },
      { x: 620, y: 560, periodMs: 2000, phaseOffsetMs: 1000 },
      { x: 960, y: 490, periodMs: 1900 },
    ],
    enemies: [
      { id: 'g3_1', enemyId: 'enemy_archer', level: 4, x: 760, y: 490 },
      { id: 'g3_2', enemyId: 'armoured_swordsman', level: 4, x: 1340, y: 420 },
      { id: 'g3_3', enemyId: 'enemy_frost_witch', level: 4, x: 1480, y: 540 },
    ],
  }),

  makeGreeceChapter(4, 'Arc I — Duel di Gerbang Spartan', 'Prasasti Tiga Dewa Olympia', '🧩 3-Rune + Frost', {
    objectiveText: 'Baca Prasasti Olympia untuk urutan saklar Rune (⚡ → 🛡️ → 🔥) sambil jaga suhu tubuh!',
    frostRate: 7.5,
    introDialogue: [
      { speaker: 'Aegis Guard', spriteKey: 'royal_bodyguard_greece', text: 'Hanya pejuang yang memahami urutan Tiga Dewa Olympia yang boleh menghadap Leonidas di Arena Kehormatan!' },
    ],
    outroDialogue: [
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Gerbang Arena terbuka. Sekarang tunjukkan kekuatanmu dalam Duel Kehormatan!' },
    ],
    walls: [
      { x: 1180, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1180, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [
      { id: 'grk_tab_4', x: 340, y: 240, title: 'Prasasti Olympia', text: '“Urutan sumpah Spartan: Pertama PETIR (⚡) di Utara, kedua PERISAI (🛡️) di Tengah, ketiga API (🔥) di Selatan!”' },
    ],
    switches: [
      { id: 'g4_r1', x: 780, y: 230, symbol: '⚡', color: '#ffd54f' },
      { id: 'g4_r2', x: 960, y: 490, symbol: '🛡️', color: '#3bb4f2' },
      { id: 'g4_r3', x: 780, y: 750, symbol: '🔥', color: '#ff6b6b' },
    ],
    gates: [{ id: 'g4_gate', x: 1180, y: 400, w: 80, h: 180, requiredSwitchIds: ['g4_r1', 'g4_r2', 'g4_r3'], sequenceOrder: ['g4_r1', 'g4_r2', 'g4_r3'] }],
    enemies: [
      { id: 'g4_1', enemyId: 'armoured_swordsman', level: 5, x: 660, y: 490 },
      { id: 'g4_2', enemyId: 'sky_raider', level: 5, x: 1420, y: 490 },
    ],
  }),

  makeGreeceChapter(5, 'Arc I — Duel di Gerbang Spartan', 'MINI-BOSS: Ujian Phalanx Spartan', '👑 Totem + Frost Boss', {
    mustDefeatBoss: true,
    frostRate: 8,
    objectiveText: 'Hancurkan 2 Totem Es di Arena Kehormatan & kalahkan Juggernaut penguji Spartan!',
    introDialogue: [
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Jika kau bisa meruntuhkan 2 Totem Es dan mengalahkan Penjaga Arena ini di tengah badai, seluruh Sparta akan bersekutu denganmu!' },
    ],
    outroDialogue: [
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Luar biasa! Mulai hari ini, perisai Sparta berdiri bersamamu menembus Lembah Salju Abadi!' },
    ],
    totems: [
      { id: 'gt5_1', x: 1020, y: 210, hp: 640, label: 'Totem Es I' },
      { id: 'gt5_2', x: 1020, y: 770, hp: 640, label: 'Totem Es II' },
    ],
    campfires: [
      { x: 420, y: 490, radius: 140 },
      { x: 1020, y: 490, radius: 130 },
    ],
    enemies: [
      { id: 'g5_1', enemyId: 'enemy_frost_witch', level: 6, x: 900, y: 340 },
      { id: 'g5_b', enemyId: 'enemy_juggernaut', level: 7, x: 1220, y: 490, isBoss: true, protectedByTotems: true },
    ],
    rewardGold: 1100,
    rewardGems: 140,
    rewardShards: 32,
  }),

  // ================= ARC II: LEMBAH SALJU ABADI (Ch. 6–10) =================
  makeGreeceChapter(6, 'Arc II — Lembah Salju Abadi', 'Maraton Empat Mercusuar', '❄️ Heavy Blizzard', {
    frostRate: 9.5,
    mapWidth: 1960,
    objectiveText: 'Badai ekstrem! Lompat dari Api Unggun ke Api Unggun sambil kalahkan Sky Raider!',
    introDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Suhu turun drastis! Jangan berdiri di luar api unggun lebih dari 8 detik!' }],
    outroDialogue: [{ speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Keempat mercusuar menyala! Jalur menuju gudang kayu terbuka.' }],
    campfires: [
      { x: 260, y: 490, radius: 125 },
      { x: 740, y: 280, radius: 125 },
      { x: 1220, y: 700, radius: 125 },
      { x: 1640, y: 490, radius: 125 },
    ],
    enemies: [
      { id: 'g6_1', enemyId: 'sky_raider', level: 7, x: 640, y: 360 },
      { id: 'g6_2', enemyId: 'enemy_frost_witch', level: 7, x: 1120, y: 580 },
      { id: 'g6_3', enemyId: 'raider_cavalry', level: 8, x: 1520, y: 490 },
    ],
  }),

  makeGreeceChapter(7, 'Arc II — Lembah Salju Abadi', 'Danau Beku & Jembatan Es', '🌉 Frozen Bridges', {
    frostRate: 8.5,
    objectiveText: 'Seberangi jembatan es di atas danau beku & aktifkan 2 saklar pembuka gerbang!',
    introDialogue: [{ speaker: 'Dewi Tara', spriteKey: 'priestess_nusantara', text: 'Danau beku ini hanya bisa dilewati lewat dua jembatan sempit!' }],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Pertahanan mereka di seberang danau telah runtuh!' }],
    walls: [
      { x: 760, y: 60, w: 120, h: 160, kind: 'water' },
      { x: 760, y: 340, w: 120, h: 300, kind: 'water' },
      { x: 760, y: 760, w: 120, h: 180, kind: 'water' },
      { x: 1320, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1320, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'g7_s1', x: 1080, y: 240, symbol: '❄️', color: '#3bb4f2' },
      { id: 'g7_s2', x: 1080, y: 740, symbol: '❄️', color: '#ffd54f' },
    ],
    gates: [{ id: 'g7_g', x: 1320, y: 400, w: 80, h: 180, requiredSwitchIds: ['g7_s1', 'g7_s2'] }],
    enemies: [
      { id: 'g7_1', enemyId: 'armoured_swordsman', level: 8, x: 960, y: 280 },
      { id: 'g7_2', enemyId: 'enemy_frost_witch', level: 8, x: 1120, y: 680 },
      { id: 'g7_3', enemyId: 'enemy_juggernaut', level: 8, x: 1520, y: 490 },
    ],
  }),

  makeGreeceChapter(8, 'Arc II — Lembah Salju Abadi', 'Labirin Barel Beku', '🧊 Ice-Slide + Spikes', {
    iceSlippery: true,
    frostRate: 8,
    objectiveText: 'Dorong 2 Barel di lantai es melewati jebakan duri ke atas Lempeng Tekanan!',
    introDialogue: [{ speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Perhatikan sudut luncuran barel di atas es agar tidak terjebak di dinding!' }],
    outroDialogue: [{ speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: 'Pintu gudang es terbuka — prajurit Spartan yang ditawan ada di depan!' }],
    walls: [
      { x: 1180, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1180, y: 580, w: 80, h: 320, kind: 'stone' },
      { x: 640, y: 420, w: 160, h: 140, kind: 'stone' },
    ],
    switches: [
      { id: 'g8_s1', x: 1020, y: 260, symbol: '◆', color: '#3bb4f2', requiresBarrel: true },
      { id: 'g8_s2', x: 1020, y: 720, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
    ],
    barrels: [
      { id: 'g8_b1', x: 460, y: 260 },
      { id: 'g8_b2', x: 460, y: 720 },
    ],
    gates: [{ id: 'g8_g', x: 1180, y: 400, w: 80, h: 180, requiredSwitchIds: ['g8_s1', 'g8_s2'] }],
    spikeTraps: [{ x: 840, y: 260, periodMs: 2000 }, { x: 840, y: 720, periodMs: 2000, phaseOffsetMs: 1000 }],
    enemies: [
      { id: 'g8_1', enemyId: 'enemy_necromancer', level: 9, x: 960, y: 490 },
      { id: 'g8_2', enemyId: 'sky_raider', level: 9, x: 1460, y: 490 },
    ],
  }),

  makeGreeceChapter(9, 'Arc II — Lembah Salju Abadi', 'Penyelamatan Garda Spartan', '🛡️ Rescue + Blizzard', {
    frostRate: 9,
    objectiveText: 'Tebas barikade es, bebaskan 2 Garda Spartan, & hancurkan penyihir pengawal!',
    introDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Garda Phalanx kita disekap di balik barikade! Bebaskan mereka agar ikut menggempur Frost Witch!' }],
    outroDialogue: [{ speaker: 'Aegis Guard', spriteKey: 'royal_bodyguard_greece', text: 'Siap bertempur, Strategos! Frost Witch menunggu di altar es di depan!' }],
    walls: [
      { x: 640, y: 180, w: 68, h: 160, kind: 'barricade', destructible: true },
      { x: 640, y: 640, w: 68, h: 160, kind: 'barricade', destructible: true },
    ],
    allies: [
      { id: 'ga9_1', heroId: 'hoplite_greece', x: 760, y: 260, name: 'Spartan Phalanx' },
      { id: 'ga9_2', heroId: 'royal_bodyguard_greece', x: 760, y: 720, name: 'Aegis Guard' },
    ],
    enemies: [
      { id: 'g9_1', enemyId: 'enemy_frost_witch', level: 9, x: 540, y: 260 },
      { id: 'g9_2', enemyId: 'enemy_frost_witch', level: 9, x: 540, y: 720 },
      { id: 'g9_3', enemyId: 'enemy_juggernaut', level: 10, x: 1360, y: 490 },
    ],
  }),

  makeGreeceChapter(10, 'Arc II — Lembah Salju Abadi', 'MID-BOSS: Ratu Badai Frost Witch', '👑 Blizzard Totem Boss', {
    mustDefeatBoss: true,
    frostRate: 9.5,
    objectiveText: 'Hancurkan 2 Totem Badai & kalahkan Frost Witch sambil menjaga suhu di Api Unggun!',
    introDialogue: [
      { speaker: 'Frost Witch', spriteKey: 'enemy_frost_witch', text: 'Seluruh Yunani akan membeku abadi di bawah mantel esku!' },
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Api unggun di tengah arena akan melindungi kita — hancurkan kedua totemnya sekarang!' },
    ],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Frost Witch mundur ke Puncak Alpine bersama Dread Wyvern! Kita harus mendaki Kuil Phalanx!' }],
    totems: [
      { id: 'gt10_1', x: 1040, y: 200, hp: 900, label: 'Totem Salju I' },
      { id: 'gt10_2', x: 1040, y: 780, hp: 900, label: 'Totem Salju II' },
    ],
    campfires: [
      { x: 460, y: 490, radius: 145 },
      { x: 1040, y: 490, radius: 140 },
    ],
    enemies: [
      { id: 'g10_1', enemyId: 'sky_raider', level: 10, x: 860, y: 320 },
      { id: 'g10_b', enemyId: 'enemy_frost_witch', level: 12, x: 1260, y: 490, isBoss: true, protectedByTotems: true },
    ],
    rewardGold: 1350,
    rewardGems: 170,
    rewardShards: 40,
  }),

  // ================= ARC III: KUIL PHALANX & TEBING ANGIN (Ch. 11–15) =================
  makeGreeceChapter(11, 'Arc III — Kuil Phalanx', 'Sandi Empat Perisai', '🧩 4-Rune + Blizzard', {
    frostRate: 8.5,
    objectiveText: 'Baca Prasasti Phalanx & tekan 4 Saklar Rune sesuai urutan sambil jaga Frost Meter!',
    introDialogue: [{ speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Empat rune menjaga pintu Kuil Phalanx! Baca prasasti di dekat api unggun pertama.' }],
    outroDialogue: [{ speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: 'Gerbang Kuil Phalanx terbuka!' }],
    walls: [
      { x: 1220, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1220, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'grk_tab_11', x: 340, y: 340, title: 'Prasasti Phalanx', text: '“Formasi Sparta: Mulai dari BARAT (🛡️), naik ke UTARA (⚡), turun ke SELATAN (❄️), dan tutup di TIMUR (🔥)!”' }],
    switches: [
      { id: 'g11_w', x: 540, y: 490, symbol: '🛡️', color: '#3bb4f2' },
      { id: 'g11_n', x: 800, y: 220, symbol: '⚡', color: '#ffd54f' },
      { id: 'g11_s', x: 800, y: 760, symbol: '❄️', color: '#81ecec' },
      { id: 'g11_e', x: 1040, y: 490, symbol: '🔥', color: '#ff6b6b' },
    ],
    gates: [{ id: 'g11_g', x: 1220, y: 400, w: 80, h: 180, requiredSwitchIds: ['g11_w', 'g11_n', 'g11_s', 'g11_e'], sequenceOrder: ['g11_w', 'g11_n', 'g11_s', 'g11_e'] }],
    enemies: [
      { id: 'g11_1', enemyId: 'enemy_necromancer', level: 11, x: 800, y: 490 },
      { id: 'g11_2', enemyId: 'enemy_dark_herald', level: 12, x: 1480, y: 490 },
    ],
  }),

  makeGreeceChapter(12, 'Arc III — Kuil Phalanx', 'Koridor Badai & Duri', '❄️ Spikes + Barricades', {
    frostRate: 9.5,
    mapWidth: 1980,
    objectiveText: 'Tebas 3 lapis barikade es sambil berpindah antar api unggun & hindari duri!',
    introDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Terobos barisan barikade ini sebelum badai membekukan pasukan!' }],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Bagus! Di depan ada Ruang Harta Beku.' }],
    walls: [
      { x: 580, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
      { x: 1120, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
      { x: 1520, y: 360, w: 68, h: 240, kind: 'barricade', destructible: true },
    ],
    spikeTraps: [
      { x: 440, y: 490, periodMs: 1800 },
      { x: 920, y: 490, periodMs: 1800, phaseOffsetMs: 900 },
      { x: 1340, y: 490, periodMs: 1700 },
    ],
    enemies: [
      { id: 'g12_1', enemyId: 'enemy_scythe_chariot', level: 12, x: 860, y: 360 },
      { id: 'g12_2', enemyId: 'enemy_frost_witch', level: 13, x: 1360, y: 540 },
      { id: 'g12_3', enemyId: 'enemy_juggernaut', level: 13, x: 1720, y: 490 },
    ],
  }),

  makeGreeceChapter(13, 'Arc III — Kuil Phalanx', 'Ruang Harta Es Terkutuk', '🔍 Deduksi Peti Beku', {
    frostRate: 8,
    objectiveText: 'Baca Prasasti untuk tahu Peti Asli (hindari Peti Jebakan) lalu buka gerbang!',
    introDialogue: [{ speaker: 'Dewi Tara', spriteKey: 'priestess_nusantara', text: 'Tiga peti berkilau di atas salju — hanya satu yang bukan jebakan!' }],
    outroDialogue: [{ speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Harta kuil berhasil diamankan!' }],
    walls: [
      { x: 1200, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1200, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    tablets: [{ id: 'grk_tab_13', x: 340, y: 490, title: 'Prasasti Penguji', text: '“Peti Tengah dan Selatan membekukan orang serakah. Hanya PETI UTARA yang menyimpan berkah Olympia!”' }],
    switches: [{ id: 'g13_s', x: 980, y: 490, symbol: '🗝️', color: '#ffd54f' }],
    gates: [{ id: 'g13_g', x: 1200, y: 400, w: 80, h: 180, requiredSwitchIds: ['g13_s'] }],
    chests: [
      { id: 'g13_ct', x: 760, y: 210, gold: 1300, gems: 125, isTrap: false },
      { id: 'g13_cm', x: 760, y: 490, gold: 0, gems: 0, isTrap: true },
      { id: 'g13_cb', x: 760, y: 770, gold: 0, gems: 0, isTrap: true },
    ],
    enemies: [
      { id: 'g13_1', enemyId: 'enemy_frost_witch', level: 13, x: 600, y: 340 },
      { id: 'g13_2', enemyId: 'enemy_dark_herald', level: 14, x: 1460, y: 490 },
    ],
  }),

  makeGreeceChapter(14, 'Arc III — Kuil Phalanx', 'Tebing Ganda Olympia', '🧊 Dual Ice-Slide', {
    iceSlippery: true,
    frostRate: 9,
    objectiveText: 'Dorong 2 barel es ke lempeng & aktifkan 1 saklar rune di tengah badai!',
    introDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Dua barel es dan satu rune langit — pecahkan untuk mencapai aula Twin Juggernauts!' }],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Bersiaplah! Dua Juggernaut raksasa menjaga pintu keluar Kuil Phalanx!' }],
    walls: [
      { x: 1240, y: 80, w: 80, h: 320, kind: 'stone' },
      { x: 1240, y: 580, w: 80, h: 320, kind: 'stone' },
    ],
    switches: [
      { id: 'g14_b1', x: 860, y: 260, symbol: '◆', color: '#3bb4f2', requiresBarrel: true },
      { id: 'g14_b2', x: 860, y: 720, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'g14_r', x: 1080, y: 490, symbol: '⚡', color: '#52f294' },
    ],
    barrels: [
      { id: 'g14_bar1', x: 480, y: 260 },
      { id: 'g14_bar2', x: 480, y: 720 },
    ],
    gates: [{ id: 'g14_g', x: 1240, y: 400, w: 80, h: 180, requiredSwitchIds: ['g14_b1', 'g14_b2', 'g14_r'] }],
    enemies: [
      { id: 'g14_1', enemyId: 'sky_raider', level: 14, x: 960, y: 360 },
      { id: 'g14_2', enemyId: 'enemy_necromancer', level: 14, x: 1480, y: 490 },
    ],
  }),

  makeGreeceChapter(15, 'Arc III — Kuil Phalanx', 'GUARDIAN BOSS: Twin Juggernauts', '👑 3-Totem Boss', {
    mustDefeatBoss: true,
    frostRate: 9,
    objectiveText: 'Hancurkan 3 Totem Es untuk meruntuhkan perisai Twin Juggernauts!',
    introDialogue: [{ speaker: 'Juggernaut', spriteKey: 'enemy_juggernaut', text: 'DUA PERISAI BESI TAKKAN PERNAH RETAK!' }],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Kuil Phalanx bebas! Kini tinggal pendakian terakhir menuju Puncak Alpine Citadel!' }],
    totems: [
      { id: 'gt15_1', x: 960, y: 190, hp: 1150, label: 'Totem Utara' },
      { id: 'gt15_2', x: 1380, y: 490, hp: 1150, label: 'Totem Timur' },
      { id: 'gt15_3', x: 960, y: 790, hp: 1150, label: 'Totem Selatan' },
    ],
    campfires: [
      { x: 440, y: 490, radius: 145 },
      { x: 1020, y: 490, radius: 145 },
    ],
    enemies: [
      { id: 'g15_1', enemyId: 'enemy_juggernaut', level: 15, x: 1120, y: 340 },
      { id: 'g15_b', enemyId: 'enemy_juggernaut', level: 16, x: 1160, y: 600, isBoss: true, protectedByTotems: true },
    ],
    rewardGold: 1750,
    rewardGems: 210,
    rewardShards: 50,
  }),

  // ================= ARC IV: PUNCAK ALPINE CITADEL (Ch. 16–20) =================
  makeGreeceChapter(16, 'Arc IV — Puncak Alpine Citadel', 'Pendakian Badai Puncak', '❄️ Extreme Blizzard', {
    frostRate: 11,
    objectiveText: 'Badai puncak terkuat! Bergerak cepat antar api unggun & hancurkan pasukan udara!',
    introDialogue: [{ speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Angin puncak menusuk tulang — tetap dekat api unggun saat bertarung!' }],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Puncak pertama terlewati!' }],
    enemies: [
      { id: 'g16_1', enemyId: 'sky_raider', level: 16, x: 640, y: 360 },
      { id: 'g16_2', enemyId: 'enemy_frost_witch', level: 17, x: 1080, y: 540 },
      { id: 'g16_3', enemyId: 'enemy_dark_herald', level: 17, x: 1460, y: 490 },
    ],
  }),

  makeGreeceChapter(17, 'Arc IV — Puncak Alpine Citadel', 'Jembatan Awan Beku', '🌉 Cloud Bridges', {
    frostRate: 10,
    objectiveText: 'Seberangi 2 jembatan jurang bersalju sambil menghindari duri & penyihir!',
    introDialogue: [{ speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: 'Jangan lengah di jembatan es ini!' }],
    outroDialogue: [{ speaker: 'Dewi Tara', spriteKey: 'priestess_nusantara', text: 'Di depan terlihat Altar Gelap milik Necromancer yang mengendalikan arwah Spartan...' }],
    walls: [
      { x: 600, y: 60, w: 110, h: 330, kind: 'water' },
      { x: 600, y: 590, w: 110, h: 330, kind: 'water' },
      { x: 1160, y: 60, w: 110, h: 330, kind: 'water' },
      { x: 1160, y: 590, w: 110, h: 330, kind: 'water' },
    ],
    spikeTraps: [{ x: 655, y: 490, periodMs: 1700 }, { x: 1215, y: 490, periodMs: 1700, phaseOffsetMs: 850 }],
    enemies: [
      { id: 'g17_1', enemyId: 'enemy_frost_witch', level: 17, x: 880, y: 420 },
      { id: 'g17_2', enemyId: 'enemy_juggernaut', level: 18, x: 1480, y: 490 },
    ],
  }),

  makeGreeceChapter(18, 'Arc IV — Puncak Alpine Citadel', 'Altar Arwah Spartan', '⚖️ Pilihan Moral', {
    frostRate: 9,
    objectiveText: 'Tentukan nasib Altar Gelap Spartan, lalu kalahkan para Necromancer!',
    introDialogue: [
      {
        speaker: 'Leonidas',
        spriteKey: 'cmd_greece',
        text: 'Altar ini mengikat jiwa prajurit Sparta yang gugur. Hancurkan untuk membebaskan mereka, atau serap energinya untuk kekuatan perang?',
        choices: [
          {
            label: '🛡️ Hancurkan Altar Gelap (Bebaskan Arwah Spartan — Aliansi Penuh)',
            choiceKey: 'greece_ch18',
            choiceValue: 'destroy_altar',
            replyText: 'Leonidas: "Kehormatan di atas segalanya! Arwah Sparta kini beristirahat dengan tenang!"',
            bonusGold: 500,
          },
          {
            label: '🌙 Serap Energi Altar (Jalur Bayangan +1,200 Gold)',
            choiceKey: 'greece_ch18',
            choiceValue: 'absorb_altar',
            replyText: 'Dewi Tara: "Energi gelap mengalir kuat... semoga kita sanggup mengendalikannya."',
            bonusGold: 1200,
          },
        ],
      },
    ],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Tinggal Gerbang Puncak sebelum kita menghadapi Dread Wyvern!' }],
    allies: [{ id: 'ga18', heroId: 'royal_bodyguard_greece', x: 380, y: 660, name: 'Aegis Guard' }],
    enemies: [
      { id: 'g18_1', enemyId: 'enemy_necromancer', level: 18, x: 880, y: 340 },
      { id: 'g18_2', enemyId: 'enemy_necromancer', level: 18, x: 880, y: 640 },
      { id: 'g18_3', enemyId: 'enemy_dark_herald', level: 19, x: 1440, y: 490 },
    ],
  }),

  makeGreeceChapter(19, 'Arc IV — Puncak Alpine Citadel', 'Master Puzzle Gerbang Alpine', '🧠 Ice-Slide + 2-Rune', {
    iceSlippery: true,
    frostRate: 10,
    mapWidth: 2020,
    objectiveText: 'Dorong 2 Barel Es + tekan 2 Saklar Rune sambil bertahan di tengah badai!',
    introDialogue: [{ speaker: 'Artemis Bow', spriteKey: 'archer_greece', text: 'Empat segel es menahan gerbang sarang naga! Pecahkan semuanya!' }],
    outroDialogue: [{ speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Auman naga terdengar... Dread Wyvern turun dari langit!' }],
    walls: [
      { x: 1340, y: 80, w: 80, h: 340, kind: 'stone' },
      { x: 1340, y: 600, w: 80, h: 340, kind: 'stone' },
    ],
    switches: [
      { id: 'g19_b1', x: 780, y: 280, symbol: '◆', color: '#3bb4f2', requiresBarrel: true },
      { id: 'g19_b2', x: 780, y: 740, symbol: '◆', color: '#ffd54f', requiresBarrel: true },
      { id: 'g19_r1', x: 1120, y: 260, symbol: '⚡', color: '#52f294' },
      { id: 'g19_r2', x: 1120, y: 760, symbol: '🔥', color: '#ff6b6b' },
    ],
    barrels: [{ id: 'g19_bar1', x: 480, y: 280 }, { id: 'g19_bar2', x: 480, y: 740 }],
    gates: [{ id: 'g19_g', x: 1340, y: 420, w: 80, h: 180, requiredSwitchIds: ['g19_b1', 'g19_b2', 'g19_r1', 'g19_r2'] }],
    enemies: [
      { id: 'g19_1', enemyId: 'enemy_frost_witch', level: 19, x: 960, y: 490 },
      { id: 'g19_2', enemyId: 'enemy_juggernaut', level: 20, x: 1620, y: 490 },
    ],
  }),

  makeGreeceChapter(20, 'Arc IV — Puncak Alpine Citadel', 'FINAL BOSS: Dread Wyvern Alpine', '👑 Final Boss + Relic', {
    mustDefeatBoss: true,
    frostRate: 10.5,
    objectiveText: 'Hancurkan 3 Totem Badai & tumbangkan Dread Wyvern untuk merebut Perisai Aegis!',
    introDialogue: [
      { speaker: 'Dread Wyvern', spriteKey: 'enemy_wyvern', text: 'ROAAARRR! PUNCAK OLYMPIA ADALAH KUBURAN KALIAN!' },
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'SPARTANS! Hancurkan ketiga Totem Badai dan jatuhkan naga itu dari langit!' },
    ],
    outroDialogue: [
      { speaker: 'Leonidas', spriteKey: 'cmd_greece', text: 'Dread Wyvern tumbang! Badai salju mulai reda — terimalah Perisai Aegis sebagai simbol aliansi Yunani!' },
    ],
    totems: [
      { id: 'gt20_1', x: 1020, y: 190, hp: 1500, label: 'Totem Badai I' },
      { id: 'gt20_2', x: 1420, y: 490, hp: 1500, label: 'Totem Badai II' },
      { id: 'gt20_3', x: 1020, y: 790, hp: 1500, label: 'Totem Badai III' },
    ],
    campfires: [
      { x: 420, y: 490, radius: 150 },
      { x: 1020, y: 490, radius: 150 },
    ],
    enemies: [
      { id: 'g20_1', enemyId: 'enemy_frost_witch', level: 20, x: 960, y: 340 },
      { id: 'g20_2', enemyId: 'sky_raider', level: 20, x: 960, y: 640 },
      { id: 'g20_b', enemyId: 'enemy_wyvern', level: 22, x: 1240, y: 490, isBoss: true, protectedByTotems: true },
    ],
    allies: [{ id: 'ga20', heroId: 'royal_bodyguard_greece', x: 320, y: 620, name: 'Aegis Guard' }],
    rewardGold: 3800,
    rewardGems: 550,
    rewardShards: 110,
    relicReward: 'Perisai Aegis',
  }),
];
