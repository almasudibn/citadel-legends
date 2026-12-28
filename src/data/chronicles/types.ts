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
  kind: 'forest' | 'stone' | 'water' | 'barricade';
  destructible?: boolean;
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
