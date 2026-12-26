import Phaser from 'phaser';
import { soundEngine, type SfxName } from '../audio';
import {
  FACTION_INFO,
  HERO_MAP,
  computeFactionSynergy,
  getFactionAdvantage,
  getHeroStats,
} from '../data/heroes';
import { ENEMY_MAP, getStageDef } from '../data/stages';
import { haptics } from '../haptics';
import { persistSave } from '../state';
import type {
  BattleHeroSnapshot,
  BattleResult,
  FactionId,
  SaveState,
  StageDef,
  UltimateDef,
} from '../types';

// 2 Frontline + 3 Backline diamond formation coordinates (1280x720 landscape)
const PLAYER_SLOTS: Array<{ x: number; y: number }> = [
  { x: 420, y: 278 }, // 0: Front-Top
  { x: 420, y: 428 }, // 1: Front-Bot
  { x: 248, y: 218 }, // 2: Back-Top
  { x: 214, y: 354 }, // 3: Back-Mid
  { x: 248, y: 486 }, // 4: Back-Bot
];

const ENEMY_SLOTS: Array<{ x: number; y: number }> = [
  { x: 860, y: 278 }, // 0: Front-Top
  { x: 860, y: 428 }, // 1: Front-Bot
  { x: 1032, y: 218 }, // 2: Back-Top
  { x: 1066, y: 354 }, // 3: Back-Mid
  { x: 1032, y: 486 }, // 4: Back-Bot
];

interface CombatUnit {
  uid: string;
  team: 'player' | 'enemy';
  slot: number;
  defId: string;
  name: string;
  spriteKey: string;
  faction: FactionId;
  role: string;
  isBoss: boolean;
  scale: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  atk: number;
  defense: number;
  atkSpeed: number;
  range: number;
  moveSpeed: number;
  critChance: number;
  energy: number;
  attackCooldownMs: number;
  attackCount: number;
  stunMs: number;
  atkBuffMs: number;
  poisonMs: number;
  poisonTickMs: number;
  poisonDmg: number;
  alive: boolean;
  projectileVfx?: string;
  hitVfx: string;
  ultimate?: UltimateDef;
  damageDealt: number;
  healingDone: number;
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Ellipse;
  sprite: Phaser.GameObjects.Sprite;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
  shieldBarFill: Phaser.GameObjects.Rectangle;
  enBarFill: Phaser.GameObjects.Rectangle;
  statusText: Phaser.GameObjects.Text;
}

export class BattleScene extends Phaser.Scene {
  public mode: 'preview' | 'fighting' | 'ended' = 'preview';
  private saveRef: SaveState | null = null;
  private currentStage: StageDef = getStageDef(1);
  private units: CombatUnit[] = [];
  private envGroup!: Phaser.GameObjects.Group;
  private previewGroup!: Phaser.GameObjects.Group;
  private fxGroup!: Phaser.GameObjects.Group;
  private activeBanner: Phaser.GameObjects.Text | null = null;
  private battleElapsedMs = 0;
  private maxBattleTimeMs = 90000;
  private lastHudEmit = 0;
  private selectedSwapSlot: number | null = null;
  private swapHighlightRing: Phaser.GameObjects.Ellipse | null = null;
  private isBossRaid = false;
  private raidBossId: 'enemy_colossus' | 'enemy_wyvern' = 'enemy_colossus';
  private raidTotalDamage = 0;
  private raidEnraged = false;
  private ambientMotes: Array<{
    obj: Phaser.GameObjects.Arc;
    vx: number;
    vy: number;
  }> = [];

  constructor() {
    super({ key: 'BattleScene' });
  }

  public create(): void {
    this.envGroup = this.add.group();
    this.previewGroup = this.add.group();
    this.fxGroup = this.add.group();
    this.cameras.main.setBackgroundColor('#14100d');

    // Expose scene hook for UI layer
    (window as unknown as { __battleScene?: BattleScene }).__battleScene = this;
    window.dispatchEvent(new CustomEvent('citadel:scene-ready'));
  }

  public loadPreview(save: SaveState): void {
    this.saveRef = save;
    this.currentStage = getStageDef(save.selectedStage);
    this.mode = 'preview';
    this.isBossRaid = false;
    this.maxBattleTimeMs = 90000;
    this.raidTotalDamage = 0;
    this.raidEnraged = false;
    this.selectedSwapSlot = null;
    this.battleElapsedMs = 0;
    this.clearArena();
    this.buildEnvironment(this.currentStage, save);
    this.spawnAllUnits(save, this.currentStage);
    this.setupPreBattleSwapZones();
    this.emitHudSnapshot(true);
  }

  public startBattle(save: SaveState): void {
    this.saveRef = save;
    this.currentStage = getStageDef(save.selectedStage);
    this.isBossRaid = false;
    this.maxBattleTimeMs = 90000;
    this.raidTotalDamage = 0;
    this.raidEnraged = false;
    this.selectedSwapSlot = null;
    if (this.mode !== 'preview' || this.units.length === 0) {
      this.clearArena();
      this.buildEnvironment(this.currentStage, save);
      this.spawnAllUnits(save, this.currentStage);
    }
    if (this.swapHighlightRing) {
      this.swapHighlightRing.destroy();
      this.swapHighlightRing = null;
    }
    if (this.previewGroup) {
      this.previewGroup.clear(true, true);
    }
    this.mode = 'fighting';
    this.battleElapsedMs = 0;
    soundEngine.play(this.currentStage.isBossStage ? 'boss_horn' : 'rally_cry');
    this.showBanner(
      this.currentStage.isBossStage ? `BOSS BATTLE: ${this.currentStage.name.toUpperCase()}` : 'BATTLE START!',
      this.currentStage.isBossStage ? '#ff6454' : '#f5d27a'
    );
    this.emitHudSnapshot(true);
  }

  public startBossRaid(save: SaveState, bossId: 'enemy_colossus' | 'enemy_wyvern'): void {
    this.saveRef = save;
    this.isBossRaid = true;
    this.raidBossId = bossId;
    this.maxBattleTimeMs = 60000;
    this.raidTotalDamage = 0;
    this.raidEnraged = false;
    this.selectedSwapSlot = null;
    this.mode = 'fighting';
    this.battleElapsedMs = 0;

    const raidStage: StageDef = {
      id: 999,
      chapter: 99,
      stageInChapter: 1,
      name: bossId === 'enemy_wyvern' ? 'Dread Wyvern Raid' : 'Siege Colossus Raid',
      chapterName: '60s Boss Raid',
      mapKey: 'grand_empire',
      tileKey: bossId === 'enemy_wyvern' ? 'highland' : 'volcanic',
      propKeys: ['tombstone', 'spike_trap'],
      citadelKey: 'enemy_fortress',
      isBossStage: true,
      recommendedPower: 0,
      rewardGold: 0,
      rewardGems: 0,
      rewardShards: 0,
      enemies: [],
    };
    this.currentStage = raidStage;

    this.clearArena();
    this.buildEnvironment(raidStage, save);
    this.spawnPlayerSquadOnly(save);
    this.spawnRaidBoss(save, bossId);

    soundEngine.play('boss_horn');
    this.showBanner(
      `60s BOSS RAID: ${bossId === 'enemy_wyvern' ? 'DREAD WYVERN' : 'SIEGE COLOSSUS'}!`,
      '#ff6454'
    );
    this.emitHudSnapshot(true);
  }

