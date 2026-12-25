import { soundEngine } from './audio';
import {
  FACTION_INFO,
  HERO_MAP,
  computeFactionSynergy,
  getHeroStats,
  getLevelUpCost,
  getStarAscendCost,
} from './data/heroes';
import { CAMPAIGN_STAGES, getStageDef } from './data/stages';
import type { BattleScene } from './scenes/BattleScene';
import {
  ascendHeroStar,
  claimAfkRewards,
  getAfkRewards,
  getSquadPower,
  levelUpHero,
  performSummon,
  persistSave,
  type SummonPullResult,
} from './state';
import type { BattleHeroSnapshot, BattleResult, SaveState } from './types';

type ActiveModal = null | 'heroes' | 'formation' | 'tavern' | 'stages' | 'raid' | 'result';

export class UIController {
  private root: HTMLElement;
  private save: SaveState;
  private battleMode: 'preview' | 'fighting' | 'ended' = 'preview';
  private isBossRaid = false;
  private raidTotalDamage = 0;
  private remainingSec = 90;
  private battleHeroes: BattleHeroSnapshot[] = [];
  private activeModal: ActiveModal = null;
  private selectedFormationSlot = 0;
  private lastPulls: SummonPullResult[] | null = null;
  private lastResult: BattleResult | null = null;
  private toastTimer: number | null = null;
  private toastMsg = '';
  private heroOrderCache: string[] = [];
  private lastUpgradedHeroId: string | null = null;
  private lastUpgradeDelta = '';
  private upgradeFlashTimer: number | null = null;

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
        remainingSec: number;
        heroes: BattleHeroSnapshot[];
      };
      this.battleMode = detail.mode;
      this.isBossRaid = Boolean(detail.isBossRaid);
      this.raidTotalDamage = detail.raidTotalDamage || 0;
      this.remainingSec = detail.remainingSec;
      this.battleHeroes = detail.heroes;
      if (this.battleMode === 'fighting') {
        this.updateBattleHudFast();
      } else {
        this.render();
      }
    });

    // Refresh HUD when player swaps hero positions directly on the arena
    window.addEventListener('citadel:formation-swapped', () => {
      this.showToast('Squad positions swapped!');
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

  public showToast(msg: string): void {
    this.toastMsg = msg;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.render();
    this.toastTimer = window.setTimeout(() => {
      this.toastMsg = '';
      this.render();
    }, 2400);
  }

  public render(): void {
    // Preserve scroll position of any open modal across re-renders
    const prevModalBody = this.root.querySelector('.modal-body') as HTMLElement | null;
    const savedScrollTop = prevModalBody ? prevModalBody.scrollTop : 0;

    const stage = getStageDef(this.save.selectedStage);
    const squadPower = getSquadPower(this.save);
    const syn = computeFactionSynergy(this.save.formation);
    const afk = getAfkRewards(this.save);

    const topBarHtml = `
      <div class="top-bar">
        <div class="top-group">
          <div class="brand-pill">⚔️ CITADEL LEGENDS</div>
          <div class="stage-pill" data-action="open-stages" title="Select Campaign Stage">
            <div>
              <div class="stage-title">Stage ${stage.id}: ${stage.name}${stage.isBossStage ? ' 👑' : ''}</div>
              <div class="stage-sub">${stage.chapterName}</div>
            </div>
          </div>
          <div class="power-pill" title="Squad Power vs Stage Recommended Power">
            <span style="color:${squadPower >= stage.recommendedPower ? '#52f294' : '#ffb84d'}">⚡ ${squadPower.toLocaleString()}</span>
            <span style="color:#8f806b">/</span>
            <span style="color:#ff8a80">${stage.recommendedPower.toLocaleString()}</span>
          </div>
          <div class="synergy-pill ${syn.atkPct === 0 ? 'inactive' : ''}">${syn.label}</div>
        </div>
        <div class="top-group">
          <div class="res-pill">🪙 <span style="color:#ffd54f">${this.save.gold.toLocaleString()}</span></div>
          <div class="res-pill">💎 <span style="color:#70d6ff">${this.save.gems.toLocaleString()}</span></div>
          <div class="res-pill">✨ <span style="color:#d69eff">${this.save.shards.toLocaleString()}</span></div>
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
          }</div>`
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
                <div class="hbc-ult-tag">${!h.alive ? 'FALLEN' : ready ? '⚡ TAP ULT!' : h.role}</div>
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
      if (tag) tag.textContent = !h.alive ? 'FALLEN' : ready ? '⚡ TAP ULT!' : h.role;
    }
  }

  private renderModal(): string {
    if (this.activeModal === 'heroes') return this.renderHeroesModal();
    if (this.activeModal === 'formation') return this.renderFormationModal();
    if (this.activeModal === 'tavern') return this.renderTavernModal();
    if (this.activeModal === 'stages') return this.renderStagesModal();
    if (this.activeModal === 'raid') return this.renderRaidModal();
    if (this.activeModal === 'result') return this.renderResultModal();
    return '';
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

  private renderHeroesModal(): string {
    // Keep hero order stable while modal is open so upgraded cards never jump away
    const allIds = Object.keys(this.save.roster);
    if (
      this.heroOrderCache.length !== allIds.length ||
      this.heroOrderCache.some((id) => !this.save.roster[id])
    ) {
      this.heroOrderCache = [...allIds].sort((idA, idB) => {
        const depA = this.save.formation.includes(idA) ? 1 : 0;
        const depB = this.save.formation.includes(idB) ? 1 : 0;
        if (depA !== depB) return depB - depA;
        const ha = HERO_MAP[idA];
        const hb = HERO_MAP[idB];
        const pa = ha ? getHeroStats(ha, this.save.roster[idA]).power : 0;
        const pb = hb ? getHeroStats(hb, this.save.roster[idB]).power : 0;
        return pb - pa;
      });
    }
    const ownedList = this.heroOrderCache.map((id) => this.save.roster[id]).filter(Boolean);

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
            ${isJustUpgraded && this.lastUpgradeDelta ? `<div class="lvlup-banner">⬆ ${this.lastUpgradeDelta}</div>` : ''}
            <div class="rc-head">
              <img src="assets/sprites/${def.spriteKey}.png" alt="${def.name}" />
              <div>
                <div class="rc-name">${def.name} ${deployed ? '<span style="color:#52f294;font-size:10px">[IN SQUAD]</span>' : ''}</div>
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
            <div style="display:flex;gap:6px;margin-top:auto;">
              <button class="btn-primary" style="flex:1" data-levelup="${def.id}" ${canLvl ? '' : 'disabled'}>
                Lv+1 (🪙${cost.gold}${cost.shards > 0 ? ` ✨${cost.shards}` : ''})
              </button>
              ${
                owned.stars < 5
                  ? `<button class="btn-secondary" data-ascend="${def.id}" ${canAscend ? '' : 'disabled'}>★+1 (${owned.shards}/${starCost})</button>`
                  : `<span style="font-size:11px;color:#ffd54f;align-self:center;font-weight:800">MAX ★</span>`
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
            <h2>🛡️ Hero Barracks & Upgrades</h2>
            <button class="modal-close" data-action="close-modal">✕ Close</button>
          </div>
          <div class="modal-body">
            <div class="grid-cards">${cards}</div>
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

    const rosterHtml = Object.values(this.save.roster)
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
            <h2>📐 5v5 Squad Formation — <span style="font-size:14px;color:#8bf5b5">${syn.label}</span></h2>
            <button class="modal-close" data-action="close-modal">✕ Done</button>
          </div>
          <div class="modal-body">
            <div class="formation-layout">
              <div>
                <div style="font-size:12px;color:#b7a88e;margin-bottom:8px">1. Pick a slot below, then click a hero on the right:</div>
                <div class="slot-list">${slotsHtml}</div>
              </div>
              <div class="grid-cards">${rosterHtml}</div>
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
          this.activeModal = null;
          this.getScene()?.loadPreview(this.save);
          this.render();
        } else if (act === 'retry-stage') {
          this.activeModal = null;
          this.getScene()?.loadPreview(this.save);
          this.getScene()?.startBattle(this.save);
          this.render();
        } else if (act === 'next-stage') {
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

    // Hero level up
    this.root.querySelectorAll('[data-levelup]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-levelup')!;
        const def = HERO_MAP[id];
        const owned = this.save.roster[id];
        const before = def && owned ? getHeroStats(def, owned) : null;
        if (levelUpHero(this.save, id)) {
          soundEngine.play('level_up');
          const after = def && this.save.roster[id] ? getHeroStats(def, this.save.roster[id]) : null;
          this.lastUpgradedHeroId = id;
          this.lastUpgradeDelta =
            before && after
              ? `Lv.${this.save.roster[id].level}! +${after.maxHp - before.maxHp} HP • +${after.atk - before.atk} ATK • +${after.power - before.power} ⚡`
              : `Lv.${this.save.roster[id]?.level || ''}!`;
          if (this.upgradeFlashTimer) window.clearTimeout(this.upgradeFlashTimer);
          this.upgradeFlashTimer = window.setTimeout(() => {
            this.lastUpgradedHeroId = null;
            this.lastUpgradeDelta = '';
            if (this.activeModal === 'heroes') this.render();
          }, 1500);
          this.render();
        }
      });
    });

    // Hero star ascend
    this.root.querySelectorAll('[data-ascend]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-ascend')!;
        if (ascendHeroStar(this.save, id)) {
          soundEngine.play('victory');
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
