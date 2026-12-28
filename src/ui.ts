import { soundEngine } from './audio';
import { ARTIFACT_DEFS, ARTIFACT_MAP } from './data/artifacts';
import { ACT6_CHAPTERS } from './data/chronicles/act6';
import { EGYPT_CHAPTERS } from './data/chronicles/egypt';
import { GREECE_CHAPTERS } from './data/chronicles/greece';
import { NUSANTARA_CHAPTERS } from './data/chronicles/nusantara';
import { PERSIA_CHAPTERS } from './data/chronicles/persia';
import { ROME_CHAPTERS } from './data/chronicles/rome';
import type { ChronicleChapterDef, ChronicleRunResult, DialogueLine } from './data/chronicles/types';
import {
  FACTION_INFO,
  HERO_MAP,
  computeFactionSynergy,
  getHeroStats,
  getLevelUpCost,
  getStarAscendCost,
} from './data/heroes';
import { CAMPAIGN_STAGES, getStageDef } from './data/stages';
import { haptics } from './haptics';
import type { BattleScene } from './scenes/BattleScene';
import type { ChroniclesScene } from './scenes/ChroniclesScene';
import {
  ascendHeroStar,
  autoBuildBestSquad,
  claimAfkRewards,
  exportSaveCode,
  getAfkRewards,
  getSquadPower,
  importSaveCode,
  levelUpHero,
  levelUpHeroMulti,
  performSummon,
  persistSave,
  resetHeroLevel,
  type SummonPullResult,
} from './state';
import type { BattleHeroSnapshot, BattleResult, FactionId, HeroRole, SaveState } from './types';

type ActiveModal =
  | null
  | 'heroes'
  | 'formation'
  | 'tavern'
  | 'stages'
  | 'raid'
  | 'backup'
  | 'codex'
  | 'chronicles_map'
  | 'chronicles_result'
  | 'result';
type HeroSortKey = 'power' | 'hp' | 'atk' | 'def' | 'level' | 'stars';

interface BossHudInfo {
  name: string;
  spriteKey: string;
  hp: number;
  maxHp: number;
  enraged: boolean;
}

export class UIController {
  private root: HTMLElement;
  private save: SaveState;
  private battleMode: 'preview' | 'fighting' | 'ended' = 'preview';
  private isBossRaid = false;
  private raidTotalDamage = 0;
  private bossInfo: BossHudInfo | null = null;
  private remainingSec = 90;
  private battleHeroes: BattleHeroSnapshot[] = [];
  private activeModal: ActiveModal = null;
  private selectedFormationSlot = 0;
  private lastPulls: SummonPullResult[] | null = null;
  private lastResult: BattleResult | null = null;
  private toastTimer: number | null = null;
  private toastMsg = '';
  private heroOrderCache: string[] = [];
  private heroSortBy: HeroSortKey = 'power';
  private heroFilterFaction: 'all' | FactionId = 'all';
  private heroFilterRole: 'all' | HeroRole = 'all';
  private formFilterFaction: 'all' | FactionId = 'all';
  private formFilterRole: 'all' | HeroRole = 'all';
  private lastUpgradedHeroId: string | null = null;
  private upgradeFlashTimer: number | null = null;
  private cutinTimer: number | null = null;

  // Chronicles Mode state
  private inChronicles = false;
  private chronMapView: 'world' | 'chapters' = 'world';
  private codexTab: 'all' | 'equipped' = 'all';
  private selectedChronSaga: 'nusantara' | 'greece' | 'persia' | 'egypt' | 'rome' | 'universal' = 'nusantara';
  private chronHud: {
    chapterNum: number;
    title: string;
    objective: string;
    hasPuzzle: boolean;
    hasFrost?: boolean;
    frostLevel?: number;
    hasSandstorm?: boolean;
    activeTowers?: number;
    hasCurse?: boolean;
    activeSpawners?: number;
    hasArtillery?: boolean;
    activeHeroIdx: number;
    minimap?: {
      w: number;
      h: number;
      px: number;
      py: number;
      gx: number;
      gy: number;
      chests: Array<{ x: number; y: number }>;
      bosses: Array<{ x: number; y: number }>;
      gates: Array<{ x: number; y: number }>;
    } | null;
    party: Array<{ idx: number; name: string; spriteKey: string; hp: number; maxHp: number; energy: number; alive: boolean }>;
  } | null = null;
  private activeDialogue: { lines: DialogueLine[]; idx: number; source: string } | null = null;
  private lastChronResult: ChronicleRunResult | null = null;
  private activeChronChapter: ChronicleChapterDef | null = null;

  constructor(root: HTMLElement, save: SaveState) {
    this.root = root;
    this.save = save;

    // Unlock audio on first pointer interaction
    window.addEventListener('pointerdown', () => soundEngine.unlock(), { once: true });

    // Keyboard shortcuts 1-5 for Ultimates during battle
    window.addEventListener('keydown', (e) => {
      if (this.battleMode !== 'fighting') return;
      const num = Number(e.key);
      if (num >= 1 && num <= 5) {
        this.getScene()?.triggerHeroUltimate(num - 1);
      }
    });

    // Listen for Phaser HUD snapshots
    window.addEventListener('citadel:hud-update', (ev: Event) => {
      const detail = (ev as CustomEvent).detail as {
        mode: 'preview' | 'fighting' | 'ended';
        isBossRaid?: boolean;
        raidTotalDamage?: number;
        bossInfo?: BossHudInfo | null;
        remainingSec: number;
        heroes: BattleHeroSnapshot[];
      };
      this.battleMode = detail.mode;
      this.isBossRaid = Boolean(detail.isBossRaid);
      this.raidTotalDamage = detail.raidTotalDamage || 0;
      this.bossInfo = detail.bossInfo || null;
      this.remainingSec = detail.remainingSec;
      this.battleHeroes = detail.heroes;
      if (this.battleMode === 'fighting') {
        this.updateBattleHudFast();
      } else {
        this.render();
      }
    });

    // Ultimate Cut-In cinematic overlay
    window.addEventListener('citadel:ult-cutin', (ev: Event) => {
      const d = (ev as CustomEvent).detail as { name: string; spriteKey: string; ultName: string };
      this.showUltimateCutIn(d.name, d.spriteKey, d.ultName);
    });

    // Refresh HUD when player swaps hero positions directly on the arena
    window.addEventListener('citadel:formation-swapped', () => {
      this.showToast('Squad positions swapped!');
    });

    // Show enemy inspect info when tapping an enemy in pre-battle
    window.addEventListener('citadel:enemy-inspect', (ev: Event) => {
      const info = (ev as CustomEvent).detail as string;
      this.showToast(info);
    });

    // Chronicles HUD updates
    window.addEventListener('citadel:chronicles-hud', (ev: Event) => {
      const d = (ev as CustomEvent).detail;
      this.chronHud = d;
      if (this.inChronicles && !this.activeDialogue && !this.activeModal) {
        this.updateChroniclesHudFast();
      }
    });

    // Chronicles RPG Dialogue
    window.addEventListener('citadel:chronicles-dialogue', (ev: Event) => {
      const d = (ev as CustomEvent).detail as { lines: DialogueLine[]; source: string };
      this.activeDialogue = { lines: d.lines, idx: 0, source: d.source };
      this.render();
    });

    // Chronicles Chapter Ended
    window.addEventListener('citadel:chronicles-ended', (ev: Event) => {
      const res = (ev as CustomEvent).detail as ChronicleRunResult;
      this.lastChronResult = res;
      this.save.gold += res.rewardGold;
      this.save.gems += res.rewardGems;
      this.save.shards += res.rewardShards;
      if (res.victory) {
        const prev = this.save.chroniclesCleared?.[res.faction] || 0;
        if (res.chapterNum > prev) {
          this.save.chroniclesCleared = { ...this.save.chroniclesCleared, [res.faction]: res.chapterNum };
        }
        if (res.relicUnlocked && !this.save.relicsUnlocked.includes(res.relicUnlocked)) {
          this.save.relicsUnlocked.push(res.relicUnlocked);
        }
      }
      persistSave(this.save);
      if (res.victory && res.outroDialogue.length > 0) {
        this.activeDialogue = { lines: res.outroDialogue, idx: 0, source: 'outro' };
      } else {
        this.activeModal = 'chronicles_result';
      }
      this.render();
    });

    // Listen for battle end
    window.addEventListener('citadel:battle-ended', (ev: Event) => {
      const result = (ev as CustomEvent).detail as BattleResult;
      this.lastResult = result;
      this.save.gold += result.rewardGold;
      this.save.gems += result.rewardGems;
      this.save.shards += result.rewardShards;
      if (result.isBossRaid) {
        if ((result.totalRaidDamage || 0) > (this.save.raidBestDamage || 0)) {
          this.save.raidBestDamage = result.totalRaidDamage || 0;
        }
      } else if (result.victory) {
        this.save.totalBattlesWon += 1;
        if (result.stageId > this.save.highestStage) {
          this.save.highestStage = result.stageId;
        }
      }
      persistSave(this.save);
      this.activeModal = 'result';
      this.render();
    });

    // Refresh AFK chest indicator every 30s
    window.setInterval(() => {
      if (this.battleMode === 'preview' && !this.activeModal) {
        this.render();
      }
    }, 30000);
  }

  private getScene(): BattleScene | undefined {
    return (window as unknown as { __battleScene?: BattleScene }).__battleScene;
  }

  private getChronScene(): ChroniclesScene | undefined {
    return (window as unknown as { __chroniclesScene?: ChroniclesScene }).__chroniclesScene;
  }

