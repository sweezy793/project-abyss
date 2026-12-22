import { spawn } from "./geography";
export const species = [
  {
    name: "Emberfin",
    trait: "+20% bite damage",
    body: 0x058cb6,
    fin: 0xff7824,
  },
  { name: "Bloomtail", trait: "+25% vitality", body: 0x8d55cc, fin: 0xff94bf },
  { name: "Voltwing", trait: "+25% swim speed", body: 0x109777, fin: 0xd0f355 },
];
export const modes = ["Easy", "Survival", "Hardcore"];
export const modeText = [
  "No hunger. Predators deal half damage.",
  "Manage hunger and hunt for food. Death costs some materials.",
  "More damage. If Pip dies, the entire save is erased.",
];
export const zones = [
  {
    name: "Sunlit Gardens",
    depth: 24,
    leader: "Crownjaw",
    shell: "Kestrel • Piranha",
    power: "Burst drive",
    perk: "Your dash now staggers predators on contact.",
    water: 0x06798e,
    rock: 0x316780,
    accent: 0xff8443,
    evidence:
      "That collar came from a private military sub. I traced its wake to the kelp forest. There’s a heartbeat on board matching Pine.",
  },
  {
    name: "Emerald Forest",
    depth: 182,
    leader: "Veil Serpent",
    shell: "Current • Eel",
    power: "Adaptive veil",
    perk: "Dashing hides you from attackers for two seconds.",
    water: 0x0a615f,
    rock: 0x214959,
    accent: 0xaaff70,
    evidence:
      "I recovered a contract signed by Elias Voss. Pine’s old friend hired the crew that took him. They’re headed to the hot springs.",
  },
  {
    name: "Thermal Springs",
    depth: 674,
    leader: "Furnace Ray",
    shell: "Thermal • Manta",
    power: "Heat exchanger",
    perk: "Your hull slowly repairs itself in combat.",
    water: 0x36335a,
    rock: 0x362f48,
    accent: 0xff430f,
    evidence:
      "Pine threw Voss out of the company for trying to sell their research as a weapon. Now Voss needs Pine to unlock the original gene bank.",
  },
  {
    name: "Midnight Trench",
    depth: 2180,
    leader: "Hollow Lantern",
    shell: "Leviathan",
    power: "Resonant pulse",
    perk: "Your scanner can disable the prison lock.",
    water: 0x071d42,
    rock: 0x172441,
    accent: 0x65cffc,
    evidence:
      "I hear three taps on the hydrophone. A pause. Three more. It’s the game you played at the glass. Pip, he knows you’re here.",
  },
];
export const skills = [
  ["Echo mapping", "Increase sonar and chart range."],
  ["Salvage", "Recover one more scrap per salvage."],
  ["Serrated jaws", "Deal 35% more damage."],
  ["Frenzy", "Bite 30% faster."],
  ["Braced hull", "Take 25% less damage."],
  ["Metabolism", "Heal twice as much after a hunt."],
];
export function newRun(fish = 0, mode = 1) {
  return {
    fish,
    mode,
    stage: 0,
    armor: -1,
    hull: 0,
    hp: fish === 1 ? 125 : 100,
    hunger: 100,
    alloy: 0,
    power: 0,
    boarded: false,
    sealed: false,
    unlocked: 0,
    checkpoint: 0,
    salvaged: [] as number[],
    records: [] as number[],
    chart: [] as number[],
    waypoint: [] as number[],
    lastFrame: 0,
    rebuild: false,
    kp: 0,
    skills: [] as number[],
    known: [] as string[],

    won: false,
    scans: [] as number[],
    rescued: [] as number[],
    pos: spawn.toArray(),
    yaw: 0,
    pitch: -0.12,
  };
}
export type Run = ReturnType<typeof newRun>;
export const maxHP = (s: Run) => (s.fish === 1 ? 125 : 100);
export const maxHull = (s: Run) => 100 + 45 * Math.max(0, s.armor);
export const cost = (s: Run) => 3 + s.armor;
export const settings = {
  sound: true,
  volume: 45,
  quality: 1,
  first: false,
  sensitivity: 1,
  touch: false,
};
export const prey = [
  "Copperband",
  "Regal tang",
  "Lyretail",
  "Moorish idol",
  "Reef shark",
  "Patrol drone",
];
export const nameFor = (i: number, stage: number) =>
  i === 6 ? zones[stage].leader : prey[i];
export const canUpgrade = (s: Run) =>
  s.armor >= 0 && s.armor < 3 && s.unlocked > s.armor;
export const chargeCost = (s: Run) => 2 + s.armor;
