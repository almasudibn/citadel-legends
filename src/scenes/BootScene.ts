import Phaser from 'phaser';
import { HERO_DEFS } from '../data/heroes';
import { ENEMY_DEFS } from '../data/stages';

const VFX_KEYS = [
  'fx_arrow',
  'fx_javelin',
  'fx_boulder',
  'fx_fireball',
  'fx_magic_orb',
  'fx_slash',
  'fx_hit_blood',
  'fx_explosion',
  'fx_burn',
  'fx_shield_block',
  'fx_heal',
  'fx_armour_break',
  'fx_poison',
  'fx_ice_freeze',
  'fx_lightning',
  'fx_necro_raise',
  'fx_war_aura',
  'fx_earthquake',
  'fx_level_up',
  'fx_spike_snap',
  'fx_dust_step',
];

const TILE_KEYS = ['grass', 'sand', 'volcanic', 'highland', 'road'];

const PROP_AND_CITADEL_KEYS = [
  'citadel_rome',
  'citadel_greece',
  'citadel_persia',
  'citadel_egypt',
  'citadel_nusantara',
  'enemy_fortress',
  'wooden_barricade',
  'barrel',
  'tombstone',
  'spike_trap',
  'relic_chest',
  'palm_oasis',
  'forest_tile',
  'hills_tile',
  'stone_gate',
  'ancient_ruins',
  'watchtower_lv3',
  'ballista_lv3',
];

const MAP_KEYS = [
  'bronze_frontier',
  'river_crossing',
  'silvan_ambush',
  'desert_oasis',
  'sultan_dunes',
  'mountain_pass',
  'alpine_citadel',
  'twin_roads',
  'imperial_siege',
  'grand_empire',
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    const { width, height } = this.scale;
    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x14100d);
    bg.setDepth(0);

    const title = this.add
      .text(width / 2, height / 2 - 46, 'CITADEL LEGENDS', {
        fontFamily: 'Georgia, serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#f5d27a',
      })
      .setOrigin(0.5);
    title.setShadow(0, 3, '#000000', 8);

    const sub = this.add
      .text(width / 2, height / 2 - 4, 'Summoning Ancient Legions...', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        color: '#c7b89c',
      })
      .setOrigin(0.5);

    const barBg = this.add.rectangle(width / 2, height / 2 + 34, 380, 14, 0x2c231b).setStrokeStyle(2, 0x8e6b35);
    const barFill = this.add.rectangle(width / 2 - 186, height / 2 + 34, 0, 10, 0xf0b849).setOrigin(0, 0.5);

    this.load.on('progress', (val: number) => {
      barFill.width = Math.round(372 * val);
      sub.setText(`Loading 16-bit Assets... ${Math.round(val * 100)}%`);
    });

    // Load all hero & enemy animated sheets (512x384 -> 128x128 frames, 4x3 grid)
    const sheetKeys = new Set<string>(['hoplite_nusantara', 'royal_bodyguard_nusantara']);
    for (const h of HERO_DEFS) sheetKeys.add(h.spriteKey);
    for (const e of ENEMY_DEFS) sheetKeys.add(e.spriteKey);

    for (const key of sheetKeys) {
      this.load.spritesheet(`${key}_sheet`, `assets/sprites/sheets/${key}_sheet.png`, {
        frameWidth: 128,
        frameHeight: 128,
      });
    }

    // Load all 21 VFX strips (512x128 -> 4x1 frames of 128x128)
    for (const fx of VFX_KEYS) {
      this.load.spritesheet(fx, `assets/sprites/${fx}.png`, {
        frameWidth: 128,
        frameHeight: 128,
      });
    }

    // Load tiles
    for (const tile of TILE_KEYS) {
      this.load.image(`tile_${tile}`, `assets/tiles/${tile}.png`);
    }

    // Load citadels & props
    for (const p of PROP_AND_CITADEL_KEYS) {
      this.load.image(p, `assets/sprites/${p}.png`);
    }

    // Load map horizon illustrations
    for (const m of MAP_KEYS) {
      this.load.image(`map_${m}`, `assets/maps/${m}.jpg`);
    }
  }

  public create(): void {
    // Register character animations (Row 0 = Idle, Row 1 = Attack, Row 2 = Victory)
    const sheetKeys = new Set<string>(['hoplite_nusantara', 'royal_bodyguard_nusantara']);
    for (const h of HERO_DEFS) sheetKeys.add(h.spriteKey);
    for (const e of ENEMY_DEFS) sheetKeys.add(e.spriteKey);

    for (const key of sheetKeys) {
      const texKey = `${key}_sheet`;
      if (!this.textures.exists(texKey)) continue;

      if (!this.anims.exists(`${key}_idle`)) {
        this.anims.create({
          key: `${key}_idle`,
          frames: this.anims.generateFrameNumbers(texKey, { start: 0, end: 3 }),
          frameRate: 6,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`${key}_attack`)) {
        this.anims.create({
          key: `${key}_attack`,
          frames: this.anims.generateFrameNumbers(texKey, { start: 4, end: 7 }),
          frameRate: 11,
          repeat: 0,
        });
      }
      if (!this.anims.exists(`${key}_victory`)) {
        this.anims.create({
          key: `${key}_victory`,
          frames: this.anims.generateFrameNumbers(texKey, { start: 8, end: 11 }),
          frameRate: 6,
          repeat: -1,
        });
      }
    }

    // Register 4-frame VFX animations
    for (const fx of VFX_KEYS) {
      if (!this.textures.exists(fx)) continue;
      if (!this.anims.exists(`${fx}_play`)) {
        this.anims.create({
          key: `${fx}_play`,
          frames: this.anims.generateFrameNumbers(fx, { start: 0, end: 3 }),
          frameRate: 14,
          repeat: 0,
        });
      }
    }

    this.scene.start('BattleScene');
    window.dispatchEvent(new CustomEvent('citadel:boot-ready'));
  }
}