  private enterChroniclesChapter(ch: ChronicleChapterDef): void {
    const game = (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
    if (!game) return;
    this.activeModal = null;
    this.inChronicles = true;
    this.activeChronChapter = ch;
    this.activeDialogue = null;
    this.clearUltimateCutIn();

    if (game.scene.isActive('BattleScene')) {
      game.scene.sleep('BattleScene');
    }
    if (!game.scene.isActive('ChroniclesScene')) {
      game.scene.start('ChroniclesScene');
    }
    window.setTimeout(() => {
      this.getChronScene()?.startChapter(this.save, ch);
      this.render();
    }, 60);
  }

  private exitChroniclesToCamp(): void {
    const game = (window as unknown as { __phaserGame?: Phaser.Game }).__phaserGame;
    this.getChronScene()?.stopChronicles();
    this.inChronicles = false;
    this.chronHud = null;
    this.activeDialogue = null;
    this.activeModal = null;
    this.clearUltimateCutIn();
    if (game) {
      if (game.scene.isActive('ChroniclesScene')) {
        game.scene.stop('ChroniclesScene');
      }
      game.scene.wake('BattleScene');
    }
    this.getScene()?.loadPreview(this.save);
    this.render();
  }

  public showToast(msg: string): void {
    this.toastMsg = msg;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.render();
    this.toastTimer = window.setTimeout(() => {
      this.toastMsg = '';
      this.render();
    }, 2200);
  }

  private clearUltimateCutIn(): void {
    if (this.cutinTimer) {
      window.clearTimeout(this.cutinTimer);
      this.cutinTimer = null;
    }
    const existing = document.getElementById('ult-cutin-el');
    if (existing) existing.remove();
  }

  private showUltimateCutIn(name: string, spriteKey: string, ultName: string): void {
    this.clearUltimateCutIn();
    const el = document.createElement('div');
    el.id = 'ult-cutin-el';
    el.className = 'ult-cutin';
    el.innerHTML = `
      <img src="assets/sprites/${spriteKey}.png" alt="${name}" />
      <div>
        <div class="ult-cutin-name">⚡ ${name}</div>
        <div class="ult-cutin-title">${ultName}</div>
      </div>
    `;
    document.body.appendChild(el);
    this.cutinTimer = window.setTimeout(() => {
      el.remove();
      this.cutinTimer = null;
    }, 980);
  }

  private getRaidTierProgress(dmg: number): { label: string; nextGoal: number; pct: number } {
    if (dmg >= 100000) return { label: '🏆 MYTHIC TIER', nextGoal: 100000, pct: 100 };
    if (dmg >= 50000) return { label: '🥇 GOLD → MYTHIC', nextGoal: 100000, pct: Math.round(((dmg - 50000) / 50000) * 100) };
    if (dmg >= 25000) return { label: '🥈 SILVER → GOLD', nextGoal: 50000, pct: Math.round(((dmg - 25000) / 25000) * 100) };
    if (dmg >= 10000) return { label: '🥉 BRONZE → SILVER', nextGoal: 25000, pct: Math.round(((dmg - 10000) / 15000) * 100) };
    return { label: '⚔️ IRON → BRONZE', nextGoal: 10000, pct: Math.round((dmg / 10000) * 100) };
  }

  private renderBossHudHtml(): string {
    if (this.battleMode !== 'fighting' || !this.bossInfo) return '';
    if (this.isBossRaid) {
      const tp = this.getRaidTierProgress(this.raidTotalDamage);
      return `
        <div class="boss-hud ${this.bossInfo.enraged ? 'enraged' : ''}" id="boss-hud">
          <div class="boss-hud-head">
            <span style="color:#ffd54f">🐉 ${this.bossInfo.name}${this.bossInfo.enraged ? ' <span style="color:#ff5e57">🔥 ENRAGED!</span>' : ''}</span>
            <span style="color:#8bf5b5">${tp.label} (${this.raidTotalDamage.toLocaleString()} / ${tp.nextGoal.toLocaleString()})</span>
          </div>
          <div class="boss-bar-track"><div class="boss-bar-fill raid-tier" id="boss-bar-fill" style="width:${tp.pct}%"></div></div>
        </div>
      `;
    }
    const pct = Math.max(0, Math.min(100, Math.round((this.bossInfo.hp / this.bossInfo.maxHp) * 100)));
    return `
      <div class="boss-hud" id="boss-hud">
        <div class="boss-hud-head">
          <span style="color:#ff8a80">👑 BOSS: ${this.bossInfo.name}</span>
          <span style="color:#f4ebd9" id="boss-hp-text">${this.bossInfo.hp.toLocaleString()} / ${this.bossInfo.maxHp.toLocaleString()} (${pct}%)</span>
        </div>
        <div class="boss-bar-track"><div class="boss-bar-fill" id="boss-bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }

  public render(): void {
    // Preserve scroll position of any open modal across re-renders
    const prevModalBody = this.root.querySelector('.modal-body') as HTMLElement | null;
    const savedScrollTop = prevModalBody ? prevModalBody.scrollTop : 0;

    if (this.inChronicles) {
      this.renderChroniclesScreen();
      return;
    }

    const stage = getStageDef(this.save.selectedStage);
    const squadPower = getSquadPower(this.save);
    const syn = computeFactionSynergy(this.save.formation);
    const afk = getAfkRewards(this.save);
    const chapterFactions: FactionId[] = ['rome', 'persia', 'greece', 'rome', 'egypt', 'nusantara'];
    const enemyFac = chapterFactions[(stage.chapter - 1) % chapterFactions.length] || 'universal';
    const enemyFacInfo = FACTION_INFO[enemyFac];

    const inRaidBattle = (this.battleMode === 'fighting' || this.battleMode === 'ended') && this.isBossRaid;
    const raidBossLabel = this.save.selectedRaidBoss === 'enemy_wyvern' ? 'Dread Wyvern' : 'Siege Colossus';

    const topBarHtml = `
      <div class="top-bar">
        <div class="top-group">
          <div class="brand-pill">⚔️ CITADEL LEGENDS</div>
          ${
            inRaidBattle
              ? `
                <div class="stage-pill" style="border-color:#e05347;cursor:default">
                  <div>
                    <div class="stage-title" style="color:#ff9c94">🐉 60s Boss Raid: ${raidBossLabel}</div>
                    <div class="stage-sub">Infinite HP • Damage Challenge</div>
                  </div>
                </div>
                <div class="power-pill" title="Personal Best Raid Damage">
                  <span style="color:#ffd54f">🔥 Best: ${(this.save.raidBestDamage || 0).toLocaleString()}</span>
                </div>
              `
              : `
                <div class="stage-pill" data-action="open-stages" title="Select Campaign Stage">
                  <div>
                    <div class="stage-title">Stage ${stage.id}: ${stage.name}${stage.isBossStage ? ' 👑' : ''}</div>
                    <div class="stage-sub">${stage.chapterName} • vs ${enemyFacInfo.badge} ${enemyFacInfo.name}</div>
                  </div>
                </div>
                <div class="power-pill" title="Squad Power vs Stage Recommended Power">
                  <span style="color:${squadPower >= stage.recommendedPower ? '#52f294' : '#ffb84d'}">⚡ ${squadPower.toLocaleString()}</span>
                  <span style="color:#8f806b">/</span>
                  <span style="color:#ff8a80">${stage.recommendedPower.toLocaleString()}</span>
                </div>
              `
          }
          <div class="synergy-pill ${syn.atkPct === 0 ? 'inactive' : ''}">${syn.label}</div>
        </div>
        <div class="top-group">
          <div class="res-pill">🪙 <span style="color:#ffd54f">${this.save.gold.toLocaleString()}</span></div>
          <div class="res-pill">💎 <span style="color:#70d6ff">${this.save.gems.toLocaleString()}</span></div>
          <div class="res-pill">✨ <span style="color:#d69eff">${this.save.shards.toLocaleString()}</span></div>
          <button class="icon-btn" data-action="open-backup" title="Backup / Restore Save Data">
            💾
          </button>
          <button class="icon-btn" data-action="toggle-audio" title="Toggle Music & SFX">
            ${this.save.musicEnabled ? '🔊' : '🔇'}
          </button>
        </div>
      </div>
    `;

    const timerHtml =
      this.battleMode === 'fighting'
        ? `<div class="battle-timer" id="battle-timer">⏱ ${this.remainingSec}s${
            this.isBossRaid ? ` &nbsp;|&nbsp; 🔥 DMG: ${this.raidTotalDamage.toLocaleString()}` : ''
          }</div>${this.renderBossHudHtml()}`
        : '';

    const bottomBarHtml =
      this.battleMode === 'fighting' || this.battleMode === 'ended'
        ? this.renderBattleBottomBar()
        : this.renderCampBottomBar(afk.gold, afk.minutes);

    const modalHtml = this.activeModal ? this.renderModal() : '';
    const toastHtml = this.toastMsg ? `<div class="toast">${this.toastMsg}</div>` : '';

    this.root.innerHTML = `${topBarHtml}${timerHtml}${bottomBarHtml}${modalHtml}${toastHtml}`;
    if (savedScrollTop > 0) {
      const nextModalBody = this.root.querySelector('.modal-body') as HTMLElement | null;
      if (nextModalBody) nextModalBody.scrollTop = savedScrollTop;
    }
    this.bindEvents();
  }

  private renderCampBottomBar(afkGold: number, afkMin: number): string {
    return `
      <div class="bottom-bar">
        <div class="nav-group">
          <button class="nav-btn" data-action="claim-afk">
            <img class="chest-ico" src="assets/sprites/relic_chest.png" alt="AFK Chest" />
            <span>AFK Loot</span>
            ${afkGold > 0 ? `<span class="badge-dot">+${afkGold}</span>` : `<span style="font-size:9px;color:#a89a82">${afkMin}m</span>`}
          </button>
          <button class="nav-btn" data-action="open-heroes">
            <span class="ico">🛡️</span>
            <span>Heroes (${Object.keys(this.save.roster).length})</span>
          </button>
          <button class="nav-btn" data-action="open-formation">
            <span class="ico">📐</span>
            <span>Formation</span>
          </button>
          <button class="nav-btn" data-action="open-tavern">
            <span class="ico">✨</span>
            <span>Summon</span>
            ${this.save.gems >= 120 ? `<span class="badge-dot">!</span>` : ''}
          </button>
          <button class="nav-btn" data-action="open-stages">
            <span class="ico">🗺️</span>
            <span>Campaign</span>
          </button>
          <button class="nav-btn" data-action="open-raid" style="border-color:#e05347">
            <span class="ico">🐉</span>
            <span style="color:#ff9c94">Boss Raid</span>
          </button>
          <button class="nav-btn" data-action="open-chronicles" style="border-color:#52f294">
            <span class="ico">🧭</span>
            <span style="color:#8bf5b5">Chronicles</span>
          </button>
          <button class="nav-btn" data-action="open-codex" style="border-color:#d4a654">
            <span class="ico">📖</span>
            <span style="color:#ffe49c">Codex</span>
          </button>
        </div>
        <div>
          <button class="fight-btn" data-action="start-battle">⚔️ FIGHT!</button>
        </div>
      </div>
    `;
  }

  private renderBattleBottomBar(): string {
    const cards = this.battleHeroes
      .map((h) => {
        const hpPct = Math.max(0, Math.min(100, Math.round((h.hp / h.maxHp) * 100)));
        const enPct = Math.max(0, Math.min(100, h.energy));
        const ready = h.alive && enPct >= 100;
        return `
          <div class="hero-battle-card ${!h.alive ? 'dead' : ''} ${ready ? 'ult-ready' : ''}" data-ult-slot="${h.slot}">
            <span class="hbc-key">[${h.slot + 1}]</span>
            <div class="hbc-top">
              <img src="assets/sprites/${h.spriteKey}.png" alt="${h.name}" />
              <div class="hbc-meta">
                <div class="hbc-name">${h.name}</div>
                <div class="hbc-ult-tag">${!h.alive ? 'FALLEN' : ready ? '⚡ ULT!' : h.role}</div>
              </div>
            </div>
            <div class="bar-track"><div class="bar-hp" style="width:${hpPct}%"></div></div>
            <div class="bar-track"><div class="bar-en" style="width:${enPct}%"></div></div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="bottom-bar">
        <div class="hero-cards-row" id="hero-cards-row">${cards}</div>
        <div class="ctrl-group">
          <button class="ctrl-btn ${this.save.autoUltimate ? 'active' : ''}" data-action="toggle-auto">
            AUTO ${this.save.autoUltimate ? 'ON' : 'OFF'}
          </button>
          <button class="ctrl-btn ${this.save.battleSpeed === 2 ? 'active' : ''}" data-action="toggle-speed">
            ${this.save.battleSpeed}x
          </button>
          <button class="ctrl-btn danger" data-action="retreat">Retreat</button>
        </div>
      </div>
    `;
  }

  private updateBattleHudFast(): void {
    const timerEl = this.root.querySelector('#battle-timer');
    if (timerEl) {
      timerEl.textContent = this.isBossRaid
        ? `⏱ ${this.remainingSec}s  |  🔥 DMG: ${this.raidTotalDamage.toLocaleString()}`
        : `⏱ ${this.remainingSec}s`;
    }
    const bossHud = this.root.querySelector('#boss-hud') as HTMLElement | null;
    if (bossHud && this.bossInfo) {
      const fill = bossHud.querySelector('#boss-bar-fill') as HTMLElement | null;
      if (this.isBossRaid) {
        bossHud.classList.toggle('enraged', this.bossInfo.enraged);
        const tp = this.getRaidTierProgress(this.raidTotalDamage);
        const head = bossHud.querySelector('.boss-hud-head');
        if (head) {
          head.innerHTML = `
            <span style="color:#ffd54f">🐉 ${this.bossInfo.name}${this.bossInfo.enraged ? ' <span style="color:#ff5e57">🔥 ENRAGED!</span>' : ''}</span>
            <span style="color:#8bf5b5">${tp.label} (${this.raidTotalDamage.toLocaleString()} / ${tp.nextGoal.toLocaleString()})</span>
          `;
        }
        if (fill) fill.style.width = `${tp.pct}%`;
      } else {
        const pct = Math.max(0, Math.min(100, Math.round((this.bossInfo.hp / this.bossInfo.maxHp) * 100)));
        if (fill) fill.style.width = `${pct}%`;
        const hpTxt = bossHud.querySelector('#boss-hp-text');
        if (hpTxt) hpTxt.textContent = `${this.bossInfo.hp.toLocaleString()} / ${this.bossInfo.maxHp.toLocaleString()} (${pct}%)`;
      }
    } else if (bossHud && !this.bossInfo) {
      bossHud.style.display = 'none';
    }
    const rowEl = this.root.querySelector('#hero-cards-row');
    if (!rowEl) {
      this.render();
      return;
    }
    // Update each card cleanly without tearing down DOM listeners
    for (const h of this.battleHeroes) {
      const card = rowEl.querySelector(`[data-ult-slot="${h.slot}"]`) as HTMLElement | null;
      if (!card) continue;
      const hpPct = Math.max(0, Math.min(100, Math.round((h.hp / h.maxHp) * 100)));
      const enPct = Math.max(0, Math.min(100, h.energy));
      const ready = h.alive && enPct >= 100;
      card.classList.toggle('dead', !h.alive);
      card.classList.toggle('ult-ready', ready);
      const hpBar = card.querySelector('.bar-hp') as HTMLElement | null;
      const enBar = card.querySelector('.bar-en') as HTMLElement | null;
      const tag = card.querySelector('.hbc-ult-tag') as HTMLElement | null;
      if (hpBar) hpBar.style.width = `${hpPct}%`;
      if (enBar) enBar.style.width = `${enPct}%`;
      if (tag) tag.textContent = !h.alive ? 'FALLEN' : ready ? '⚡ ULT!' : h.role;
    }
  }

  private renderChroniclesScreen(): void {
    const ch = this.activeChronChapter;
    const hud = this.chronHud;
    const activeHero = hud?.party[hud.activeHeroIdx];
    const ultReady = Boolean(activeHero && activeHero.alive && activeHero.energy >= 100);

    const hazardPills: string[] = [];
    if (hud?.hasFrost) {
      const fl = hud.frostLevel || 0;
      hazardPills.push(
        `<span id="chron-frost-pill" class="res-pill" style="border-color:${fl >= 60 ? '#ff6b6b' : '#81ecec'};color:${fl >= 60 ? '#ff9c94' : '#81ecec'}">❄️ Frost ${fl}%</span>`
      );
    }
    if (hud?.hasSandstorm) {
      hazardPills.push(
        `<span id="chron-sand-pill" class="res-pill" style="border-color:#ffd54f;color:#ffd54f">🌪️ Sand${hud.activeTowers ? ` • 👁️ ${hud.activeTowers}` : ''}</span>`
      );
    }
    if (hud?.hasCurse) {
      hazardPills.push(
        `<span id="chron-curse-pill" class="res-pill" style="border-color:#b565e8;color:#e0aaff">☠️ Curse${hud.activeSpawners ? ` • ⚰️ ${hud.activeSpawners}` : ''}</span>`
      );
    }
    if (hud?.hasArtillery) {
      hazardPills.push(
        `<span class="res-pill" style="border-color:#ff6b6b;color:#ff9c94">☄️ Artillery</span>`
      );
    }

    const topBar = `
      <div class="top-bar">
        <div class="top-group">
          <div class="brand-pill" style="border-color:#52f294;color:#8bf5b5">🧭 CHRONICLES • Ch.${ch?.chapterNum || 1}</div>
          <div style="font-size:13px;font-weight:800;color:#f5d27a">${ch?.title || ''}</div>
        </div>
        <div class="top-group">
          ${hazardPills.join('')}
          ${hud?.hasPuzzle ? `<button class="icon-btn" data-action="chron-reset-puzzle">↺ Reset Puzzle</button>` : ''}
          <button class="icon-btn" style="border-color:#e05347;color:#ff9c94" data-action="chron-exit">✕ Exit</button>
        </div>
      </div>
      <div class="chron-obj-bar">🎯 ${hud?.objective || ch?.objectiveText || ''}</div>
    `;

    const partyHtml = hud
      ? `
        <div class="chron-party-col" id="chron-party-col">
          ${hud.party
            .map((m) => {
              const hpPct = Math.max(0, Math.min(100, Math.round((m.hp / m.maxHp) * 100)));
              const enPct = Math.max(0, Math.min(100, m.energy));
              return `
                <div class="chron-member-pill ${m.idx === hud.activeHeroIdx ? 'active' : ''} ${!m.alive ? 'dead' : ''}" data-chron-switch="${m.idx}">
                  <img src="assets/sprites/${m.spriteKey}.png" alt="${m.name}" />
                  <div style="flex:1;min-width:0">
                    <div style="font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">[${m.idx + 1}] ${m.name}</div>
                    <div class="bar-track" style="height:5px"><div class="bar-hp" style="width:${hpPct}%"></div></div>
                    <div class="bar-track" style="height:4px"><div class="bar-en" style="width:${enPct}%"></div></div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `
      : '';

    const controlsHtml =
      !this.activeDialogue && !this.activeModal
        ? `
          <div class="chron-controls-bottom">
            <div class="joy-base" id="chron-joy-base"><div class="joy-knob" id="chron-joy-knob"></div></div>
            <div class="chron-action-pad">
              <button class="act-circle" data-action="chron-dash">💨<span>DASH</span></button>
              <button class="act-circle" data-action="chron-interact">✨<span>USE</span></button>
              <button class="act-circle ${ultReady ? 'ult-ready' : ''}" id="chron-ult-btn" data-action="chron-ult">🔥<span>ULT</span></button>
              <button class="act-circle atk" data-action="chron-atk">⚔️<span>ATK</span></button>
            </div>
          </div>
        `
        : '';

    const minimapHtml = hud?.minimap
      ? `
        <div class="parchment-minimap" id="chron-minimap">
          <div class="mm-tag">Ch.${hud.chapterNum}</div>
          ${this.renderMinimapDots(hud.minimap)}
        </div>
      `
      : '';

    const dialogueHtml = this.activeDialogue ? this.renderRpgDialogue() : '';
    const modalHtml = this.activeModal ? this.renderModal() : '';
    const toastHtml = this.toastMsg ? `<div class="toast">${this.toastMsg}</div>` : '';

    this.root.innerHTML = `${topBar}${partyHtml}${minimapHtml}${controlsHtml}${dialogueHtml}${modalHtml}${toastHtml}`;
    this.bindEvents();
    this.bindChroniclesJoystick();
  }

  private renderMinimapDots(mm: NonNullable<NonNullable<UIController['chronHud']>['minimap']>): string {
    const pctX = (x: number) => Math.max(6, Math.min(88, Math.round((x / mm.w) * 86) + 4));
    const pctY = (y: number) => Math.max(14, Math.min(88, Math.round((y / mm.h) * 76) + 12));
    const chestDots = mm.chests
      .map((c) => `<div class="mm-dot" style="left:${pctX(c.x)}%;top:${pctY(c.y)}%;width:6px;height:6px;background:#f59e0b;border:1px solid #3a2412"></div>`)
      .join('');
    const gateDots = mm.gates
      .map((g) => `<div class="mm-dot" style="left:${pctX(g.x)}%;top:${pctY(g.y)}%;width:6px;height:12px;border-radius:2px;background:#7c2d12"></div>`)
      .join('');
    const bossDots = mm.bosses
      .map((b) => `<div class="mm-dot" style="left:${pctX(b.x)}%;top:${pctY(b.y)}%;width:9px;height:9px;background:#dc2626;border:1.5px solid #fff"></div>`)
      .join('');
    const goalDot = `<div class="mm-dot" style="left:${pctX(mm.gx)}%;top:${pctY(mm.gy)}%;width:9px;height:9px;background:#0ea5e9;border:1.5px solid #fff"></div>`;
    const playerDot = `<div class="mm-dot" style="left:${pctX(mm.px)}%;top:${pctY(mm.py)}%;width:9px;height:9px;background:#16a34a;border:2px solid #fff;z-index:3"></div>`;
    return `${gateDots}${chestDots}${bossDots}${goalDot}${playerDot}`;
  }

  private updateChroniclesHudFast(): void {
    const hud = this.chronHud;
    if (!hud) return;
    const col = this.root.querySelector('#chron-party-col');
    if (!col) {
      this.render();
      return;
    }
    hud.party.forEach((m) => {
      const el = col.querySelector(`[data-chron-switch="${m.idx}"]`) as HTMLElement | null;
      if (!el) return;
      el.classList.toggle('active', m.idx === hud.activeHeroIdx);
      el.classList.toggle('dead', !m.alive);
      const hpBar = el.querySelector('.bar-hp') as HTMLElement | null;
      const enBar = el.querySelector('.bar-en') as HTMLElement | null;
      if (hpBar) hpBar.style.width = `${Math.max(0, Math.min(100, Math.round((m.hp / m.maxHp) * 100)))}%`;
      if (enBar) enBar.style.width = `${Math.max(0, Math.min(100, m.energy))}%`;
    });
    const ultBtn = this.root.querySelector('#chron-ult-btn');
    const activeHero = hud.party[hud.activeHeroIdx];
    if (ultBtn && activeHero) {
      ultBtn.classList.toggle('ult-ready', activeHero.alive && activeHero.energy >= 100);
    }
    const frostEl = this.root.querySelector('#chron-frost-pill') as HTMLElement | null;
    if (frostEl && hud.hasFrost) {
      const fl = hud.frostLevel || 0;
      frostEl.textContent = `❄️ Frost ${fl}%`;
      frostEl.style.color = fl >= 60 ? '#ff9c94' : '#81ecec';
      frostEl.style.borderColor = fl >= 60 ? '#ff6b6b' : '#81ecec';
    }
    const sandEl = this.root.querySelector('#chron-sand-pill') as HTMLElement | null;
    if (sandEl && hud.hasSandstorm) {
      sandEl.textContent = `🌪️ Sand${hud.activeTowers ? ` • 👁️ ${hud.activeTowers}` : ''}`;
    }
    const curseEl = this.root.querySelector('#chron-curse-pill') as HTMLElement | null;
    if (curseEl && hud.hasCurse) {
      curseEl.textContent = `☠️ Curse${hud.activeSpawners ? ` • ⚰️ ${hud.activeSpawners}` : ''}`;
    }
    const mmEl = this.root.querySelector('#chron-minimap') as HTMLElement | null;
    if (mmEl && hud.minimap) {
      mmEl.innerHTML = `<div class="mm-tag">Ch.${hud.chapterNum}</div>${this.renderMinimapDots(hud.minimap)}`;
    }
  }

  private bindChroniclesJoystick(): void {
    const base = this.root.querySelector('#chron-joy-base') as HTMLElement | null;
    const knob = this.root.querySelector('#chron-joy-knob') as HTMLElement | null;
    if (!base || !knob) return;
    let dragging = false;
    const maxR = 42;

    const updateStick = (clientX: number, clientY: number) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.getChronScene()?.setJoystick(dx / maxR, dy / maxR);
    };

    base.addEventListener('pointerdown', (e) => {
      dragging = true;
      base.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });
    base.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateStick(e.clientX, e.clientY);
    });
    const endDrag = () => {
      dragging = false;
      knob.style.transform = 'translate(0px, 0px)';
      this.getChronScene()?.setJoystick(0, 0);
    };
    base.addEventListener('pointerup', endDrag);
    base.addEventListener('pointercancel', endDrag);
  }

  private renderRpgDialogue(): string {
    if (!this.activeDialogue) return '';
    const line = this.activeDialogue.lines[this.activeDialogue.idx];
    if (!line) return '';
    const choicesHtml = line.choices
      ? `
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
          ${line.choices
            .map(
              (c, i) =>
                `<button class="btn-primary" style="text-align:left;white-space:normal" data-chron-choice="${i}">${c.label}</button>`
            )
            .join('')}
        </div>
      `
      : `
        <div style="display:flex;justify-content:flex-end;margin-top:8px">
          <button class="btn-primary" data-action="chron-next-dialogue">
            ${this.activeDialogue.idx + 1 < this.activeDialogue.lines.length ? 'Lanjut ➔' : 'Mulai / Tutup ➔'}
          </button>
        </div>
      `;

    return `
      <div class="rpg-dialogue-backdrop">
        <div class="rpg-dialogue-box">
          <img src="assets/sprites/${line.spriteKey}.png" alt="${line.speaker}" />
          <div style="flex:1">
            <div class="rpg-speaker">${line.speaker}</div>
            <div class="rpg-text">${line.text}</div>
            ${choicesHtml}
          </div>
        </div>
      </div>
    `;
  }

  private renderModal(): string {
    if (this.activeModal === 'heroes') return this.renderHeroesModal();
    if (this.activeModal === 'formation') return this.renderFormationModal();
    if (this.activeModal === 'tavern') return this.renderTavernModal();
    if (this.activeModal === 'stages') return this.renderStagesModal();
    if (this.activeModal === 'raid') return this.renderRaidModal();
    if (this.activeModal === 'backup') return this.renderBackupModal();
    if (this.activeModal === 'codex') return this.renderArtifactCodexModal();
    if (this.activeModal === 'chronicles_map') return this.renderChroniclesMapModal();
    if (this.activeModal === 'chronicles_result') return this.renderChroniclesResultModal();
    if (this.activeModal === 'result') return this.renderResultModal();
    return '';
  }

  private renderBackupModal(): string {
    const code = exportSaveCode(this.save);
    return `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(620px, 94vw)">
          <div class="modal-header">
            <h2>💾 Save Data Backup & Restore</h2>
            <button class="modal-close" data-action="close-modal">✕ Close</button>
          </div>
          <div class="modal-body">
            <div style="font-size:12px;color:#d5c5a8;margin-bottom:8px">
              <strong>1. Export Save Code:</strong> Salin kode ini untuk backup atau pindah HP. (Update APK v2.0+ selanjutnya otomatis menimpa tanpa menghapus data!)
            </div>
            <textarea id="export-save-box" readonly style="width:100%;height:74px;background:#100c09;color:#ffd54f;border:1px solid #8e6b35;border-radius:8px;padding:8px;font-family:monospace;font-size:11px;resize:none">${code}</textarea>
            <div style="display:flex;justify-content:flex-end;margin:6px 0 14px">
              <button class="btn-primary" data-action="copy-save-code">📋 Copy Save Code</button>
            </div>
            <div style="font-size:12px;color:#d5c5a8;margin-bottom:8px">
              <strong>2. Restore Save Code:</strong> Tempel kode backup di bawah lalu klik Restore.
            </div>
            <textarea id="import-save-box" placeholder="Paste your Save Code here..." style="width:100%;height:74px;background:#100c09;color:#f4ebd9;border:1px solid #8e6b35;border-radius:8px;padding:8px;font-family:monospace;font-size:11px;resize:none"></textarea>
            <div style="display:flex;justify-content:flex-end;margin-top:8px">
              <button class="btn-secondary" style="border-color:#52f294;color:#8bf5b5" data-action="restore-save-code">📥 Restore Save</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private getAllChroniclesChapters(): ChronicleChapterDef[] {
    return [
      ...NUSANTARA_CHAPTERS,
      ...GREECE_CHAPTERS,
      ...PERSIA_CHAPTERS,
      ...EGYPT_CHAPTERS,
      ...ROME_CHAPTERS,
      ...ACT6_CHAPTERS,
    ];
  }

  private getChaptersForSaga(
    saga: 'nusantara' | 'greece' | 'persia' | 'egypt' | 'rome' | 'universal'
  ): ChronicleChapterDef[] {
    if (saga === 'greece') return GREECE_CHAPTERS;
    if (saga === 'persia') return PERSIA_CHAPTERS;
    if (saga === 'egypt') return EGYPT_CHAPTERS;
    if (saga === 'rome') return ROME_CHAPTERS;
    if (saga === 'universal') return ACT6_CHAPTERS;
    return NUSANTARA_CHAPTERS;
  }

  private renderArtifactCodexModal(): string {
    const cleared = this.save.chroniclesCleared || {};
    const equipped = this.save.equippedArtifacts || [];
    const claimed = this.save.claimedCodexRegions || [];
    const regions: Array<{ id: FactionId; label: string }> = [
      { id: 'nusantara', label: '🐉 Wilwatikta Archipelago (Nusantara)' },
      { id: 'greece', label: '🛡️ Olympia Frost Peaks (Greece)' },
      { id: 'persia', label: '🌙 Persepolis Dunes (Persia)' },
      { id: 'egypt', label: '☀️ Sunlit Nile Tombs (Egypt)' },
      { id: 'rome', label: '🏛️ Imperial Steel Gate (Rome)' },
      { id: 'universal', label: '🔥 Obsidian Rift (Act VI)' },
    ];

    const sectionsHtml = regions
      .map((reg) => {
        const arts = ARTIFACT_DEFS.filter((a) => a.region === reg.id);
        const unlockedCount = arts.filter((a) => (cleared[reg.id] || 0) >= a.unlockChapter).length;
        const canClaimGem = unlockedCount >= 1 && !claimed.includes(reg.id);
        const isClaimed = claimed.includes(reg.id);
        const visibleArts =
          this.codexTab === 'equipped' ? arts.filter((a) => equipped.includes(a.id)) : arts;
        if (this.codexTab === 'equipped' && visibleArts.length === 0) return '';

        const artCards = visibleArts
          .map((a, idx) => {
            const isUnlocked = (cleared[reg.id] || 0) >= a.unlockChapter;
            const isEq = equipped.includes(a.id);
            const stars = '★'.repeat(idx + 1);
            return `
              <div class="codex-slot ${isUnlocked ? '' : 'locked'} ${isEq ? 'equipped' : ''}">
                <img src="assets/sprites/${a.spriteKey}.png" alt="${a.name}" />
                <div style="font-size:11px;font-weight:800;text-align:center;color:${isUnlocked ? '#ffe49c' : '#a89a82'}">${a.name}</div>
                <div style="font-size:10px;color:#ffd54f">${stars}</div>
                <div style="font-size:10px;color:#8bf5b5">+${a.atkBonusPct}% ATK • +${a.hpBonusPct}% HP</div>
                ${
                  isUnlocked
                    ? `<button class="${isEq ? 'btn-secondary' : 'btn-primary'}" style="padding:3px 10px;font-size:10px;margin-top:2px" data-equip-art="${a.id}">${isEq ? 'Equipped' : 'Equip'}</button>`
                    : `<div style="font-size:9px;color:#b7a88e;text-align:center">🔒 ${a.unlockHint}</div>`
                }
              </div>
            `;
          })
          .join('');

        const gemBox =
          this.codexTab === 'all'
            ? `
              <div class="codex-reward-slot" style="opacity:${isClaimed ? 0.6 : 1}">
                <div style="font-size:22px">💎</div>
                <div style="font-size:13px;font-weight:900;color:#70d6ff">100 Gems</div>
                <div style="font-size:9px;color:#d5c5a8">${unlockedCount}/3 Collected</div>
                ${
                  isClaimed
                    ? `<span style="font-size:10px;font-weight:800;color:#52f294">✅ Claimed</span>`
                    : `<button class="btn-primary" style="padding:3px 10px;font-size:10px" data-claim-codex="${reg.id}" ${canClaimGem ? '' : 'disabled'}>${canClaimGem ? 'Claim!' : '🔒 Clear Ch.1'}</button>`
                }
              </div>
            `
            : '';

        return `
          <div class="codex-region-title">${reg.label}</div>
          <div class="codex-row">${artCards}${gemBox}</div>
        `;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="parchment-modal">
          <div class="parchment-roller-top">
            <h2>📖 Artifact Codex (Equipped: ${equipped.length}/3)</h2>
            <button class="modal-close" data-action="close-modal">✕ Close</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px">
              <div style="font-size:12px;font-weight:700;color:#4a2d14">
                Clear Chronicles Chapters to unlock Artifacts, equip up to 3, & claim 💎100 Gems per Region!
              </div>
              <div style="display:flex;gap:6px">
                <button class="pill-btn ${this.codexTab === 'all' ? 'active' : ''}" data-codex-tab="all">Codex</button>
                <button class="pill-btn ${this.codexTab === 'equipped' ? 'active' : ''}" data-codex-tab="equipped">Equipped (${equipped.length})</button>
              </div>
            </div>
            ${sectionsHtml || '<div style="text-align:center;padding:26px;color:#5c3d22;font-weight:700">No Artifacts equipped yet! Clear any Chronicles Chapter 1 to unlock your first Artifact.</div>'}
          </div>
        </div>
      </div>
    `;
  }

  private renderChroniclesMapModal(): string {
    const c = this.save.chroniclesCleared || {};
    const activeSaga = this.selectedChronSaga;
    const clearedActive = c[activeSaga] || 0;
    const chapters = this.getChaptersForSaga(activeSaga);

    if (this.chronMapView === 'world') {
      const pins: Array<{
        saga: 'nusantara' | 'greece' | 'persia' | 'egypt' | 'rome' | 'universal';
        label: string;
        left: string;
        top: string;
        total: number;
        isFinal?: boolean;
      }> = [
        { saga: 'nusantara', label: `🐉 Nusantara (${c.nusantara || 0}/20)`, left: '22%', top: '76%', total: 20 },
        { saga: 'greece', label: `🛡️ Greece (${c.greece || 0}/20)`, left: '19%', top: '34%', total: 20 },
        { saga: 'persia', label: `🌙 Persia (${c.persia || 0}/20)`, left: '53%', top: '48%', total: 20 },
        { saga: 'egypt', label: `☀️ Egypt (${c.egypt || 0}/20)`, left: '81%', top: '36%', total: 20 },
        { saga: 'rome', label: `🏛️ Rome (${c.rome || 0}/20)`, left: '80%', top: '75%', total: 20 },
        { saga: 'universal', label: `🔥 Act VI (${c.universal || 0}/10)`, left: '54%', top: '18%', total: 10, isFinal: true },
      ];

      return `
        <div class="modal-backdrop">
          <div class="parchment-modal">
            <div class="parchment-roller-top">
              <h2>🗺️ Adventure Map — 110 Chronicles Chapters</h2>
              <div style="display:flex;gap:8px;align-items:center">
                <button class="btn-primary" data-action="open-codex">📖 Artifact Codex</button>
                <button class="modal-close" data-action="close-modal">✕ Exit</button>
              </div>
            </div>
            <div class="modal-body" style="padding:12px 16px">
              <div class="world-map-stage">
                <img src="assets/maps/chronicles_world_map.jpg" alt="Citadel World Map" />
                ${pins
                  .map(
                    (p) => `
                    <div class="map-pin" style="left:${p.left};top:${p.top}" data-world-pin="${p.saga}">
                      <div class="map-pin-orb ${p.isFinal ? 'final' : ''}">⚔️</div>
                      <div class="map-pin-label">${p.label}</div>
                    </div>
                  `
                  )
                  .join('')}
              </div>
              <div style="text-align:center;font-size:12px;font-weight:800;color:#4a2d14;margin-top:8px">
                Tap any glowing ⚔️ Region Pin on the Adventure Map to enter its 20-Chapter Saga!
              </div>
            </div>
          </div>
        </div>
      `;
    }

    const sagaDesc: Record<'nusantara' | 'greece' | 'persia' | 'egypt' | 'rome' | 'universal', string> = {
      nusantara:
        '<strong>Saga 1 — Sumpah di Bawah Gerhana Wilwatikta (20 Ch):</strong> Gerilya, Kabut Rimba, Rawa Racun, Sokoban Barel, Urutan Rune, & 4 Totem Boss!',
      greece:
        '<strong>Saga 2 — Badai Beku di Puncak Olympia (20 Ch):</strong> Frost Meter (berteduh di Api Unggun 🔥), Barel Meluncur di Es, & Dread Wyvern!',
      persia:
        '<strong>Saga 3 — Bayangan Pasir Persepolis (20 Ch):</strong> Menara Pengintai Stealth (sorot merah-emas), Badai Pasir, Dinding Ilusi, & Siege Warlord!',
      egypt:
        '<strong>Saga 4 — Kutukan Makam Sang Firaun (20 Ch):</strong> Kutukan Penguras HP (berlindung di Pilar Surya ☀️), Nisan Spawner Undead (⚰️), & Dark Herald!',
      rome:
        '<strong>Saga 5 — Gerbang Besi Kekaisaran (20 Ch):</strong> Hujan Artileri Telegraph (☄️), Pertahanan Legiun, Konvoi Onager, & Imperial Colossus!',
      universal:
        '<strong>ACT VI — Takhta Obsidian & The Astral Rift (10 Ch):</strong> Gabungan seluruh hazard 5 peradaban, Boss Rush, & Grand Finale Awakened Obsidian Colossus!',
    };

    const chapterCards = chapters
      .map((ch) => {
        const unlocked = ch.chapterNum <= clearedActive + 1;
        const cleared = ch.chapterNum <= clearedActive;
        return `
        <div class="roster-card ${ch.mustDefeatBoss ? 'Legendary' : ''}" style="opacity:${unlocked ? 1 : 0.45};cursor:${unlocked ? 'pointer' : 'not-allowed'}" data-play-chron="${unlocked ? ch.id : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="color:#f5d27a;font-size:12px">Ch.${ch.chapterNum}: ${ch.title}</strong>
            <span style="font-size:11px">${!unlocked ? '🔒' : cleared ? '✅' : ch.mustDefeatBoss ? '👑' : '▶'}</span>
          </div>
          <div style="font-size:10px;color:#8bf5b5">${ch.puzzleTag} • ${ch.subArc}</div>
          <div style="font-size:10px;color:#ffd54f">🪙 ${ch.rewardGold} • 💎 ${ch.rewardGems} • ✨ ${ch.rewardShards}</div>
        </div>
      `;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="parchment-modal">
          <div class="parchment-roller-top">
            <h2>🧭 ${activeSaga.toUpperCase()} SAGA — Select Chapter</h2>
            <div style="display:flex;gap:8px;align-items:center">
              <button class="btn-primary" data-action="chron-back-world">🗺️ World Map</button>
              <button class="modal-close" data-action="close-modal">✕ Close</button>
            </div>
          </div>
          <div class="modal-body">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
              <button class="pill-btn ${activeSaga === 'nusantara' ? 'active' : ''}" data-chron-saga="nusantara">🐉 Nusantara (${c.nusantara || 0}/20)</button>
              <button class="pill-btn ${activeSaga === 'greece' ? 'active' : ''}" data-chron-saga="greece">🛡️ Greece (${c.greece || 0}/20)</button>
              <button class="pill-btn ${activeSaga === 'persia' ? 'active' : ''}" data-chron-saga="persia">🌙 Persia (${c.persia || 0}/20)</button>
              <button class="pill-btn ${activeSaga === 'egypt' ? 'active' : ''}" data-chron-saga="egypt">☀️ Egypt (${c.egypt || 0}/20)</button>
              <button class="pill-btn ${activeSaga === 'rome' ? 'active' : ''}" data-chron-saga="rome">🏛️ Rome (${c.rome || 0}/20)</button>
              <button class="pill-btn ${activeSaga === 'universal' ? 'active' : ''}" style="border-color:#ff6b6b" data-chron-saga="universal">🔥 Act VI (${c.universal || 0}/10)</button>
            </div>
            <div style="font-size:12px;color:#3a2412;margin-bottom:10px">
              ${sagaDesc[activeSaga]}
            </div>
            <div class="grid-cards">${chapterCards}</div>
          </div>
        </div>
      </div>
    `;
  }

  private renderChroniclesResultModal(): string {
    const r = this.lastChronResult;
    if (!r) return '';
    const nextCh = this.getAllChroniclesChapters().find(
      (c) => c.faction === r.faction && c.chapterNum === r.chapterNum + 1
    );
    return `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(520px, 94vw)">
          <div class="modal-header">
            <h2 style="color:${r.victory ? '#52f294' : '#ff7b72'}">
              ${r.victory ? `🏆 CHAPTER ${r.chapterNum} CLEARED!` : `💀 DEFEATED — Ch.${r.chapterNum}`}
            </h2>
            <button class="modal-close" data-action="chron-exit">✕</button>
          </div>
          <div class="modal-body" style="text-align:center">
            <div style="font-size:15px;font-weight:800;color:#f5d27a;margin-bottom:10px">${r.title}</div>
            ${
              r.relicUnlocked
                ? `<div style="padding:10px;background:rgba(245,210,122,0.16);border:1.5px solid #ffd54f;border-radius:10px;margin-bottom:12px;color:#ffd54f;font-weight:900">🗡️ RELIC UNLOCKED: ${r.relicUnlocked}!</div>`
                : ''
            }
            <div style="display:flex;justify-content:center;gap:16px;padding:10px;background:rgba(0,0,0,0.3);border-radius:10px;margin-bottom:12px;font-weight:800">
              <span style="color:#ffd54f">🪙 +${r.rewardGold}</span>
              <span style="color:#70d6ff">💎 +${r.rewardGems}</span>
              <span style="color:#d69eff">✨ +${r.rewardShards}</span>
            </div>
            <div style="font-size:12px;color:#b7a88e;margin-bottom:14px">
              Chests Opened: ${r.chestsLooted} • Lore Tablets Read: ${r.tabletsRead}
            </div>
            <div style="display:flex;justify-content:center;gap:10px">
              <button class="btn-secondary" data-action="chron-exit">Back to Camp</button>
              <button class="btn-secondary" data-action="chron-retry">Retry Ch.${r.chapterNum}</button>
              ${
                r.victory && nextCh
                  ? `<button class="btn-primary" data-play-chron="${nextCh.id}">Next: Ch.${nextCh.chapterNum} ➔</button>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderRaidModal(): string {
    const bosses: Array<{ id: 'enemy_colossus' | 'enemy_wyvern'; name: string; title: string; sprite: string; desc: string }> = [
      {
        id: 'enemy_colossus',
        name: 'Siege Colossus',
        title: 'Volcanic Titan',
        sprite: 'enemy_colossus',
        desc: 'Heavy armored melee juggernaut with earth-shattering AoE slams.',
      },
      {
        id: 'enemy_wyvern',
        name: 'Dread Wyvern',
        title: 'Winged Dragon Boss',
        sprite: 'enemy_wyvern',
        desc: 'Ranged dragon boss raining scorching Dragonfire across your squad.',
      },
    ];

    const bossCards = bosses
      .map((b) => {
        const selected = this.save.selectedRaidBoss === b.id;
        return `
          <div class="roster-card ${selected ? 'Legendary selected-slot' : ''}" style="cursor:pointer" data-pick-raid-boss="${b.id}">
            <div class="rc-head">
              <img src="assets/sprites/${b.sprite}.png" alt="${b.name}" />
              <div>
                <div class="rc-name">${b.name} ${selected ? '<span style="color:#52f294;font-size:10px">[SELECTED]</span>' : ''}</div>
                <div class="rc-sub">${b.title} • Infinite HP</div>
              </div>
            </div>
            <div class="rc-ult">${b.desc}</div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(680px, 94vw)">
          <div class="modal-header">
            <h2>🐉 60-Second Boss Raid Challenge</h2>
            <button class="modal-close" data-action="close-modal">✕ Close</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;justify-content:space-between;align-items:center;background:rgba(224,83,71,0.14);border:1px solid rgba(224,83,71,0.45);border-radius:10px;padding:10px 14px;margin-bottom:12px">
              <div>
                <div style="font-size:12px;color:#ffb1aa;font-weight:700">Deal as much damage as possible in 60 seconds!</div>
                <div style="font-size:11px;color:#d5c5a8;margin-top:2px">Tiers: Bronze 10k • Silver 25k • Gold 50k • Mythic 100k+</div>
              </div>
              <div style="text-align:right">
                <div style="font-size:10px;color:#b7a88e">PERSONAL BEST</div>
                <div style="font-size:18px;font-weight:900;color:#ffd54f">🔥 ${(this.save.raidBestDamage || 0).toLocaleString()}</div>
              </div>
            </div>
            <div class="grid-cards" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-bottom:16px">
              ${bossCards}
            </div>
            <div style="display:flex;justify-content:center">
              <button class="fight-btn" style="padding:10px 32px;font-size:17px" data-action="start-boss-raid">🐉 START 60s RAID!</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private computeSortedHeroIds(): string[] {
    const allIds = Object.keys(this.save.roster);
    return [...allIds].sort((idA, idB) => {
      const oa = this.save.roster[idA];
      const ob = this.save.roster[idB];
      const ha = HERO_MAP[idA];
      const hb = HERO_MAP[idB];
      if (!oa || !ob || !ha || !hb) return 0;
      const sa = getHeroStats(ha, oa);
      const sb = getHeroStats(hb, ob);
      switch (this.heroSortBy) {
        case 'hp':
          return sb.maxHp - sa.maxHp;
        case 'atk':
          return sb.atk - sa.atk;
        case 'def':
          return sb.defense - sa.defense;
        case 'level':
          return ob.level - oa.level || sb.power - sa.power;
        case 'stars':
          return ob.stars - oa.stars || sb.power - sa.power;
        case 'power':
        default:
          return sb.power - sa.power;
      }
    });
  }

  private renderHeroesModal(): string {
    // Keep hero order stable while upgrading so cards never jump around; only re-sort when sort/filter changes or modal opens
    const allIds = Object.keys(this.save.roster);
    if (
      this.heroOrderCache.length !== allIds.length ||
      this.heroOrderCache.some((id) => !this.save.roster[id])
    ) {
      this.heroOrderCache = this.computeSortedHeroIds();
    }

    const ownedList = this.heroOrderCache
      .map((id) => this.save.roster[id])
      .filter((owned) => {
        if (!owned) return false;
        const def = HERO_MAP[owned.heroId];
        if (!def) return false;
        if (this.heroFilterFaction !== 'all' && def.faction !== this.heroFilterFaction) return false;
        if (this.heroFilterRole !== 'all' && def.role !== this.heroFilterRole) return false;
        return true;
      });

    const sortOptions: Array<{ key: HeroSortKey; label: string }> = [
      { key: 'power', label: '⚡ Power' },
      { key: 'hp', label: '❤️ HP' },
      { key: 'atk', label: '⚔️ ATK' },
      { key: 'def', label: '🛡️ DEF' },
      { key: 'level', label: '📈 Lv' },
      { key: 'stars', label: '★ Stars' },
    ];
    const factionOptions: Array<{ key: 'all' | FactionId; label: string }> = [
      { key: 'all', label: 'All' },
      { key: 'nusantara', label: '🐉 Nusantara' },
      { key: 'rome', label: '🏛️ Rome' },
      { key: 'greece', label: '🛡️ Greece' },
      { key: 'persia', label: '🌙 Persia' },
      { key: 'egypt', label: '☀️ Egypt' },
      { key: 'universal', label: '✨ Univ' },
    ];
    const roleOptions: Array<{ key: 'all' | HeroRole; label: string }> = [
      { key: 'all', label: 'All' },
      { key: 'Tank', label: 'Tank' },
      { key: 'Warrior', label: 'Warrior' },
      { key: 'Ranger', label: 'Ranger' },
      { key: 'Mage', label: 'Mage' },
      { key: 'Support', label: 'Support' },
      { key: 'Assassin', label: 'Assassin' },
    ];

    const toolbarHtml = `
      <div class="filter-toolbar">
        <div class="filter-group">
          <span class="filter-label">Sort:</span>
          ${sortOptions
            .map(
              (o) =>
                `<button class="pill-btn ${this.heroSortBy === o.key ? 'active' : ''}" data-sort-heroes="${o.key}">${o.label}</button>`
            )
            .join('')}
        </div>
        <div class="filter-group">
          <span class="filter-label">Faction:</span>
          ${factionOptions
            .map(
              (o) =>
                `<button class="pill-btn ${this.heroFilterFaction === o.key ? 'active' : ''}" data-filter-faction="${o.key}">${o.label}</button>`
            )
            .join('')}
        </div>
        <div class="filter-group">
          <span class="filter-label">Role:</span>
          ${roleOptions
            .map(
              (o) =>
                `<button class="pill-btn ${this.heroFilterRole === o.key ? 'active' : ''}" data-filter-role="${o.key}">${o.label}</button>`
            )
            .join('')}
        </div>
      </div>
    `;

    const cards = ownedList
      .map((owned) => {
        const def = HERO_MAP[owned.heroId];
        if (!def) return '';
        const stats = getHeroStats(def, owned);
        const cost = getLevelUpCost(owned.level);
        const canLvl = this.save.gold >= cost.gold && this.save.shards >= cost.shards;
        const starCost = getStarAscendCost(owned.stars);
        const canAscend = owned.stars < 5 && owned.shards >= starCost;
        const fac = FACTION_INFO[def.faction];
        const deployed = this.save.formation.includes(def.id);
        const isJustUpgraded = this.lastUpgradedHeroId === def.id;

        return `
          <div class="roster-card ${def.rarity} ${isJustUpgraded ? 'just-upgraded' : ''}">
            <div class="rc-head">
              <img src="assets/sprites/${def.spriteKey}.png" alt="${def.name}" />
              <div style="min-width:0;flex:1">
                <div class="rc-name" style="display:flex;align-items:center;gap:5px;flex-wrap:nowrap">
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${def.name}</span>
                  ${deployed ? '<span style="color:#52f294;font-size:10px;white-space:nowrap">[SQUAD]</span>' : ''}
                </div>
                <div class="rc-sub">${fac.badge} ${fac.name} • ${def.role} • <strong style="color:#ffd54f">Lv.${owned.level}</strong></div>
                <div class="rc-stars">${'★'.repeat(owned.stars)}${'☆'.repeat(5 - owned.stars)} <span style="color:#b7a88e;font-size:10px">(${owned.shards} shards)</span></div>
              </div>
            </div>
            <div class="rc-stats">
              <span>❤️ ${stats.maxHp}</span>
              <span>⚔️ ${stats.atk}</span>
              <span>🛡️ ${stats.defense}</span>
              <span style="color:#ffd54f">⚡ ${stats.power}</span>
            </div>
            <div class="rc-ult"><strong>Ult — ${def.ultimate.name}:</strong> ${def.ultimate.description}</div>
            <div style="display:flex;gap:4px;margin-top:auto;align-items:center">
              <button class="btn-primary" style="flex:1;padding:6px 6px;font-size:11px" data-levelup="${def.id}" ${canLvl ? '' : 'disabled'}>
                Lv+1 (🪙${cost.gold}${cost.shards > 0 ? ` ✨${cost.shards}` : ''})
              </button>
              <button class="btn-secondary" style="padding:6px 7px;font-size:11px" data-levelup5="${def.id}" ${canLvl ? '' : 'disabled'} title="Upgrade up to 5 levels at once">
                +5
              </button>
              ${
                owned.level > 1
                  ? `<button class="btn-secondary" style="padding:6px 7px;font-size:11px;color:#ffb1aa" data-reset-hero="${def.id}" title="Reset to Lv.1 (100% Gold & Shards refund)">↺</button>`
                  : ''
              }
              ${
                owned.stars < 5
                  ? `<button class="btn-secondary" style="padding:6px 7px;font-size:11px" data-ascend="${def.id}" ${canAscend ? '' : 'disabled'}>★+1</button>`
                  : `<span style="font-size:10px;color:#ffd54f;font-weight:800;white-space:nowrap">MAX ★</span>`
              }
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <h2>🛡️ Hero Barracks & Upgrades (${ownedList.length}/${allIds.length})</h2>
            <button class="modal-close" data-action="close-modal">✕ Close</button>
          </div>
          <div class="modal-body">
            ${toolbarHtml}
            ${ownedList.length > 0 ? `<div class="grid-cards">${cards}</div>` : `<div style="text-align:center;padding:28px;color:#b7a88e">No heroes match this filter.</div>`}
          </div>
        </div>
      </div>
    `;
  }

  private renderFormationModal(): string {
    const slotLabels = [
      'Slot 1 — Front Top (Tank/Bruiser)',
      'Slot 2 — Front Bottom (Tank/Bruiser)',
      'Slot 3 — Back Top (DPS/Support)',
      'Slot 4 — Back Mid (DPS/Support)',
      'Slot 5 — Back Bottom (DPS/Support)',
    ];
    const syn = computeFactionSynergy(this.save.formation);

    const slotsHtml = this.save.formation
      .map((heroId, idx) => {
        const def = heroId ? HERO_MAP[heroId] : null;
        const owned = heroId ? this.save.roster[heroId] : null;
        return `
          <div class="slot-row ${this.selectedFormationSlot === idx ? 'active' : ''}" data-select-slot="${idx}">
            ${
              def
                ? `<img src="assets/sprites/${def.spriteKey}.png" alt="${def.name}" />`
                : `<div style="width:42px;height:42px;border-radius:8px;background:#100c09;display:flex;align-items:center;justify-content:center;color:#665744">+</div>`
            }
            <div style="flex:1">
              <div style="font-size:12px;font-weight:800;color:${def ? '#f5d27a' : '#8f806b'}">${def ? `${def.name} (Lv.${owned?.level || 1})` : 'Empty Slot'}</div>
              <div style="font-size:10px;color:#b7a88e">${slotLabels[idx]}</div>
            </div>
          </div>
        `;
      })
      .join('');

    const formFactionOptions: Array<{ key: 'all' | FactionId; label: string }> = [
      { key: 'all', label: 'All' },
      { key: 'nusantara', label: '🐉 Nus' },
      { key: 'rome', label: '🏛️ Rome' },
      { key: 'greece', label: '🛡️ Grk' },
      { key: 'persia', label: '🌙 Per' },
      { key: 'egypt', label: '☀️ Egy' },
      { key: 'universal', label: '✨ Univ' },
    ];
    const formRoleOptions: Array<{ key: 'all' | HeroRole; label: string }> = [
      { key: 'all', label: 'All' },
      { key: 'Tank', label: 'Tank' },
      { key: 'Warrior', label: 'Warrior' },
      { key: 'Ranger', label: 'Ranger' },
      { key: 'Mage', label: 'Mage' },
      { key: 'Support', label: 'Support' },
      { key: 'Assassin', label: 'Assassin' },
    ];

    const filteredRoster = Object.values(this.save.roster)
      .filter((owned) => {
        const def = HERO_MAP[owned.heroId];
        if (!def) return false;
        if (this.formFilterFaction !== 'all' && def.faction !== this.formFilterFaction) return false;
        if (this.formFilterRole !== 'all' && def.role !== this.formFilterRole) return false;
        return true;
      })
      .sort((a, b) => {
        const ha = HERO_MAP[a.heroId];
        const hb = HERO_MAP[b.heroId];
        return (hb ? getHeroStats(hb, b).power : 0) - (ha ? getHeroStats(ha, a).power : 0);
      });

    const rosterHtml = filteredRoster
      .map((owned) => {
        const def = HERO_MAP[owned.heroId];
        if (!def) return '';
        const stats = getHeroStats(def, owned);
        const currentSlot = this.save.formation.indexOf(def.id);
        const fac = FACTION_INFO[def.faction];
        return `
          <div class="roster-card ${def.rarity} ${currentSlot === this.selectedFormationSlot ? 'selected-slot' : ''}" style="cursor:pointer" data-assign-hero="${def.id}">
            <div class="rc-head">
              <img src="assets/sprites/${def.spriteKey}.png" alt="${def.name}" />
              <div>
                <div class="rc-name">${def.name}</div>
                <div class="rc-sub">${fac.badge} ${fac.name} • ${def.role}</div>
                <div style="font-size:11px;color:${currentSlot >= 0 ? '#52f294' : '#b7a88e'}">
                  ${currentSlot >= 0 ? `Assigned: Slot ${currentSlot + 1}` : 'Tap to Assign'}
                </div>
              </div>
            </div>
            <div class="rc-stats">
              <span>Lv.${owned.level} ${'★'.repeat(owned.stars)}</span>
              <span style="color:#ffd54f">⚡ ${stats.power}</span>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <h2>📐 5v5 Squad Formation — <span style="font-size:13px;color:#8bf5b5">${syn.label}</span></h2>
            <div style="display:flex;gap:8px;align-items:center">
              <button class="btn-primary" data-action="auto-best-squad">⚡ Auto-Best</button>
              <button class="modal-close" data-action="close-modal">✕ Done</button>
            </div>
          </div>
          <div class="modal-body">
            <div style="font-size:11px;color:#d5c5a8;margin-bottom:10px;background:rgba(245,210,122,0.08);border:1px solid rgba(245,210,122,0.2);border-radius:8px;padding:6px 10px">
              <strong>Faction Counter (+20% DMG):</strong> 🏛️ Rome ➔ 🛡️ Greece ➔ 🌙 Persia ➔ ☀️ Egypt ➔ 🐉 Nusantara ➔ 🏛️ Rome
            </div>
            <div class="formation-layout">
              <div>
                <div style="font-size:12px;color:#b7a88e;margin-bottom:8px">1. Pick a slot below:</div>
                <div class="slot-list">${slotsHtml}</div>
              </div>
              <div>
                <div style="font-size:12px;color:#b7a88e;margin-bottom:6px">2. Filter & tap a hero to assign to Slot ${this.selectedFormationSlot + 1}:</div>
                <div class="filter-toolbar" style="margin-bottom:8px;padding:6px 8px">
                  <div class="filter-group">
                    ${formFactionOptions
                      .map(
                        (o) =>
                          `<button class="pill-btn ${this.formFilterFaction === o.key ? 'active' : ''}" data-form-faction="${o.key}">${o.label}</button>`
                      )
                      .join('')}
                  </div>
                  <div class="filter-group">
                    ${formRoleOptions
                      .map(
                        (o) =>
                          `<button class="pill-btn ${this.formFilterRole === o.key ? 'active' : ''}" data-form-role="${o.key}">${o.label}</button>`
                      )
                      .join('')}
                  </div>
                </div>
                <div class="grid-cards">${rosterHtml || '<div style="padding:18px;color:#b7a88e">No heroes match filter.</div>'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderTavernModal(): string {
    const pullsHtml = this.lastPulls
      ? `
        <div style="margin-top:14px">
          <div style="font-weight:800;color:#f5d27a;margin-bottom:8px">Summon Results:</div>
          <div class="grid-cards">
            ${this.lastPulls
              .map((p) => {
                const fac = FACTION_INFO[p.hero.faction];
                return `
                  <div class="roster-card ${p.hero.rarity}">
                    <div class="rc-head">
                      <img src="assets/sprites/${p.hero.spriteKey}.png" alt="${p.hero.name}" />
                      <div>
                        <div class="rc-name">${p.hero.name}</div>
                        <div class="rc-sub">${p.hero.rarity} • ${fac.badge} ${fac.name}</div>
                        <div style="font-size:11px;font-weight:800;color:${p.isNew ? '#52f294' : '#d69eff'}">
                          ${p.isNew ? '★ NEW HERO!' : `+${p.shardsGained} Hero Shards`}
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `
      : `<div style="text-align:center;padding:24px;color:#b7a88e">Summon legendary Commanders & warriors across Rome, Greece, Persia, Egypt, and Nusantara!<br/>Rates: 14% Legendary • 38% Epic • 48% Rare (5× guarantees Epic or Legendary!)</div>`;

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <h2>✨ Citadel Tavern — Hero Summon</h2>
            <button class="modal-close" data-action="close-modal">✕ Close</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:8px 0">
              <button class="btn-secondary" style="padding:12px 22px;font-size:14px" data-summon="1" ${this.save.gems >= 120 ? '' : 'disabled'}>
                Summon 1× (💎 120)
              </button>
              <button class="btn-primary" style="padding:12px 26px;font-size:14px" data-summon="5" ${this.save.gems >= 500 ? '' : 'disabled'}>
                Summon 5× (💎 500 — Guaranteed Epic+)
              </button>
            </div>
            ${pullsHtml}
          </div>
        </div>
      </div>
    `;
  }

  private renderStagesModal(): string {
    const maxUnlocked = this.save.highestStage + 1;
    const stages = [...CAMPAIGN_STAGES];
    if (this.save.highestStage >= 15) {
      for (let sid = 16; sid <= maxUnlocked; sid++) {
        stages.push(getStageDef(sid));
      }
    }

    const cards = stages
      .map((s) => {
        const locked = s.id > maxUnlocked;
        const cleared = s.id <= this.save.highestStage;
        const active = s.id === this.save.selectedStage;
        return `
          <div class="stage-card ${active ? 'active' : ''} ${locked ? 'locked' : ''}" data-pick-stage="${locked ? '' : s.id}">
            <img src="assets/maps/${s.mapKey}.jpg" alt="${s.name}" />
            <div class="stage-card-body">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="color:#f5d27a;font-size:13px">Stage ${s.id}: ${s.name}</strong>
                <span style="font-size:11px">${locked ? '🔒' : cleared ? '✅' : s.isBossStage ? '👑' : '⚔️'}</span>
              </div>
              <div style="font-size:11px;color:#b7a88e;margin-top:2px">${s.chapterName} • ⚡ ${s.recommendedPower.toLocaleString()}</div>
              <div style="font-size:11px;color:#ffd54f;margin-top:4px">🪙 ${s.rewardGold} • 💎 ${s.rewardGems} • ✨ ${s.rewardShards}</div>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <h2>🗺️ World Campaign & Endless Tower (Cleared: ${this.save.highestStage})</h2>
            <button class="modal-close" data-action="close-modal">✕ Close</button>
          </div>
          <div class="modal-body">
            <div class="stage-grid">${cards}</div>
          </div>
        </div>
      </div>
    `;
  }

  private renderResultModal(): string {
    const r = this.lastResult;
    if (!r) return '';
    const maxDmg = Math.max(1, ...r.damageReport.map((d) => d.damageDealt));

    const rows = r.damageReport
      .map((d) => {
        const pct = Math.round((d.damageDealt / maxDmg) * 100);
        return `
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
            <img src="assets/sprites/${d.spriteKey}.png" style="width:36px;height:36px;object-fit:contain;opacity:${d.alive ? 1 : 0.45}" />
            <div style="flex:1">
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700">
                <span>${d.name} ${d.alive ? '' : '💀'}</span>
                <span>⚔️ ${d.damageDealt.toLocaleString()}${d.healingDone > 0 ? ` • 💚 ${d.healingDone.toLocaleString()}` : ''}</span>
              </div>
              <div class="bar-track" style="height:8px;margin-top:4px">
                <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#e05347,#f5d27a)"></div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const headerTitle = r.isBossRaid
      ? `🐉 BOSS RAID COMPLETE — ${r.raidBossName || 'Boss'} (${r.durationSec}s)`
      : `${r.victory ? '🏆 VICTORY!' : '💀 DEFEAT'} — Stage ${r.stageId} (${r.durationSec}s)`;

    const raidSummaryHtml = r.isBossRaid
      ? `
        <div style="text-align:center;padding:10px;background:rgba(245,210,122,0.12);border:1px solid rgba(245,210,122,0.4);border-radius:10px;margin-bottom:10px">
          <div style="font-size:13px;font-weight:800;color:#ffd54f">${r.raidTier || ''} ${r.isNewRaidRecord ? '✨ NEW RECORD!' : ''}</div>
          <div style="font-size:22px;font-weight:900;color:#fff;margin-top:2px">🔥 ${(r.totalRaidDamage || 0).toLocaleString()} TOTAL DAMAGE</div>
        </div>
      `
      : '';

    return `
      <div class="modal-backdrop">
        <div class="modal-card" style="width:min(560px, 94vw)">
          <div class="modal-header">
            <h2 style="color:${r.isBossRaid ? '#ffd54f' : r.victory ? '#52f294' : '#ff7b72'}">
              ${headerTitle}
            </h2>
            <button class="modal-close" data-action="back-to-camp">✕</button>
          </div>
          <div class="modal-body">
            ${raidSummaryHtml}
            <div style="display:flex;justify-content:center;gap:16px;padding:10px;background:rgba(0,0,0,0.28);border-radius:10px;margin-bottom:14px;font-weight:800">
              <span style="color:#ffd54f">🪙 +${r.rewardGold}</span>
              ${r.rewardGems > 0 ? `<span style="color:#70d6ff">💎 +${r.rewardGems}${r.firstClear ? ' (1st Clear!)' : ''}</span>` : ''}
              <span style="color:#d69eff">✨ +${r.rewardShards}</span>
            </div>
            <div style="font-size:12px;color:#b7a88e;margin-bottom:8px;font-weight:700">Battle Damage & Healing Report:</div>
            ${rows}
            <div style="display:flex;justify-content:center;gap:10px;margin-top:16px">
              <button class="btn-secondary" data-action="back-to-camp">Back to Camp</button>
              ${
                r.isBossRaid
                  ? `<button class="btn-primary" data-action="start-boss-raid">🐉 Raid Again</button>`
                  : `<button class="btn-secondary" data-action="retry-stage">Retry</button>
                     ${
                       r.victory
                         ? `<button class="btn-primary" data-action="next-stage">Next Stage ➔</button>`
                         : `<button class="btn-primary" data-action="open-heroes">Upgrade Heroes</button>`
                     }`
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private bindEvents(): void {
    this.root.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.unlock();
        const act = el.getAttribute('data-action');
        if (act === 'toggle-audio') {
          this.save.musicEnabled = !this.save.musicEnabled;
          this.save.sfxEnabled = this.save.musicEnabled;
          soundEngine.configure(this.save.musicEnabled, this.save.sfxEnabled);
          persistSave(this.save);
          this.render();
        } else if (act === 'open-heroes') {
          soundEngine.play('select');
          this.heroOrderCache = [];
          this.lastUpgradedHeroId = null;
          this.activeModal = 'heroes';
          this.render();
        } else if (act === 'open-formation') {
          soundEngine.play('select');
          this.activeModal = 'formation';
          this.render();
        } else if (act === 'auto-best-squad') {
          autoBuildBestSquad(this.save);
          soundEngine.play('buff');
          haptics.medium();
          this.showToast('⚡ Auto-equipped strongest 5v5 squad!');
        } else if (act === 'open-tavern') {
          soundEngine.play('select');
          this.activeModal = 'tavern';
          this.render();
        } else if (act === 'open-stages') {
          soundEngine.play('select');
          this.activeModal = 'stages';
          this.render();
        } else if (act === 'open-raid') {
          soundEngine.play('select');
          this.activeModal = 'raid';
          this.render();
        } else if (act === 'open-backup') {
          soundEngine.play('select');
          this.activeModal = 'backup';
          this.render();
        } else if (act === 'copy-save-code') {
          const box = this.root.querySelector('#export-save-box') as HTMLTextAreaElement | null;
          if (box) {
            box.select();
            navigator.clipboard?.writeText(box.value).catch(() => {});
            soundEngine.play('gold_pickup');
            this.showToast('📋 Save Code copied! Simpan di catatan HP kamu.');
          }
        } else if (act === 'restore-save-code') {
          const box = this.root.querySelector('#import-save-box') as HTMLTextAreaElement | null;
          if (box && importSaveCode(box.value, this.save)) {
            soundEngine.play('victory');
            haptics.success();
            this.activeModal = null;
            this.getScene()?.loadPreview(this.save);
            this.showToast('✅ Save Data restored successfully!');
          } else {
            soundEngine.play('defeat');
            this.showToast('❌ Kode Save tidak valid!');
          }
        } else if (act === 'open-chronicles') {
          soundEngine.play('select');
          this.chronMapView = 'world';
          this.activeModal = 'chronicles_map';
          this.render();
        } else if (act === 'chron-back-world') {
          soundEngine.play('select');
          this.chronMapView = 'world';
          this.render();
        } else if (act === 'open-codex') {
          soundEngine.play('select');
          this.activeModal = 'codex';
          this.render();
        } else if (act === 'chron-exit') {
          soundEngine.play('select');
          this.exitChroniclesToCamp();
        } else if (act === 'chron-retry') {
          if (this.activeChronChapter) {
            this.enterChroniclesChapter(this.activeChronChapter);
          }
        } else if (act === 'chron-reset-puzzle') {
          this.getChronScene()?.resetPuzzle();
        } else if (act === 'chron-atk') {
          this.getChronScene()?.triggerAttack();
        } else if (act === 'chron-dash') {
          this.getChronScene()?.triggerDash();
        } else if (act === 'chron-interact') {
          this.getChronScene()?.triggerInteract();
        } else if (act === 'chron-ult') {
          this.getChronScene()?.triggerUltimate();
        } else if (act === 'chron-next-dialogue') {
          soundEngine.play('select');
          if (!this.activeDialogue) return;
          if (this.activeDialogue.idx + 1 < this.activeDialogue.lines.length) {
            this.activeDialogue.idx += 1;
            this.render();
          } else {
            const src = this.activeDialogue.source;
            this.activeDialogue = null;
            if (src === 'outro') {
              this.activeModal = 'chronicles_result';
            } else {
              this.getChronScene()?.resumeFromDialogue();
            }
            this.render();
          }
        } else if (act === 'start-boss-raid') {
          this.activeModal = null;
          this.getScene()?.startBossRaid(this.save, this.save.selectedRaidBoss || 'enemy_colossus');
          this.render();
        } else if (act === 'close-modal') {
          soundEngine.play('select');
          this.activeModal = null;
          this.getScene()?.loadPreview(this.save);
          this.render();
        } else if (act === 'claim-afk') {
          const loot = claimAfkRewards(this.save);
          if (loot.gold > 0 || loot.shards > 0 || loot.gems > 0) {
            soundEngine.play('gold_pickup');
            this.showToast(`Claimed AFK Loot: +${loot.gold} Gold, +${loot.shards} Shards${loot.gems ? `, +${loot.gems} Gems` : ''}!`);
          } else {
            this.showToast('Relic Chest is filling up! Check back in a minute.');
          }
        } else if (act === 'start-battle') {
          this.activeModal = null;
          this.getScene()?.startBattle(this.save);
          this.render();
        } else if (act === 'toggle-auto') {
          soundEngine.play('select');
          this.save.autoUltimate = !this.save.autoUltimate;
          persistSave(this.save);
          this.render();
        } else if (act === 'toggle-speed') {
          soundEngine.play('select');
          this.save.battleSpeed = this.save.battleSpeed === 1 ? 2 : 1;
          persistSave(this.save);
          this.render();
        } else if (act === 'retreat' || act === 'back-to-camp') {
          soundEngine.play('select');
          this.clearUltimateCutIn();
          this.activeModal = null;
          this.getScene()?.loadPreview(this.save);
          this.render();
        } else if (act === 'retry-stage') {
          this.clearUltimateCutIn();
          this.activeModal = null;
          this.getScene()?.loadPreview(this.save);
          this.getScene()?.startBattle(this.save);
          this.render();
        } else if (act === 'next-stage') {
          this.clearUltimateCutIn();
          this.activeModal = null;
          this.save.selectedStage += 1;
          persistSave(this.save);
          this.getScene()?.loadPreview(this.save);
          this.render();
        }
      });
    });

    // Ultimate portrait card taps
    this.root.querySelectorAll('[data-ult-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        const slot = Number(el.getAttribute('data-ult-slot'));
        this.getScene()?.triggerHeroUltimate(slot);
      });
    });

    // Hero sort & filter controls
    this.root.querySelectorAll('[data-sort-heroes]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.heroSortBy = el.getAttribute('data-sort-heroes') as HeroSortKey;
        this.heroOrderCache = this.computeSortedHeroIds();
        this.render();
      });
    });
    this.root.querySelectorAll('[data-filter-faction]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.heroFilterFaction = el.getAttribute('data-filter-faction') as 'all' | FactionId;
        this.render();
      });
    });
    this.root.querySelectorAll('[data-filter-role]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.heroFilterRole = el.getAttribute('data-filter-role') as 'all' | HeroRole;
        this.render();
      });
    });

    // Hero level up (+1) — uses toast notification (like star ascend) + subtle glow, zero card height shift!
    this.root.querySelectorAll('[data-levelup]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-levelup')!;
        const def = HERO_MAP[id];
        const owned = this.save.roster[id];
        const before = def && owned ? getHeroStats(def, owned) : null;
        if (levelUpHero(this.save, id)) {
          soundEngine.play('level_up');
          haptics.light();
          const after = def && this.save.roster[id] ? getHeroStats(def, this.save.roster[id]) : null;
          this.lastUpgradedHeroId = id;
          if (this.upgradeFlashTimer) window.clearTimeout(this.upgradeFlashTimer);
          this.upgradeFlashTimer = window.setTimeout(() => {
            this.lastUpgradedHeroId = null;
            if (this.activeModal === 'heroes') this.render();
          }, 650);
          const msg =
            before && after
              ? `⬆ ${def?.name} Lv.${this.save.roster[id].level}! (+${after.maxHp - before.maxHp} HP • +${after.atk - before.atk} ATK • +${after.power - before.power} ⚡)`
              : `⬆ ${def?.name} Lv.${this.save.roster[id]?.level || ''}!`;
          this.showToast(msg);
        }
      });
    });

    // Hero level up (+5)
    this.root.querySelectorAll('[data-levelup5]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-levelup5')!;
        const def = HERO_MAP[id];
        const owned = this.save.roster[id];
        const before = def && owned ? getHeroStats(def, owned) : null;
        const gained = levelUpHeroMulti(this.save, id, 5);
        if (gained > 0) {
          soundEngine.play('level_up');
          haptics.medium();
          const after = def && this.save.roster[id] ? getHeroStats(def, this.save.roster[id]) : null;
          this.lastUpgradedHeroId = id;
          if (this.upgradeFlashTimer) window.clearTimeout(this.upgradeFlashTimer);
          this.upgradeFlashTimer = window.setTimeout(() => {
            this.lastUpgradedHeroId = null;
            if (this.activeModal === 'heroes') this.render();
          }, 700);
          const msg =
            before && after
              ? `⬆ ${def?.name} +${gained} Lv (Lv.${this.save.roster[id].level})! (+${after.maxHp - before.maxHp} HP • +${after.atk - before.atk} ATK • +${after.power - before.power} ⚡)`
              : `⬆ ${def?.name} +${gained} Lv!`;
          this.showToast(msg);
        }
      });
    });

    // Hero level reset (100% Gold & Shards refund)
    this.root.querySelectorAll('[data-reset-hero]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-reset-hero')!;
        const def = HERO_MAP[id];
        const refund = resetHeroLevel(this.save, id);
        if (refund) {
          soundEngine.play('gold_pickup');
          haptics.medium();
          this.showToast(
            `↺ Reset ${def?.name || 'Hero'} to Lv.1! Refunded +${refund.gold.toLocaleString()} Gold${refund.shards ? ` & +${refund.shards} Shards` : ''}`
          );
        }
      });
    });

    // Formation filters
    this.root.querySelectorAll('[data-form-faction]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.formFilterFaction = el.getAttribute('data-form-faction') as 'all' | FactionId;
        this.render();
      });
    });
    this.root.querySelectorAll('[data-form-role]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.formFilterRole = el.getAttribute('data-form-role') as 'all' | HeroRole;
        this.render();
      });
    });

    // Hero star ascend
    this.root.querySelectorAll('[data-ascend]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-ascend')!;
        if (ascendHeroStar(this.save, id)) {
          soundEngine.play('victory');
          haptics.success();
          this.showToast(`${HERO_MAP[id]?.name || 'Hero'} ascended to ★${this.save.roster[id].stars}!`);
        }
      });
    });

    // Formation slot selection
    this.root.querySelectorAll('[data-select-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.selectedFormationSlot = Number(el.getAttribute('data-select-slot'));
        this.render();
      });
    });

    // Formation hero assignment (swaps cleanly if already in another slot)
    this.root.querySelectorAll('[data-assign-hero]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        const heroId = el.getAttribute('data-assign-hero')!;
        const existingIdx = this.save.formation.indexOf(heroId);
        const prevInTarget = this.save.formation[this.selectedFormationSlot];
        if (existingIdx >= 0) {
          this.save.formation[existingIdx] = prevInTarget;
        }
        this.save.formation[this.selectedFormationSlot] = heroId;
        persistSave(this.save);
        this.render();
      });
    });

    // Summon buttons
    this.root.querySelectorAll('[data-summon]').forEach((el) => {
      el.addEventListener('click', () => {
        const count = Number(el.getAttribute('data-summon')) as 1 | 5;
        const res = performSummon(this.save, count);
        if (res) {
          soundEngine.play('summon');
          this.lastPulls = res;
          this.render();
        }
      });
    });

    // World Map region pin clicks
    this.root.querySelectorAll('[data-world-pin]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.selectedChronSaga = el.getAttribute('data-world-pin') as
          | 'nusantara'
          | 'greece'
          | 'persia'
          | 'egypt'
          | 'rome'
          | 'universal';
        this.chronMapView = 'chapters';
        this.render();
      });
    });

    // Artifact Codex tabs, equip & claim
    this.root.querySelectorAll('[data-codex-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.codexTab = el.getAttribute('data-codex-tab') as 'all' | 'equipped';
        this.render();
      });
    });
    this.root.querySelectorAll('[data-equip-art]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-equip-art')!;
        this.save.equippedArtifacts = this.save.equippedArtifacts || [];
        const idx = this.save.equippedArtifacts.indexOf(id);
        if (idx >= 0) {
          this.save.equippedArtifacts.splice(idx, 1);
          soundEngine.play('select');
          this.showToast(`Unequipped ${ARTIFACT_MAP[id]?.name || 'Artifact'}`);
        } else if (this.save.equippedArtifacts.length < 3) {
          this.save.equippedArtifacts.push(id);
          soundEngine.play('buff');
          haptics.light();
          this.showToast(`Equipped ${ARTIFACT_MAP[id]?.name || 'Artifact'}!`);
        } else {
          this.showToast('Max 3 Artifacts equipped! Unequip one first.');
        }
        persistSave(this.save);
        this.render();
      });
    });
    this.root.querySelectorAll('[data-claim-codex]').forEach((el) => {
      el.addEventListener('click', () => {
        const reg = el.getAttribute('data-claim-codex')!;
        this.save.claimedCodexRegions = this.save.claimedCodexRegions || [];
        if (!this.save.claimedCodexRegions.includes(reg)) {
          this.save.claimedCodexRegions.push(reg);
          this.save.gems += 100;
          persistSave(this.save);
          soundEngine.play('victory');
          haptics.success();
          this.showToast('💎 Claimed +100 Gems from Artifact Codex!');
        }
      });
    });

    // Chronicles saga switcher
    this.root.querySelectorAll('[data-chron-saga]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        this.selectedChronSaga = el.getAttribute('data-chron-saga') as
          | 'nusantara'
          | 'greece'
          | 'persia'
          | 'egypt'
          | 'rome'
          | 'universal';
        this.render();
      });
    });

    // Chronicles chapter picker
    this.root.querySelectorAll('[data-play-chron]').forEach((el) => {
      el.addEventListener('click', () => {
        const chId = el.getAttribute('data-play-chron');
        if (!chId) return;
        const ch = this.getAllChroniclesChapters().find((c) => c.id === chId);
        if (ch) {
          soundEngine.play('select');
          this.enterChroniclesChapter(ch);
        }
      });
    });

    // Chronicles tag-switch party
    this.root.querySelectorAll('[data-chron-switch]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.getAttribute('data-chron-switch'));
        this.getChronScene()?.switchActiveHero(idx);
      });
    });

    // Chronicles branching dialogue choices
    this.root.querySelectorAll('[data-chron-choice]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!this.activeDialogue) return;
        const line = this.activeDialogue.lines[this.activeDialogue.idx];
        const ci = Number(el.getAttribute('data-chron-choice'));
        const choice = line?.choices?.[ci];
        if (!choice) return;
        soundEngine.play('buff');
        this.save.moralChoices = { ...this.save.moralChoices, [choice.choiceKey]: choice.choiceValue };
        if (choice.bonusGold) this.save.gold += choice.bonusGold;
        persistSave(this.save);
        this.activeDialogue = {
          lines: [{ speaker: 'Gajah Mada', spriteKey: 'cmd_nusantara', text: choice.replyText }],
          idx: 0,
          source: 'choice_reply',
        };
        this.render();
      });
    });

    // Raid boss selector
    this.root.querySelectorAll('[data-pick-raid-boss]').forEach((el) => {
      el.addEventListener('click', () => {
        soundEngine.play('select');
        const bossId = el.getAttribute('data-pick-raid-boss') as 'enemy_colossus' | 'enemy_wyvern';
        this.save.selectedRaidBoss = bossId;
        persistSave(this.save);
        this.render();
      });
    });

    // Stage picker
    this.root.querySelectorAll('[data-pick-stage]').forEach((el) => {
      el.addEventListener('click', () => {
        const raw = el.getAttribute('data-pick-stage');
        if (!raw) return;
        soundEngine.play('select');
        this.save.selectedStage = Number(raw);
        persistSave(this.save);
        this.activeModal = null;
        this.getScene()?.loadPreview(this.save);
        this.render();
      });
    });
  }
}
