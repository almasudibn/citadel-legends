import type { FactionId } from '../../types';

export interface DialogueChoice {
  label: string;
  choiceKey: string;
  choiceValue: string;
  replyText: string;
  bonusGold?: number;
}

export interface DialogueLine {
  speaker: string;
  spriteKey: string;
  text: string;
  choices?: DialogueChoice[];
}

export interface ChronicleWall {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'forest' | 'stone' | 'water' | 'barricade' | 'illusion';
  destructible?: boolean;
}

export interface ChronicleCampfire {
  x: number;
  y: number;
  radius: number;
}

export interface ChronicleWatchtower {
  id: string;
  x: number;
  y: number;
  hp: number;
  visionRange: number;
  sweepSpeed: number; // rad/s
  startAngle?: number;
}

export interface ChronicleSpawner {
  id: string;
  x: number;
  y: number;
  hp: number;
  enemyId: string;
  level: number;
  intervalMs: number;
}

export interface ChronicleSunPillar {
  x: number;
  y: number;
  radius: number;
}

export interface ChronicleTablet {
  id: string;
  x: number;
  y: number;
  title: string;
  text: string;
}

export interface ChronicleSwitch {
  id: string;
  x: number;
  y: number;
  symbol: string;
  color: string;
  requiresBarrel?: boolean;
}

export interface ChronicleBarrel {
  id: string;
  x: number;
  y: number;
}

export interface ChronicleGate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  requiredSwitchIds: string[];
  sequenceOrder?: string[]; // If set, switches must be pressed in this exact ID order!
}

export interface ChronicleChest {
  id: string;
  x: number;
  y: number;
  gold: number;
  gems: number;
  isTrap?: boolean;
  label?: string;
}

export interface ChronicleTrap {
  x: number;
  y: number;
  periodMs: number;
  phaseOffsetMs?: number;
}

export interface ChroniclePoisonZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ChronicleTotem {
  id: string;
  x: number;
  y: number;
  hp: number;
  label: string;
}

export interface ChronicleEnemySpawn {
  id: string;
  enemyId: string;
  level: number;
  x: number;
  y: number;
  isBoss?: boolean;
  protectedByTotems?: boolean;
}

export interface ChronicleAllySpawn {
  id: string;
  heroId: string;
  x: number;
  y: number;
  name: string;
}

export interface ChronicleChapterDef {
  id: string; // e.g. 'nusantara_1'
  faction: FactionId;
  chapterNum: number; // 1..20
  subArc: string;
  title: string;
  puzzleTag: string;
  mapWidth: number;
  mapHeight: number;
  tileKey: 'grass' | 'sand' | 'highland' | 'road' | 'volcanic';
  playerStart: { x: number; y: number };
  goalPoint: { x: number; y: number; label: string };
  mustDefeatBoss?: boolean;
  fogRadius?: number; // If set, applies jungle fog of war around player!
  frostRate?: number; // Greece: Frost % gained per second outside campfires
  iceSlippery?: boolean; // Greece: Barrels slide farther on ice
  sandstormPushX?: number; // Persia: Sandstorm wind push px/s
  campfires?: ChronicleCampfire[];
  watchtowers?: ChronicleWatchtower[];
  curseDrainPct?: number; // Egypt: % MaxHP drained every 1.2s outside Sun Pillars
  sunPillars?: ChronicleSunPillar[];
  spawners?: ChronicleSpawner[]; // Egypt: Undead tombstone spawners
  artilleryIntervalMs?: number; // Rome: Incoming telegraph artillery strike interval
  objectiveText: string;
  introDialogue: DialogueLine[];
  outroDialogue: DialogueLine[];
  walls: ChronicleWall[];
  tablets: ChronicleTablet[];
  switches: ChronicleSwitch[];
  barrels: ChronicleBarrel[];
  gates: ChronicleGate[];
  chests: ChronicleChest[];
  spikeTraps: ChronicleTrap[];
  poisonZones: ChroniclePoisonZone[];
  totems: ChronicleTotem[];
  enemies: ChronicleEnemySpawn[];
  allies: ChronicleAllySpawn[];
  rewardGold: number;
  rewardGems: number;
  rewardShards: number;
  relicReward?: string;
}

export interface ChronicleRunResult {
  victory: boolean;
  chapterId: string;
  faction: FactionId;
  chapterNum: number;
  title: string;
  rewardGold: number;
  rewardGems: number;
  rewardShards: number;
  chestsLooted: number;
  tabletsRead: number;
  relicUnlocked?: string;
  outroDialogue: DialogueLine[];
}
