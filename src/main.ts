import Phaser from 'phaser';
import { soundEngine } from './audio';
import { BattleScene } from './scenes/BattleScene';
import { BootScene } from './scenes/BootScene';
import { loadSave } from './state';
import { UIController } from './ui';

const save = loadSave();
soundEngine.configure(save.musicEnabled, save.sfxEnabled);

const uiRoot = document.getElementById('ui-layer')!;
const ui = new UIController(uiRoot, save);

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'phaser-container',
  width: 1280,
  height: 720,
  backgroundColor: '#14100d',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, BattleScene],
};

new Phaser.Game(config);

window.addEventListener('citadel:scene-ready', () => {
  const scene = (window as unknown as { __battleScene?: BattleScene }).__battleScene;
  if (scene) {
    scene.loadPreview(save);
    ui.render();
  }
});
