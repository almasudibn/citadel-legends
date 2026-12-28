import { ARTIFACT_MAP } from './data/artifacts';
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
    chroniclesCleared: { nusantara: 0, greece: 0, persia: 0, egypt: 0, rome: 0, universal: 0 },
    loreTabletsFound: [],
    relicsUnlocked: [],
    equippedArtifacts: [],
    claimedCodexRegions: [],
    moralChoices: {},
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

export function exportSaveCode(state: SaveState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

export function importSaveCode(rawCode: string, target: SaveState): boolean {
  try {
    const trimmed = rawCode.trim();
    if (!trimmed) return false;
    const bin = atob(trimmed);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<SaveState>;
    if (!parsed || typeof parsed.gold !== 'number' || !parsed.roster) return false;
    const base = createInitialSave();
    Object.assign(target, base, parsed);
    persistSave(target);
    return true;
  } catch {
    return false;
  }
}

export function getArtifactBonuses(state: SaveState): { atkPct: number; hpPct: number } {
  let atkPct = 0;
  let hpPct = 0;
  for (const id of state.equippedArtifacts || []) {
    const a = ARTIFACT_MAP[id];
    if (a) {
      atkPct += a.atkBonusPct;
      hpPct += a.hpBonusPct;
    }
  }
  return { atkPct, hpPct };
}

export function getSquadPower(state: SaveState): number {
  const syn = computeFactionSynergy(state.formation);
  const art = getArtifactBonuses(state);
  const synMult = 1 + (syn.atkPct + syn.hpPct + art.atkPct + art.hpPct) / 200;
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

export function levelUpHeroMulti(state: SaveState, heroId: string, maxSteps: number): number {
  const owned = state.roster[heroId];
  if (!owned) return 0;
  let gained = 0;
  for (let i = 0; i < maxSteps; i++) {
    const cost = getLevelUpCost(owned.level);
    if (state.gold < cost.gold || state.shards < cost.shards) break;
    state.gold -= cost.gold;
    state.shards -= cost.shards;
    owned.level += 1;
    gained += 1;
  }
  if (gained > 0) persistSave(state);
  return gained;
}

export function resetHeroLevel(state: SaveState, heroId: string): { gold: number; shards: number } | null {
  const owned = state.roster[heroId];
  if (!owned || owned.level <= 1) return null;
  let refundGold = 0;
  let refundShards = 0;
  for (let lv = 1; lv < owned.level; lv++) {
    const c = getLevelUpCost(lv);
    refundGold += c.gold;
    refundShards += c.shards;
  }
  owned.level = 1;
  state.gold += refundGold;
  state.shards += refundShards;
  persistSave(state);
  return { gold: refundGold, shards: refundShards };
}

export function autoBuildBestSquad(state: SaveState): void {
  const all = Object.values(state.roster)
    .map((o) => {
      const def = HERO_MAP[o.heroId];
      return def ? { def, owned: o, power: getHeroStats(def, o).power } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.power - a.power);

  if (all.length === 0) return;

  const picked: typeof all = [];
  const take = (item: (typeof all)[number] | undefined) => {
    if (item && !picked.includes(item) && picked.length < 5) {
      picked.push(item);
    }
  };

  // 1. Always secure strongest Tank (or Warrior) for Frontline Slot 0
  const tanks = all.filter((x) => x.def.role === 'Tank');
  const warriors = all.filter((x) => x.def.role === 'Warrior');
  const frontPool = [...tanks, ...warriors].sort((a, b) => b.power - a.power);
  take(tanks[0] || frontPool[0]);

  // 2. Secure second strongest Frontliner (Tank or Warrior) for Slot 1
  take(frontPool.find((x) => !picked.includes(x)));

  // 3. Always secure strongest Support/Healer if owned (keeps squad alive!)
  const supports = all.filter((x) => x.def.role === 'Support');
  take(supports[0]);

  // 4. Fill remaining slots with highest effective score (power + small faction synergy bonus)
  while (picked.length < 5) {
    const remaining = all.filter((x) => !picked.includes(x));
    if (remaining.length === 0) break;
    const facCounts: Record<string, number> = {};
    for (const p of picked) {
      if (p.def.faction !== 'universal') {
        facCounts[p.def.faction] = (facCounts[p.def.faction] || 0) + 1;
      }
    }
    remaining.sort((a, b) => {
      const bonusA = (facCounts[a.def.faction] || 0) >= 2 ? 1.12 : 1.0;
      const bonusB = (facCounts[b.def.faction] || 0) >= 2 ? 1.12 : 1.0;
      return b.power * bonusB - a.power * bonusA;
    });
    take(remaining[0]);
  }

  // Assign Frontline (Slots 0, 1) to Tanks/Warriors, Backline (Slots 2, 3, 4) to Ranged/Mage/Support/Assassin
  const frontFinal = picked
    .filter((x) => x.def.role === 'Tank' || x.def.role === 'Warrior')
    .sort((a, b) => (a.def.role === 'Tank' ? -1 : 1) - (b.def.role === 'Tank' ? -1 : 1) || b.power - a.power);
  const backFinal = picked.filter((x) => !frontFinal.includes(x)).sort((a, b) => b.power - a.power);

  const nextFormation: (string | null)[] = [null, null, null, null, null];
  const frontSlots = frontFinal.slice(0, 2);
  const overflowFront = frontFinal.slice(2);
  const backSlots = [...backFinal, ...overflowFront].slice(0, 3);

  frontSlots.forEach((item, i) => {
    nextFormation[i] = item.def.id;
  });
  backSlots.forEach((item, i) => {
    nextFormation[2 + i] = item.def.id;
  });
  // If fewer than 2 frontliners, pull from backSlots into empty front slots
  for (let i = 0; i < 2; i++) {
    if (!nextFormation[i]) {
      const donorIdx = nextFormation.findIndex((id, idx) => idx >= 2 && id !== null);
      if (donorIdx >= 0) {
        nextFormation[i] = nextFormation[donorIdx];
        nextFormation[donorIdx] = null;
      }
    }
  }

  state.formation = nextFormation;
  persistSave(state);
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
