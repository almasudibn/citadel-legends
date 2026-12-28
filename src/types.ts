export type FactionId = 'rome' | 'greece' | 'persia' | 'egypt' | 'nusantara' | 'universal';

export type HeroRole = 'Tank' | 'Warrior' | 'Ranger' | 'Mage' | 'Support' | 'Assassin';

export type Rarity = 'Rare' | 'Epic' | 'Legendary';

export type UltimateEffectType =
  | 'aoe_damage'
  | 'single_burst'
  | 'team_heal'
  | 'team_buff'
  | 'aoe_stun'
  | 'aoe_poison'
  | 'assassin_blink'
  | 'summon_guard';

export interface UltimateDef {
  name: string;
  description: string;
  effect: UltimateEffectType;
  powerMultiplier: number; // Multiplier on ATK (or maxHP for heal)
  vfxKey: string;
  sfxKey: string;
  durationMs?: number; // For buffs/stuns/poison
}

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  faction: FactionId;
  role: HeroRole;
  rarity: Rarity;
  spriteKey: string; // Matches assets/sprites/sheets/<spriteKey>_sheet.png and assets/sprites/<spriteKey>.png
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  atkSpeed: number; // Attacks per second
  range: number; // Pixels: ~75 melee, 240-360 ranged
  moveSpeed: number; // Pixels per second
  critChance: number; // 0..1
  projectileVfx?: string;
  hitVfx: string;
  ultimate: UltimateDef;
}

export interface OwnedHero {
  heroId: string;
  level: number;
  stars: number; // 1..5
  shards: number; // Duplicate shards for star ascension
}

export interface EnemyDef {
  id: string;
  name: string;
  spriteKey: string;
  role: HeroRole;
  isBoss?: boolean;
  scale?: number;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  atkSpeed: number;
  range: number;
  moveSpeed: number;
  projectileVfx?: string;
  hitVfx: string;
  ultimate?: UltimateDef;
}

export interface StageEnemySlot {
  slot: number; // 0,1 = front; 2,3,4 = back
  enemyId: string;
  level: number;
}

export interface StageDef {
  id: number; // 1..15+
  chapter: number;
  stageInChapter: number;
  name: string;
  chapterName: string;
  mapKey: string; // assets/maps/<mapKey>.jpg
  tileKey: 'grass' | 'sand' | 'volcanic' | 'highland' | 'road';
  propKeys: string[];
  citadelKey: string;
  isBossStage?: boolean;
  recommendedPower: number;
  rewardGold: number;
  rewardGems: number;
  rewardShards: number;
  enemies: StageEnemySlot[];
}

export interface SynergyBonus {
  label: string;
  atkPct: number;
  hpPct: number;
  faction?: FactionId;
}

export interface SaveState {
  gold: number;
  gems: number;
  shards: number;
  highestStage: number; // Highest cleared stage (0 = none cleared yet)
  selectedStage: number; // Current stage to play (1..N)
  roster: Record<string, OwnedHero>;
  formation: (string | null)[]; // 5 slots: [0: Front-Top, 1: Front-Bot, 2: Back-Top, 3: Back-Mid, 4: Back-Bot]
  lastAfkClaimAt: number; // Timestamp ms
  autoUltimate: boolean;
  battleSpeed: 1 | 2;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  totalBattlesWon: number;
  raidBestDamage: number;
  selectedRaidBoss: 'enemy_colossus' | 'enemy_wyvern';
  chroniclesCleared: Record<string, number>; // e.g. { nusantara: 3 }
  loreTabletsFound: string[];
  relicsUnlocked: string[];
  equippedArtifacts: string[]; // Up to 3 equipped Artifact IDs
  claimedCodexRegions: string[]; // Regions whose 💎100 milestone was claimed
  moralChoices: Record<string, string>;
}

export interface BattleHeroSnapshot {
  slot: number;
  heroId: string;
  name: string;
  spriteKey: string;
  faction: FactionId;
  role: HeroRole;
  rarity: Rarity;
  hp: number;
  maxHp: number;
  energy: number; // 0..100
  alive: boolean;
  ultimateName: string;
}

export interface BattleResult {
  victory: boolean;
  stageId: number;
  durationSec: number;
  rewardGold: number;
  rewardGems: number;
  rewardShards: number;
  firstClear: boolean;
  isBossRaid?: boolean;
  raidBossName?: string;
  totalRaidDamage?: number;
  raidTier?: string;
  isNewRaidRecord?: boolean;
  damageReport: Array<{
    heroId: string;
    name: string;
    spriteKey: string;
    damageDealt: number;
    healingDone: number;
    alive: boolean;
  }>;
}
