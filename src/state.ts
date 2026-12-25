import {
  HERO_DEFS,
  HERO_MAP,
  computeFactionSynergy,
  getHeroStats,
  getLevelUpCost,
  getStarAscendCost,
} from './data/heroes';
import type { HeroDef, OwnedHero, SaveState } from './types';

const SAVE_KEY = 'citadel_legends_save_v1';

export function createInitialSave(): SaveState {
  const starterIds = [
    'hoplite_rome',        // Front-Top Tank
    'cmd_nusantara',       // Front-Bot Legendary Warrior (Gajah Mada)
    'archer_greece',       // Back-Top Ranger
    'priestess_nusantara', // Back-Mid Healer
    'cavalry_persia',      // Back-Bot Warrior (or swapable)
  ];
  const roster: Record<string, OwnedHero> = {};
  for (const id of starterIds) {
    roster[id] = { heroId: id, level: 1, stars: 1, shards: 0 };
  }
  // Also give 1 extra hero on bench so formation swapping is immediately fun
  roster['archer_nusantara'] = { heroId: 'archer_nusantara', level: 1, stars: 1, shards: 0 };

  return {
    gold: 800,
    gems: 600, // Enough for a 5x summon right away or 2x single summons!
    shards: 25,
    highestStage: 0,
    selectedStage: 1,
    roster,
    formation: [
      'hoplite_rome',
      'cmd_nusantara',
      'archer_greece',
      'priestess_nusantara',
      'archer_nusantara',
    ],
    lastAfkClaimAt: Date.now() - 1000 * 60 * 12, // Start with 12 min of welcome AFK loot!
    autoUltimate: false,
    battleSpeed: 1,
    musicEnabled: true,
    sfxEnabled: true,
    totalBattlesWon: 0,
    raidBestDamage: 0,
    selectedRaidBoss: 'enemy_colossus',
  };
}

export function loadSave(): SaveState {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      roster: parsed.roster && Object.keys(parsed.roster).length > 0 ? parsed.roster : base.roster,
      formation:
        Array.isArray(parsed.formation) && parsed.formation.length === 5
          ? parsed.formation
          : base.formation,
    };
  } catch {
    return createInitialSave();
  }
}

export function persistSave(state: SaveState): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSquadPower(state: SaveState): number {
  const syn = computeFactionSynergy(state.formation);
  const synMult = 1 + (syn.atkPct + syn.hpPct) / 200;
  let total = 0;
  for (const id of state.formation) {
    if (!id) continue;
    const def = HERO_MAP[id];
    const owned = state.roster[id];
    if (!def || !owned) continue;
    total += getHeroStats(def, owned).power;
  }
  return Math.round(total * synMult);
}

export function getAfkRewards(state: SaveState): {
  minutes: number;
  gold: number;
  shards: number;
  gems: number;
} {
  const elapsedMs = Math.max(0, Date.now() - state.lastAfkClaimAt);
  const cappedMin = Math.min(720, Math.floor(elapsedMs / 60000)); // Up to 12h
  const stageScale = 1 + state.highestStage * 0.35;
  const gold = Math.round(cappedMin * 18 * stageScale);
  const shards = Math.floor(cappedMin * 0.5 * stageScale);
  const gems = Math.floor(cappedMin / 15) * 5;
  return { minutes: cappedMin, gold, shards, gems };
}

export function claimAfkRewards(state: SaveState): {
  gold: number;
  shards: number;
  gems: number;
} {
  const r = getAfkRewards(state);
  if (r.gold <= 0 && r.shards <= 0 && r.gems <= 0) {
    return { gold: 0, shards: 0, gems: 0 };
  }
  state.gold += r.gold;
  state.shards += r.shards;
  state.gems += r.gems;
  state.lastAfkClaimAt = Date.now();
  persistSave(state);
  return { gold: r.gold, shards: r.shards, gems: r.gems };
}

export function levelUpHero(state: SaveState, heroId: string): boolean {
  const owned = state.roster[heroId];
  if (!owned) return false;
  const cost = getLevelUpCost(owned.level);
  if (state.gold < cost.gold || state.shards < cost.shards) return false;
  state.gold -= cost.gold;
  state.shards -= cost.shards;
  owned.level += 1;
  persistSave(state);
  return true;
}

export function ascendHeroStar(state: SaveState, heroId: string): boolean {
  const owned = state.roster[heroId];
  if (!owned || owned.stars >= 5) return false;
  const needed = getStarAscendCost(owned.stars);
  if (owned.shards < needed) return false;
  owned.shards -= needed;
  owned.stars += 1;
  persistSave(state);
  return true;
}

export interface SummonPullResult {
  hero: HeroDef;
  isNew: boolean;
  shardsGained: number;
}

export function performSummon(state: SaveState, count: 1 | 5): SummonPullResult[] | null {
  const cost = count === 5 ? 500 : 120;
  if (state.gems < cost) return null;
  state.gems -= cost;

  const legendaries = HERO_DEFS.filter((h) => h.rarity === 'Legendary');
  const epics = HERO_DEFS.filter((h) => h.rarity === 'Epic');
  const rares = HERO_DEFS.filter((h) => h.rarity === 'Rare');

  const results: SummonPullResult[] = [];
  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    let pool: HeroDef[];
    // 5th pull in a 5x guarantees at least Epic!
    if (roll < 0.14) {
      pool = legendaries;
    } else if (roll < 0.52 || (count === 5 && i === 4)) {
      pool = epics;
    } else {
      pool = rares;
    }
    const hero = pool[Math.floor(Math.random() * pool.length)];
    const existing = state.roster[hero.id];
    if (existing) {
      const shardsGained = hero.rarity === 'Legendary' ? 25 : hero.rarity === 'Epic' ? 18 : 12;
      existing.shards += shardsGained;
      results.push({ hero, isNew: false, shardsGained });
    } else {
      state.roster[hero.id] = { heroId: hero.id, level: 1, stars: 1, shards: 0 };
      results.push({ hero, isNew: true, shardsGained: 0 });
    }
  }
  persistSave(state);
  return results;
}
