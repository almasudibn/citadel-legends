import type { FactionId } from '../types';

export interface ArtifactDef {
  id: string;
  region: FactionId;
  regionLabel: string;
  name: string;
  spriteKey: string;
  atkBonusPct: number;
  hpBonusPct: number;
  unlockHint: string;
  unlockChapter: number; // Automatically unlocked when region's cleared chapter >= unlockChapter
}

export const ARTIFACT_DEFS: ArtifactDef[] = [
  // Nusantara
  { id: 'art_nus_1', region: 'nusantara', regionLabel: 'Wilwatikta Archipelago', name: 'Keris Pusaka', spriteKey: 'cmd_nusantara', atkBonusPct: 6, hpBonusPct: 4, unlockHint: 'Clear Nusantara Ch.1', unlockChapter: 1 },
  { id: 'art_nus_2', region: 'nusantara', regionLabel: 'Wilwatikta Archipelago', name: 'Tirta Amerta Vial', spriteKey: 'priestess_nusantara', atkBonusPct: 5, hpBonusPct: 10, unlockHint: 'Clear Nusantara Ch.5', unlockChapter: 5 },
  { id: 'art_nus_3', region: 'nusantara', regionLabel: 'Wilwatikta Archipelago', name: 'Keris Pembelah Akar', spriteKey: 'wonder_nusantara', atkBonusPct: 12, hpBonusPct: 12, unlockHint: 'Clear Nusantara Ch.20', unlockChapter: 20 },

  // Greece
  { id: 'art_grk_1', region: 'greece', regionLabel: 'Olympia Frost Peaks', name: 'Spartan Spearhead', spriteKey: 'hoplite_greece', atkBonusPct: 7, hpBonusPct: 5, unlockHint: 'Clear Greece Ch.1', unlockChapter: 1 },
  { id: 'art_grk_2', region: 'greece', regionLabel: 'Olympia Frost Peaks', name: 'Frostfire Bow', spriteKey: 'archer_greece', atkBonusPct: 10, hpBonusPct: 6, unlockHint: 'Clear Greece Ch.5', unlockChapter: 5 },
  { id: 'art_grk_3', region: 'greece', regionLabel: 'Olympia Frost Peaks', name: 'Perisai Aegis', spriteKey: 'wonder_greece', atkBonusPct: 10, hpBonusPct: 16, unlockHint: 'Clear Greece Ch.20', unlockChapter: 20 },

  // Persia
  { id: 'art_per_1', region: 'persia', regionLabel: 'Persepolis Dunes', name: 'Shadow Dagger', spriteKey: 'assassin_persia', atkBonusPct: 9, hpBonusPct: 4, unlockHint: 'Clear Persia Ch.1', unlockChapter: 1 },
  { id: 'art_per_2', region: 'persia', regionLabel: 'Persepolis Dunes', name: 'Desert Lance Crest', spriteKey: 'cavalry_persia', atkBonusPct: 11, hpBonusPct: 8, unlockHint: 'Clear Persia Ch.5', unlockChapter: 5 },
  { id: 'art_per_3', region: 'persia', regionLabel: 'Persepolis Dunes', name: 'Lentera Persepolis', spriteKey: 'wonder_persia', atkBonusPct: 15, hpBonusPct: 10, unlockHint: 'Clear Persia Ch.20', unlockChapter: 20 },

  // Egypt
  { id: 'art_egy_1', region: 'egypt', regionLabel: 'Sunlit Nile Tombs', name: 'Ankh of Isis', spriteKey: 'priestess_egypt', atkBonusPct: 6, hpBonusPct: 9, unlockHint: 'Clear Egypt Ch.1', unlockChapter: 1 },
  { id: 'art_egy_2', region: 'egypt', regionLabel: 'Sunlit Nile Tombs', name: 'Wings of Horus', spriteKey: 'sky_guardian_egypt', atkBonusPct: 12, hpBonusPct: 7, unlockHint: 'Clear Egypt Ch.5', unlockChapter: 5 },
  { id: 'art_egy_3', region: 'egypt', regionLabel: 'Sunlit Nile Tombs', name: 'Tongkat Surya Ra', spriteKey: 'wonder_egypt', atkBonusPct: 16, hpBonusPct: 12, unlockHint: 'Clear Egypt Ch.20', unlockChapter: 20 },

  // Rome
  { id: 'art_rom_1', region: 'rome', regionLabel: 'Imperial Steel Gate', name: 'Gladius Signet', spriteKey: 'hoplite_rome', atkBonusPct: 8, hpBonusPct: 8, unlockHint: 'Clear Rome Ch.1', unlockChapter: 1 },
  { id: 'art_rom_2', region: 'rome', regionLabel: 'Imperial Steel Gate', name: 'Onager Blueprint', spriteKey: 'mobile_catapult_rome', atkBonusPct: 13, hpBonusPct: 7, unlockHint: 'Clear Rome Ch.5', unlockChapter: 5 },
  { id: 'art_rom_3', region: 'rome', regionLabel: 'Imperial Steel Gate', name: 'Panji Elang Aquila', spriteKey: 'wonder_rome', atkBonusPct: 16, hpBonusPct: 16, unlockHint: 'Clear Rome Ch.20', unlockChapter: 20 },

  // Act VI
  { id: 'art_fin_1', region: 'universal', regionLabel: 'Obsidian Rift', name: 'Shard of the Rift', spriteKey: 'storm_mage', atkBonusPct: 12, hpBonusPct: 10, unlockHint: 'Clear Act VI Ch.1', unlockChapter: 1 },
  { id: 'art_fin_2', region: 'universal', regionLabel: 'Obsidian Rift', name: 'Herald Grimoire', spriteKey: 'sorceress', atkBonusPct: 15, hpBonusPct: 12, unlockHint: 'Clear Act VI Ch.5', unlockChapter: 5 },
  { id: 'art_fin_3', region: 'universal', regionLabel: 'Obsidian Rift', name: 'Mahkota Surya', spriteKey: 'relic_chest', atkBonusPct: 22, hpBonusPct: 22, unlockHint: 'Clear Act VI Ch.10', unlockChapter: 10 },
];

export const ARTIFACT_MAP: Record<string, ArtifactDef> = Object.fromEntries(
  ARTIFACT_DEFS.map((a) => [a.id, a])
);
