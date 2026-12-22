import { settings } from "./data";
let ac: AudioContext, master: GainNode;
export function audio() {
  if (!window.AudioContext) return;
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain();
    master.connect(ac.destination);
    for (const freq of [55, 82.45, 110.15, 164.8, 220.4]) {
      const osc = ac.createOscillator(),
        mod = ac.createOscillator(),
        level = ac.createGain(),
        amp = ac.createGain();
      osc.frequency.value = freq;
      mod.frequency.value = 0.045 + Math.random() * 0.065;
      amp.gain.value = level.gain.value = 4 / freq;
      mod.connect(amp).connect(level.gain);
      osc.connect(level).connect(master);
      osc.start();
      mod.start();
    }
  }
  if (ac.state === "suspended") ac.resume().catch(() => {});
  master.gain.setTargetAtTime(
    settings.sound ? settings.volume * 0.008 : 0,
    ac.currentTime,
    0.04,
  );
}
export function tone(f = 490, to = 660, len = 0.16, volume = 0.15) {
  if (!ac || !settings.sound) return;
  const o = ac.createOscillator(),
    env = ac.createGain(),
    now = ac.currentTime;
  o.connect(env).connect(master);
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(to, now + len);
  env.gain.value = 0.0001;
  env.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, now + len);
  o.start();
  o.stop(now + len);
}

// A filtered surf bed and low sustained chords respond to actual depth.
let ambience: BiquadFilterNode | undefined;
let nextCall = 0;
let region = -1;
export function oceanSound(depth: number, zone: number) {
  if (!ac || !settings.sound) return;
  if (!ambience) {
    const wave = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
    const data = wave.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() - 0.5) * 0.39;
    const ocean = ac.createBufferSource();
    ocean.buffer = wave;
    ocean.loop = true;
    ambience = ac.createBiquadFilter();
    ambience.type = "lowpass";
    ocean.connect(ambience).connect(master);
    ocean.start();
  }
  const now = ac.currentTime;
  if (now > nextCall || zone !== region) {
    ambience.frequency.setTargetAtTime(
      Math.max(158, 946 - depth * 2),
      now,
      0.74,
    );
    const notes = [
      [329.63, 493.88, 659.26],
      [220, 329.63, 392],
      [98, 146.83, 233.08],
      [65.41, 123.47, 196],
    ][zone];
    const amp = ac.createGain();
    amp.gain.value = 0.00001;
    amp.gain.exponentialRampToValueAtTime(0.061, now + 1.8);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 10);
    amp.connect(master);
    for (const [i, n] of notes.entries()) {
      const osc = ac.createOscillator();
      osc.frequency.value = n;
      osc.frequency.setTargetAtTime(
        n * (zone === 3 ? 0.78 : 1.006),
        now + 1.4,
        3.1,
      );
      osc.connect(amp);
      osc.start(now + i * 0.4);
      osc.stop(now + 10);
    }
    region = zone;
    nextCall = now + 13 + Math.random() * 11;
  }
}
