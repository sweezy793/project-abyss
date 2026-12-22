import {
  band,
  floor,
  span,
  width,
  sites,
  lairs,
  names,
  havens,
  metal,
  prison,
} from "./geography";
import { zones, type Run } from "./data";
import { Vector3 as V } from "three";
const size = 8,
  cols = 56;
export function cell(x: number, z: number) {
  return Math.floor((x + 224) / size) + cols * Math.floor((64 - z) / size);
}
export function reveal(p: V, r: number, known: Set<number>, s: Run) {
  const n = Math.ceil(r / size);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const x = p.x + i * size,
        z = p.z + j * size;
      if (Math.abs(x) > width * 0.5 || Math.hypot(i, j) * size > r) continue;
      const c = cell(x, z);
      if (!known.has(c)) {
        known.add(c);
        s.chart.push(c);
      }
    }
}
export function chart(
  canvas: HTMLCanvasElement,
  s: Run,
  full: boolean,
  track: V,
) {
  const ctx = canvas.getContext("2d")!,
    W = 600,
    H = 600;
  canvas.width = W;
  canvas.height = H;
  const known = new Set(s.chart);
  const center = full ? -span * 2 : s.pos[2],
    scale = full ? 0.333 : 2.7;
  const xx = (x: number) => 300 + (x - (full ? 0 : s.pos[0])) * scale,
    yy = (z: number) => 300 + (z - center) * scale;
  ctx.fillStyle = "#031723";
  ctx.fillRect(0, 0, W, H);
  for (const c of known) {
    const x = (c % cols) * size - 224,
      z = 64 - Math.floor(c / cols) * size;
    const depth = -floor(x, z);
    const value = 28 + 8 * Math.cos(depth * 0.35) + (Math.floor(depth) % 5);
    ctx.fillStyle =
      "hsl(" + [184, 159, 9, 229][band(z)] + ",52%," + value + "%)";
    ctx.fillRect(
      xx(x),
      yy(z) - size * scale,
      Math.ceil(size * scale) + 0.4,
      Math.ceil(size * scale) + 0.4,
    );
  }
  ctx.strokeStyle = "#8edaf51f";
  ctx.lineWidth = 1;
  for (let a = 0; a < 600; a += 40) {
    ctx.beginPath();
    ctx.moveTo(a, 0);
    ctx.lineTo(a, 600);
    ctx.moveTo(0, a);
    ctx.lineTo(600, a);
    ctx.stroke();
  }
  ctx.font = "bold 15px Rajdhani";
  ctx.fillStyle = "#79b6c6";
  for (let i = 0; i < 4; i++) {
    const y = yy(-i * span);
    ctx.fillRect(0, y, 600, 1);
    if (full || i === s.stage)
      ctx.fillText(zones[i].name.toUpperCase(), 12, y - 10);
  }
  function point(p: V, c: string, txt: string, r = 6, force = false) {
    if (!force && !known.has(cell(p.x, p.z))) return;
    const x = xx(p.x),
      y = yy(p.z);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
    if (txt && (!full || force)) {
      ctx.font = "bold 21px Rajdhani";
      ctx.strokeStyle = "#002330";
      ctx.lineWidth = 4;
      const dx = x > 398 ? -ctx.measureText(txt).width - 12 : 12;
      ctx.strokeText(txt, x + dx, y - 11);
      ctx.fillText(txt, x + dx, y - 11);
    }
  }
  metal.forEach((p, i) => {
    if (!s.salvaged.includes(i)) point(p, "#ffcc71", "", full ? 2 : 5);
  });
  sites.forEach((a, i) =>
    point(a.pos, "#d4bbff", s.records.includes(i) ? a.name : "Signal"),
  );
  lairs.forEach((p, i) =>
    point(p, i < s.unlocked ? "#85ffe1" : "#ff7265", names[i]),
  );
  havens.forEach((p) => point(p, "#6ffbff", "Haven"));
  point(prison, "#fff", "Prison sub");
  if (s.waypoint.length) point(track, "#fffb8c", "Pin", 5, true);
  ctx.save();
  ctx.translate(xx(s.pos[0]), yy(s.pos[2]));
  ctx.rotate(-s.yaw);
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 10);
  ctx.lineTo(0, 6);
  ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fillStyle = "white";
  ctx.strokeStyle = "#0a2940";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  canvas.onclick = (e) => {
    const b = canvas.getBoundingClientRect();
    const x =
        (((e.clientX - b.left) * W) / b.width - 300) / scale +
        (full ? 0 : s.pos[0]),
      z = (((e.clientY - b.top) * H) / b.height - 300) / scale + center;
    if (Math.abs(x) > 218 || z > 39 || z < -span * 4 - 24) return;
    s.waypoint = [x, floor(x, z) + 5, z];
    chart(canvas, s, full, new V().fromArray(s.waypoint));
  };
}
