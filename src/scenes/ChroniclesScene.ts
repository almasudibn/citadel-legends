import Phaser from 'phaser';
import { soundEngine, type SfxName } from '../audio';
import type {
  ChronicleChapterDef,
  ChronicleRunResult,
  DialogueLine,
} from '../data/chronicles/types';
import { HERO_MAP, getHeroStats } from '../data/heroes';
import { ENEMY_MAP } from '../data/stages';
import { haptics } from '../haptics';
import { persistSave } from '../state';
import type { SaveState, UltimateDef } from '../types';

interface PartyMember {
  idx: number;
  heroId: string;
  name: string;
  spriteKey: string;
  role: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  defense: number;
  range: number;
  atkSpeed: number;
  moveSpeed: number;
  energy: number;
  attackCdMs: number;
  dashCdMs: number;
  dashTimeMs: number;
  dashVx: number;
  dashVy: number;
  invulnMs: number;
  alive: boolean;
  projectileVfx?: string;
  hitVfx: string;
  ultimate: UltimateDef;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  hpFill: Phaser.GameObjects.Rectangle;
}

interface FieldEnemy {
  id: string;
  defId: string;
  name: string;
  spriteKey: string;
  isBoss: boolean;
  protectedByTotems: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  defense: number;
  range: number;
  moveSpeed: number;
  attackCdMs: number;
  stunMs: number;
  alive: boolean;
  projectileVfx?: string;
  hitVfx: string;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  hpFill: Phaser.GameObjects.Rectangle;
}

interface FieldWall {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'forest' | 'stone' | 'water' | 'barricade' | 'illusion';
  destructible: boolean;
  hp: number;
  destroyed: boolean;
  obj: Phaser.GameObjects.Container;
}

interface FieldCampfire {
  x: number;
  y: number;
  radius: number;
}

interface FieldWatchtower {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  visionRange: number;
  sweepSpeed: number;
  angle: number;
  alarmCdMs: number;
  alive: boolean;
  container: Phaser.GameObjects.Container;
  hpFill: Phaser.GameObjects.Rectangle;
  coneGfx: Phaser.GameObjects.Graphics;
}

interface FieldSunPillar {
  x: number;
  y: number;
  radius: number;
}

interface FieldSpawner {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  enemyId: string;
  level: number;
  intervalMs: number;
  timerMs: number;
  alive: boolean;
  container: Phaser.GameObjects.Container;
  hpFill: Phaser.GameObjects.Rectangle;
}

interface FieldBarrel {
  id: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
}

interface FieldSwitch {
  id: string;
  x: number;
  y: number;
  symbol: string;
  color: string;
  requiresBarrel: boolean;
  activated: boolean;
  plate: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
}

interface FieldGate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  requiredSwitchIds: string[];
  sequenceOrder?: string[];
  opened: boolean;
  obj: Phaser.GameObjects.Container;
}

interface FieldChest {
  id: string;
  x: number;
  y: number;
  gold: number;
  gems: number;
  isTrap: boolean;
  opened: boolean;
  sprite: Phaser.GameObjects.Image;
}

interface FieldTablet {
  id: string;
  x: number;
  y: number;
  title: string;
  text: string;
  read: boolean;
  sprite: Phaser.GameObjects.Image;
}

interface FieldTotem {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  label: string;
  alive: boolean;
  container: Phaser.GameObjects.Container;
  hpFill: Phaser.GameObjects.Rectangle;
}

interface FieldTrap {
  x: number;
  y: number;
  periodMs: number;
  phaseOffsetMs: number;
  active: boolean;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
}

interface FieldAlly {
  id: string;
  name: string;
  spriteKey: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  rescued: boolean;
  attackCdMs: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  label: Phaser.GameObjects.Text;
}

export class ChroniclesScene extends Phaser.Scene {
  private saveRef: SaveState | null = null;
  private chapter: ChronicleChapterDef | null = null;
  private active = false;
  private pausedForDialogue = false;
  private ended = false;

  private party: PartyMember[] = [];
  private activeHeroIdx = 0;
  private enemies: FieldEnemy[] = [];
  private walls: FieldWall[] = [];
  private barrels: FieldBarrel[] = [];
  private switches: FieldSwitch[] = [];
  private gates: FieldGate[] = [];
  private chests: FieldChest[] = [];
  private tablets: FieldTablet[] = [];
  private totems: FieldTotem[] = [];
  private traps: FieldTrap[] = [];
  private allies: FieldAlly[] = [];
  private campfires: FieldCampfire[] = [];
  private watchtowers: FieldWatchtower[] = [];
  private sunPillars: FieldSunPillar[] = [];
  private spawners: FieldSpawner[] = [];
  private sequenceProgress: string[] = [];
  private frostLevel = 0; // 0..100
  private frostTickMs = 0;
  private curseTickMs = 0;
  private artilleryTimerMs = 0;

  private worldGroup!: Phaser.GameObjects.Group;
  private fxGroup!: Phaser.GameObjects.Group;
  private fogGraphics: Phaser.GameObjects.Graphics | null = null;
  private goalRing: Phaser.GameObjects.Arc | null = null;
  private goalLabel: Phaser.GameObjects.Text | null = null;

