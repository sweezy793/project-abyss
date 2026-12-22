import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/rajdhani/latin-600.css";
import "@fontsource/rajdhani/latin-700.css";
import "@fontsource/orbitron/latin-700.css";
import "./style.css";
import {
  createElement,
  Map as Cartography,
  Anchor,
  Play,
  Settings,
  Gamepad2,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ChevronRight,
  ChevronLeft,
  X,
  ScanLine,
  Wrench,
  Pause,
  RotateCcw,
  House,
  Check,
  Heart,
  Shield,
  Apple,
  ChevronsRight,
  Crosshair,
  Video,
  Diamond,
  BrainCircuit,
  ArrowUp,
  ArrowDown,
  Waves,
  Navigation,
  Zap,
  Lock,
} from "lucide";
import {
  species,
  modes,
  modeText,
  newRun,
  settings,
  skills,
  zones,
  cost,
  maxHull,
  chargeCost,
  canUpgrade,
  type Run,
} from "./data";
import { audio, tone } from "./sound";
import { shot } from "./film";
import emberfin from "./prologue/emberfin.png";
import bloomtail from "./prologue/bloomtail.png";
import voltwing from "./prologue/voltwing.png";
import { chart } from "./chart";
import { sites } from "./geography";
import { Dive } from "./world";
const $ = (id: string) => document.getElementById(id)!;
const ui = $("ui"),
  art = $("art");
const icon = (node: typeof Play) => createElement(node).outerHTML;
const button = (id: string, label: string, i: typeof Play, cls = "") =>
  `<button data-id="${id}" class="btn ${cls}">${icon(i)}<span>${label}</span>${icon(ChevronRight)}</button>`;
const square = (id: string, i: typeof Play, title: string) =>
  `<button data-id="${id}" aria-label="${title}" title="${title}" class="sq">${icon(i)}</button>`;
const logo = `<div class="logo" role="img" aria-label="Project: Abyss">
 <div class="over">PROJECT:</div>
 <svg class="word" viewBox="0 0 564 100" aria-hidden="true"><defs><linearGradient id="ice" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".52" stop-color="#edfcff"/><stop offset="1" stop-color="#84c9df"/></linearGradient></defs>
 <path fill="url(#ice)" fill-rule="evenodd" d="M0 98 50 2H72L122 98H95L61 29 39 75H71L82 98ZM132 2H216L232 18V41L223 49 235 60V82L219 98H132ZM157 22V40H204L208 36V26L204 22ZM157 58V78H206L211 73V63L206 58ZM238 2H268L296 40 324 2H353L308 61V98H283V61ZM375 2H454L444 24H386L382 28V36L386 40H441L456 55V82L440 98H354L365 76H428L432 72V65L428 61H373L358 46V19ZM483 2H562L552 24H494L490 28V36L494 40H549L564 55V82L548 98H462L473 76H536L540 72V65L536 61H481L466 46V19Z"/></svg></div>`;
let page = "home",
  back = "home",
  s: Run = newRun(),
  dive: Dive | undefined,
  fish = 0,
  mode = 1,
  frame = 0,
  timer = 0,
  toastTimer = 0,
  tab = 0;
const key = "pine.abyss.2";
function read(id: string) {
  try {
    return JSON.parse(localStorage.getItem(id) || "null");
  } catch {
    return null;
  }
}
function write(id: string, value: unknown) {
  try {
    if (value) localStorage.setItem(id, JSON.stringify(value));
    else localStorage.removeItem(id);
  } catch {
    toast("Storage unavailable. Progress is temporary.");
  }
}
Object.assign(settings, read("pip.settings") || {});
const save = () => write(key, s);
function toast(t: string) {
  $("notice").textContent = t;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ($("notice").textContent = ""), 3000);
}
const tools = () =>
  `<div class="tools">${square("audio", settings.sound ? Volume2 : VolumeX, settings.sound ? "Mute audio" : "Enable audio")}${document.fullscreenEnabled ? square("full", document.fullscreenElement ? Minimize : Maximize, "Toggle fullscreen") : ""}</div>`;
