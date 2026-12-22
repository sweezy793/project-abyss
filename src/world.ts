import * as T from "three";
import { V, cleanup, octopus, Parts } from "./models";
import { animal, pose } from "./fauna";
import { reef } from "./reef";
import {
  floor,
  span,
  bed,
  lairs,
  havens,
  sites,
  names,
  band,
  prison,
  metal,
  random,
  spawn,
  wreck,
} from "./geography";
import { reveal, cell } from "./chart";
import {
  zones,
  settings,
  maxHP,
  maxHull,
  nameFor,
  type Run,
  cost,
  chargeCost,
} from "./data";
import { tone, oceanSound } from "./sound";
type Mob = {
  id: number;
  kind: number;
  zone: number;
  home: T.Vector3;
  pos: T.Vector3;
  model?: T.Group;
  hp: number;
  max: number;
  size: number;
  cd: number;
  wind: number;
  charge: number;
  dir: T.Vector3;
  dead: number;
  override: number;
  phase: number;
};
const $ = (id: string) => document.getElementById(id)!;
const clamp = T.MathUtils.clamp;
const direction = (s: Run) =>
  new V(0, 0, -1).applyEuler(new T.Euler(s.pitch, s.yaw, 0, "YXZ"));
const pipCruise = 2.4; // metres per second, before the species bonus
const sizes = [0.091, 1.45, 1.8, 2.25, 3.3];
export class Dive {
  active = false;
  renderer: T.WebGLRenderer;
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(63, 1, 0.018, 180);
  pos = new V();
  velocity = new V();
  player = new T.Group();
  keys = new Set<string>();
  stick = new T.Vector2();
  guide = false;
  time = 0;
  last = 0;
  saved = 0;
  bite = 0;
  strike = false;
  sonar = 0;
  dash = 0;
  boost = 0;
  hide = 0;
  hit = 0;
  combo = 0;
  comboTime = 0;
  hunting = -1;
  warning = 0;
  message = "";
  until = 0;
  boarding = 0;
  turn = 0;
  travel = 0;
  phase = 0;
  heat = 0;
  initial = 0;
  danger = "";
  regionTime = 0;
  mobs: Mob[] = [];
  activeMobs: Mob[] = [];
  pool = new Map<number, T.Group[]>();
  found = new Set<number>();
  scraps: T.Mesh[] = [];
  wreckModel: T.Group;
  halo: T.Mesh;
  friend = octopus();
  pulse = new T.Mesh(
    new T.SphereGeometry(1, 36, 14),
    new T.MeshBasicMaterial({
      color: 0x79ffff,
      transparent: true,
      wireframe: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  headlamp = new T.SpotLight(0x8de8ff, 0, 52, 0.64, 0.87, 1.55);
  lamp = new T.PointLight(0xacefff, 2, 12);
  trail: T.Points<T.BufferGeometry, T.PointsMaterial>;
  updateReef: ReturnType<typeof reef>;
  constructor(
    canvas: HTMLCanvasElement,
    public s: Run,
    public toast: (t: string) => void,
    public event: (id: string) => void,
    public save: () => void,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: settings.quality > 0,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.pos.fromArray(s.pos);
    this.found = new Set(s.chart);
    this.updateReef = reef(this.scene);
    this.wreckModel = animal(-1, s.fish, 0);
    this.wreckModel.position.copy(wreck);
    this.wreckModel.scale.multiplyScalar(sizes[1]);
    this.wreckModel.rotation.set(0.06, -1, 0.39);
    this.halo = new T.Mesh(
      new T.TorusGeometry(0.65, 0.023, 6, 36),
      new T.MeshBasicMaterial({ color: 0xffd77a }),
    );
    this.halo.position.copy(wreck).y += 1.45;
    this.scene.add(
      this.headlamp,
      this.headlamp.target,
      this.friend,
      this.lamp,
      this.pulse,
      this.wreckModel,
      this.halo,
    );
    this.friend.position.copy(this.pos);
    const trailGeometry = new T.BufferGeometry();
    trailGeometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(new Float32Array(270), 3),
    );
    this.trail = new T.Points(
      trailGeometry,
      new T.PointsMaterial({
        color: 0xcaffff,
        transparent: true,
        size: 0.074,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.trail.frustumCulled = false;
    this.scene.add(this.trail);
    this.prepare();
    this.refit();
    this.resize();
    this.initial = s.boarded ? 0 : 3.5;
    this.say(
      s.boarded
        ? "Chart restored. Your previous route is still visible."
        : "Follow the amber beacon down through the kelp.",
      6,
    );
    this.renderer.setAnimationLoop(this.loop);
  }
  get scale() {
    return sizes[this.s.armor + 1];
  }
  get range() {
    return this.s.skills.includes(0) ? 32 : 21;
  }
  get room() {
    return this.s.armor >= 0;
  }
  get targetBoss() {
    return this.mobs[this.s.unlocked];
  }
  get closestScrap() {
    let closest = -1,
      d = Infinity;
    for (let i = 0; i < metal.length; i++) {
      const p = metal[i];
      if (
        !this.s.salvaged.includes(i) &&
        band(p.z) === this.s.stage &&
        p.distanceToSquared(this.pos) < d
      ) {
        d = p.distanceToSquared(this.pos);
        closest = i;
      }
    }
    return closest;
  }
  refit() {
    this.scene.remove(this.player);
    cleanup(this.player);
    this.player = animal(-1, this.s.fish, this.s.armor);
    this.player.scale.multiplyScalar(this.scale);
    this.scene.add(this.player);
    this.wreckModel.visible = this.halo.visible = !this.s.boarded;
    this.trail.material.size = this.scale * 0.072;
    this.lamp.intensity = this.room ? 18 : 0.011;
    this.lamp.distance = this.room ? 19 : 6;
    this.wake();
  }
  wake() {
    this.trail.visible = false;
    this.boost = 0;
    this.bite = this.dash = 0;
    this.strike = false;
  }
  resize() {
    this.cam.aspect = innerWidth / innerHeight;
    this.cam.updateProjectionMatrix();
    this.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [0.8, 1.17, 1.75][settings.quality],
        Math.sqrt(
          [590000, 1450000, 2950000][settings.quality] /
            (innerWidth * innerHeight),
        ),
      ),
    );
    this.renderer.setSize(innerWidth, innerHeight);
  }
  dispose() {
    this.renderer.setAnimationLoop(null);
    cleanup(this.scene);
    this.renderer.dispose();
  }
  prepare() {
    const r = random(15342);
    const add = (
      kind: number,
      p: T.Vector3,
      size: number,
      zone = band(p.z),
    ) => {
      const hp =
        kind === 6 ? 204 + 135 * zone : kind >= 4 ? 54 + zone * 17 : 10;
      this.mobs.push({
        id: this.mobs.length,
        kind,
        zone,
        home: p,
        pos: p.clone(),
        size,
        hp,
        max: hp,
        cd: 2,
        wind: 0,
        charge: 0,
        dir: new V(),
        dead: 0,
        override: 0,
        phase: r() * 6,
      });
    };
    lairs.forEach((p, i) => add(6, p, [6.5, 6.2, 7.9, 10][i], i));
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 82; k++) {
        const z = -j * span - r() * span;
        const p = bed(
          k % 2 ? r() * 316 - 158 : r() * 98 - 49,
          z,
          1.6 + r() * 10,
        );
        for (let l = 0; l < 4; l++)
          add(
            k % 4,
            p.clone().add(new V(2 * r() - 1, r() * 1.4 - 1, r() * 2)),
            0.26 + r() * 0.27,
            j,
          );
      }
      for (let k = 0; k < 16; k++) {
        const z = -j * span - 69 - r() * (span - 85);
        add(
          k % 4 === 1 ? 5 : 4,
          bed((r() - 0.5) * 292, z, 4 + r() * 10),
          k % 4 === 1 ? 1 : 1.36 + r() * 0.7,
          j,
        );
      }
    }
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 5; i++)
        add(
          k,
          new V(
            (k % 2 ? 1 : -1) * (1.7 + r() * 2.7),
            spawn.y + 1.2 - r() * 2.3,
            -3.8 - k * 2.75 - r() * 2.2,
          ),
          0.23 + r() * 0.165,
        );
    add(4, bed(21, -68, 5), 1.6);
    const b = new Parts();
    b.block(0xbb7345, 0, 0, 0, 1.2, 0.22, 0.81, 0.32);
    b.block(0x627b85, 0.13, 0.15, 0, 0.67, 0.39, 0.46, 0.21);
    for (const j of [-1, 1])
      b.block(0xffbd57, j * 0.38, 0.3, 0, 0.15, 0.13, 0.66, 0.1);
    b.add(new T.TorusGeometry(0.45, 0.026, 6, 20), 0xffe790, 0, 1.16, 0);
    const template = b.mesh(0x492600);
    for (const p of metal) {
      const m = template.clone();
      m.position.copy(p);
      this.scraps.push(m);
      this.scene.add(m);
    }
  }
  model(m: Mob) {
    const key = m.kind === 6 ? m.zone + 6 : m.kind;
    let g = this.pool.get(key)?.pop();
    if (!g) {
      if (key === 5) {
        g = new T.Group();
        const b = new Parts();
        b.ball(0x334961, 0, 0, 0, 0.69, 0.44, 0.83);
        b.ball(0xff2030, 0, 0, -0.75, 0.32, 0.17, 0.17);
        for (const j of [-1, 1]) {
          b.block(0x697a93, j * 0.73, 0, 0, 0.86, 0.1, 0.5);
          b.add(
            new T.TorusGeometry(0.37, 0.067, 8, 28),
            0xe5edf6,
            j * 1.06,
            0,
            0,
          );
        }
        g.add(b.mesh());
      } else g = animal(m.kind, m.zone);
      g.scale.multiplyScalar(m.size);
      g.userData.length = m.size;
      this.scene.add(g);
    } else {
      g.scale.multiplyScalar(m.size / g.userData.length);
      g.userData.length = m.size;
    }
    m.model = g;
    return g;
  }
  say(msg: string, d = 4) {
    this.message = msg;
    this.until = this.time + d;
  }
  release() {
    this.keys.clear();
    this.stick.set(0, 0);
  }
  bind() {
    this.release();
    this.last = performance.now();
    const sea = $("sea"),
      pad = $("pad");
    let pointer = -1,
      lx = 0,
      ly = 0,
      drag = 0;
    sea.onpointerdown = (e) => {
      if (e.target !== sea) return;
      sea.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      drag = 0;
    };
    sea.onpointermove = (e) => {
      if (e.pointerId !== pointer) return;
      const dx = e.clientX - lx,
        dy = e.clientY - ly;
      drag += Math.abs(dx) + Math.abs(dy);
      lx = e.clientX;
      ly = e.clientY;
      this.s.yaw -= dx * 0.005 * settings.sensitivity;
      this.s.pitch = clamp(
        this.s.pitch - dy * 0.005 * settings.sensitivity,
        -1.22,
        1.22,
      );
      this.guide = false;
    };
    sea.onpointerup = (e) => {
      if (e.pointerId === pointer) {
        pointer = -1;
        if (drag < 5) this.attack();
      }
    };
    pad.onpointerdown = (e) => {
      pad.setPointerCapture(e.pointerId);
      move(e);
    };
    const move = (e: PointerEvent) => {
      if (!pad.hasPointerCapture(e.pointerId)) return;
      const r = pad.getBoundingClientRect();
      this.stick
        .set(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2)
        .divideScalar(38)
        .clampLength(0, 1);
      pad.children[0].setAttribute(
        "style",
        `transform:translate(${this.stick.x * 35}px,${this.stick.y * 35}px)`,
      );
    };
    pad.onpointermove = move;
    pad.onlostpointercapture = () => {
      this.stick.set(0, 0);
      pad.children[0].removeAttribute("style");
    };
    for (const [name, key] of [
      ["up", "Space"],
      ["down", "KeyC"],
      ["bite", "KeyFmouse"],
    ]) {
      const b = sea.querySelector<HTMLButtonElement>("[data-id=" + name + "]")!;
      if (!b) continue;
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId);
        this.keys.add(key);
        if (name === "bite") this.attack();
      };
      b.onlostpointercapture = () => this.keys.delete(key);
    }
  }
  press(code: string) {
    this.keys.add(code);
    const a: Record<string, string> = {
      KeyV: "view",
      KeyE: "scan",
      KeyG: "guide",
      ShiftLeft: "dash",
      ShiftRight: "dash",
      KeyF: "bite",
    };
    if (a[code]) this.action(a[code]);
  }
  action(a: string) {
    const s = this.s;
    if (this.boarding > 0) return;
    if (a === "view") {
      settings.first = !settings.first;
      return;
    }
    if (a === "guide") {
      this.guide = !this.guide;
      return;
    }
    if (!this.room) {
      if (a === "scan" || a === "board") {
        if (s.rebuild) {
          this.say("Rebuild at the haven in Workshop.");
          return;
        }
        if (this.pos.distanceTo(wreck) < 5.5) {
          this.boarding = 2.3;
          this.guide = false;
          this.velocity.set(0, 0, 0);
          tone(180, 810, 1.3);
        } else this.say("The amber beacon is coming from the seabed.");
      }
      return;
    }
    if (a === "dash" && this.dash <= 0) {
      this.dash = s.unlocked ? 2 : 3;
      this.boost = 0.67;
      this.travel = 0;
      this.guide = false;
      this.trail.visible = true;
      const attr = this.trail.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++)
        attr.setXYZ(i, this.pos.x, this.pos.y, this.pos.z);
      if (s.unlocked >= 2) this.hide = 2.1;
      tone(112, 740, 0.33, 0.4);
      tone(280, 51, 0.61, 0.3);
    } else if (a === "scan") this.scan();
    else if (a === "bite") this.attack();
  }
  scan() {
    if (this.sonar > 0) return;
    const s = this.s;
    this.sonar = 1.8;
    this.warning = 6;
    this.pulse.position.copy(this.pos);
    tone(1020, 372, 0.68, 0.28);
    reveal(this.pos, this.range * 3, this.found, s);
    if (s.unlocked === 4 && this.pos.distanceTo(prison) < 18) {
      s.won = true;
      this.event("win");
      return;
    }
    let info = "";
    for (const [i, a] of sites.entries())
      if (!s.records.includes(i) && this.pos.distanceTo(a.pos) < this.range) {
        s.records.push(i);
        s.kp += 3;
        info = a.name + "  /  " + a.entry + "  +3 KP";
      }
    let discoveries = 0;
    for (const m of this.activeMobs) {
      if (m.dead || this.pos.distanceTo(m.pos) > this.range + m.size * 0.33)
        continue;
      const name = nameFor(m.kind, m.zone);
      if (!s.known.includes(name)) s.known.push(name);
      if (m.kind === 6 && m.zone === s.unlocked) {
        if (!s.sealed || s.armor < m.zone) {
          info = "Pressure seals required. Check Workshop.";
          continue;
        }
        if (this.hunting >= 0) {
          info = "Territorial frenzy. Retreat to the lair!";
          continue;
        }
        m.override++;
        if (m.override >= 3) {
          this.victory(m, true);
          return;
        }
        info = "Collar signal isolated  •  " + m.override + " / 3";
      } else if (!s.scans.includes(m.id) && m.kind !== 6) {
        s.scans.push(m.id);
        discoveries++;
        s.kp++;
      }
    }
    this.say(
      info ||
        "Chart expanded" +
          (discoveries
            ? "   •   " +
              discoveries +
              " new readings   +" +
              discoveries +
              " KP"
            : ""),
      info ? 5 : 2.4,
    );
    this.save();
  }
  attack() {
    if (!this.room || this.bite || !this.active || this.boarding > 0) return;
    this.bite = this.s.skills.includes(3) ? 0.39 : 0.57;
    this.strike = true;
    tone(88, 246, 0.18, 0.21);
  }
  impact() {
    this.strike = false;
    const s = this.s,
      dir = direction(s);
    let enemy: Mob | undefined,
      score = -Infinity;
    for (const m of this.activeMobs) {
      if (m.dead) continue;
      const delta = m.pos.clone().sub(this.pos),
        d = delta.length();
      const facing = dir.dot(delta.normalize());
      if (
        d > this.scale * 2.1 + 2.4 + m.size ||
        (facing < -0.38 && d > this.scale + m.size * 0.7)
      )
        continue;
      const v = facing * 3 - d * 0.3 + (m.kind === 6 ? 6 : 0);
      if (v > score) {
        enemy = m;
        score = v;
      }
    }
    if (!enemy) return;
    const m = enemy;
    tone(165, 34, 0.27, 0.72);
    if (
      m.kind === 6 &&
      (!s.sealed ||
        s.armor < m.zone ||
        this.hunting >= 0 ||
        s.unlocked !== m.zone)
    ) {
      this.say("The collar is shielded. Retreat to the lair.");
      return;
    }
    this.combo = this.comboTime > 0 ? (this.combo % 3) + 1 : 1;
    this.comboTime = 1.1;
    m.hp -=
      (25 + s.armor * 11 + Math.min(16, s.power * 1.4)) *
      (s.fish === 0 ? 1.2 : 1) *
      (s.skills.includes(2) ? 1.35 : 1) *
      (this.combo === 3 ? 1.7 : 1);
    if (m.hp > 0) {
      this.say(
        this.combo === 3
          ? "Crushing bite!"
          : nameFor(m.kind, m.zone) + "  •  " + Math.ceil(m.hp) + " HP",
        0.8,
      );
      return;
    }
    if (m.kind === 6) {
      this.victory(m, false);
      return;
    }
    m.dead = 55;
    if (m.model) m.model.visible = false;
    s.kp++;
    if (m.kind !== 5) {
      s.power++;
      s.hunger = 100;
      s.hp = Math.min(maxHP(s), s.hp + (s.skills.includes(5) ? 34 : 17));
      this.say("Biocharge +1   •   Knowledge +1", 2);
    } else {
      s.alloy += 2;
      this.say("Drone salvage   •   +2 metal", 2);
    }
    this.save();
  }
  victory(m: Mob, rescued: boolean) {
    const s = this.s;
    if (rescued) s.rescued.push(m.zone);
    s.unlocked++;
    s.kp += 3;
    this.guide = false;
    s.waypoint = [];
    m.dead = Infinity;
    if (m.model) m.model.visible = false;
    tone(221, 1280, 1.2);
    this.event("clear");
  }
  damage(n: number, biological = false, fatal = false) {
    if (this.hit > 0 && !fatal) return;
    const s = this.s;
    n *= [0.5, 1, 1.35][s.mode] * (s.skills.includes(4) ? 0.75 : 1);
    this.hit = 1.05;
    tone(134, 38, 0.49, 0.55);
    if (fatal) s.hp = 0;
    else if (this.room && !biological) s.hull -= n;
    else s.hp -= n;
    if (s.hp <= 0 && s.mode === 2) {
      this.event("fatal");
      return;
    }
    const broken = this.room && s.hull <= 0;
    if (!broken && s.hp > 0) return;
    if (broken) {
      s.lastFrame = s.armor;
      s.rebuild = true;
      s.hull = 0;
      s.armor = -1;
      this.refit();
    }
    s.hp = maxHP(s);
    s.hunger = 100;
    s.yaw = 0;
    s.pitch = -0.1;
    s.alloy = Math.floor(s.alloy * 0.7);
    this.pos.copy(s.boarded ? havens[s.checkpoint] : spawn);
    s.stage = band(this.pos.z);
    s.pos = this.pos.toArray();
    this.wake();
    this.velocity.set(0, 0, 0);
    this.guide = false;
    this.hunting = -1;
    this.hide = 0;
    s.waypoint = [];
    for (const m of this.mobs) {
      m.pos.copy(m.home);
      m.hp = m.max;
      m.wind = m.charge = m.override = 0;
      m.cd = 2;
    }
    this.event(fatal ? "hunted" : broken ? "broken" : "death");
  }
  goal() {
    const s = this.s,
      zone = Math.min(3, s.unlocked);
    const target = (p: T.Vector3, text: string) => ({ p, text });
    if (s.rebuild) return target(this.pos, "Workshop  ·  Rebuild your sub");
    if (!this.room)
      return target(
        wreck,
        this.boarding
          ? "Entering the cockpit…"
          : this.pos.distanceTo(wreck) < 5.5
            ? "Board the damaged sub"
            : "Investigate the amber light",
      );
    if (s.waypoint.length)
      return target(new V().fromArray(s.waypoint), "Custom waypoint");
    if (s.unlocked === 4) return target(prison, "Scan the prison lock");
    if (s.stage < s.unlocked)
      return target(havens[zone], "Descend into " + zones[zone].name);
    const need = s.sealed ? cost(s) : 3;
    if (!s.sealed || s.armor < zone) {
      if (s.alloy < need) {
        const i = this.closestScrap;
        if (i >= 0)
          return target(
            metal[i],
            "Salvage metal  ·  " + s.alloy + " / " + need,
          );
      }
      if (s.sealed && s.power < chargeCost(s)) {
        const fishes = this.activeMobs.filter((m) => m.kind < 4 && !m.dead);
        const p = fishes.sort(
          (a, b) =>
            this.pos.distanceToSquared(a.pos) -
            this.pos.distanceToSquared(b.pos),
        )[0]?.pos;
        return target(
          p ||
            this.mobs.find((m) => m.zone === s.stage && m.kind < 4 && !m.dead)
              ?.home ||
            havens[zone],
          "Hunt for power  ·  " + s.power + " / " + chargeCost(s),
        );
      }
      return target(
        this.pos,
        "Workshop  ·  " + (s.sealed ? "Upgrade sub" : "Seal the hull"),
      );
    }
    const m = this.targetBoss;
    return target(
      m.pos,
      this.pos.distanceTo(m.pos) < 46
        ? "Bite or scan " + zones[zone].leader + "’s collar"
        : "Explore " + names[zone],
    );
  }
  swim(dt: number) {
    const s = this.s,
      k = (code: string) => Number(this.keys.has(code));
    const turn = k("ArrowLeft") - k("ArrowRight"),
      tilt = k("ArrowUp") - k("ArrowDown");
    const f = k("KeyW") - k("KeyS") - this.stick.y,
      x = k("KeyD") - k("KeyA") + this.stick.x,
      y = k("Space") - k("KeyC");
    if (turn || tilt || x || f || y) this.guide = false;
    const lastYaw = s.yaw;
    s.yaw += turn * dt * 2.25;
    s.pitch = clamp(s.pitch + tilt * dt * 1.44, -1.32, 1.32);
    const { p } = this.goal(),
      dist = this.pos.distanceTo(p);
    if (this.guide) {
      const v = p.clone().sub(this.pos);
      const delta = Math.atan2(-v.x, -v.z) - s.yaw;
      s.yaw +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 6);
      s.pitch = T.MathUtils.damp(
        s.pitch,
        clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -1.12, 1.12),
        6,
        dt,
      );
      if (dist < 1.8) this.guide = false;
    }
    const rot = new T.Euler(s.pitch, s.yaw, 0, "YXZ");
    const dir = direction(s),
      move = new V(x, 0, -f).applyEuler(rot);
    move.y += y;
    if (this.guide) {
      const gap = !s.boarded
        ? 2.6
        : this.targetBoss?.pos === p
          ? this.targetBoss.size * 0.83 + 1.3
          : 1.3;
      move
        .copy(p)
        .sub(this.pos)
        .normalize()
        .multiplyScalar(clamp((dist - gap) * 0.5, 0, 1));
    }
    const speed =
      (this.room ? 10.8 + Math.min(3, s.power * 0.29) + s.armor : pipCruise) *
      (s.fish === 2 ? 1.25 : 1);
    move.clampLength(0, 1).multiplyScalar(speed);
    if (s.stage === 1 && this.pos.y < floor(this.pos.x, this.pos.z) + 2.3)
      move.multiplyScalar(0.66);
    // End the dash explicitly. sin(PI) leaves a tiny positive value that
    // would otherwise force forward motion even with no input.
    const rush =
      this.boost > 0.24
        ? Math.sin(Math.PI * ((0.67 - this.boost) / 0.43)) ** 2
        : 0;
    if (rush > 0) move.copy(dir).multiplyScalar(46 * rush + 7);
    if (this.bite > 0.25) move.addScaledVector(dir, 4);
    if (this.boarding) {
      this.boarding = Math.max(0, this.boarding - dt);
      this.pos.lerp(
        wreck.clone().add(new V(0.36, 0.61, -0.18)),
        1 - Math.exp(-dt * 2.8),
      );
      move.set(0, 0, 0);
      if (!this.boarding) {
        s.armor = 0;
        s.boarded = true;
        s.hull = 28;
        s.hunger = 100;
        s.pitch = -0.11;
        s.yaw = -0.18;
        this.pos.copy(wreck).y += 1.4;
        s.pos = this.pos.toArray();
        this.refit();
        reveal(this.pos, 23, this.found, s);
        this.event("boarded");
        return;
      }
    }
    this.velocity.lerp(move, 1 - Math.exp(-dt * (rush > 0 ? 21 : 6.5)));
    this.pos.addScaledVector(this.velocity, dt);
    if (!s.boarded && this.initial > 0 && !this.boarding) {
      this.pos.y -= dt * 0.13;
      this.pos.z -= dt * 0.27;
      this.initial -= dt;
    }
    // The outer shoals push back with current. Biome seams never constrain movement.
    const dx = this.pos.x - clamp(this.pos.x, -203, 203),
      dz = this.pos.z - clamp(this.pos.z, -1710, 45);
    this.pos.x -= dx * dt * 2;
    this.pos.z -= dz * dt * 2;
    if (Math.abs(dx) + Math.abs(dz) > 4)
      this.say("Strong offshore current. Turn toward the reef.", 1.3);
    const ground = floor(this.pos.x, this.pos.z);
    this.pos.y = clamp(
      this.pos.y,
      ground + Math.max(0.48, 0.75 * this.scale),
      -0.5,
    );
    s.pos = this.pos.toArray();
    if (s.waypoint.length && dist < 4) s.waypoint = [];
    const change = band(this.pos.z);
    if (s.stage !== change) {
      s.stage = change;
      this.regionTime = 5;
      if (s.stage <= s.unlocked && s.boarded && s.stage > s.checkpoint)
        s.checkpoint = s.stage;
      this.save();
    }
    this.turn = T.MathUtils.damp(
      this.turn,
      clamp(((s.yaw - lastYaw) / dt) * 0.31 - x * 0.51, -0.66, 0.66),
      6,
      dt,
    );
    const intensity = Math.min(1, this.velocity.length() / speed);
    this.phase +=
      dt * (this.room ? 2.45 : 3.2) * (1 + intensity * 1.26 + rush * 1.82);
    this.player.position.copy(this.pos);
    this.player.position.y += 0.09 * this.scale * Math.sin(this.time * 2);
    this.player.rotation.copy(rot);
    this.player.rotateY(
      -0.69 + intensity * 0.61 + Math.sin(this.phase) * 0.055,
    );
    this.player.rotateZ(
      this.turn + Math.sin(this.phase * 0.51) * 0.05 + rush * 0.47,
    );
    const attackProgress = 1 - this.bite / (s.skills.includes(3) ? 0.39 : 0.57);
    const jaw =
      attackProgress < 0.42 ? Math.sin((Math.PI * attackProgress) / 0.42) : 0;
    pose(this.player, this.phase, intensity, jaw, this.turn);
    this.player.position.addScaledVector(
      dir,
      this.scale *
        (0.73 * Math.sin(Math.PI * attackProgress) ** 3 - 0.18 * jaw),
    );
    this.player.rotateX(jaw * 0.15 - 0.08 * rush);
    this.player.visible = !settings.first || !!this.boarding;
    this.cam.rotation.copy(rot);
    this.cam.position.copy(this.pos);
    const third = !settings.first || this.boarding;
    if (third) {
      const cameraDistance = this.room
        ? this.scale * (s.armor === 1 ? 7.1 : 5.45)
        : 0.72 + Math.max(0, this.initial) * 0.16;
      const boardingMix = this.boarding ? 1 - this.boarding / 2.3 : 0;
      this.cam.position.addScaledVector(
        dir,
        -(cameraDistance + boardingMix * 5.2 + rush * 0.84),
      );
      this.cam.position.y += this.room
        ? this.scale * 1.31
        : 0.151 + boardingMix * 1.27;
      this.cam.rotateX(-0.047);
      this.cam.position.y = Math.max(
        this.cam.position.y,
        floor(this.cam.position.x, this.cam.position.z) + 0.8,
      );
      for (let i = 1; i < 7; i++) {
        const t = i / 7;
        const check = this.cam.position.clone().lerp(this.pos, t);
        const clearance =
          floor(check.x, check.z) + 0.32 + this.scale * 0.31 - check.y;
        if (clearance > 0) this.cam.position.y += clearance / (1 - t);
      }
      const aim = this.pos.clone().addScaledVector(dir, cameraDistance * 0.24);
      aim.y += Math.max(
        this.scale * 0.32,
        (this.cam.position.y - this.pos.y) * 0.15,
      );
      this.cam.lookAt(aim);
    } else this.cam.rotateX(-jaw * 0.058);
    this.cam.rotateZ(this.turn * 0.075 + rush * 0.082);
    $("sea").classList.toggle("piloting", settings.first && this.room);
    this.cam.fov = (innerWidth < innerHeight ? 77 : 62) + rush * 14 - jaw * 3;
    this.cam.updateProjectionMatrix();
    this.lamp.position
      .copy(this.pos)
      .add(new V(0, this.scale * 1.16, 0.32 * this.scale));
    this.headlamp.position
      .copy(this.pos)
      .addScaledVector(dir, this.scale * 0.96);
    this.headlamp.target.position.copy(this.pos).addScaledVector(dir, 29);
    this.headlamp.intensity = this.room ? Math.min(195, -this.pos.y * 0.65) : 0;
    this.friend.visible = !!s.rescued.length && this.room;
    if (this.friend.visible) {
      const offset = new V(
        -this.scale * 1.86,
        0.4 + Math.sin(this.time * 2.1) * 0.43,
        0.58,
      ).applyEuler(rot);
      this.friend.position.lerp(offset.add(this.pos), 1 - Math.exp(-dt * 4.8));
      this.friend.rotation.y = s.yaw;
      this.friend.rotation.z = 0.12 * Math.sin(this.time * 3.6);
      for (let i = 1; i < this.friend.children.length; i++)
        this.friend.children[i].rotation.x =
          0.36 * Math.sin(this.time * 4.6 + i);
    }
    if (this.boost > 0) {
      const attr = this.trail.geometry.attributes.position;
      for (let j = 89; j >= 0; j--) {
        if (j >= 12)
          attr.setXYZ(
            j,
            attr.getX(j - 12),
            attr.getY(j - 12) + 0.014,
            attr.getZ(j - 12),
          );
        else {
          const point = new V(
            ((j % 2 ? 1 : -1) * 0.34 + Math.random() * 0.18 - 0.09) *
              this.scale,
            (Math.random() - 0.5) * 0.27 * this.scale,
            (Math.random() + 0.69) * this.scale,
          )
            .applyEuler(rot)
            .add(this.pos);
          attr.setXYZ(j, point.x, point.y, point.z);
        }
      }
      attr.needsUpdate = true;
      this.trail.material.opacity = Math.min(0.93, this.boost * 3.1);
    } else this.trail.visible = false;
  }
  resources() {
    const s = this.s;
    this.halo.rotation.y = this.time * 1.6;
    this.halo.scale.setScalar(0.38 + 0.12 * Math.cos(this.time * 3));
    this.halo.position.y = wreck.y + 1.56 + 0.24 * Math.cos(this.time * 3);
    for (let i = 0; i < metal.length; i++) {
      const p = metal[i],
        m = this.scraps[i];
      m.visible =
        this.room &&
        !s.salvaged.includes(i) &&
        this.pos.distanceToSquared(p) < 3400;
      if (!m.visible) continue;
      m.rotation.y = this.time * 0.89 + i;
      if (this.pos.distanceTo(p) < 3.4 + (s.rescued.length ? 2 : 0)) {
        s.salvaged.push(i);
        m.visible = false;
        const amount = s.skills.includes(1) ? 2 : 1;
        s.alloy += amount;
        tone(460, 1250, 0.36);
        this.say(
          "Recovered " + amount + " metal scrap" + (amount > 1 ? "s" : ""),
          1.7,
        );
      }
    }
    if (this.room && this.found.size < 20000 && this.travel <= 0) {
      reveal(this.pos, 19, this.found, s);
      this.travel = 0.42;
    }
    if (
      this.s.salvaged.length >= 48 &&
      this.s.salvaged.filter((i) => band(metal[i].z) === s.stage).length >= 48
    )
      s.salvaged = s.salvaged.filter((i) => band(metal[i].z) !== s.stage);
  }
  creatures(dt: number) {
    const s = this.s;
    this.activeMobs = [];
    this.danger = "";
    if (s.stage > s.unlocked && this.hunting < 0) {
      this.hunting = Math.min(s.unlocked, s.stage - 1);
      tone(151, 29, 2.2, 0.74);
    }
    const hunt = this.hunting;
    if (hunt >= 0 && this.pos.z > -(hunt + 1) * span + 45) {
      this.hunting = -1;
      this.mobs[hunt].pos.copy(this.mobs[hunt].home);
    }
    if (
      hunt < 0 &&
      s.stage === s.unlocked &&
      this.pos.z < -(s.stage + 1) * span + 36 &&
      s.stage < 3
    )
      this.danger = "Territorial waters ahead  ·  Find the guardian first";
    for (const m of this.mobs) {
      const boss = m.kind === 6,
        frantic = boss && m.zone === this.hunting;
      if (m.dead > 0 && m.dead !== Infinity) {
        m.dead = Math.max(0, m.dead - dt);
        if (!m.dead) m.hp = m.max;
      }
      const far = m.pos.distanceToSquared(this.pos) > (boss ? 105 : 55) ** 2;
      if ((!frantic && (far || (boss && m.zone < s.unlocked))) || m.dead) {
        if (m.model) {
          m.model.visible = false;
          const id = boss ? 6 + m.zone : m.kind;
          if (!this.pool.has(id)) this.pool.set(id, []);
          this.pool.get(id)!.push(m.model);
          m.model = undefined;
        }
        if (far && !boss) m.pos.copy(m.home);
        continue;
      }
      const model = m.model || this.model(m),
        d = this.pos.distanceTo(m.pos);
      this.activeMobs.push(m);
      const t = this.time + m.id * 0.86,
        p = m.pos;
      model.visible =
        !far &&
        (!boss || m.zone !== 3 || d < 19 || this.sonar > 0.01 || m.charge > 0);
      const hostile =
        frantic ||
        (m.kind >= 4 &&
          d < (boss ? 49 : 15) &&
          this.hide <= 0 &&
          this.pos.z < -48 &&
          !this.boarding &&
          (!boss || d < 28 || m.pos.distanceTo(m.home) < 62));
      const motion = new V();
      let speed = 1;
      if (frantic) {
        motion.subVectors(this.pos, p);
        speed = 35 + 12 * m.zone;
        this.danger =
          zones[m.zone].leader + " is hunting you! Retreat to the reef.";
        if (d < m.size + 1) {
          this.damage(999, true, true);
          return;
        }
      } else if (m.charge > 0) {
        motion.copy(m.dir);
        speed = boss ? [26, 36, 19, 32][m.zone] : 14;
        m.charge -= dt;
      } else if (hostile) {
        motion.subVectors(this.pos, p);
        speed = boss ? 8.1 + m.zone * 0.9 : this.room ? 4.9 : 3.47;
        if (d < m.size * 0.89 + this.scale && m.cd > 0) speed = 0;
        m.cd -= dt;
        if (m.wind > 0) {
          speed = 0;
          m.wind -= dt;
          this.danger =
            nameFor(m.kind, m.zone) +
            " is lunging! " +
            (this.room ? "Dash!" : "Turn away!");
          if (m.wind <= 0) {
            if (boss && m.zone === 2 && d < 13 && !this.boost) this.damage(15);
            if (!this.active) return;
            m.charge = boss ? 0.65 : 0.46;
            m.cd = boss ? 1.24 : 2.5;
          }
        } else if (m.cd <= 0 && d < (boss ? 22 : 8)) {
          m.wind = boss ? [0.88, 0.57, 1.23, 0.72][m.zone] : 0.81;
          m.dir.copy(motion).normalize();
          tone(135, 270, 0.62, 0.36);
        } else if (!this.room && d < 11)
          this.danger = "Predator nearby  ·  Swim past the kelp";
      } else {
        const a = this.time * (boss ? 0.23 : 0.52) + m.id * 0.15;
        const rad = boss ? 14 : m.kind >= 4 ? 6 : 2.38;
        motion
          .copy(m.home)
          .add(
            new V(
              rad * Math.sin(a),
              rad * 0.31 * Math.sin(a * 1.7),
              rad * Math.cos(a),
            ),
          )
          .sub(p);
        speed = boss ? 5 : m.kind >= 4 ? 2.6 : 1.38;
        if (m.kind < 4 && d < (this.room ? 4 : 0.58)) {
          motion.subVectors(p, this.pos);
          speed = this.room ? 3.5 : 0.9;
        }
      }
      if (!frantic && hostile && d < m.size * 0.84 + this.scale) {
        const outward = p.clone().sub(this.pos).normalize();
        p.addScaledVector(
          outward,
          Math.min(m.size * 0.84 + this.scale - d, dt * 13),
        );
        if (m.charge > 0) {
          m.charge = 0;
          m.wind = 0;
        }
      }
      if (motion.lengthSq() > 0.001) {
        motion.normalize();
        p.addScaledVector(motion, dt * speed);
        const yaw = Math.atan2(-motion.x, -motion.z),
          delta = yaw - model.rotation.y;
        model.rotation.order = "YXZ";
        model.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) *
          Math.min(1, dt * (boss ? 3.5 : 6));
        model.rotation.x = T.MathUtils.damp(
          model.rotation.x,
          Math.asin(clamp(motion.y, -0.84, 0.84)),
          5,
          dt,
        );
      }
      p.y = clamp(p.y, floor(p.x, p.z) + m.size * 0.66, -0.47);
      m.phase +=
        dt * (m.kind < 4 ? 6 : boss ? 1.9 : 3.31) * (m.charge > 0 ? 3 : 1);
      pose(
        model,
        m.phase,
        hostile ? 0.94 : 0.54,
        m.wind > 0 ? 0.74 : m.charge > 0 ? 0.32 : 0,
      );
      model.position.copy(p);
      if (!frantic && hostile && d < m.size * 0.92 + this.scale * 0.93) {
        if (this.boost && s.unlocked) {
          m.wind = m.charge = 0;
          m.cd = 2.35;
          p.addScaledVector(motion, -3.5);
        } else if (!this.boost && m.wind <= 0 && m.cd < 1.5) {
          this.damage(
            (boss ? 14 + m.zone * 4 : this.room ? 7 : 35) *
              (m.charge > 0 ? 1.35 : 1),
          );
          m.cd = 2;
          p.addScaledVector(motion, -3.7);
          if (!this.active) return;
        }
      }
    }
  }
  hud() {
    const s = this.s,
      goal = this.goal();
    const title = $("region");
    title.textContent = zones[s.stage].name;
    title.style.opacity =
      "" +
      Math.max(
        0,
        Math.min(1, (5 - this.regionTime) * 2, this.regionTime - 0.15),
      );
    const signal = $("signal");
    const near = sites.find(
      (a, i) =>
        !s.records.includes(i) &&
        this.pos.distanceTo(a.pos) < (this.warning > 0 ? 76 : this.range),
    );
    signal.hidden = !this.room || !near;
    if (near) {
      const local = near.pos.clone().sub(this.pos);
      const theta = Math.atan2(-local.x, -local.z) - s.yaw;
      const side = Math.sin(theta);
      const hint =
        Math.cos(theta) < -0.2
          ? "Turn back"
          : side > 0.34
            ? "Left"
            : side < -0.34
              ? "Right"
              : "Ahead";
      signal.textContent =
        "◇  " +
        (local.length() < this.range
          ? "Scan relic"
          : hint + " · Unknown signal") +
        "  " +
        Math.round(local.length()) +
        " m";
    }
    const set = (id: string, v: string) => {
      if ($(id).textContent !== v) $(id).textContent = v;
    };
    const bar = (name: string, n: number, max: number) => {
      $(name).style.width = (100 * n) / max + "%";
      set(name + "n", "" + Math.ceil(n));
    };
    bar("hp", s.hp, maxHP(s));
    if (s.mode) bar("food", s.hunger, 100);
    if (this.room) bar("armor", s.hull, maxHull(s));
    set(
      "inv",
      this.room
        ? s.alloy + " METAL  /  " + s.power + " PWR  /  " + s.kp + " KP"
        : "PIP  /  " + Math.round(-this.pos.y) + " M",
    );
    set(
      "depth",
      (lairs[s.stage].distanceTo(this.pos) < 55
        ? names[s.stage]
        : zones[s.stage].name) +
        "   •   " +
        Math.round(-this.pos.y) +
        " m",
    );
    set("task", goal.text);
    const b = this.targetBoss;
    set(
      "boss",
      b && b.pos.distanceTo(this.pos) < 47
        ? zones[b.zone].leader +
            "   " +
            Math.ceil((b.hp / b.max) * 100) +
            "%   /   Override " +
            b.override +
            " of 3"
        : "",
    );
    set(
      "echo",
      this.danger ||
        (this.until > this.time
          ? (this.room ? "ECHO   /   " : "") + this.message
          : this.hide
            ? "Veil active"
            : this.heat
              ? "Hull stress  ·  Ascend and repair"
              : s.mode && s.hunger < 28
                ? this.room
                  ? "Bite a fish for food"
                  : "Feed near the nursery"
                : ""),
    );
    $("hit").style.opacity = "" + Math.max(0, this.hit - 0.37);
    const mark = goal.p.clone(),
      distance = mark.distanceTo(this.pos);
    this.cam.updateMatrixWorld();
    const v = mark.applyMatrix4(this.cam.matrixWorldInverse),
      behind = v.z >= 0;
    v.applyMatrix4(this.cam.projectionMatrix);
    const pin = $("pin");
    pin.style.display = distance < 1.1 || this.boarding ? "none" : "flex";
    pin.style.left =
      (behind ? (v.x > 0 ? 6 : 94) : clamp(50 + 50 * v.x, 6, 94)) + "%";
    pin.style.top = (behind ? 50 : clamp(50 - 50 * v.y, 26, 74)) + "%";
    pin.lastElementChild!.textContent = Math.round(distance) + " m";
    for (const [id, sel, cd] of [
      ["guide", this.guide, 0],
      ["work", goal.p === this.pos, 0],
      ["scan", false, this.sonar],
      ["dash", false, this.dash],
      ["board", distance < 5.5, 0],
    ] as const) {
      const btn = document.querySelector<HTMLElement>("[data-id=" + id + "]");
      if (btn) {
        btn.classList.toggle("sel", sel);
        btn.style.opacity = cd > 0 ? ".52" : "1";
      }
    }
  }
  loop = (now: number) => {
    if (!this.active) return;
    const dt = clamp((now - this.last) / 1000, 0.001, 0.1);
    this.last = now;
    this.time += dt;
    for (const key of [
      "regionTime",
      "warning",
      "hit",
      "bite",
      "sonar",
      "dash",
      "boost",
      "hide",
      "comboTime",
      "travel",
    ] as const)
      this[key] = Math.max(0, this[key] - dt);
    if (
      this.strike &&
      this.bite <= (this.s.skills.includes(3) ? 0.39 : 0.57) * 0.64
    )
      this.impact();
    if (!this.active) return;
    if (this.keys.has("KeyF") || this.keys.has("KeyFmouse")) this.attack();
    const s = this.s;
    if (s.mode) {
      s.hunger = Math.max(0, s.hunger - 0.23 * dt);
      if (!this.room && this.pos.distanceTo(spawn) < 8)
        s.hunger = Math.min(100, s.hunger + dt * 6);
      if (s.hunger <= 0) this.damage(4, true);
    }
    if (!this.active) return;
    if (this.room && s.unlocked >= 3)
      s.hull = Math.min(maxHull(s), s.hull + dt * 1.4);
    this.swim(dt);
    if (!this.active) return;
    this.resources();
    this.creatures(dt);
    if (!this.active) return;
    const depth = -this.pos.y;
    if (
      this.room &&
      this.hunting < 0 &&
      ((!s.sealed && depth > 54) ||
        (s.sealed && s.armor < 3 && depth > [153, 302, 499][s.armor]) ||
        (s.stage === 2 &&
          s.armor < 2 &&
          this.pos.y - floor(this.pos.x, this.pos.z) < 1.85))
    ) {
      this.heat += dt;
      if (this.heat > 2.4) this.damage(5);
    } else this.heat = 0;
    if (!this.active) return;
    this.pulse.visible = this.sonar > 0;
    this.pulse.scale.setScalar(0.26 + 3 * this.range * (1 - this.sonar / 1.8));
    this.pulse.material.opacity = 0.084 * this.sonar;
    this.updateReef(this.pos, this.time);
    oceanSound(depth, s.stage);
    this.hud();
    this.renderer.render(this.scene, this.cam);
    if (this.time - this.saved > 4) {
      this.save();
      this.saved = this.time;
    }
  };
}