  private joyX = 0;
  private joyY = 0;
  private lastDirX = 1;
  private lastDirY = 0;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};

  private elapsedMs = 0;
  private poisonTickMs = 0;
  private lastHudEmit = 0;
  private chestsLooted = 0;
  private tabletsRead = 0;
  private bonusGold = 0;
  private bonusGems = 0;

  constructor() {
    super({ key: 'ChroniclesScene' });
  }

  public create(): void {
    this.worldGroup = this.add.group();
    this.fxGroup = this.add.group();
    this.cameras.main.setBackgroundColor('#14100d');

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keys = {
        W: this.input.keyboard.addKey('W'),
        A: this.input.keyboard.addKey('A'),
        S: this.input.keyboard.addKey('S'),
        D: this.input.keyboard.addKey('D'),
        SPACE: this.input.keyboard.addKey('SPACE'),
        SHIFT: this.input.keyboard.addKey('SHIFT'),
        E: this.input.keyboard.addKey('E'),
        Q: this.input.keyboard.addKey('Q'),
        ONE: this.input.keyboard.addKey('ONE'),
        TWO: this.input.keyboard.addKey('TWO'),
        THREE: this.input.keyboard.addKey('THREE'),
      };
    }

    (window as unknown as { __chroniclesScene?: ChroniclesScene }).__chroniclesScene = this;
  }

  public startChapter(save: SaveState, chapter: ChronicleChapterDef): void {
    this.saveRef = save;
    this.chapter = chapter;
    this.active = true;
    this.ended = false;
    this.pausedForDialogue = chapter.introDialogue.length > 0;
    this.elapsedMs = 0;
    this.poisonTickMs = 0;
    this.frostLevel = 0;
    this.frostTickMs = 0;
    this.curseTickMs = 0;
    this.artilleryTimerMs = 2400;
    this.chestsLooted = 0;
    this.tabletsRead = 0;
    this.bonusGold = 0;
    this.bonusGems = 0;
    this.sequenceProgress = [];
    this.joyX = 0;
    this.joyY = 0;

    this.clearWorld();
    this.buildWorld(save, chapter);

    this.cameras.main.setBounds(0, 0, chapter.mapWidth, chapter.mapHeight);
    if (this.party[0]) {
      this.cameras.main.startFollow(this.party[0].container, true, 0.14, 0.14);
    }

    if (chapter.introDialogue.length > 0) {
      this.emitDialogue(chapter.introDialogue, 'intro');
    }
    this.emitHud(true);
  }

  public stopChronicles(): void {
    this.active = false;
    this.ended = true;
    this.pausedForDialogue = false;
    this.cameras.main.stopFollow();
    this.clearWorld();
  }

  public resumeFromDialogue(): void {
    this.pausedForDialogue = false;
  }

  public setJoystick(dx: number, dy: number): void {
    this.joyX = dx;
    this.joyY = dy;
  }

  public switchActiveHero(idx: number): void {
    if (!this.active || this.ended) return;
    const target = this.party[idx];
    if (!target || !target.alive) return;
    this.activeHeroIdx = idx;
    soundEngine.play('select');
    haptics.light();
    this.cameras.main.startFollow(target.container, true, 0.14, 0.14);
    this.spawnVfx(target.x, target.y, 'fx_war_aura', 0.65);
    this.emitHud(true);
  }

  public triggerAttack(): void {
    if (!this.active || this.pausedForDialogue || this.ended) return;
    const hero = this.party[this.activeHeroIdx];
    if (!hero || !hero.alive || hero.attackCdMs > 0) return;
    this.performHeroAttack(hero);
  }

  public triggerDash(): void {
    if (!this.active || this.pausedForDialogue || this.ended) return;
    const hero = this.party[this.activeHeroIdx];
    if (!hero || !hero.alive || hero.dashCdMs > 0) return;
    hero.dashCdMs = 1250;
    hero.dashTimeMs = 240;
    hero.invulnMs = 380;
    hero.dashVx = this.lastDirX * 520;
    hero.dashVy = this.lastDirY * 520;
    soundEngine.play('hooves');
    haptics.light();
    this.spawnVfx(hero.x, hero.y + 10, 'fx_dust_step', 0.75);
  }

  public triggerUltimate(): void {
    if (!this.active || this.pausedForDialogue || this.ended) return;
    const hero = this.party[this.activeHeroIdx];
    if (!hero || !hero.alive || hero.energy < 100) return;
    hero.energy = 0;
    soundEngine.play((hero.ultimate.sfxKey as SfxName) || 'rally_cry');
    haptics.heavy();
    this.cameras.main.shake(200, 0.007);
    window.dispatchEvent(
      new CustomEvent('citadel:ult-cutin', {
        detail: {
          name: hero.name,
          spriteKey: hero.spriteKey,
          ultName: hero.ultimate.name,
        },
      })
    );

    if (hero.ultimate.effect === 'team_heal') {
      for (const m of this.party) {
        if (!m.alive) continue;
        const heal = Math.round(m.maxHp * 0.4);
        m.hp = Math.min(m.maxHp, m.hp + heal);
        this.updatePartyBar(m);
        this.spawnFloatingText(m.x, m.y - 44, `+${heal}`, '#52f294', 17);
        this.spawnVfx(m.x, m.y, hero.ultimate.vfxKey, 0.9);
      }
    } else {
      // AoE damage + stun to nearby enemies & totems within 340px
      const dmg = Math.round(hero.atk * hero.ultimate.powerMultiplier);
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Phaser.Math.Distance.Between(hero.x, hero.y, e.x, e.y) <= 360) {
          this.damageEnemy(e, dmg, true);
          e.stunMs = Math.max(e.stunMs, 1600);
          this.spawnVfx(e.x, e.y, hero.ultimate.vfxKey, 1.0);
        }
      }
      for (const t of this.totems) {
        if (!t.alive) continue;
        if (Phaser.Math.Distance.Between(hero.x, hero.y, t.x, t.y) <= 360) {
          this.damageTotem(t, dmg);
        }
      }
    }
    this.emitHud(true);
  }

  public triggerInteract(): void {
    if (!this.active || this.pausedForDialogue || this.ended) return;
    const hero = this.party[this.activeHeroIdx];
    if (!hero || !hero.alive) return;

    // 1. Check nearby Lore Tablet
    for (const tab of this.tablets) {
      if (Phaser.Math.Distance.Between(hero.x, hero.y, tab.x, tab.y) <= 105) {
        soundEngine.play('select');
        if (!tab.read) {
          tab.read = true;
          this.tabletsRead += 1;
          if (this.saveRef && !this.saveRef.loreTabletsFound.includes(tab.id)) {
            this.saveRef.loreTabletsFound.push(tab.id);
            persistSave(this.saveRef);
          }
        }
        this.pausedForDialogue = true;
        this.emitDialogue(
          [{ speaker: `📜 ${tab.title}`, spriteKey: 'ancient_ruins', text: tab.text }],
          'tablet'
        );
        return;
      }
    }

    // 2. Check nearby Relic Chest
    for (const ch of this.chests) {
      if (!ch.opened && Phaser.Math.Distance.Between(hero.x, hero.y, ch.x, ch.y) <= 98) {
        ch.opened = true;
        ch.sprite.setAlpha(0.35);
        if (ch.isTrap) {
          soundEngine.play('boss_horn');
          haptics.heavy();
          this.spawnVfx(ch.x, ch.y, 'fx_explosion', 1.0);
          this.spawnFloatingText(ch.x, ch.y - 36, '⚠️ TRAP AMBUSH!', '#ff5e57', 17);
          this.spawnDynamicEnemy('enemy_assassin', (this.chapter?.chapterNum || 1) + 1, ch.x + 60, ch.y);
          this.spawnDynamicEnemy('raider', this.chapter?.chapterNum || 1, ch.x - 60, ch.y);
        } else {
          soundEngine.play('gold_pickup');
          haptics.medium();
          this.chestsLooted += 1;
          this.bonusGold += ch.gold;
          this.bonusGems += ch.gems;
          this.spawnVfx(ch.x, ch.y, 'fx_level_up', 0.9);
          this.spawnFloatingText(ch.x, ch.y - 36, `+🪙${ch.gold} +💎${ch.gems}`, '#ffd54f', 16);
        }
        return;
      }
    }

    // 3. Check nearby non-barrel Rune Switch
    for (const sw of this.switches) {
      if (!sw.requiresBarrel && Phaser.Math.Distance.Between(hero.x, hero.y, sw.x, sw.y) <= 88) {
        this.activateSwitch(sw);
        return;
      }
    }

    // 4. Otherwise trigger attack (convenient for smashing barricades!)
    this.triggerAttack();
  }

  public resetPuzzle(): void {
    if (!this.active || !this.chapter || this.ended) return;
    soundEngine.play('select');
    for (const b of this.barrels) {
      b.x = b.startX;
      b.y = b.startY;
      b.sprite.setPosition(b.x, b.y);
    }
    this.sequenceProgress = [];
    for (const sw of this.switches) {
      sw.activated = false;
      sw.plate.setFillStyle(0x2a2018, 0.85);
    }
    window.dispatchEvent(new CustomEvent('citadel:enemy-inspect', { detail: '↺ Puzzle barrels & switches reset!' }));
  }

  private clearWorld(): void {
    this.tweens.killAll();
    if (this.worldGroup) this.worldGroup.clear(true, true);
    if (this.fxGroup) this.fxGroup.clear(true, true);
    if (this.fogGraphics) {
      this.fogGraphics.destroy();
      this.fogGraphics = null;
    }
    this.party = [];
    this.enemies = [];
    this.walls = [];
    this.barrels = [];
    this.switches = [];
    this.gates = [];
    this.chests = [];
    this.tablets = [];
    this.totems = [];
    this.traps = [];
    this.allies = [];
    this.campfires = [];
    this.watchtowers = [];
    this.sunPillars = [];
    this.spawners = [];
  }

  private buildWorld(save: SaveState, ch: ChronicleChapterDef): void {
    const tileKey = `tile_${ch.tileKey}`;
    if (this.textures.exists(tileKey)) {
      const ground = this.add
        .tileSprite(ch.mapWidth / 2, ch.mapHeight / 2, ch.mapWidth, ch.mapHeight, tileKey)
        .setDepth(0);
      this.worldGroup.add(ground);
    }

    // Secrets of Grindea-style winding dirt/stone path from start to goal
    const pathGfx = this.add.graphics().setDepth(1);
    const pathOuter = ch.tileKey === 'sand' ? 0xb5894c : ch.tileKey === 'volcanic' ? 0x2b1b17 : 0x7a5c36;
    const pathInner = ch.tileKey === 'sand' ? 0xdcb474 : ch.tileKey === 'volcanic' ? 0x452d26 : 0xc29e61;
    const midX = ch.mapWidth / 2;
    const midY = ch.mapHeight / 2 + (ch.chapterNum % 2 === 0 ? -55 : 55);
    const pts = [
      new Phaser.Math.Vector2(ch.playerStart.x, ch.playerStart.y),
      new Phaser.Math.Vector2(ch.mapWidth * 0.3, ch.mapHeight * 0.44),
      new Phaser.Math.Vector2(midX, midY),
      new Phaser.Math.Vector2(ch.mapWidth * 0.72, ch.mapHeight * 0.54),
      new Phaser.Math.Vector2(ch.goalPoint.x, ch.goalPoint.y),
    ];
    const curve = new Phaser.Curves.Spline(pts);
    const sampled = curve.getPoints(48);
    pathGfx.lineStyle(62, pathOuter, 0.48);
    pathGfx.beginPath();
    sampled.forEach((p, i) => (i === 0 ? pathGfx.moveTo(p.x, p.y) : pathGfx.lineTo(p.x, p.y)));
    pathGfx.strokePath();
    pathGfx.lineStyle(44, pathInner, 0.56);
    pathGfx.beginPath();
    sampled.forEach((p, i) => (i === 0 ? pathGfx.moveTo(p.x, p.y) : pathGfx.lineTo(p.x, p.y)));
    pathGfx.strokePath();

    // Scattered small flora, pebbles, and grass tufts across the map
    const tuftGfx = this.add.graphics().setDepth(2);
    const flowerColors =
      ch.tileKey === 'grass'
        ? [0xffd54f, 0xff7b72, 0xd69eff, 0xffffff]
        : ch.tileKey === 'highland'
          ? [0xd9f2ff, 0x81ecec, 0xffffff]
          : ch.tileKey === 'volcanic'
            ? [0xff6b35, 0xffd54f]
            : [0xe6c382, 0x8c714a];
    for (let i = 0; i < 42; i++) {
      const fx = 90 + ((i * 197 + ch.chapterNum * 53) % (ch.mapWidth - 180));
      const fy = 90 + ((i * 131 + ch.chapterNum * 37) % (ch.mapHeight - 180));
      tuftGfx.fillStyle(0x000000, 0.14);
      tuftGfx.fillEllipse(fx, fy + 4, 12, 5);
      tuftGfx.fillStyle(flowerColors[i % flowerColors.length], 0.8);
      tuftGfx.fillCircle(fx, fy, 3.2);
      tuftGfx.fillCircle(fx + 5, fy - 2, 2.2);
    }
    this.worldGroup.add(pathGfx);
    this.worldGroup.add(tuftGfx);

    // Dense lush canopy / cliff / oasis perimeter border framing all 4 edges (Secrets of Grindea style!)
    const borderProp =
      ch.tileKey === 'grass'
        ? 'forest_tile'
        : ch.tileKey === 'highland'
          ? 'hills_tile'
          : ch.tileKey === 'sand'
            ? 'palm_oasis'
            : 'ancient_ruins';
    if (this.textures.exists(borderProp)) {
      const step = 88;
      for (let x = 24; x <= ch.mapWidth - 24; x += step) {
        const topP = this.add.image(x, 26, borderProp).setScale(0.58).setDepth(12);
        const botP = this.add.image(x + 22, ch.mapHeight - 24, borderProp).setScale(0.6).setDepth(620);
        this.worldGroup.add(topP);
        this.worldGroup.add(botP);
      }
      for (let y = 90; y <= ch.mapHeight - 90; y += step) {
        const leftP = this.add.image(24, y, borderProp).setScale(0.56).setDepth(20 + Math.round(y));
        const rightP = this.add.image(ch.mapWidth - 24, y, borderProp).setScale(0.56).setDepth(20 + Math.round(y));
        this.worldGroup.add(leftP);
        this.worldGroup.add(rightP);
      }
    }

    // Poison Zones
    for (const pz of ch.poisonZones) {
      const rect = this.add
        .rectangle(pz.x + pz.w / 2, pz.y + pz.h / 2, pz.w, pz.h, 0x2ecc71, 0.28)
        .setStrokeStyle(2, 0x52f294, 0.6)
        .setDepth(3);
      const txt = this.add
        .text(pz.x + pz.w / 2, pz.y + pz.h / 2, '☠️ POISON', {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#8bf5b5',
        })
        .setOrigin(0.5)
        .setDepth(4);
      this.worldGroup.add(rect);
      this.worldGroup.add(txt);
    }

    // Walls & Destructible Barricades
    for (const w of ch.walls) {
      const cont = this.add.container(w.x + w.w / 2, w.y + w.h / 2).setDepth(14);
      const fill =
        w.kind === 'water'
          ? 0x1e6091
          : w.kind === 'forest'
            ? 0x264d2b
            : w.kind === 'barricade'
              ? 0x6b4423
              : w.kind === 'illusion'
                ? 0x6c3483
                : 0x3b3530;
      const stroke = w.kind === 'barricade' ? 0xf5d27a : w.kind === 'illusion' ? 0xd69eff : 0x1a1410;
      const rect = this.add.rectangle(0, 0, w.w, w.h, fill, w.kind === 'illusion' ? 0.44 : 0.92).setStrokeStyle(3, stroke, 0.85);
      cont.add(rect);
      if (w.kind === 'illusion') {
        const shimmer = this.add.text(0, 0, '✨', { fontSize: '20px' }).setOrigin(0.5);
        cont.add(shimmer);
      }
      const propKey =
        w.kind === 'forest'
          ? 'forest_tile'
          : w.kind === 'barricade'
            ? 'wooden_barricade'
            : w.kind === 'stone'
              ? 'ancient_ruins'
              : null;
      if (propKey && this.textures.exists(propKey)) {
        const ico = this.add.image(0, 0, propKey).setScale(0.52).setAlpha(0.9);
        cont.add(ico);
      }
      this.worldGroup.add(cont);
      this.walls.push({
        ...w,
        destructible: Boolean(w.destructible),
        hp: 260,
        destroyed: false,
        obj: cont,
      });
    }

    // Floor Switches & Pressure Plates
    for (const sw of ch.switches) {
      const plate = this.add
        .circle(sw.x, sw.y, sw.requiresBarrel ? 32 : 28, 0x2a2018, 0.88)
        .setStrokeStyle(3, Phaser.Display.Color.HexStringToColor(sw.color).color, 0.95)
        .setDepth(6);
      const label = this.add
        .text(sw.x, sw.y, sw.symbol, { fontSize: '20px', fontStyle: 'bold', color: sw.color })
        .setOrigin(0.5)
        .setDepth(7);
      this.worldGroup.add(plate);
      this.worldGroup.add(label);
      this.switches.push({
        ...sw,
        requiresBarrel: Boolean(sw.requiresBarrel),
        activated: false,
        plate,
        label,
      });
    }

    // Pushable Sokoban Barrels
    for (const b of ch.barrels) {
      const sp = this.add.image(b.x, b.y, 'barrel').setScale(0.46).setDepth(28);
      this.worldGroup.add(sp);
      this.barrels.push({ id: b.id, startX: b.x, startY: b.y, x: b.x, y: b.y, sprite: sp });
    }

    // Locked Gates
    for (const g of ch.gates) {
      const cont = this.add.container(g.x + g.w / 2, g.y + g.h / 2).setDepth(18);
      const rect = this.add.rectangle(0, 0, g.w, g.h, 0x4a3b2c, 0.95).setStrokeStyle(3, 0xffd54f, 0.9);
      const img = this.textures.exists('stone_gate')
        ? this.add.image(0, 0, 'stone_gate').setScale(0.55)
        : null;
      const lockTxt = this.add
        .text(0, 0, '🔒', { fontSize: '24px' })
        .setOrigin(0.5);
      cont.add(img ? [rect, img, lockTxt] : [rect, lockTxt]);
      this.worldGroup.add(cont);
      this.gates.push({ ...g, opened: false, obj: cont });
    }

    // Spike Traps
    for (const tr of ch.spikeTraps) {
      const ring = this.add.circle(tr.x, tr.y, 28, 0xe05347, 0.16).setStrokeStyle(2, 0xe05347, 0.5).setDepth(6);
      const sp = this.add.image(tr.x, tr.y, 'spike_trap').setScale(0.42).setDepth(8).setAlpha(0.45);
      this.worldGroup.add(ring);
      this.worldGroup.add(sp);
      this.traps.push({
        x: tr.x,
        y: tr.y,
        periodMs: tr.periodMs,
        phaseOffsetMs: tr.phaseOffsetMs || 0,
        active: false,
        sprite: sp,
        ring,
      });
    }

    // Lore Tablets (with Secrets of Grindea-style white "!" speech bubble!)
    for (const tab of ch.tablets) {
      const sp = this.add.image(tab.x, tab.y, 'ancient_ruins').setScale(0.46).setDepth(12);
      const bubble = this.add
        .circle(tab.x, tab.y - 40, 13, 0xffffff, 0.96)
        .setStrokeStyle(2, 0x1a120b, 1)
        .setDepth(14);
      const excl = this.add
        .text(tab.x, tab.y - 40, '!', {
          fontFamily: 'Georgia, serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#1a120b',
        })
        .setOrigin(0.5)
        .setDepth(15);
      this.tweens.add({
        targets: [bubble, excl],
        y: tab.y - 46,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.worldGroup.add(sp);
      this.worldGroup.add(bubble);
      this.worldGroup.add(excl);
      this.tablets.push({ ...tab, read: false, sprite: sp });
    }

    // Relic Chests
    for (const chest of ch.chests) {
      const sp = this.add.image(chest.x, chest.y, 'relic_chest').setScale(0.44).setDepth(14);
      this.worldGroup.add(sp);
      this.chests.push({ ...chest, isTrap: Boolean(chest.isTrap), opened: false, sprite: sp });
    }

    // Greece Campfires (Warmth safe zones)
    for (const cf of ch.campfires || []) {
      const glow = this.add
        .circle(cf.x, cf.y, cf.radius, 0xff9f43, 0.16)
        .setStrokeStyle(2, 0xffbe76, 0.6)
        .setDepth(4);
      const fireIcon = this.add.text(cf.x, cf.y, '🔥', { fontSize: '26px' }).setOrigin(0.5).setDepth(11);
      this.worldGroup.add(glow);
      this.worldGroup.add(fireIcon);
      this.campfires.push({ ...cf });
    }

    // Persia Stealth Watchtowers (Rotating Vision Cones)
    for (const wt of ch.watchtowers || []) {
      const coneGfx = this.add.graphics().setDepth(9);
      this.worldGroup.add(coneGfx);
      const cont = this.add.container(wt.x, wt.y).setDepth(26);
      const img = this.textures.exists('watchtower_lv3')
        ? this.add.image(0, 0, 'watchtower_lv3').setScale(0.46)
        : this.add.circle(0, 0, 26, 0x8e6b35);
      const bg = this.add.rectangle(0, -44, 54, 7, 0x100d0a, 0.9);
      const fill = this.add.rectangle(-26, -44, 52, 5, 0xff6b6b).setOrigin(0, 0.5);
      const lbl = this.add
        .text(0, -56, '👁️ TOWER', { fontSize: '10px', fontStyle: 'bold', color: '#ff9c94', stroke: '#000', strokeThickness: 3 })
        .setOrigin(0.5);
      cont.add([img, bg, fill, lbl]);
      this.worldGroup.add(cont);
      this.watchtowers.push({
        id: wt.id,
        x: wt.x,
        y: wt.y,
        hp: wt.hp,
        maxHp: wt.hp,
        visionRange: wt.visionRange,
        sweepSpeed: wt.sweepSpeed,
        angle: wt.startAngle || 0,
        alarmCdMs: 0,
        alive: true,
        container: cont,
        hpFill: fill,
        coneGfx,
      });
    }

    // Egypt Sun Pillars (Safe zones from Tomb Curse)
    for (const sp of ch.sunPillars || []) {
      const glow = this.add
        .circle(sp.x, sp.y, sp.radius, 0xffd54f, 0.16)
        .setStrokeStyle(2, 0xffeaa7, 0.72)
        .setDepth(4);
      const sunIcon = this.add.text(sp.x, sp.y, '☀️', { fontSize: '26px' }).setOrigin(0.5).setDepth(11);
      this.worldGroup.add(glow);
      this.worldGroup.add(sunIcon);
      this.sunPillars.push({ ...sp });
    }

    // Egypt Undead Tombstone Spawners
    for (const spw of ch.spawners || []) {
      const cont = this.add.container(spw.x, spw.y).setDepth(25);
      const ring = this.add.circle(0, 0, 32, 0x2ecc71, 0.2).setStrokeStyle(2, 0x52f294, 0.8);
      const img = this.add.image(0, 0, 'tombstone').setScale(0.46).setTint(0x69f0ae);
      const bg = this.add.rectangle(0, -42, 54, 7, 0x100d0a, 0.9);
      const fill = this.add.rectangle(-26, -42, 52, 5, 0x52f294).setOrigin(0, 0.5);
      const lbl = this.add
        .text(0, -54, '⚰️ SPAWNER', { fontSize: '10px', fontStyle: 'bold', color: '#8bf5b5', stroke: '#000', strokeThickness: 3 })
        .setOrigin(0.5);
      cont.add([ring, img, bg, fill, lbl]);
      this.worldGroup.add(cont);
      this.spawners.push({
        ...spw,
        maxHp: spw.hp,
        timerMs: 2800,
        alive: true,
        container: cont,
        hpFill: fill,
      });
    }

    // Boss Energy Totems
    for (const tot of ch.totems) {
      const cont = this.add.container(tot.x, tot.y).setDepth(24);
      const aura = this.add.circle(0, 0, 34, 0xb565e8, 0.25).setStrokeStyle(2, 0xe0aaff, 0.85);
      const img = this.add.image(0, 0, 'tombstone').setScale(0.46).setTint(0xd69eff);
      const bg = this.add.rectangle(0, -40, 56, 7, 0x100d0a, 0.9);
      const fill = this.add.rectangle(-27, -40, 54, 5, 0xb565e8).setOrigin(0, 0.5);
      const lbl = this.add
        .text(0, -52, `🔮 ${tot.label}`, { fontSize: '10px', fontStyle: 'bold', color: '#e0aaff', stroke: '#000', strokeThickness: 3 })
        .setOrigin(0.5);
      cont.add([aura, img, bg, fill, lbl]);
      this.worldGroup.add(cont);
      this.totems.push({ ...tot, maxHp: tot.hp, alive: true, container: cont, hpFill: fill });
    }

    // Goal Extraction Portal
    this.goalRing = this.add
      .circle(ch.goalPoint.x, ch.goalPoint.y, 44, 0xffd54f, 0.22)
      .setStrokeStyle(3, 0xffd54f, 0.95)
      .setDepth(9);
    this.goalLabel = this.add
      .text(ch.goalPoint.x, ch.goalPoint.y - 54, `🚩 ${ch.goalPoint.label}`, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffd54f',
        stroke: '#000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10);
    this.worldGroup.add(this.goalRing);
    this.worldGroup.add(this.goalLabel);

    // Captive Allies
    for (const al of ch.allies) {
      const cont = this.add.container(al.x, al.y).setDepth(25);
      const sp = this.add.sprite(0, 0, `${al.heroId}_sheet`, 0).setScale(0.75);
      if (this.anims.exists(`${al.heroId}_idle`)) sp.play(`${al.heroId}_idle`);
      const lbl = this.add
        .text(0, -48, `🆘 ${al.name}`, { fontSize: '11px', fontStyle: 'bold', color: '#8bf5b5', stroke: '#000', strokeThickness: 3 })
        .setOrigin(0.5);
      cont.add([sp, lbl]);
      this.worldGroup.add(cont);
      this.allies.push({
        id: al.id,
        name: al.name,
        spriteKey: al.heroId,
        x: al.x,
        y: al.y,
        hp: 1600,
        maxHp: 1600,
        atk: 125,
        rescued: false,
        attackCdMs: 500,
        container: cont,
        sprite: sp,
        label: lbl,
      });
    }

    // Spawn 3-Hero Party from player's squad (prefer Gajah Mada / Tanks / Healers)
    const squadIds = save.formation.filter((id): id is string => Boolean(id && HERO_MAP[id] && save.roster[id]));
    const partyIds = squadIds.slice(0, 3);
    if (partyIds.length === 0) partyIds.push('cmd_nusantara');
    this.activeHeroIdx = 0;

    partyIds.forEach((heroId, idx) => {
      const def = HERO_MAP[heroId];
      const owned = save.roster[heroId];
      if (!def || !owned) return;
      const stats = getHeroStats(def, owned);
      const px = ch.playerStart.x - idx * 38;
      const py = ch.playerStart.y + (idx === 1 ? -46 : idx === 2 ? 46 : 0);

      const cont = this.add.container(px, py).setDepth(30 + Math.round(py));
      const shadow = this.add.ellipse(0, 38, 48, 15, 0x000000, 0.44);
      const sp = this.add.sprite(0, 0, `${def.spriteKey}_sheet`, 0).setScale(0.8);
      if (this.anims.exists(`${def.spriteKey}_idle`)) sp.play(`${def.spriteKey}_idle`);
      const bg = this.add.rectangle(0, -50, 52, 7, 0x100d0a, 0.9);
      const fill = this.add.rectangle(-25, -50, 50, 5, 0x38c775).setOrigin(0, 0.5);
      cont.add([shadow, sp, bg, fill]);
      this.worldGroup.add(cont);

      this.party.push({
        idx,
        heroId: def.id,
        name: def.name,
        spriteKey: def.spriteKey,
        role: def.role,
        x: px,
        y: py,
        hp: stats.maxHp * 1.35,
        maxHp: Math.round(stats.maxHp * 1.35),
        atk: stats.atk,
        defense: stats.defense,
        range: Math.max(92, def.range * 0.85),
        atkSpeed: def.atkSpeed,
        moveSpeed: 225,
        energy: 35,
        attackCdMs: 0,
        dashCdMs: 0,
        dashTimeMs: 0,
        dashVx: 0,
        dashVy: 0,
        invulnMs: 0,
        alive: true,
        projectileVfx: def.projectileVfx,
        hitVfx: def.hitVfx,
        ultimate: def.ultimate,
        container: cont,
        sprite: sp,
        hpFill: fill,
      });
    });

    // Spawn Enemies
    for (const es of ch.enemies) {
      this.spawnDynamicEnemy(es.enemyId, es.level, es.x, es.y, Boolean(es.isBoss), Boolean(es.protectedByTotems), es.id);
    }

    // Fog of War overlay (drawn in screen/world space centered on active hero)
    if (ch.fogRadius) {
      this.fogGraphics = this.add.graphics().setDepth(650);
    }
  }

  private spawnDynamicEnemy(
    enemyId: string,
    level: number,
    x: number,
    y: number,
    isBoss = false,
    protectedByTotems = false,
    id = `dyn_${Math.random()}`
  ): void {
    const def = ENEMY_MAP[enemyId];
    if (!def) return;
    const mult = 1 + (level - 1) * 0.13;
    const maxHp = Math.round(def.baseHp * mult * (isBoss ? 1.45 : 0.88));
    const atk = Math.round(def.baseAtk * mult * (isBoss ? 1.05 : 0.85));
    const defense = Math.round(def.baseDef * mult);

    const cont = this.add.container(x, y).setDepth(30 + Math.round(y));
    const shadow = this.add.ellipse(0, 38, isBoss ? 68 : 46, 16, 0x000000, 0.44);
    const sp = this.add.sprite(0, 0, `${def.spriteKey}_sheet`, 0).setScale(isBoss ? 1.05 : 0.78);
    if (this.anims.exists(`${def.spriteKey}_idle`)) sp.play(`${def.spriteKey}_idle`);
    const bw = isBoss ? 72 : 48;
    const bg = this.add.rectangle(0, isBoss ? -60 : -48, bw + 2, 7, 0x100d0a, 0.9);
    const fill = this.add.rectangle(-bw / 2, isBoss ? -60 : -48, bw, 5, isBoss ? 0xff4757 : 0xe05347).setOrigin(0, 0.5);
    cont.add([shadow, sp, bg, fill]);
    if (isBoss) {
      const crown = this.add
        .text(0, -74, `👑 ${def.name}`, { fontSize: '12px', fontStyle: 'bold', color: '#ffd54f', stroke: '#000', strokeThickness: 3 })
        .setOrigin(0.5);
      cont.add(crown);
    }
    this.worldGroup.add(cont);

    this.enemies.push({
      id,
      defId: def.id,
      name: def.name,
      spriteKey: def.spriteKey,
      isBoss,
      protectedByTotems,
      x,
      y,
      hp: maxHp,
      maxHp,
      atk,
      defense,
      range: Math.max(76, def.range * 0.78),
      moveSpeed: def.moveSpeed * 0.92,
      attackCdMs: 400 + Math.random() * 400,
      stunMs: 0,
      alive: true,
      projectileVfx: def.projectileVfx,
      hitVfx: def.hitVfx,
      container: cont,
      sprite: sp,
      hpFill: fill,
    });
  }

  public update(time: number, rawDelta: number): void {
    if (!this.active || !this.chapter || this.pausedForDialogue || this.ended) return;
    const dt = Math.min(rawDelta, 45);
    this.elapsedMs += dt;

    // Keyboard shortcuts
    if (this.keys.SPACE && Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) this.triggerAttack();
    if (this.keys.SHIFT && Phaser.Input.Keyboard.JustDown(this.keys.SHIFT)) this.triggerDash();
    if (this.keys.E && Phaser.Input.Keyboard.JustDown(this.keys.E)) this.triggerInteract();
    if (this.keys.Q && Phaser.Input.Keyboard.JustDown(this.keys.Q)) this.triggerUltimate();
    if (this.keys.ONE && Phaser.Input.Keyboard.JustDown(this.keys.ONE)) this.switchActiveHero(0);
    if (this.keys.TWO && Phaser.Input.Keyboard.JustDown(this.keys.TWO)) this.switchActiveHero(1);
    if (this.keys.THREE && Phaser.Input.Keyboard.JustDown(this.keys.THREE)) this.switchActiveHero(2);

    // Ensure active hero is alive
    let leader = this.party[this.activeHeroIdx];
    if (!leader || !leader.alive) {
      const nextAlive = this.party.find((m) => m.alive);
      if (!nextAlive) {
        this.finishChapter(false);
        return;
      }
      this.switchActiveHero(nextAlive.idx);
      leader = nextAlive;
    }

    // 1. Move Active Hero (Joystick + Keyboard)
    let mx = this.joyX;
    let my = this.joyY;
    if (this.cursors?.left.isDown || this.keys.A?.isDown) mx -= 1;
    if (this.cursors?.right.isDown || this.keys.D?.isDown) mx += 1;
    if (this.cursors?.up.isDown || this.keys.W?.isDown) my -= 1;
    if (this.cursors?.down.isDown || this.keys.S?.isDown) my += 1;

    const mag = Math.hypot(mx, my);
    if (mag > 0.08) {
      mx /= mag;
      my /= mag;
      this.lastDirX = mx;
      this.lastDirY = my;
    }

    // Cooldowns & Dash
    for (const m of this.party) {
      if (!m.alive) continue;
      if (m.attackCdMs > 0) m.attackCdMs -= dt;
      if (m.dashCdMs > 0) m.dashCdMs -= dt;
      if (m.invulnMs > 0) m.invulnMs -= dt;
    }

    let stepX = 0;
    let stepY = 0;
    const chillMult = this.frostLevel >= 60 ? 0.72 : 1.0;
    if (leader.dashTimeMs > 0) {
      leader.dashTimeMs -= dt;
      stepX = (leader.dashVx * dt) / 1000;
      stepY = (leader.dashVy * dt) / 1000;
    } else if (mag > 0.08) {
      stepX = (mx * leader.moveSpeed * chillMult * dt) / 1000;
      stepY = (my * leader.moveSpeed * chillMult * dt) / 1000;
    }

    // Persia Dynamic Sandstorm wind drift
    if (this.chapter.sandstormPushX && leader.dashTimeMs <= 0) {
      stepX += (this.chapter.sandstormPushX * dt) / 1000;
    }

    if (stepX !== 0 || stepY !== 0) {
      if (Math.abs(stepX) > 0.2) leader.sprite.setFlipX(stepX < 0);
      this.moveWithCollision(leader, stepX, stepY, true);
    }

    // 2. Companion AI (Follow leader + attack nearby enemies + Support auto-heal!)
    for (const comp of this.party) {
      if (!comp.alive || comp.idx === this.activeHeroIdx) continue;
      const nearEnemy = this.findNearestEnemy(comp.x, comp.y, 320);
      if (nearEnemy) {
        const d = Phaser.Math.Distance.Between(comp.x, comp.y, nearEnemy.x, nearEnemy.y);
        comp.sprite.setFlipX(nearEnemy.x < comp.x);
        if (d > comp.range) {
          const ang = Phaser.Math.Angle.Between(comp.x, comp.y, nearEnemy.x, nearEnemy.y);
          this.moveWithCollision(comp, Math.cos(ang) * comp.moveSpeed * 0.85 * (dt / 1000), Math.sin(ang) * comp.moveSpeed * 0.85 * (dt / 1000), false);
        } else if (comp.attackCdMs <= 0) {
          this.performHeroAttack(comp);
        }
      } else {
        const dLead = Phaser.Math.Distance.Between(comp.x, comp.y, leader.x, leader.y);
        if (dLead > 72) {
          const ang = Phaser.Math.Angle.Between(comp.x, comp.y, leader.x, leader.y);
          comp.sprite.setFlipX(leader.x < comp.x);
          this.moveWithCollision(comp, Math.cos(ang) * comp.moveSpeed * 0.92 * (dt / 1000), Math.sin(ang) * comp.moveSpeed * 0.92 * (dt / 1000), false);
        }
      }
      // Support companion passively heals leader if below 75% HP
      if (comp.role === 'Support' && comp.attackCdMs <= 0 && leader.hp < leader.maxHp * 0.78) {
        comp.attackCdMs = 2400;
        const heal = Math.round(comp.atk * 1.4);
        leader.hp = Math.min(leader.maxHp, leader.hp + heal);
        this.updatePartyBar(leader);
        this.spawnFloatingText(leader.x, leader.y - 44, `+${heal}`, '#52f294', 15);
        this.spawnVfx(leader.x, leader.y, 'fx_heal', 0.65);
      }
    }

    // 3. Rescue & AI for Captive Allies
    for (const al of this.allies) {
      if (!al.rescued && Phaser.Math.Distance.Between(leader.x, leader.y, al.x, al.y) <= 95) {
        al.rescued = true;
        al.label.setText(`🛡️ ${al.name}`);
        soundEngine.play('rally_cry');
        this.spawnFloatingText(al.x, al.y - 54, 'RESCUED!', '#8bf5b5', 16);
      }
      if (al.rescued) {
        al.attackCdMs -= dt;
        const nearE = this.findNearestEnemy(al.x, al.y, 340);
        if (nearE) {
          const d = Phaser.Math.Distance.Between(al.x, al.y, nearE.x, nearE.y);
          al.sprite.setFlipX(nearE.x < al.x);
          if (d > 82) {
            const ang = Phaser.Math.Angle.Between(al.x, al.y, nearE.x, nearE.y);
            al.x += Math.cos(ang) * 155 * (dt / 1000);
            al.y += Math.sin(ang) * 155 * (dt / 1000);
            al.container.setPosition(al.x, al.y);
          } else if (al.attackCdMs <= 0) {
            al.attackCdMs = 1100;
            this.damageEnemy(nearE, al.atk, false);
            this.spawnVfx(nearE.x, nearE.y, 'fx_slash', 0.65);
          }
        }
      }
    }

    // 4. Enemy AI
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.stunMs > 0) {
        e.stunMs -= dt;
        continue;
      }
      e.attackCdMs -= dt;
      const target = this.findNearestPartyMember(e.x, e.y);
      if (!target) continue;
      const dist = Phaser.Math.Distance.Between(e.x, e.y, target.x, target.y);
      if (dist > 460 && !e.isBoss) continue; // Aggro range

      e.sprite.setFlipX(target.x > e.x); // Enemy sheets default facing left
      if (dist > e.range) {
        const ang = Phaser.Math.Angle.Between(e.x, e.y, target.x, target.y);
        const nx = e.x + Math.cos(ang) * e.moveSpeed * (dt / 1000);
        const ny = e.y + Math.sin(ang) * e.moveSpeed * (dt / 1000);
        if (!this.isBlocked(nx, ny, 22)) {
          e.x = nx;
          e.y = ny;
          e.container.setPosition(e.x, e.y);
          e.container.setDepth(30 + Math.round(e.y));
        }
      } else if (e.attackCdMs <= 0) {
        e.attackCdMs = e.isBoss ? 1150 : 1250;
        const atkAnim = `${e.spriteKey}_attack`;
        if (this.anims.exists(atkAnim)) {
          e.sprite.play(atkAnim);
          e.sprite.once('animationcomplete', () => {
            if (e.alive && this.anims.exists(`${e.spriteKey}_idle`)) e.sprite.play(`${e.spriteKey}_idle`);
          });
        }
        this.damagePartyMember(target, e.atk);
        this.spawnVfx(target.x, target.y, e.hitVfx, 0.68);
      }
    }

    // 5. Update Barrels -> Pressure Plate Switches & Step-on Switches
    for (const sw of this.switches) {
      if (sw.requiresBarrel) {
        const held = this.barrels.some((b) => Phaser.Math.Distance.Between(b.x, b.y, sw.x, sw.y) <= 44);
        if (held !== sw.activated) {
          sw.activated = held;
          sw.plate.setFillStyle(held ? 0x38c775 : 0x2a2018, 0.9);
          if (held) {
            soundEngine.play('buff');
            haptics.light();
            this.checkGates();
          }
        }
      }
    }

    // 6. Spike Traps & Poison Zones
    for (const tr of this.traps) {
      const cycle = (this.elapsedMs + tr.phaseOffsetMs) % tr.periodMs;
      const isUp = cycle < tr.periodMs * 0.45;
      if (isUp !== tr.active) {
        tr.active = isUp;
        tr.sprite.setAlpha(isUp ? 1.0 : 0.35);
        tr.ring.setFillStyle(0xe05347, isUp ? 0.38 : 0.1);
      }
      if (isUp && leader.invulnMs <= 0 && Phaser.Math.Distance.Between(leader.x, leader.y, tr.x, tr.y) <= 32) {
        leader.invulnMs = 650;
        this.damagePartyMember(leader, Math.round(leader.maxHp * 0.12));
        this.spawnVfx(leader.x, leader.y, 'fx_spike_snap', 0.75);
      }
    }

    this.poisonTickMs += dt;
    if (this.poisonTickMs >= 1000) {
      this.poisonTickMs = 0;
      for (const pz of this.chapter.poisonZones) {
        if (
          leader.x >= pz.x &&
          leader.x <= pz.x + pz.w &&
          leader.y >= pz.y &&
          leader.y <= pz.y + pz.h &&
          leader.invulnMs <= 0
        ) {
          this.damagePartyMember(leader, Math.round(leader.maxHp * 0.06), true);
        }
      }
    }

    // 6b. Greece Frost Meter & Campfire Warmth
    if (this.chapter.frostRate && this.chapter.frostRate > 0) {
      const nearFire = this.campfires.some(
        (cf) => Phaser.Math.Distance.Between(leader.x, leader.y, cf.x, cf.y) <= cf.radius
      );
      if (nearFire) {
        this.frostLevel = Math.max(0, this.frostLevel - 38 * (dt / 1000));
        if (leader.hp < leader.maxHp) {
          leader.hp = Math.min(leader.maxHp, leader.hp + leader.maxHp * 0.03 * (dt / 1000));
          this.updatePartyBar(leader);
        }
      } else {
        this.frostLevel = Math.min(100, this.frostLevel + this.chapter.frostRate * (dt / 1000));
      }
      if (this.frostLevel >= 100) {
        this.frostTickMs += dt;
        if (this.frostTickMs >= 1000) {
          this.frostTickMs = 0;
          this.damagePartyMember(leader, Math.round(leader.maxHp * 0.06), false);
          this.spawnFloatingText(leader.x, leader.y - 54, '❄️ FROZEN!', '#81ecec', 14);
        }
      }
    }

    // 6c. Persia Watchtower Sweeping Vision Cones & Stealth Alarm
    for (const wt of this.watchtowers) {
      if (!wt.alive) continue;
      wt.angle += wt.sweepSpeed * (dt / 1000);
      if (wt.alarmCdMs > 0) wt.alarmCdMs -= dt;

      wt.coneGfx.clear();
      const coneSpread = 0.38;
      const isAlert = wt.alarmCdMs > 3000;
      wt.coneGfx.fillStyle(isAlert ? 0xff2e43 : 0xff5e57, isAlert ? 0.38 : 0.25);
      wt.coneGfx.lineStyle(2, isAlert ? 0xff9c94 : 0xffd54f, 0.85);
      wt.coneGfx.beginPath();
      wt.coneGfx.moveTo(wt.x, wt.y);
      wt.coneGfx.arc(wt.x, wt.y, wt.visionRange, wt.angle - coneSpread, wt.angle + coneSpread, false);
      wt.coneGfx.closePath();
      wt.coneGfx.fillPath();
      wt.coneGfx.strokePath();

      // Detect leader inside vision cone (dashing passes unseen!)
      if (wt.alarmCdMs <= 0 && leader.invulnMs <= 0) {
        const d = Phaser.Math.Distance.Between(wt.x, wt.y, leader.x, leader.y);
        if (d <= wt.visionRange) {
          const angToLeader = Phaser.Math.Angle.Between(wt.x, wt.y, leader.x, leader.y);
          const diff = Math.abs(Phaser.Math.Angle.Wrap(angToLeader - wt.angle));
          if (diff <= coneSpread) {
            wt.alarmCdMs = 5500;
            soundEngine.play('boss_horn');
            haptics.heavy();
            this.cameras.main.shake(180, 0.006);
            this.spawnFloatingText(wt.x, wt.y - 60, '🚨 ALARM! AMBUSH!', '#ff5e57', 17);
            this.spawnDynamicEnemy('enemy_assassin', (this.chapter.chapterNum || 1) + 1, wt.x + 65, wt.y + 40);
          }
        }
      }
    }

    // 6d. Egypt Tomb Curse Drain & Sun Pillar Recovery
    if (this.chapter.curseDrainPct && this.chapter.curseDrainPct > 0) {
      const inSun = this.sunPillars.some(
        (sp) => Phaser.Math.Distance.Between(leader.x, leader.y, sp.x, sp.y) <= sp.radius
      );
      if (inSun) {
        if (leader.hp < leader.maxHp) {
          leader.hp = Math.min(leader.maxHp, leader.hp + leader.maxHp * 0.035 * (dt / 1000));
          this.updatePartyBar(leader);
        }
      } else {
        this.curseTickMs += dt;
        if (this.curseTickMs >= 1350) {
          this.curseTickMs = 0;
          this.damagePartyMember(leader, Math.round(leader.maxHp * this.chapter.curseDrainPct), true);
        }
      }
    }

    // 6e. Egypt Undead Tombstone Spawners
    const aliveEnemyCount = this.enemies.filter((e) => e.alive).length;
    for (const spw of this.spawners) {
      if (!spw.alive) continue;
      spw.timerMs -= dt;
      if (spw.timerMs <= 0) {
        spw.timerMs = spw.intervalMs;
        if (aliveEnemyCount < 11) {
          this.spawnVfx(spw.x, spw.y, 'fx_necro_raise', 0.85);
          this.spawnDynamicEnemy(spw.enemyId, spw.level, spw.x + (Math.random() * 60 - 30), spw.y + 38);
        }
      }
    }

    // 6f. Rome Incoming Artillery Telegraphs
    if (this.chapter.artilleryIntervalMs && this.chapter.artilleryIntervalMs > 0) {
      this.artilleryTimerMs -= dt;
      if (this.artilleryTimerMs <= 0) {
        this.artilleryTimerMs = this.chapter.artilleryIntervalMs;
        this.launchArtilleryStrike(
          Phaser.Math.Clamp(leader.x + (Math.random() * 90 - 45), 100, this.chapter.mapWidth - 100),
          Phaser.Math.Clamp(leader.y + (Math.random() * 90 - 45), 100, this.chapter.mapHeight - 100)
        );
      }
    }

    // 7. Fog of War redraw around leader
    if (this.fogGraphics && this.chapter.fogRadius) {
      this.fogGraphics.clear();
      this.fogGraphics.lineStyle(460, 0x0b0e0b, 0.78);
      this.fogGraphics.strokeCircle(leader.x, leader.y, this.chapter.fogRadius + 230);
    }

    // 8. Check Goal Completion
    const bossAlive = this.enemies.some((e) => e.isBoss && e.alive);
    if (this.goalRing) {
      this.goalRing.setStrokeStyle(3, bossAlive && this.chapter.mustDefeatBoss ? 0xe05347 : 0x52f294, 0.95);
    }
    if (
      Phaser.Math.Distance.Between(leader.x, leader.y, this.chapter.goalPoint.x, this.chapter.goalPoint.y) <= 56
    ) {
      if (this.chapter.mustDefeatBoss && bossAlive) {
        // Still need to defeat the Boss!
      } else {
        this.finishChapter(true);
        return;
      }
    }

    if (time - this.lastHudEmit > 90) {
      this.lastHudEmit = time;
      this.emitHud(false);
    }
  }

  private moveWithCollision(unit: PartyMember, dx: number, dy: number, canPushBarrels: boolean): void {
    if (!this.chapter) return;
    const nx = Phaser.Math.Clamp(unit.x + dx, 48, this.chapter.mapWidth - 48);
    const ny = Phaser.Math.Clamp(unit.y + dy, 48, this.chapter.mapHeight - 48);

    // Sokoban barrel push check (slides farther on Greece ice!)
    if (canPushBarrels) {
      const slideMult = this.chapter.iceSlippery ? 2.15 : 1.15;
      for (const b of this.barrels) {
        if (Phaser.Math.Distance.Between(nx, ny, b.x, b.y) < 42) {
          const bnx = Phaser.Math.Clamp(b.x + dx * slideMult, 64, this.chapter.mapWidth - 64);
          const bny = Phaser.Math.Clamp(b.y + dy * slideMult, 64, this.chapter.mapHeight - 64);
          if (!this.isBlocked(bnx, bny, 24)) {
            b.x = bnx;
            b.y = bny;
            b.sprite.setPosition(b.x, b.y);
          } else {
            return; // Barrel blocked by wall
          }
        }
      }
    }

    if (!this.isBlocked(nx, unit.y, 20)) unit.x = nx;
    if (!this.isBlocked(unit.x, ny, 20)) unit.y = ny;
    unit.container.setPosition(unit.x, unit.y);
    unit.container.setDepth(30 + Math.round(unit.y));
  }

  private isBlocked(x: number, y: number, r: number): boolean {
    for (const w of this.walls) {
      if (w.destroyed || w.kind === 'illusion') continue;
      if (x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h) {
        return true;
      }
    }
    for (const g of this.gates) {
      if (g.opened) continue;
      if (x + r > g.x && x - r < g.x + g.w && y + r > g.y && y - r < g.y + g.h) {
        return true;
      }
    }
    return false;
  }

  private performHeroAttack(hero: PartyMember): void {
    hero.attackCdMs = Math.round(850 / hero.atkSpeed);
    const atkAnim = `${hero.spriteKey}_attack`;
    if (this.anims.exists(atkAnim)) {
      hero.sprite.play(atkAnim);
      hero.sprite.once('animationcomplete', () => {
        if (hero.alive && this.anims.exists(`${hero.spriteKey}_idle`)) hero.sprite.play(`${hero.spriteKey}_idle`);
      });
    }

    // 1. Smash nearby destructible barricades
    for (const w of this.walls) {
      if (w.destructible && !w.destroyed) {
        const cx = w.x + w.w / 2;
        const cy = w.y + w.h / 2;
        if (Phaser.Math.Distance.Between(hero.x, hero.y, cx, cy) <= hero.range + 42) {
          w.hp -= hero.atk;
          soundEngine.play('sword_clash');
          this.spawnVfx(cx, cy, 'fx_slash', 0.8);
          if (w.hp <= 0) {
            w.destroyed = true;
            w.obj.destroy();
            soundEngine.play('catapult_explosion');
            this.spawnVfx(cx, cy, 'fx_explosion', 0.9);
          }
          return;
        }
      }
    }

    // 2. Attack nearby Boss Totem or Persia Watchtower
    for (const tot of this.totems) {
      if (tot.alive && Phaser.Math.Distance.Between(hero.x, hero.y, tot.x, tot.y) <= hero.range + 30) {
        hero.sprite.setFlipX(tot.x < hero.x);
        hero.energy = Math.min(100, hero.energy + 18);
        soundEngine.play('sword_clash');
        this.damageTotem(tot, hero.atk);
        this.spawnVfx(tot.x, tot.y, hero.hitVfx, 0.78);
        return;
      }
    }
    for (const wt of this.watchtowers) {
      if (wt.alive && Phaser.Math.Distance.Between(hero.x, hero.y, wt.x, wt.y) <= hero.range + 36) {
        hero.sprite.setFlipX(wt.x < hero.x);
        hero.energy = Math.min(100, hero.energy + 18);
        wt.hp = Math.max(0, wt.hp - hero.atk);
        wt.hpFill.width = Math.max(0, 52 * (wt.hp / wt.maxHp));
        soundEngine.play('sword_clash');
        this.spawnVfx(wt.x, wt.y, hero.hitVfx, 0.8);
        this.spawnFloatingText(wt.x, wt.y - 46, `${hero.atk}`, '#ffd54f', 15);
        if (wt.hp <= 0) {
          wt.alive = false;
          wt.coneGfx.clear();
          wt.coneGfx.destroy();
          wt.container.destroy();
          soundEngine.play('catapult_explosion');
          this.spawnVfx(wt.x, wt.y, 'fx_explosion', 1.0);
          this.spawnFloatingText(wt.x, wt.y - 52, '💥 TOWER DESTROYED!', '#52f294', 16);
        }
        return;
      }
    }

    for (const spw of this.spawners) {
      if (spw.alive && Phaser.Math.Distance.Between(hero.x, hero.y, spw.x, spw.y) <= hero.range + 34) {
        hero.sprite.setFlipX(spw.x < hero.x);
        hero.energy = Math.min(100, hero.energy + 18);
        spw.hp = Math.max(0, spw.hp - hero.atk);
        spw.hpFill.width = Math.max(0, 52 * (spw.hp / spw.maxHp));
        soundEngine.play('sword_clash');
        this.spawnVfx(spw.x, spw.y, hero.hitVfx, 0.8);
        this.spawnFloatingText(spw.x, spw.y - 44, `${hero.atk}`, '#8bf5b5', 15);
        if (spw.hp <= 0) {
          spw.alive = false;
          spw.container.destroy();
          soundEngine.play('catapult_explosion');
          this.spawnVfx(spw.x, spw.y, 'fx_explosion', 1.0);
          this.spawnFloatingText(spw.x, spw.y - 54, '💥 SPAWNER DESTROYED!', '#52f294', 16);
        }
        return;
      }
    }

    // 3. Attack nearest enemy
    const target = this.findNearestEnemy(hero.x, hero.y, hero.range + 35);
    if (!target) {
      soundEngine.play('sword_clash');
      this.spawnVfx(hero.x + this.lastDirX * 42, hero.y + this.lastDirY * 42, 'fx_slash', 0.65);
      return;
    }

    hero.sprite.setFlipX(target.x < hero.x);
    hero.energy = Math.min(100, hero.energy + 18);
    const isCrit = Math.random() < 0.22;
    const dmg = Math.round(hero.atk * (isCrit ? 1.55 : 1.0));
    soundEngine.play(hero.projectileVfx ? 'arrow_shot' : 'sword_clash');
    this.damageEnemy(target, dmg, isCrit);
    this.spawnVfx(target.x, target.y, hero.hitVfx, 0.75);
  }

  private activateSwitch(sw: FieldSwitch): void {
    const seqGate = this.gates.find((g) => !g.opened && g.sequenceOrder?.includes(sw.id));
    if (seqGate && seqGate.sequenceOrder) {
      const expectedId = seqGate.sequenceOrder[this.sequenceProgress.length];
      if (sw.id === expectedId) {
        sw.activated = true;
        sw.plate.setFillStyle(0x38c775, 0.92);
        this.sequenceProgress.push(sw.id);
        soundEngine.play('buff');
        haptics.light();
        this.spawnFloatingText(sw.x, sw.y - 34, `✓ RUNE ${this.sequenceProgress.length}/${seqGate.sequenceOrder.length}`, '#52f294', 15);
        this.checkGates();
      } else {
        // Wrong sequence! Reset + Ambush!
        soundEngine.play('defeat');
        haptics.heavy();
        this.sequenceProgress = [];
        for (const s of this.switches) {
          if (!s.requiresBarrel) {
            s.activated = false;
            s.plate.setFillStyle(0x2a2018, 0.88);
          }
        }
        this.spawnFloatingText(sw.x, sw.y - 38, '✕ WRONG ORDER! AMBUSH!', '#ff5e57', 16);
        this.spawnDynamicEnemy('raider', this.chapter?.chapterNum || 1, sw.x + 70, sw.y);
      }
      return;
    }

    sw.activated = true;
    sw.plate.setFillStyle(0x38c775, 0.92);
    soundEngine.play('buff');
    haptics.light();
    this.spawnFloatingText(sw.x, sw.y - 34, '✓ ACTIVATED!', '#52f294', 15);
    this.checkGates();
  }

  private checkGates(): void {
    for (const g of this.gates) {
      if (g.opened) continue;
      const allOn = g.requiredSwitchIds.every(
        (id) => this.switches.find((s) => s.id === id)?.activated
      );
      if (allOn) {
        g.opened = true;
        g.obj.destroy();
        soundEngine.play('victory');
        haptics.success();
        this.cameras.main.shake(180, 0.006);
        this.spawnVfx(g.x + g.w / 2, g.y + g.h / 2, 'fx_explosion', 1.1);
        this.spawnFloatingText(g.x + g.w / 2, g.y, '🔓 GATE OPENED!', '#ffd54f', 19);
      }
    }
  }

  private damageTotem(tot: FieldTotem, dmg: number): void {
    if (!tot.alive) return;
    tot.hp = Math.max(0, tot.hp - dmg);
    tot.hpFill.width = Math.max(0, 54 * (tot.hp / tot.maxHp));
    this.spawnFloatingText(tot.x, tot.y - 44, `${dmg}`, '#e0aaff', 15);
    if (tot.hp <= 0) {
      tot.alive = false;
      tot.container.destroy();
      soundEngine.play('catapult_explosion');
      haptics.medium();
      this.spawnVfx(tot.x, tot.y, 'fx_explosion', 1.0);
      const left = this.totems.filter((t) => t.alive).length;
      this.spawnFloatingText(
        tot.x,
        tot.y - 54,
        left === 0 ? '💥 BOSS SHIELD BROKEN!' : `🔮 ${left} TOTEM LEFT!`,
        '#ffd54f',
        17
      );
    }
  }

  private damageEnemy(e: FieldEnemy, rawDmg: number, isCrit: boolean): void {
    if (!e.alive) return;
    const totemsAlive = e.protectedByTotems && this.totems.some((t) => t.alive);
    const shieldMult = totemsAlive ? 0.15 : 1.0;
    const mitigation = 100 / (100 + e.defense * 0.55);
    const dmg = Math.max(10, Math.round(rawDmg * mitigation * shieldMult));
    e.hp = Math.max(0, e.hp - dmg);
    const bw = e.isBoss ? 72 : 48;
    e.hpFill.width = Math.max(0, bw * (e.hp / e.maxHp));
    e.sprite.setTint(totemsAlive ? 0xb565e8 : 0xff7777);
    this.time.delayedCall(90, () => {
      if (e.alive) e.sprite.clearTint();
    });
    this.spawnFloatingText(
      e.x,
      e.y - 44,
      totemsAlive ? `🛡️ ${dmg} (Destroy Totems!)` : isCrit ? `${dmg}!` : `${dmg}`,
      totemsAlive ? '#e0aaff' : isCrit ? '#ffd54f' : '#ffffff',
      totemsAlive ? 13 : isCrit ? 19 : 15
    );
    if (e.hp <= 0) {
      e.alive = false;
      e.container.destroy();
      soundEngine.play(e.isBoss ? 'victory' : 'sword_clash');
      this.spawnVfx(e.x, e.y, e.isBoss ? 'fx_explosion' : 'fx_dust_step', e.isBoss ? 1.2 : 0.85);
      if (e.isBoss && this.chapter?.mustDefeatBoss) {
        this.spawnFloatingText(e.x, e.y - 60, '👑 BOSS DEFEATED! Go to Flag!', '#52f294', 18);
      }
    }
  }

  private damagePartyMember(m: PartyMember, rawDmg: number, isPoison = false): void {
    if (!m.alive || m.invulnMs > 0) return;
    const mitigation = isPoison ? 1 : 100 / (100 + m.defense * 0.65);
    const dmg = Math.max(8, Math.round(rawDmg * mitigation));
    m.hp = Math.max(0, m.hp - dmg);
    m.energy = Math.min(100, m.energy + 10);
    this.updatePartyBar(m);
    m.sprite.setTint(isPoison ? 0x66ff66 : 0xff7777);
    this.time.delayedCall(90, () => {
      if (m.alive) m.sprite.clearTint();
    });
    this.spawnFloatingText(m.x, m.y - 44, `-${dmg}`, isPoison ? '#69f0ae' : '#ff7b72', 14);
    if (m.hp <= 0) {
      m.alive = false;
      m.container.setVisible(false);
    }
  }

  private updatePartyBar(m: PartyMember): void {
    m.hpFill.width = Math.max(0, 50 * (m.hp / m.maxHp));
  }

  private findNearestEnemy(x: number, y: number, maxRange: number): FieldEnemy | null {
    let best: FieldEnemy | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Phaser.Math.Distance.Between(x, y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private findNearestPartyMember(x: number, y: number): PartyMember | null {
    let best: PartyMember | null = null;
    let bestD = Infinity;
    for (const m of this.party) {
      if (!m.alive) continue;
      const d = Phaser.Math.Distance.Between(x, y, m.x, m.y);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }

  private launchArtilleryStrike(tx: number, ty: number): void {
    const ring = this.add
      .circle(tx, ty, 64, 0xff4757, 0.16)
      .setStrokeStyle(3, 0xff5e57, 0.92)
      .setDepth(15);
    const warn = this.add.text(tx, ty, '☄️', { fontSize: '20px' }).setOrigin(0.5).setDepth(16);
    this.fxGroup.add(ring);
    this.fxGroup.add(warn);
    this.tweens.add({
      targets: ring,
      scaleX: 1.08,
      scaleY: 1.08,
      alpha: 0.45,
      duration: 1200,
      onComplete: () => {
        ring.destroy();
        warn.destroy();
        if (!this.active || this.ended) return;
        soundEngine.play('catapult_explosion');
        this.cameras.main.shake(140, 0.004);
        this.spawnVfx(tx, ty, 'fx_explosion', 1.05);
        for (const m of this.party) {
          if (m.alive && Phaser.Math.Distance.Between(m.x, m.y, tx, ty) <= 68) {
            this.damagePartyMember(m, Math.round(m.maxHp * 0.16), false);
          }
        }
      },
    });
  }

  private spawnVfx(x: number, y: number, fxKey: string, scale = 0.8): void {
    if (!this.textures.exists(fxKey)) return;
    const sp = this.add.sprite(x, y, fxKey, 0).setScale(scale).setDepth(700);
    this.fxGroup.add(sp);
    if (this.anims.exists(`${fxKey}_play`)) {
      sp.play(`${fxKey}_play`);
      sp.once('animationcomplete', () => sp.destroy());
    } else {
      this.time.delayedCall(260, () => sp.destroy());
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, size: number): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color,
        stroke: '#000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(820);
    this.fxGroup.add(t);
    this.tweens.add({
      targets: t,
      y: y - 34,
      alpha: 0,
      duration: 700,
      onComplete: () => t.destroy(),
    });
  }

  private finishChapter(victory: boolean): void {
    if (this.ended || !this.chapter) return;
    this.ended = true;
    this.active = false;
    soundEngine.play(victory ? 'victory' : 'defeat');
    if (victory) haptics.success();

    const result: ChronicleRunResult = {
      victory,
      chapterId: this.chapter.id,
      faction: this.chapter.faction,
      chapterNum: this.chapter.chapterNum,
      title: this.chapter.title,
      rewardGold: (victory ? this.chapter.rewardGold : Math.round(this.chapter.rewardGold * 0.2)) + this.bonusGold,
      rewardGems: (victory ? this.chapter.rewardGems : 0) + this.bonusGems,
      rewardShards: victory ? this.chapter.rewardShards : Math.round(this.chapter.rewardShards * 0.2),
      chestsLooted: this.chestsLooted,
      tabletsRead: this.tabletsRead,
      relicUnlocked: victory ? this.chapter.relicReward : undefined,
      outroDialogue: victory ? this.chapter.outroDialogue : [],
    };
    window.dispatchEvent(new CustomEvent('citadel:chronicles-ended', { detail: result }));
  }

  private emitDialogue(lines: DialogueLine[], source: string): void {
    window.dispatchEvent(new CustomEvent('citadel:chronicles-dialogue', { detail: { lines, source } }));
  }

  private emitHud(force: boolean): void {
    if (!force && !this.active) return;
    const ch = this.chapter;
    const leader = this.party[this.activeHeroIdx];
    window.dispatchEvent(
      new CustomEvent('citadel:chronicles-hud', {
        detail: {
          active: this.active,
          chapterNum: ch?.chapterNum || 1,
          title: ch?.title || '',
          objective: ch?.objectiveText || '',
          hasPuzzle: Boolean(ch && (ch.barrels.length > 0 || ch.switches.length > 0)),
          hasFrost: Boolean(ch && ch.frostRate && ch.frostRate > 0),
          frostLevel: Math.round(this.frostLevel),
          hasSandstorm: Boolean(ch && ch.sandstormPushX),
          activeTowers: this.watchtowers.filter((w) => w.alive).length,
          hasCurse: Boolean(ch && ch.curseDrainPct),
          activeSpawners: this.spawners.filter((s) => s.alive).length,
          hasArtillery: Boolean(ch && ch.artilleryIntervalMs),
          activeHeroIdx: this.activeHeroIdx,
          minimap: ch
            ? {
                w: ch.mapWidth,
                h: ch.mapHeight,
                px: leader?.x || ch.playerStart.x,
                py: leader?.y || ch.playerStart.y,
                gx: ch.goalPoint.x,
                gy: ch.goalPoint.y,
                chests: this.chests.filter((c) => !c.opened).map((c) => ({ x: c.x, y: c.y })),
                bosses: this.enemies.filter((e) => e.alive && e.isBoss).map((e) => ({ x: e.x, y: e.y })),
                gates: this.gates.filter((g) => !g.opened).map((g) => ({ x: g.x + g.w / 2, y: g.y + g.h / 2 })),
              }
            : null,
          party: this.party.map((m) => ({
            idx: m.idx,
            name: m.name,
            spriteKey: m.spriteKey,
            hp: Math.round(m.hp),
            maxHp: m.maxHp,
            energy: Math.round(m.energy),
            alive: m.alive,
          })),
        },
      })
    );
  }
}