function display(id: string, html: string) {
  page = id;
  clearTimeout(timer);
  if (dive) dive.active = page === "play";
  art.style.display =
    ["home", "setup", "replace"].includes(id) || (!dive && id !== "intro")
      ? "block"
      : "none";
  ui.className = id;
  ui.innerHTML = html;
  $("notice").textContent = "";
  if (id !== "play") dive?.release();
}
function home() {
  dive?.dispose();
  dive = undefined;
  const has = read(key);
  display(
    "home",
    `${tools()}<main>${logo}<nav>
 ${has ? button("continue", has.won ? "Epilogue" : "Continue", Play, "primary") : ""}
 ${button("new", "New Game", has ? RotateCcw : Play, has ? "" : "primary")}
 ${button("options", "Settings", Settings)}${button("controls", "Controls", Gamepad2)}
 </nav></main>
 <footer><span>${icon(Waves)} PINE LABS</span><i></i>V 0.2.1</footer>
 <div class="signal"><b></b> SYSTEM ONLINE</div>`,
  );
}
const pane = (
  title: string,
  body: string,
  tag = "Project &nbsp; / &nbsp; Abyss",
  close = "back",
) =>
  `<div class="shade"><section>${close ? square(close, X, "Back") : ""}<small>${tag}</small><h1>${title}</h1>${body}</section></div>`;