  private setupPreBattleSwapZones(): void {
    if (this.mode !== 'preview' || !this.saveRef) return;
    const hint = this.add
      .text(this.scale.width / 2, 128, '💡 Tap 2 heroes to swap positions • Tap any enemy to inspect', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f5d27a',
        backgroundColor: '#14100ddd',
        padding: { x: 12, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(50);
    this.previewGroup.add(hint);

    PLAYER_SLOTS.forEach((pos, slotIdx) => {
      const zone = this.add
        .zone(pos.x, pos.y, 112, 112)
        .setInteractive({ useHandCursor: true })
        .setDepth(400);
      this.previewGroup.add(zone);

      zone.on('pointerdown', () => {
        if (this.mode !== 'preview' || !this.saveRef) return;
        this.handleArenaSlotTap(slotIdx);
      });
    });

    // Enemy inspect zones in preview mode
    this.units
      .filter((u) => u.team === 'enemy')
      .forEach((enemy) => {
        const ez = this.add
          .zone(enemy.x, enemy.y, enemy.isBoss ? 132 : 104, enemy.isBoss ? 132 : 104)
          .setInteractive({ useHandCursor: true })
          .setDepth(400);
        this.previewGroup.add(ez);
        ez.on('pointerdown', () => {
          if (this.mode !== 'preview') return;
          soundEngine.play('select');
          haptics.light();
          const facName = FACTION_INFO[enemy.faction]?.name || 'Neutral';
          const ultStr = enemy.ultimate ? ` • Ult: ${enemy.ultimate.name}` : '';
          window.dispatchEvent(
            new CustomEvent('citadel:enemy-inspect', {
              detail: `${enemy.isBoss ? '👑 ' : ''}${enemy.name} (${facName} ${enemy.role}) — ❤️${enemy.maxHp.toLocaleString()} ⚔️${enemy.atk} 🛡️${enemy.defense}${ultStr}`,
            })
          );
        });
      });
  }

  private handleArenaSlotTap(slotIdx: number): void {
    if (!this.saveRef) return;
    if (this.selectedSwapSlot === null) {
      this.selectedSwapSlot = slotIdx;
      soundEngine.play('select');
      const pos = PLAYER_SLOTS[slotIdx];
      if (this.swapHighlightRing) this.swapHighlightRing.destroy();
      this.swapHighlightRing = this.add
        .ellipse(pos.x, pos.y + 42, 86, 30, 0xffd54f, 0.25)
        .setStrokeStyle(3, 0xffd54f, 0.95)
        .setDepth(15);
      this.envGroup.add(this.swapHighlightRing);
      this.tweens.add({
        targets: this.swapHighlightRing,
        scaleX: 1.12,
        scaleY: 1.12,
        duration: 420,
        yoyo: true,
        repeat: -1,
      });
      return;
    }

    if (this.selectedSwapSlot === slotIdx) {
      this.selectedSwapSlot = null;
      if (this.swapHighlightRing) {
        this.swapHighlightRing.destroy();
        this.swapHighlightRing = null;
      }
      soundEngine.play('select');
      return;
    }

    // Swap the two slots!
    const a = this.selectedSwapSlot;
    const b = slotIdx;
    const tmp = this.saveRef.formation[a];
    this.saveRef.formation[a] = this.saveRef.formation[b];
    this.saveRef.formation[b] = tmp;
    persistSave(this.saveRef);
    soundEngine.play('buff');
    haptics.light();

    this.selectedSwapSlot = null;
    this.loadPreview(this.saveRef);
    this.spawnVfx(PLAYER_SLOTS[a].x, PLAYER_SLOTS[a].y, 'fx_dust_step', 0.75);
    this.spawnVfx(PLAYER_SLOTS[b].x, PLAYER_SLOTS[b].y, 'fx_dust_step', 0.75);
    window.dispatchEvent(new CustomEvent('citadel:formation-swapped'));
  }

  private spawnPlayerSquadOnly(save: SaveState): void {
    const syn = computeFactionSynergy(save.formation);
    const hpSynMult = 1 + syn.hpPct / 100;
    const atkSynMult = 1 + syn.atkPct / 100;

    save.formation.forEach((heroId, slot) => {
      if (!heroId) return;
      const def = HERO_MAP[heroId];
      const owned = save.roster[heroId];
      if (!def || !owned) return;

      const stats = getHeroStats(def, owned);
      const maxHp = Math.round(stats.maxHp * hpSynMult);
      const atk = Math.round(stats.atk * atkSynMult);
      const pos = PLAYER_SLOTS[slot];

      const unit = this.createCombatUnit({
        uid: `p_${slot}_${heroId}`,
        team: 'player',
        slot,
        defId: def.id,
        name: def.name,
        spriteKey: def.spriteKey,
        faction: def.faction,
        role: def.role,
        isBoss: false,
        scale: def.rarity === 'Legendary' ? 0.9 : 0.82,
        x: pos.x,
        y: pos.y,
        maxHp,
        atk,
        defense: stats.defense,
        atkSpeed: def.atkSpeed,
        range: def.range,
        moveSpeed: def.moveSpeed,
        critChance: def.critChance,
        projectileVfx: def.projectileVfx,
        hitVfx: def.hitVfx,
        ultimate: def.ultimate,
      });
      this.units.push(unit);
    });
  }

  private spawnRaidBoss(save: SaveState, bossId: 'enemy_colossus' | 'enemy_wyvern'): void {
    const def = ENEMY_MAP[bossId];
    if (!def) return;
    // Scale Boss ATK moderately to player's progression so 60s raid is thrilling
    const avgLvl = Math.max(
      1,
      Math.round(
        save.formation
          .filter(Boolean)
          .reduce((acc, id) => acc + (save.roster[id!]?.level || 1), 0) /
          Math.max(1, save.formation.filter(Boolean).length)
      )
    );
    const atkScale = 0.72 + avgLvl * 0.085;
    const unit = this.createCombatUnit({
      uid: `raid_boss_${bossId}`,
      team: 'enemy',
      slot: 0,
      defId: def.id,
      name: def.name,
      spriteKey: def.spriteKey,
      faction: 'universal',
      role: def.role,
      isBoss: true,
      scale: (def.scale || 1.35) * 0.98,
      x: 880,
      y: 354,
      maxHp: 999999999,
      atk: Math.round(def.baseAtk * atkScale),
      defense: Math.round(def.baseDef * 0.55),
      atkSpeed: def.atkSpeed,
      range: def.range,
      moveSpeed: def.moveSpeed * 0.85,
      critChance: 0.16,
      projectileVfx: def.projectileVfx,
      hitVfx: def.hitVfx,
      ultimate: def.ultimate,
    });
    this.units.push(unit);
  }

  public triggerHeroUltimate(slot: number): boolean {
    if (this.mode !== 'fighting') return false;
    const unit = this.units.find((u) => u.team === 'player' && u.slot === slot && u.alive);
    if (!unit || unit.energy < 100 || unit.stunMs > 0 || !unit.ultimate) return false;
    this.castUltimate(unit);
    return true;
  }

  private clearArena(): void {
    this.tweens.killAll();
    if (this.envGroup) this.envGroup.clear(true, true);
    if (this.previewGroup) this.previewGroup.clear(true, true);
    if (this.fxGroup) this.fxGroup.clear(true, true);
    if (this.activeBanner) {
      this.activeBanner.destroy();
      this.activeBanner = null;
    }
    if (this.swapHighlightRing) {
      this.swapHighlightRing.destroy();
      this.swapHighlightRing = null;
    }
    this.ambientMotes = [];
    for (const u of this.units) {
      u.container.destroy();
    }
    this.units = [];
  }

  private buildEnvironment(stage: StageDef, save: SaveState): void {
    const { width, height } = this.scale;
    const tileTex = `tile_${stage.tileKey}`;

    // Tiled ground across full arena
    if (this.textures.exists(tileTex)) {
      const tileSprite = this.add.tileSprite(width / 2, height / 2, width, height, tileTex);
      tileSprite.setDepth(0);
      tileSprite.setAlpha(0.92);
      this.envGroup.add(tileSprite);
    }

    // Subtle map horizon illustration blended across the upper arena edge
    const mapTex = `map_${stage.mapKey}`;
    if (this.textures.exists(mapTex)) {
      const horizon = this.add.image(width / 2, 92, mapTex).setDisplaySize(width, 190).setDepth(1).setAlpha(0.24);
      this.envGroup.add(horizon);
    }

    // Atmospheric top & bottom cinematic vignette bars
    const topGrad = this.add.rectangle(width / 2, 54, width, 114, 0x0d0a08, 0.74).setDepth(2);
    const botGrad = this.add.rectangle(width / 2, height - 72, width, 146, 0x0d0a08, 0.78).setDepth(2);
    this.envGroup.add(topGrad);
    this.envGroup.add(botGrad);

    // Subtle battlefield center line & formation circles
    const centerLine = this.add.rectangle(width / 2, 355, 3, 330, 0xf5d27a, 0.14).setDepth(3);
    this.envGroup.add(centerLine);

    if (this.mode === 'preview') {
      for (const pos of PLAYER_SLOTS) {
        const ring = this.add.ellipse(pos.x, pos.y + 42, 74, 24, 0x38c775, 0.16).setStrokeStyle(2, 0x62e897, 0.45).setDepth(4);
        this.previewGroup.add(ring);
      }
      for (const pos of ENEMY_SLOTS) {
        const ring = this.add.ellipse(pos.x, pos.y + 42, 74, 24, 0xe05347, 0.14).setStrokeStyle(2, 0xf07167, 0.35).setDepth(4);
        this.previewGroup.add(ring);
      }
    }

    // Player Citadel + defensive watchtower on far left
    const syn = computeFactionSynergy(save.formation);
    const playerCitadelKey = syn.faction ? FACTION_INFO[syn.faction].citadel : 'citadel_nusantara';
    if (this.textures.exists(playerCitadelKey)) {
      const leftCit = this.add.image(82, 344, playerCitadelKey).setScale(1.15).setDepth(8).setAlpha(0.94);
      this.envGroup.add(leftCit);
    }
    if (this.textures.exists('watchtower_lv3')) {
      const lt = this.add.image(118, 224, 'watchtower_lv3').setScale(0.42).setDepth(7).setAlpha(0.85);
      this.envGroup.add(lt);
    }

    // Enemy Citadel + gate on far right
    if (this.textures.exists(stage.citadelKey)) {
      const rightCit = this.add.image(width - 82, 344, stage.citadelKey).setScale(1.15).setFlipX(true).setDepth(8).setAlpha(0.94);
      this.envGroup.add(rightCit);
    }
    if (this.textures.exists('stone_gate')) {
      const rg = this.add.image(width - 118, 224, 'stone_gate').setScale(0.42).setFlipX(true).setDepth(7).setAlpha(0.85);
      this.envGroup.add(rg);
    }

    // Biome-specific backdrop props along top & bottom edges
    const biomePropMap: Record<string, string[]> = {
      grass: ['forest_tile', 'wooden_barricade', 'barrel'],
      sand: ['palm_oasis', 'ancient_ruins', 'barrel'],
      highland: ['hills_tile', 'ancient_ruins', 'tombstone'],
      road: ['stone_gate', 'wooden_barricade', 'watchtower_lv3'],
      volcanic: ['ancient_ruins', 'tombstone', 'spike_trap'],
    };
    const biomeProps = biomePropMap[stage.tileKey] || stage.propKeys;

    const propCoords = [
      { x: 300, y: 174, s: 0.46 },
      { x: 640, y: 172, s: 0.44 },
      { x: 980, y: 174, s: 0.46 },
      { x: 500, y: 526, s: 0.42 },
      { x: 780, y: 526, s: 0.42 },
    ];
    propCoords.forEach((pt, idx) => {
      const pk = biomeProps[idx % biomeProps.length];
      if (pk && this.textures.exists(pk)) {
        const img = this.add.image(pt.x, pt.y, pk).setScale(pt.s).setDepth(6).setAlpha(0.82);
        this.envGroup.add(img);
      }
    });

    // Lightweight ambient biome particles (14 motes, 60 FPS safe)
    const moteConfig: Record<string, { color: number; vx: number; vy: number; r: number }> = {
      volcanic: { color: 0xff7b29, vx: 12, vy: -28, r: 2.6 },
      sand: { color: 0xf5d27a, vx: -36, vy: 6, r: 2.2 },
      highland: { color: 0xd9f2ff, vx: -14, vy: 18, r: 2.3 },
      grass: { color: 0xb6f598, vx: 14, vy: 10, r: 2.2 },
      road: { color: 0xe6d5b8, vx: 10, vy: 6, r: 2.0 },
    };
    const mc = moteConfig[stage.tileKey] || moteConfig.grass;
    for (let i = 0; i < 14; i++) {
      const m = this.add
        .circle(
          120 + Math.random() * (width - 240),
          130 + Math.random() * 430,
          mc.r + Math.random() * 1.4,
          mc.color,
          0.35 + Math.random() * 0.35
        )
        .setDepth(550);
      this.envGroup.add(m);
      this.ambientMotes.push({
        obj: m,
        vx: mc.vx * (0.7 + Math.random() * 0.6),
        vy: mc.vy * (0.7 + Math.random() * 0.6),
      });
    }
  }

  private spawnAllUnits(save: SaveState, stage: StageDef): void {
    const syn = computeFactionSynergy(save.formation);
    const hpSynMult = 1 + syn.hpPct / 100;
    const atkSynMult = 1 + syn.atkPct / 100;

    // Spawn player heroes
    save.formation.forEach((heroId, slot) => {
      if (!heroId) return;
      const def = HERO_MAP[heroId];
      const owned = save.roster[heroId];
      if (!def || !owned) return;

      const stats = getHeroStats(def, owned);
      const maxHp = Math.round(stats.maxHp * hpSynMult);
      const atk = Math.round(stats.atk * atkSynMult);
      const pos = PLAYER_SLOTS[slot];

      const unit = this.createCombatUnit({
        uid: `p_${slot}_${heroId}`,
        team: 'player',
        slot,
        defId: def.id,
        name: def.name,
        spriteKey: def.spriteKey,
        faction: def.faction,
        role: def.role,
        isBoss: false,
        scale: def.rarity === 'Legendary' ? 0.9 : 0.82,
        x: pos.x,
        y: pos.y,
        maxHp,
        atk,
        defense: stats.defense,
        atkSpeed: def.atkSpeed,
        range: def.range,
        moveSpeed: def.moveSpeed,
        critChance: def.critChance,
        projectileVfx: def.projectileVfx,
        hitVfx: def.hitVfx,
        ultimate: def.ultimate,
      });
      this.units.push(unit);
    });

    // Spawn stage enemies (assign chapter faction for 5-faction counter play)
    const chapterFactions: FactionId[] = ['rome', 'persia', 'greece', 'rome', 'egypt', 'nusantara'];
    const stageEnemyFaction = chapterFactions[(stage.chapter - 1) % chapterFactions.length] || 'universal';

    stage.enemies.forEach((es, idx) => {
      const def = ENEMY_MAP[es.enemyId];
      if (!def) return;
      const lvlMult = 1 + (es.level - 1) * 0.14;
      const maxHp = Math.round(def.baseHp * lvlMult);
      const atk = Math.round(def.baseAtk * lvlMult);
      const defense = Math.round(def.baseDef * lvlMult);
      const pos = ENEMY_SLOTS[es.slot] || ENEMY_SLOTS[idx % 5];

      const unit = this.createCombatUnit({
        uid: `e_${es.slot}_${es.enemyId}_${idx}`,
        team: 'enemy',
        slot: es.slot,
        defId: def.id,
        name: def.name,
        spriteKey: def.spriteKey,
        faction: stageEnemyFaction,
        role: def.role,
        isBoss: Boolean(def.isBoss),
        scale: (def.scale || 1.0) * 0.82,
        x: pos.x,
        y: pos.y,
        maxHp,
        atk,
        defense,
        atkSpeed: def.atkSpeed,
        range: def.range,
        moveSpeed: def.moveSpeed,
        critChance: def.isBoss ? 0.2 : 0.1,
        projectileVfx: def.projectileVfx,
        hitVfx: def.hitVfx,
        ultimate: def.ultimate,
      });
      this.units.push(unit);
    });
  }

  private createCombatUnit(cfg: {
    uid: string;
    team: 'player' | 'enemy';
    slot: number;
    defId: string;
    name: string;
    spriteKey: string;
    faction: FactionId;
    role: string;
    isBoss: boolean;
    scale: number;
    x: number;
    y: number;
    maxHp: number;
    atk: number;
    defense: number;
    atkSpeed: number;
    range: number;
    moveSpeed: number;
    critChance: number;
    projectileVfx?: string;
    hitVfx: string;
    ultimate?: UltimateDef;
  }): CombatUnit {
    const container = this.add.container(cfg.x, cfg.y);
    container.setDepth(20 + Math.round(cfg.y));

    const shadow = this.add.ellipse(0, 42, cfg.isBoss ? 76 : 54, cfg.isBoss ? 22 : 16, 0x000000, 0.44);
    const sprite = this.add.sprite(0, 0, `${cfg.spriteKey}_sheet`, 0);
    sprite.setScale(cfg.scale);
    // Player sheets are drawn facing right; enemy sheets are drawn facing left.
    // So both start unflipped to face each other cleanly!
    sprite.setFlipX(false);
    if (this.anims.exists(`${cfg.spriteKey}_idle`)) {
      sprite.play(`${cfg.spriteKey}_idle`);
    }

    const barWidth = cfg.isBoss ? 78 : 56;
    const barY = cfg.isBoss ? -64 : -54;
    const hpBarBg = this.add.rectangle(0, barY, barWidth + 2, 11, 0x100d0a, 0.9);
    const hpColor = cfg.team === 'player' ? 0x38c775 : cfg.isBoss ? 0xff4757 : 0xe05347;
    const hpBarFill = this.add.rectangle(-barWidth / 2, barY - 1.5, barWidth, 5, hpColor).setOrigin(0, 0.5);
    const startShield = cfg.role === 'Tank' ? Math.round(cfg.maxHp * 0.22) : 0;
    const shieldBarFill = this.add
      .rectangle(-barWidth / 2, barY - 4, startShield > 0 ? barWidth : 0, 2.5, 0xd8f3ff)
      .setOrigin(0, 0.5);
    const enBarFill = this.add.rectangle(-barWidth / 2, barY + 3.2, 0, 3, 0x3bb4f2).setOrigin(0, 0.5);

    const statusText = this.add
      .text(0, barY - 15, cfg.isBoss ? '👑 BOSS' : startShield > 0 ? '🛡️' : '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f5d27a',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    container.add([shadow, sprite, hpBarBg, hpBarFill, shieldBarFill, enBarFill, statusText]);

    return {
      ...cfg,
      hp: cfg.maxHp,
      shield: startShield,
      maxShield: startShield,
      energy: cfg.team === 'player' ? 20 : 0,
      attackCooldownMs: 350 + Math.random() * 250,
      attackCount: 0,
      stunMs: 0,
      atkBuffMs: 0,
      poisonMs: 0,
      poisonTickMs: 0,
      poisonDmg: 0,
      alive: true,
      damageDealt: 0,
      healingDone: 0,
      container,
      shadow,
      sprite,
      hpBarBg,
      hpBarFill,
      shieldBarFill,
      enBarFill,
      statusText,
    };
  }

  public update(_time: number, rawDelta: number): void {
    // Drift ambient biome motes even in preview mode
    const moteDt = Math.min(rawDelta, 50) / 1000;
    for (const m of this.ambientMotes) {
      m.obj.x += m.vx * moteDt;
      m.obj.y += m.vy * moteDt;
      if (m.obj.x < 100) m.obj.x = 1180;
      if (m.obj.x > 1180) m.obj.x = 100;
      if (m.obj.y < 120) m.obj.y = 560;
      if (m.obj.y > 560) m.obj.y = 120;
    }

    if (this.mode !== 'fighting' || !this.saveRef) return;

    const speedMult = this.saveRef.battleSpeed;
    const dt = Math.min(rawDelta, 50) * speedMult;
    this.battleElapsedMs += dt;

    // Boss Raid 15s Enrage phase!
    if (this.isBossRaid && !this.raidEnraged && this.maxBattleTimeMs - this.battleElapsedMs <= 15000) {
      this.raidEnraged = true;
      soundEngine.play('boss_horn');
      haptics.heavy();
      this.cameras.main.shake(220, 0.007);
      this.showBanner('🔥 BOSS ENRAGED! (+40% ATK • +25% DMG TAKEN)', '#ff4757');
      const boss = this.units.find((u) => u.team === 'enemy' && u.alive);
      if (boss) {
        boss.atk = Math.round(boss.atk * 1.4);
        boss.sprite.setTint(0xff9988);
      }
    }

    // Check timeout
    if (this.battleElapsedMs >= this.maxBattleTimeMs) {
      this.finishBattle(this.isBossRaid ? true : false);
      return;
    }

    const players = this.units.filter((u) => u.team === 'player' && u.alive);
    const enemies = this.units.filter((u) => u.team === 'enemy' && u.alive);

    if (enemies.length === 0) {
      this.finishBattle(true);
      return;
    }
    if (players.length === 0) {
      this.finishBattle(this.isBossRaid ? this.raidTotalDamage > 0 : false);
      return;
    }

    for (const unit of this.units) {
      if (!unit.alive) continue;

      // Status timers
      if (unit.atkBuffMs > 0) unit.atkBuffMs = Math.max(0, unit.atkBuffMs - dt);
      if (unit.poisonMs > 0) {
        unit.poisonMs = Math.max(0, unit.poisonMs - dt);
        unit.poisonTickMs -= dt;
        if (unit.poisonTickMs <= 0) {
          unit.poisonTickMs = 900;
          this.applyDamage(null, unit, unit.poisonDmg, false, true);
          if (!unit.alive) continue;
        }
      }

      if (unit.stunMs > 0) {
        unit.stunMs = Math.max(0, unit.stunMs - dt);
        unit.statusText.setText('❄️ STUNNED');
        continue;
      } else {
        unit.statusText.setText(
          unit.atkBuffMs > 0 ? '⚔️ +ATK' : unit.poisonMs > 0 ? '☠️ POISON' : unit.isBoss ? '👑 BOSS' : ''
        );
      }

      // Auto-Ultimate for players (if enabled) and for enemies/bosses
      if (unit.energy >= 100 && unit.ultimate) {
        if (unit.team === 'enemy' || this.saveRef.autoUltimate) {
          this.castUltimate(unit);
          continue;
        }
      }

      const foes = unit.team === 'player' ? enemies : players;
      const target = this.pickTarget(unit, foes);
      if (!target) continue;

      // Face target (player sheets default right, enemy sheets default left)
      const wantFaceRight = target.x >= unit.x;
      const defaultFacesRight = unit.team === 'player';
      unit.sprite.setFlipX(wantFaceRight !== defaultFacesRight);

      const dx = target.x - unit.x;
      const dy = target.y - unit.y;
      const dist = Math.hypot(dx, dy);

      if (dist > unit.range) {
        const step = (unit.moveSpeed * dt) / 1000;
        unit.x += (dx / dist) * step;
        unit.y += (dy / dist) * step;
        unit.x = Phaser.Math.Clamp(unit.x, 150, 1130);
        unit.y = Phaser.Math.Clamp(unit.y, 175, 525);
        unit.container.setPosition(unit.x, unit.y);
        unit.container.setDepth(20 + Math.round(unit.y));
      } else {
        unit.attackCooldownMs -= dt;
        if (unit.attackCooldownMs <= 0) {
          unit.attackCooldownMs = 1000 / unit.atkSpeed;
          this.performBasicAttack(unit, target);
        }
      }
    }

    // Soft unit separation so melee heroes/enemies never stack on the exact same pixel
    const living = this.units.filter((u) => u.alive);
    for (let i = 0; i < living.length; i++) {
      for (let j = i + 1; j < living.length; j++) {
        const a = living[i];
        const b = living[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.isBoss || b.isBoss ? 76 : 56;
        if (dist > 0.1 && dist < minDist) {
          const push = (minDist - dist) * 0.16;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x = Phaser.Math.Clamp(a.x - nx * push, 150, 1130);
          a.y = Phaser.Math.Clamp(a.y - ny * push, 175, 525);
          b.x = Phaser.Math.Clamp(b.x + nx * push, 150, 1130);
          b.y = Phaser.Math.Clamp(b.y + ny * push, 175, 525);
          a.container.setPosition(a.x, a.y);
          a.container.setDepth(20 + Math.round(a.y));
          b.container.setPosition(b.x, b.y);
          b.container.setDepth(20 + Math.round(b.y));
        }
      }
    }

    // Throttle React/DOM HUD sync to ~15 FPS for 60 FPS Android performance
    if (_time - this.lastHudEmit > 66) {
      this.lastHudEmit = _time;
      this.emitHudSnapshot(false);
    }
  }

  private pickTarget(unit: CombatUnit, foes: CombatUnit[]): CombatUnit | null {
    if (foes.length === 0) return null;
    // Assassins prefer backline / lowest HP
    if (unit.role === 'Assassin') {
      return foes.reduce((best, f) => (f.hp < best.hp ? f : best), foes[0]);
    }
    // Nearest foe
    let nearest = foes[0];
    let bestD = Infinity;
    for (const f of foes) {
      const d = Phaser.Math.Distance.Between(unit.x, unit.y, f.x, f.y);
      if (d < bestD) {
        bestD = d;
        nearest = f;
      }
    }
    return nearest;
  }

  private performBasicAttack(attacker: CombatUnit, target: CombatUnit): void {
    const atkAnim = `${attacker.spriteKey}_attack`;
    const idleAnim = `${attacker.spriteKey}_idle`;
    if (this.anims.exists(atkAnim)) {
      attacker.sprite.play(atkAnim);
      attacker.sprite.once('animationcomplete', () => {
        if (attacker.alive && this.mode === 'fighting' && this.anims.exists(idleAnim)) {
          attacker.sprite.play(idleAnim);
        }
      });
    }

    // Gain energy on attack
    this.addEnergy(attacker, 15);
    attacker.attackCount += 1;

    // Support passive: every 2nd basic attack also heals lowest-HP ally!
    if (attacker.role === 'Support' && attacker.attackCount % 2 === 0) {
      const allies = this.units.filter((u) => u.team === attacker.team && u.alive && u.hp < u.maxHp);
      if (allies.length > 0) {
        const lowest = allies.reduce((b, a) => (a.hp / a.maxHp < b.hp / b.maxHp ? a : b), allies[0]);
        const healAmt = Math.round(attacker.atk * 1.15);
        this.applyHeal(attacker, lowest, healAmt);
        this.spawnVfx(lowest.x, lowest.y, 'fx_heal', 0.65);
      }
    }

    const buffMult = attacker.atkBuffMs > 0 ? 1.3 : 1.0;
    const facMult = getFactionAdvantage(attacker.faction, target.faction);
    const isAdvantage = facMult > 1.05;
    const isCrit = Math.random() < attacker.critChance;
    const rawDmg = attacker.atk * buffMult * facMult * (isCrit ? 1.6 : 1.0) * (0.94 + Math.random() * 0.12);

    if (attacker.projectileVfx) {
      soundEngine.play(attacker.projectileVfx === 'fx_arrow' || attacker.projectileVfx === 'fx_javelin' ? 'arrow_shot' : 'lightning');
      this.fireProjectile(attacker, target, attacker.projectileVfx, () => {
        if (target.alive && this.mode === 'fighting') {
          this.applyDamage(attacker, target, rawDmg, isCrit, false, isAdvantage);
          this.spawnVfx(target.x, target.y, attacker.hitVfx, 0.72);
        }
      });
    } else {
      soundEngine.play('sword_clash');
      this.applyDamage(attacker, target, rawDmg, isCrit, false, isAdvantage);
      this.spawnVfx(target.x, target.y, attacker.hitVfx, 0.72);
    }
  }

  private castUltimate(caster: CombatUnit): void {
    const ult = caster.ultimate;
    if (!ult) return;

    caster.energy = 0;
    this.updateUnitBars(caster);

    const atkAnim = `${caster.spriteKey}_attack`;
    const idleAnim = `${caster.spriteKey}_idle`;
    if (this.anims.exists(atkAnim)) {
      caster.sprite.play(atkAnim);
      caster.sprite.once('animationcomplete', () => {
        if (caster.alive && this.mode === 'fighting' && this.anims.exists(idleAnim)) {
          caster.sprite.play(idleAnim);
        }
      });
    }

    soundEngine.play((ult.sfxKey as SfxName) || 'rally_cry');
    if (caster.team === 'player') {
      haptics.heavy();
      window.dispatchEvent(
        new CustomEvent('citadel:ult-cutin', {
          detail: {
            name: caster.name,
            spriteKey: caster.spriteKey,
            ultName: ult.name,
            faction: caster.faction,
          },
        })
      );
    }
    this.cameras.main.shake(180, caster.team === 'player' ? 0.006 : 0.005);
    this.showBanner(
      `${caster.name.toUpperCase()}: ${ult.name.toUpperCase()}!`,
      caster.team === 'player' ? '#f5d27a' : '#ff6b6b'
    );

    const allies = this.units.filter((u) => u.team === caster.team && u.alive);
    const foes = this.units.filter((u) => u.team !== caster.team && u.alive);
    const buffMult = caster.atkBuffMs > 0 ? 1.3 : 1.0;

    switch (ult.effect) {
      case 'team_heal': {
        for (const a of allies) {
          const healAmt = Math.round(a.maxHp * ult.powerMultiplier);
          this.applyHeal(caster, a, healAmt);
          this.spawnVfx(a.x, a.y, ult.vfxKey, 0.9);
        }
        break;
      }
      case 'team_buff': {
        for (const a of allies) {
          a.atkBuffMs = Math.max(a.atkBuffMs, ult.durationMs || 6000);
          this.applyHeal(caster, a, Math.round(a.maxHp * 0.14));
          this.spawnVfx(a.x, a.y, ult.vfxKey, 0.9);
        }
        for (const f of foes) {
          this.applyDamage(caster, f, caster.atk * buffMult * ult.powerMultiplier * 0.6, false, false);
        }
        break;
      }
      case 'aoe_damage': {
        for (const f of foes) {
          this.applyDamage(caster, f, caster.atk * buffMult * ult.powerMultiplier, true, false);
          this.spawnVfx(f.x, f.y, ult.vfxKey, 1.05);
        }
        break;
      }
      case 'aoe_stun': {
        for (const f of foes) {
          this.applyDamage(caster, f, caster.atk * buffMult * ult.powerMultiplier, false, false);
          f.stunMs = Math.max(f.stunMs, ult.durationMs || 1800);
          this.spawnVfx(f.x, f.y, ult.vfxKey, 1.05);
        }
        break;
      }
      case 'aoe_poison': {
        for (const f of foes) {
          this.applyDamage(caster, f, caster.atk * buffMult * ult.powerMultiplier * 0.75, false, false);
          f.poisonMs = ult.durationMs || 4500;
          f.poisonTickMs = 800;
          f.poisonDmg = Math.round(caster.atk * 0.45);
          this.spawnVfx(f.x, f.y, ult.vfxKey, 0.95);
        }
        break;
      }
      case 'assassin_blink': {
        const weakest = foes.reduce((b, f) => (f.hp < b.hp ? f : b), foes[0]);
        if (weakest) {
          caster.x = Phaser.Math.Clamp(weakest.x + (caster.team === 'player' ? -56 : 56), 160, 1120);
          caster.y = weakest.y;
          caster.container.setPosition(caster.x, caster.y);
          caster.container.setDepth(20 + Math.round(caster.y));
          this.applyDamage(caster, weakest, caster.atk * buffMult * ult.powerMultiplier, true, false);
          this.spawnVfx(weakest.x, weakest.y, ult.vfxKey, 1.15);
        }
        break;
      }
      case 'single_burst':
      default: {
        const strongest = foes.reduce((b, f) => (f.hp > b.hp ? f : b), foes[0]);
        if (strongest) {
          this.applyDamage(caster, strongest, caster.atk * buffMult * ult.powerMultiplier, true, false);
          this.spawnVfx(strongest.x, strongest.y, ult.vfxKey, 1.15);
        }
        break;
      }
    }

    this.emitHudSnapshot(true);
  }

  private applyDamage(
    attacker: CombatUnit | null,
    target: CombatUnit,
    rawDmg: number,
    isCrit: boolean,
    isPoison: boolean,
    isAdvantage = false
  ): void {
    if (!target.alive) return;
    const tankReduction = target.role === 'Tank' && !isPoison ? 0.88 : 1.0;
    const raidEnrageBonus = this.isBossRaid && this.raidEnraged && target.team === 'enemy' ? 1.25 : 1.0;
    const mitigation = isPoison ? 1 : 100 / (100 + target.defense * 0.65);
    let dmg = Math.max(12, Math.round(rawDmg * mitigation * tankReduction * raidEnrageBonus));

    if (attacker) {
      attacker.damageDealt += dmg;
    }
    if (this.isBossRaid && target.team === 'enemy') {
      this.raidTotalDamage += dmg;
    }

    // Absorb damage with Tank Shield first!
    let shieldAbsorbed = 0;
    if (target.shield > 0) {
      shieldAbsorbed = Math.min(target.shield, dmg);
      target.shield -= shieldAbsorbed;
      dmg -= shieldAbsorbed;
    }

    target.hp = Math.max(0, target.hp - dmg);

    // Target gains energy when hit
    this.addEnergy(target, 10);

    // Hit flash & subtle recoil knockback on Crits
    target.sprite.setTint(isPoison ? 0x66ff66 : shieldAbsorbed > 0 && dmg === 0 ? 0x81ecec : 0xff7777);
    this.time.delayedCall(90, () => {
      if (target.alive) {
        if (this.isBossRaid && this.raidEnraged && target.team === 'enemy') {
          target.sprite.setTint(0xff9988);
        } else {
          target.sprite.clearTint();
        }
      }
    });
    if (isCrit && !target.isBoss) {
      const pushDir = target.team === 'enemy' ? 1 : -1;
      const origX = target.x;
      this.tweens.add({
        targets: target.container,
        x: Phaser.Math.Clamp(origX + pushDir * 10, 150, 1130),
        duration: 70,
        yoyo: true,
      });
    }

    // Floating damage number (with Shield absorb & Faction Advantage markers!)
    if (shieldAbsorbed > 0 && dmg === 0) {
      this.spawnFloatingText(
        target.x + (Math.random() * 18 - 9),
        target.y - 44,
        `🛡️ -${shieldAbsorbed}`,
        '#81ecec',
        14
      );
    } else {
      const totalShown = dmg + shieldAbsorbed;
      const label = `${isAdvantage ? '▲ ' : ''}${totalShown}${isCrit ? '!' : ''}`;
      const color = isPoison ? '#69f0ae' : isAdvantage ? '#ffa94d' : isCrit ? '#ffd54f' : '#ffffff';
      this.spawnFloatingText(
        target.x + (Math.random() * 24 - 12),
        target.y - 42,
        label,
        color,
        isCrit ? 20 : 15
      );
    }

    if (target.hp <= 0) {
      this.killUnit(target);
    } else {
      this.updateUnitBars(target);
    }
  }

  private applyHeal(healer: CombatUnit, target: CombatUnit, amount: number): void {
    if (!target.alive) return;
    const actual = Math.min(target.maxHp - target.hp, amount);
    target.hp = Math.min(target.maxHp, target.hp + amount);
    healer.healingDone += Math.max(0, actual);
    this.updateUnitBars(target);
    this.spawnFloatingText(target.x, target.y - 46, `+${amount}`, '#52f294', 16);
  }

  private addEnergy(unit: CombatUnit, delta: number): void {
    unit.energy = Math.min(100, unit.energy + delta);
    this.updateUnitBars(unit);
  }

  private updateUnitBars(unit: CombatUnit): void {
    const barW = unit.isBoss ? 78 : 56;
    unit.hpBarFill.width = Math.max(0, barW * (unit.hp / unit.maxHp));
    unit.shieldBarFill.width =
      unit.maxShield > 0 ? Math.max(0, barW * (unit.shield / unit.maxShield)) : 0;
    unit.enBarFill.width = Math.max(0, barW * (unit.energy / 100));
    unit.enBarFill.setFillStyle(unit.energy >= 100 ? 0xffd54f : 0x3bb4f2);
  }

  private killUnit(unit: CombatUnit): void {
    unit.alive = false;
    this.spawnVfx(unit.x, unit.y, 'fx_dust_step', 0.9);
    this.tweens.add({
      targets: unit.container,
      alpha: 0,
      y: unit.y + 18,
      duration: 280,
      onComplete: () => {
        unit.container.setVisible(false);
      },
    });
  }

  private fireProjectile(
    from: CombatUnit,
    to: CombatUnit,
    fxKey: string,
    onImpact: () => void
  ): void {
    if (!this.textures.exists(fxKey)) {
      onImpact();
      return;
    }
    const proj = this.add.sprite(from.x, from.y - 8, fxKey, 0).setScale(0.45).setDepth(600);
    this.fxGroup.add(proj);
    if (this.anims.exists(`${fxKey}_play`)) {
      proj.play(`${fxKey}_play`);
    }
    proj.setRotation(Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y));
    const speed = this.saveRef?.battleSpeed || 1;
    const dist = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
    const dur = Math.max(110, Math.min(340, (dist / 1.15) / speed));
    this.tweens.add({
      targets: proj,
      x: to.x,
      y: to.y - 6,
      duration: dur,
      onComplete: () => {
        proj.destroy();
        onImpact();
      },
    });
  }

  private spawnVfx(x: number, y: number, fxKey: string, scale = 0.85): void {
    if (!this.textures.exists(fxKey)) return;
    const sp = this.add.sprite(x, y - 6, fxKey, 0).setScale(scale).setDepth(700);
    this.fxGroup.add(sp);
    if (this.anims.exists(`${fxKey}_play`)) {
      sp.play(`${fxKey}_play`);
      sp.once('animationcomplete', () => sp.destroy());
    } else {
      this.time.delayedCall(260, () => sp.destroy());
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    fontSize: number
  ): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: `${fontSize}px`,
        fontStyle: 'bold',
        color,
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(800);
    this.fxGroup.add(t);
    this.tweens.add({
      targets: t,
      y: y - 36,
      alpha: 0,
      duration: 620,
      ease: 'Cubic.Out',
      onComplete: () => t.destroy(),
    });
  }

  private showBanner(text: string, color: string): void {
    // Replace any existing banner so callouts NEVER stack into unreadable overlapping text!
    if (this.activeBanner) {
      this.activeBanner.destroy();
      this.activeBanner = null;
    }
    const { width } = this.scale;
    const banner = this.add
      .text(width / 2, 160, text, {
        fontFamily: 'Georgia, serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color,
        stroke: '#140e09',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(900)
      .setScale(0.78);
    this.activeBanner = banner;
    this.fxGroup.add(banner);

    this.tweens.add({
      targets: banner,
      scale: 1.03,
      duration: 160,
      ease: 'Back.Out',
      onComplete: () => {
        this.tweens.add({
          targets: banner,
          alpha: 0,
          y: 140,
          delay: 620,
          duration: 280,
          onComplete: () => {
            if (this.activeBanner === banner) this.activeBanner = null;
            banner.destroy();
          },
        });
      },
    });
  }

  private finishBattle(victory: boolean): void {
    if (this.mode === 'ended') return;
    this.mode = 'ended';
    soundEngine.play(victory ? 'victory' : 'defeat');
    if (victory) haptics.success();

    // Winners play Row 2 Victory animation + golden celebration VFX!
    const winTeam = victory ? 'player' : 'enemy';
    for (const u of this.units) {
      if (u.alive && u.team === winTeam) {
        if (this.anims.exists(`${u.spriteKey}_victory`)) {
          u.sprite.play(`${u.spriteKey}_victory`);
        }
        if (victory) {
          this.spawnVfx(u.x, u.y - 10, 'fx_level_up', 0.85);
        }
      }
    }

    let firstClear = false;
    let rewardGold = 0;
    let rewardGems = 0;
    let rewardShards = 0;
    let raidTier: string | undefined;
    let isNewRaidRecord = false;
    let raidBossName: string | undefined;

    if (this.isBossRaid) {
      const dmg = this.raidTotalDamage;
      raidBossName = this.raidBossId === 'enemy_wyvern' ? 'Dread Wyvern' : 'Siege Colossus';
      isNewRaidRecord = Boolean(this.saveRef && dmg > (this.saveRef.raidBestDamage || 0));
      if (dmg >= 100000) {
        raidTier = '🏆 MYTHIC TIER';
        rewardGold = Math.round(2800 + dmg / 20);
        rewardGems = 200;
        rewardShards = 85;
      } else if (dmg >= 50000) {
        raidTier = '🥇 GOLD TIER';
        rewardGold = Math.round(1800 + dmg / 25);
        rewardGems = 120;
        rewardShards = 55;
      } else if (dmg >= 25000) {
        raidTier = '🥈 SILVER TIER';
        rewardGold = Math.round(1100 + dmg / 30);
        rewardGems = 75;
        rewardShards = 35;
      } else if (dmg >= 10000) {
        raidTier = '🥉 BRONZE TIER';
        rewardGold = Math.round(600 + dmg / 35);
        rewardGems = 40;
        rewardShards = 20;
      } else {
        raidTier = '⚔️ IRON TIER';
        rewardGold = Math.round(300 + dmg / 40);
        rewardGems = 20;
        rewardShards = 10;
      }
    } else {
      firstClear = Boolean(victory && this.saveRef && this.currentStage.id > this.saveRef.highestStage);
      rewardGold = victory
        ? Math.round(this.currentStage.rewardGold * (firstClear ? 1.5 : 0.65))
        : Math.round(this.currentStage.rewardGold * 0.2);
      rewardGems = firstClear ? this.currentStage.rewardGems : victory ? 15 : 0;
      rewardShards = victory
        ? Math.round(this.currentStage.rewardShards * (firstClear ? 1.4 : 0.6))
        : Math.round(this.currentStage.rewardShards * 0.2);
    }

    const damageReport = this.units
      .filter((u) => u.team === 'player')
      .map((u) => ({
        heroId: u.defId,
        name: u.name,
        spriteKey: u.spriteKey,
        damageDealt: u.damageDealt,
        healingDone: u.healingDone,
        alive: u.alive,
      }));

    const result: BattleResult = {
      victory,
      stageId: this.currentStage.id,
      durationSec: Math.round(this.battleElapsedMs / 1000),
      rewardGold,
      rewardGems,
      rewardShards,
      firstClear,
      isBossRaid: this.isBossRaid,
      raidBossName,
      totalRaidDamage: this.isBossRaid ? this.raidTotalDamage : undefined,
      raidTier,
      isNewRaidRecord,
      damageReport,
    };

    this.emitHudSnapshot(true);
    this.time.delayedCall(750, () => {
      window.dispatchEvent(new CustomEvent('citadel:battle-ended', { detail: result }));
    });
  }

  private emitHudSnapshot(force: boolean): void {
    if (!force && this.mode === 'preview') return;
    const heroes: BattleHeroSnapshot[] = this.units
      .filter((u) => u.team === 'player')
      .sort((a, b) => a.slot - b.slot)
      .map((u) => {
        const def = HERO_MAP[u.defId];
        return {
          slot: u.slot,
          heroId: u.defId,
          name: u.name,
          spriteKey: u.spriteKey,
          faction: def?.faction || 'universal',
          role: def?.role || 'Warrior',
          rarity: def?.rarity || 'Rare',
          hp: u.hp,
          maxHp: u.maxHp,
          energy: Math.round(u.energy),
          alive: u.alive,
          ultimateName: u.ultimate?.name || 'Ultimate',
        };
      });

    const bossUnit = this.units.find((u) => u.team === 'enemy' && u.isBoss && u.alive);
    const bossInfo = bossUnit
      ? {
          name: bossUnit.name,
          spriteKey: bossUnit.spriteKey,
          hp: bossUnit.hp,
          maxHp: bossUnit.maxHp,
          enraged: this.raidEnraged,
        }
      : null;

    window.dispatchEvent(
      new CustomEvent('citadel:hud-update', {
        detail: {
          mode: this.mode,
          isBossRaid: this.isBossRaid,
          raidTotalDamage: this.raidTotalDamage,
          bossInfo,
          elapsedSec: Math.floor(this.battleElapsedMs / 1000),
          remainingSec: Math.max(0, Math.ceil((this.maxBattleTimeMs - this.battleElapsedMs) / 1000)),
          heroes,
        },
      })
    );
  }
}
