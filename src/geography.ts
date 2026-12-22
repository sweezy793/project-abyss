import { MathUtils, Vector3 as V } from "three";
export const span = 420,
  width = 440;
export const band = (z: number) => MathUtils.clamp(Math.floor(-z / span), 0, 3);
export const blend = (z: number) =>
  [1, 2, 3].reduce(
    (a, n) => a + MathUtils.smoothstep(-z, n * span - 74, n * span + 74),
    0,
  );
const { sin, cos, abs, exp } = Math;
function baseFloor(x: number, z: number) {
  const d = -z,
    k = MathUtils.smoothstep(d, 0, 120);
  const drop =
    22 * MathUtils.smoothstep(d, 15, 100) +
    Math.max(0, d) * 0.052 +
    65 * MathUtils.smoothstep(d, 190, 380) +
    100 * MathUtils.smoothstep(d, 535, 846) +
    152 * MathUtils.smoothstep(d, 930, 1250) +
    194 * MathUtils.smoothstep(d, 1290, 1640);
  const strata =
    sin(x * 0.059 + d * 0.026) * 4 +
    cos(x * 0.088 - d * 0.07) * 2 +
    sin(d * 0.095 + sin(x * 0.05) * 3) * 2.7;
  const ridge =
    exp(-((abs(x - 24 * sin(d * 0.023)) - 104) ** 2) / 1750) *
    (13 + 10 * cos(0.044 * d + x * 0.05));
  const detail =
    sin(x * 0.47 + z * 0.24) * 0.44 +
    sin(x * 0.16 + z * 0.39) * 0.44 +
    cos(z * 0.32) * 0.31;
  return Math.min(
    -2,
    -8 -
      drop +
      strata * (0.22 + 0.78 * k) +
      ridge * (0.13 + 0.87 * k) +
      detail +
      Math.min(20, Math.max(0, abs(x) - 186) * 0.52),
  );
}
const dens = [
  [-79, -320],
  [98, -721],
  [-105, -1142],
  [72, -1540],
];
const basins = dens.map(([x, z]) => baseFloor(x, z));
export function floor(x: number, z: number) {
  const [cx, cz] = dens[band(z)];
  const r = (x - cx) ** 2 + (z - cz) ** 2;
  const normal = baseFloor(x, z);
  if (r >= 6400) return normal;
  return MathUtils.lerp(
    basins[band(z)] + Math.min(8, 0.004 * r) + 0.43 * sin(x * 0.33 + z * 0.14),
    normal,
    MathUtils.smoothstep(r, 1600, 6400),
  );
}
export const bed = (x: number, z: number, h = 2) =>
  new V(x, floor(x, z) + h, z);
export const spawn = bed(0, 0, 2.65),
  wreck = bed(16, -96, 1.12),
  prison = bed(48, -1648, 10);
export const lairs = [
  bed(-79, -320, 13),
  bed(98, -721, 15),
  bed(-105, -1142, 14),
  bed(72, -1540, 16),
];
export const names = [
  "The Ivory Vault",
  "The Drowned Spires",
  "Cinder Caldera",
  "The Cathedral",
];
export const havens = [
  wreck.clone().add(new V(0, 2, 0)),
  bed(21, -463, 4),
  bed(-19, -895, 4),
  bed(9, -1313, 4),
];
export function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
export const sites = [
  {
    pos: bed(-46, -54),
    name: "Garden observatory",
    entry:
      "The nursery log ends with Pine writing “Leave the hatch open for Pip.”",
  },
  {
    pos: bed(108, -238),
    name: "Hydrophone field",
    entry:
      "Three quick taps repeat under the engine noise. Someone answered the nursery signal.",
  },
  {
    pos: bed(-92, -566),
    name: "Whale fall",
    entry: "An old harpoon carries the same red insignia as the collars.",
  },
  {
    pos: bed(156, -633),
    name: "Research buoy",
    entry:
      "Pine taught these animals to navigate storms. Voss used their training to patrol his convoy.",
  },
  {
    pos: bed(66, -962),
    name: "Black smoker array",
    entry: "Heat shields made here were shipped to a private prison sub.",
  },
  {
    pos: bed(-129, -1032),
    name: "Broken relay",
    entry: "Intercepted orders confirm that Voss needs Pine alive.",
  },
  {
    pos: bed(-117, -1428),
    name: "Lost bathysphere",
    entry:
      "There is a manual override for the prison lock. The Lantern knows its frequency.",
  },
  {
    pos: bed(154, -1510),
    name: "Last beacon",
    entry: "The lifeboat has oxygen. Three taps, a long pause, three more.",
  },
];
export const metal: V[] = [];
for (let j = 0; j < 4; j++) {
  const r = random(1721 + j);
  const anchor = havens[j];
  for (let i = 0; i < 54; i++) {
    const x = i < 6 ? anchor.x + [8, -14, 5, -27, 31, -9][i] : r() * 380 - 190;
    const z = i < 6 ? anchor.z - 6 - i * 10 : -j * span - 22 - r() * 367;
    metal.push(bed(x, z, 1.2));
  }
}