function setup() {
  display(
    "setup",
    pane(
      "Choose your species",
      `<p>Pine calls you Pip. Your genes are his life’s work.</p>
 <div class="choices">${species.map((a, i) => `<button data-id="fish${i}" class="${fish === i ? "sel" : ""}"><svg viewBox="0 0 100 60" class="spec"><path fill="#${a.fin.toString(16)}" d="${["M30 22Q33 3 67 3L55 28 M69 28 97 9 90 30 97 54 69 38", "M30 23Q66 -8 78 18L44 29M63 29Q91 -8 99 19L93 29Q101 51 83 55L61 37", "M31 26L80 2 59 32M63 32 98 6 85 31 98 52 63 36"][i]} M33 40 60 55 53 37"/><path fill="#${a.body.toString(16).padStart(6, "0")}" d="M4 34Q24 ${[0, -5, 10][i]} 74 32Q25 ${[64, 70, 56][i]} 4 34"/><path fill="#${a.fin.toString(16)}" d="M33 33 54 42 49 33"/><circle cx="22" cy="30" r="7" fill="#011528" stroke="gold" stroke-width="2"/><circle cx="20" cy="28" r="2" fill="white"/></svg>${a.name}<em>${a.trait}</em></button>`).join("")}</div>
 <h3>Difficulty</h3><div class="choices">${modes.map((m, i) => `<button data-id="mode${i}" class="${mode === i ? "sel" : ""}">${m}</button>`).join("")}</div>
 <p class="desc">${modeText[mode]}</p>${button("start", "Begin dive", Play, "primary")}`,
      "P.I.P. &nbsp; / &nbsp; Pelagic Intelligence Project",
    ),
  );
}
function options() {
  display(
    "options",
    pane(
      "Settings",
      `<label>Audio${square("audio", settings.sound ? Volume2 : VolumeX, "Toggle audio")}</label>
 <label>Volume<input id="volume" type="range" min="0" max="100" value="${settings.volume}"/></label>
 <label>Look sensitivity<input id="sensitivity" type="range" min=".3" max="2" step=".1" value="${settings.sensitivity}"/></label>
 <label>Render quality<select id="quality">${["Performance", "Balanced", "High"].map((a, i) => `<option value="${i}" ${i === settings.quality ? "selected" : ""}>${a}</option>`).join("")}</select></label>
 <label>Camera<select id="first"><option value="0">Third person</option><option value="1" ${settings.first ? "selected" : ""}>First person</option></select></label>
 <label>Always show touch controls<input id="touch" type="checkbox" ${settings.touch ? "checked" : ""}></label>
 ${button("back", "Done", Check, "primary")}`,
    ),
  );
}
ui.oninput = (e) => {
  const a = e.target as HTMLInputElement;
  Object.assign(settings, {
    [a.id]:
      a.id === "first" ? !!+a.value : a.id === "touch" ? a.checked : +a.value,
  });
  write("pip.settings", settings);
  audio();
  dive?.resize();
};
function controls() {
  display(
    "controls",
    pane(
      "Controls",
      `<p>Drag the water to look around. Swim where you look. Follow steers toward the active marker. Move or drag to take over.</p>
 ${[
   ["Swim / strafe", "W A S D"],
   ["Turn / tilt", "Drag or arrows"],
   ["Rise / dive", "Space / C"],
   ["Follow waypoint", "G"],
   ["Board / sonar", "E"],
   ["Chart after boarding", "M"],
   ["Bite nearest target", "F or click"],
   ["Dash", "Shift"],
   ["Workshop & log", "Tab"],
   ["Switch view", "V"],
   ["Pause", "Esc"],
 ]
   .map(([a, b]) => `<label>${a}<kbd>${b}</kbd></label>`)
   .join("")}
 <p>Touch devices have a swim stick and action buttons. After boarding, hold Bite to feed and power the sub. Swim near scrap to collect it. Scan to chart the seabed.</p>`,
    ),
  );
}
const prologues = [emberfin, bloomtail, voltwing];
const scenes = [
  {
    speaker: "Professor Pine",
    caption: "“Three taps for breakfast, Pip. You taught me that one.”",
    description:
      "Pine smiles as Pip touches his fingertip through the aquarium glass.",
  },
  {
    speaker: "Professor Pine",
    caption: "“Let go of me! Pip, swim for the vent!”",
    description:
      "Two masked divers drag Pine toward the airlock as Pip watches.",
  },
  {
    speaker: "Pine Labs",
    caption:
      "The blast shatters the tank. A surge of water sweeps Pip into the vent.",
    description: "A wave carries Pip past broken glass and into an open pipe.",
  },
  {
    speaker: "Sunlit Gardens",
    caption:
      "The sub takes Pine out of sight. Below Pip, an amber light blinks in the kelp.",
    description:
      "Pip looks up at the departing submarine above the ruined lab and reef.",
  },
];
function story() {
  if (frame >= scenes.length) {
    startRun();
    return;
  }
  const { speaker, caption, description } = scenes[frame];
  display(
    "intro",
    `
    <div class="reel" data-frame="${frame}" role="img" aria-label="${description}"></div>
    <div class="storyBar">
      <button class="skip" data-id="skip">Skip intro ${icon(ChevronsRight)}</button>
      <div class="letter" aria-live="polite"><small>${speaker}</small><p>${caption}</p>
        <div class="sequence" aria-label="Scene ${frame + 1} of ${scenes.length}">${scenes.map((_, i) => `<i class="${frame === i ? "on" : ""}"></i>`).join("")}</div>
      </div>
      <button class="next" data-id="next">${frame === scenes.length - 1 ? "Dive" : "Next"} ${icon(ChevronRight)}</button>
    </div>`,
  );
  const panel = ui.querySelector<HTMLElement>(".reel")!;
  panel.style.backgroundImage = 'url("' + prologues[s.fish] + '")';
  const current = frame;
  if (current === 0) {
    for (const ms of [490, 1480, 2470])
      setTimeout(() => {
        if (panel.isConnected) tone(460, 145, 0.19, 0.54);
      }, ms);
  } else if (current === 1) tone(360, 120, 2, 0.4);
  else if (current === 2) tone(145, 24, 3, 1);
  else tone(600, 300, 2);
  timer = window.setTimeout(() => {
    frame++;
    story();
  }, 6000);
}
function startRun() {
  clearTimeout(timer);
  try {
    dive = new Dive($("ocean") as HTMLCanvasElement, s, toast, event, save);
    play();
    save();
  } catch (err) {
    console.error(err);
    home();
    toast("Could not start 3D. Enable WebGL 2 and try again.");
  }
}
function pause() {
  save();
  back = "pause";
  display(
    "pause",
    pane(
      "Dive paused",
      `<p>${zones[s.stage].name} · ${species[s.fish].name} · ${modes[s.mode]}</p><nav>${button("resume", "Resume", Play, "primary")}${button("options", "Settings", Settings)}${button("controls", "Controls", Gamepad2)}${button("home", "Save & quit", House)}</nav>`,
      "Pine Labs &nbsp; / &nbsp; Local save",
      "resume",
    ),
  );
}
function event(type: string) {
  const z = zones[Math.max(0, s.unlocked - 1)];
  if (type === "boarded") {
    save();
    display(
      "boarded",
      pane(
        "Welcome aboard, Pip.",
        `<p>“I’m Echo, the pilot AI. I watched them take Professor Pine. His signal is still moving.”</p>
 <h3>Kestrel • Hull at 28%</h3><p>“Dash to slip past a predator. Bite smaller fish to feed and charge the drive. Your scanner and chart are online.”</p>
 <label>Dash / Bite<kbd>Shift / F</kbd></label><label>Sonar / Chart<kbd>E / M</kbd></label>
 <p>“Bring three metal scraps to the Workshop. We’ll need a watertight hull below 54 m.”</p>${button("resume", "Take the helm", Navigation, "primary")}`,
        "Echo   /   Emergency boot",
        "",
      ),
    );
    return;
  }
  if (type === "fatal") {
    write(key, null);
    display(
      "fatal",
      pane(
        "Signal lost",
        `<p>Pip has died. Your Hardcore save has been erased.</p>${button("home", "Main menu", House, "primary")}`,
        "Hardcore",
        "",
      ),
    );
    return;
  }
  save();
  if (type === "win") {
    tone(330, 660, 1.2);
    display(
      "win",
      shot(4, s.fish) +
        pane(
          "Three taps",
          `<p>You pulse the lock. The escape pod rises, and a familiar hand presses against the glass. You tap three times. Pine answers.</p><p>Weeks later, the rebuilt lab has a little hatch to the open sea. Every morning, you swim home for breakfast.</p><p>“Hello, Pip. I missed you, too.”</p>${button("home", "Main menu", House, "primary")}`,
          "Professor Pine rescued",
          "",
        ),
    );
    return;
  }
  if (type === "clear") {
    const rescued = s.rescued.includes(s.unlocked - 1);
    display(
      "clear",
      pane(
        z.power,
        `<p>${z.perk}</p>${rescued && s.rescued.length === 1 ? "<p>A little octopus slipped free of the collar’s net. Inky will help collect scrap from further away.</p>" : ""}<h3>Echo &nbsp; / &nbsp; Recovered signal</h3><p>${z.evidence}</p>${button("resume", s.unlocked === 4 ? "Find Pine" : "Continue the dive", Navigation, "primary")}`,
        z.leader +
          (rescued ? " freed" : " defeated") +
          " &nbsp; / &nbsp; New ability",
        "",
      ),
    );
    return;
  }
  display(
    "lost",
    pane(
      "Back at base",
      `<p>${type === "broken" ? "The hull ruptured. Pip escaped to a haven. Use its spare frame to rebuild in the Workshop." : type === "hunted" ? "The guardian caught Pip in open water. Deal with its collar in the lair before crossing." : "Pip lost consciousness and drifted back to shelter."} ${s.boarded ? "Some metal may have been lost." : ""}</p>${button("resume", "Return to the water", RotateCcw, "primary")}`,
      "Echo &nbsp; / &nbsp; Recovery",
      "",
    ),
  );
}
let fullMap = false;
function openChart() {
  if (!dive?.room) return;
  display(
    "chart",
    pane(
      zones[s.stage].name,
      `<div class="maplegend">Amber · Metal &nbsp; Violet · Signal &nbsp; Red · Lair</div>
 <canvas id="chart" aria-label="Discovered seabed"></canvas><p>Tap the chart to set a destination. Sonar reveals more water.</p>
 <div class="choices tabs"><button data-id="zoom">${fullMap ? "Local" : "Ocean"}</button><button data-id="resetpin">Clear pin</button><button data-id="resume" class="sel">Dive</button></div>`,
      "Echo   /   Survey chart",
      "resume",
    ),
  );
  chart($("chart") as HTMLCanvasElement, s, fullMap, dive.goal().p);
}
function workshop() {
  const z = zones[Math.min(3, Math.max(0, s.armor))],
    have = s.armor >= 0;
  const body = [
    `<h3>${s.rebuild ? "Emergency dock" : z.shell}</h3><p>${have ? "Hull integrity " + Math.ceil(s.hull) + " / " + maxHull(s) : "Your hull was destroyed. Assemble a replacement at the haven."}</p>
 ${s.rebuild ? button("build", "Rebuild from reserves", Anchor, "primary") : !s.sealed ? button("repair", "Seal hull · 3 metal", Wrench, "primary") : button("repair", "Repair 60 HP · 2 metal", Shield)}
 ${canUpgrade(s) ? `<h3>${zones[s.armor + 1].shell}</h3>${button("build", "Upgrade · " + cost(s) + " metal + " + chargeCost(s) + " power", Wrench, "primary")}` : ""}
 <p>${!s.sealed ? "A full seal raises the pressure limit from 54 to 153 m." : "Pressure limit · " + [153, 302, 499, 800][s.armor] + " m"} Swim through metal fragments to salvage them. Each meal adds power.</p>
 ${zones
   .slice(0, s.unlocked)
   .map((z) => `<label>${icon(Zap)} ${z.power}<em>${z.perk}</em></label>`)
   .join("")}`,
    `<p>Each skill costs 2 knowledge points. Unlock the first in a pair to learn the second.</p><div class="tree">${skills.map(([name, d], i) => `<button class="${s.skills.includes(i) ? "sel" : ""}" data-id="skill${i}">${icon(s.skills.includes(i) ? Check : i % 2 && !s.skills.includes(i - 1) ? Lock : BrainCircuit)}${name}<em>${d}</em></button>`).join("")}</div>`,
    `<h3>Biological records</h3><p>${s.known.join(" · ") || "Scan nearby fish to record a species."}</p>${s.records.map((i) => `<h3>${sites[i].name}</h3><p>${sites[i].entry}</p>`).join("")}<h3>Echo’s log</h3><p>Someone sent a submarine for Pine. The local predators are wearing signal collars. Break a collar in combat or scan the creature three times to bypass it.</p>${zones
      .slice(0, s.unlocked)
      .map((z) => `<h3>${z.name}</h3><p>${z.evidence}</p>`)
      .join("")}`,
  ][tab];
  display(
    "workshop",
    pane(
      "Workshop",
      `<div class="choices tabs">${["Suits", "Skills", "Log"].map((a, i) => `<button class="${tab === i ? "sel" : ""}" data-id="tab${i}">${a}</button>`).join("")}</div>${body}`,
      s.alloy + " metal   /   " + s.power + " power   /   " + s.kp + " KP",
      "resume",
    ),
  );
}
const meter = (id: string, i: typeof Play) =>
  `<div class="meter">${icon(i)}<div><b id="${id}"></b></div><span id="${id}n"></span></div>`;
const action = (id: string, i: typeof Play, name: string, k: string) =>
  `<button class="action" data-id="${id}">${icon(i)}${name}<kbd>${k}</kbd></button>`;
function play() {
  const touch =
    settings.touch ||
    matchMedia("(any-pointer:coarse)").matches ||
    navigator.maxTouchPoints > 0;
  display(
    "play",
    `<div id="sea" class="${touch ? "touch" : ""}">
 <div id="status">${meter("hp", Heart)}${s.mode ? meter("food", Apple) : ""}${s.armor >= 0 ? meter("armor", Shield) : ""}
 <small id="inv"></small></div>
 <div class="tools">${s.armor >= 0 ? square("map", Cartography, "Chart (M)") : ""}${square("view", Video, "Switch camera (V)")}${square("pause", Pause, "Pause (Esc)")}</div>
 <div class="goal"><small id="depth"></small><strong id="task"></strong><div id="boss"></div><div id="signal" hidden></div></div>
 <div id="canopy"><svg viewBox="0 0 1200 740" preserveAspectRatio="none"><path fill="#031e2b" fill-opacity=".75" fill-rule="evenodd" d="M0 0H1200V740H0ZM130 0Q-6 77 28 463Q63 665 358 740H842Q1137 665 1172 463Q1206 77 1070 0Z"/><path d="M165 0Q-6 77 35 459Q63 659 405 740M1035 0Q1206 77 1165 459Q1137 659 795 740" fill="none" stroke="#6fdcff" stroke-width="2" opacity=".58"/>
 <path d="M350 34H850M75 270V470M1125 270V470" fill="none" stroke="#a4ffff" stroke-width="9" stroke-dasharray="1 12" opacity=".65"/>
 <path d="M509 357V344H538M691 357V344H662M509 383V396H538M691 383V396H662" fill="none" stroke="#c5fcff" opacity=".65" stroke-width="2"/></svg></div><div id="aim">+</div><div id="pin">${icon(Diamond)}<b></b></div>
 <div id="region"></div><div id="echo"></div><div id="hit"></div>
 <div id="pad"><i></i></div><div id="vert">${square("up", ArrowUp, "Rise")}${square("down", ArrowDown, "Dive")}</div>
 <div id="actions">${action("guide", Navigation, "Follow", "G")}${s.boarded ? action("work", Wrench, "Workshop", "Tab") : ""}${s.armor >= 0 ? action("dash", ChevronsRight, "Dash", "⇧") + action("scan", ScanLine, "Scan", "E") + action("bite", Crosshair, "Bite", "F") : !s.boarded ? action("board", Anchor, "Board", "E") : ""}</div></div>`,
  );
  dive!.bind();
}
function click(id: string) {
  audio();
  tone();
  if (id === "audio") {
    settings.sound = !settings.sound;
    write("pip.settings", settings);
    audio();
    if (page === "options") options();
    else home();
    return;
  }
  if (id === "full") {
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(() => toast("Fullscreen unavailable"));
    return;
  }
  if (id === "home") {
    home();
    return;
  }
  if (id === "back") {
    back === "pause" ? pause() : home();
    return;
  }
  if (id === "new") {
    back = "home";
    fish = 0;
    mode = 1;
    setup();
    return;
  }
  if (id.startsWith("fish")) {
    fish = +id.slice(4);
    setup();
    return;
  }
  if (id.startsWith("mode")) {
    mode = +id.slice(4);
    setup();
    return;
  }
  if (id === "options" || id === "controls") {
    back = page;
    id === "options" ? options() : controls();
    return;
  }
  if (id === "start" && read(key)) {
    display(
      "replace",
      pane(
        "Replace your save?",
        `<p>This will replace the previous dive on this device.</p>${button("confirm", "Replace & begin", Play, "primary")}${button("cancel", "Keep save", ChevronLeft)}`,
        "New game",
        "cancel",
      ),
    );
    return;
  }
  if (id === "cancel") {
    setup();
    return;
  }
  if (id === "start" || id === "confirm") {
    s = newRun(fish, mode);
    frame = 0;
    story();
    return;
  }
  if (id === "next") {
    frame++;
    story();
    return;
  }
  if (id === "skip") {
    startRun();
    return;
  }
  if (id === "continue") {
    s = read(key);
    if (s.won) event("win");
    else startRun();
    return;
  }
  if (id === "resume") {
    save();
    play();
    return;
  }
  if (id === "pause") {
    pause();
    return;
  }
  if (id === "map") {
    fullMap = false;
    openChart();
    return;
  }
  if (id === "zoom" || id === "resetpin") {
    if (id === "zoom") fullMap = !fullMap;
    else s.waypoint = [];
    openChart();
    return;
  }
  if (id === "work") {
    if (!s.boarded || dive?.boarding) return;
    tab = 0;
    workshop();
    return;
  }
  if (id.startsWith("tab")) {
    tab = +id.slice(3);
    workshop();
    return;
  }
  if (id === "build" || id === "repair" || id.startsWith("skill")) {
    if (id === "build") {
      if (s.rebuild) {
        s.armor = s.lastFrame;
        s.rebuild = false;
        s.hull = 32;
      } else {
        if (!canUpgrade(s) || s.alloy < cost(s) || s.power < chargeCost(s))
          return toast("Collect more metal or bite prey to power the upgrade.");
        s.alloy -= cost(s);
        s.power -= chargeCost(s);
        s.armor++;
        s.hull = maxHull(s);
      }
      dive!.refit();
    } else if (id === "repair") {
      const n = s.sealed ? 2 : 3;
      if (s.hull >= maxHull(s)) return toast("Hull at full integrity.");
      if (s.alloy < n)
        return toast("Need " + n + " metal. Swim near amber scrap.");
      s.alloy -= n;
      s.hull = s.sealed ? Math.min(maxHull(s), s.hull + 60) : maxHull(s);
      s.sealed = true;
    } else {
      const i = +id.slice(5);
      if (s.skills.includes(i)) return toast("Already learned.");
      if (i % 2 && !s.skills.includes(i - 1))
        return toast("Learn the skill on the left first.");
      if (s.kp < 2) return toast("Need 2 knowledge points.");
      s.kp -= 2;
      s.skills.push(i);
    }
    save();
    workshop();
    tone(330, 990, 0.5);
    toast(
      id === "build"
        ? "Suit equipped"
        : id === "repair"
          ? "Hull repaired"
          : "Skill learned",
    );
    return;
  }
  if (page === "play") dive!.action(id);
}
ui.addEventListener("click", (e) => {
  const id = (e.target as HTMLElement).closest("button")?.dataset.id;
  if (id) click(id);
});
document.addEventListener("fullscreenchange", () => {
  if (page === "home") home();
});
document.addEventListener("keydown", (e) => {
  if (
    page === "play" ||
    e.key === "Escape" ||
    (e.code === "Tab" && page === "workshop") ||
    (e.code === "KeyM" && page === "chart")
  ) {
    if (!e.ctrlKey && !e.metaKey) e.preventDefault();
    if (e.repeat) return;
    if (page === "play") {
      if (e.key === "Escape") pause();
      else if (e.code === "Tab") click("work");
      else if (e.code === "KeyM") click("map");
      else dive?.press(e.code);
    } else if (page === "workshop" || page === "pause" || page === "chart")
      play();
    else if (page === "intro") click("skip");
    else if (["setup", "controls", "options"].includes(page)) click("back");
  } else if (page === "intro" && e.key === "Enter" && !e.repeat) {
    e.preventDefault();
    click("next");
  }
});
window.addEventListener("keyup", (e) => dive?.keys.delete(e.code));
window.addEventListener("pointerup", () => dive?.keys.delete("KeyFmouse"));
window.addEventListener("resize", () => dive?.resize());
window.addEventListener("blur", () => {
  if (page === "play") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && page === "play") pause();
});
window.addEventListener("pagehide", () => {
  if (page === "play") save();
});
home();
