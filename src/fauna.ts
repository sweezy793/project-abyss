import * as T from "three";
import { Parts, V } from "./models";
import { species } from "./data";
const { sin, cos, PI, sqrt, pow, abs, max, min } = Math;
const mix = T.MathUtils.lerp,
  smooth = T.MathUtils.smoothstep;
type XYZ = [number, number, number];
type Skin = (u: number, v: number) => [number, number, number, number];
class Sculpt extends Parts {
  surface(m: number, n: number, fn: Skin) {
    const xyz: number[] = [],
      cols: number[] = [],
      idx: number[] = [],
      color = new T.Color();
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) {
        const [x, y, z, c] = fn(i / m, j / n);
        xyz.push(x, y, z);
        color.set(c);
        cols.push(color.r, color.g, color.b);
        if (i < m && j < n) {
          const a = i * (n + 1) + j,
            b = a + n + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geom.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    geom.setIndex(idx);
    geom.computeVertexNormals();
    this.parts.push(geom.toNonIndexed());
  }
  // Smooth fan of fin rays, from a curved root to a curved trailing edge.
  fan(a: XYZ[], b: XYZ[], color: number, edge: number, n = 14) {
    const curve = (p: XYZ[]) =>
      new T.CatmullRomCurve3(p.map((q) => new V(...q)));
    const root = curve(a),
      rim = curve(b);
    this.surface(n, 6, (u, v) => {
      const p = root.getPoint(u).lerp(rim.getPoint(u), v);
      const c = new T.Color(color)
        .lerp(new T.Color(edge), v ** 3)
        .multiplyScalar(0.89 + 0.12 * cos(u * n * PI));
      return [p.x, p.y + 0.014 * sin(v * PI) * sin(u * PI), p.z, c.getHex()];
    });
  }
}
type Anim = {
  phase: { value: number };
  stroke: { value: number };
  jaw: { value: number };
  bank: { value: number };
};
export function pose(
  g: T.Group,
  phase: number,
  stroke: number,
  jaw = 0,
  bank = 0,
) {
  const u = g.userData.anim as Anim;
  if (!u) return;
  u.phase.value = phase;
  u.stroke.value = stroke;
  u.jaw.value = jaw;
  u.bank.value = bank;
}
function rig(group: T.Group, mech: boolean, ray: boolean, eel: boolean) {
  const u: Anim = {
    phase: { value: 0 },
    stroke: { value: 0 },
    jaw: { value: 0 },
    bank: { value: 0 },
  };
  group.userData.anim = u;
  for (const child of group.children) {
    const material = (child as T.Mesh).material as T.MeshPhongMaterial;
    const mandible = child.name === "jaw";
    material.customProgramCacheKey = () => [mech, ray, eel, mandible].join("/");
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u);
      shader.vertexShader =
        `uniform float phase,stroke,jaw,bank;
 varying vec3 local;
 vec3 swim(vec3 q){
 float t=clamp((q.z+${eel ? "0.88" : "0.46"})*.65,0.,1.45);
 float wave=sin(phase-q.z*${eel ? "5.3" : "2.65"});
 ${mandible ? "float a=-jaw*.76; q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*(q.yz+vec2(.03,.48))-vec2(.03,.48);" : ""}
 q.x+=t*t*wave*(.11+stroke*.28)+bank*t*t*.36;
 q.y+=smoothstep(.18,${ray ? "1.6" : ".75"},abs(q.x))*sin(phase*.85+q.z*1.4)*${ray ? ".52" : ".072"};
 return q;}
 ` +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "local=position;vec3 transformed=swim(position);",
        );
      shader.fragmentShader =
        "varying vec3 local;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
 ${
   mech
     ? ""
     : `vec2 scales=local.zy*vec2(32.,49.);
 scales.x+=.5*mod(floor(scales.y),2.);
 float r=length(fract(scales)-.5);
 diffuseColor.rgb*=1.-.13*smoothstep(.4,.52,r)*smoothstep(-.6,.05,local.z);
 `
 }
 `,
          )
          .replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
 float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
 totalEmissiveRadiance+=vec3(.035,.24,.28)*rim+diffuseColor.rgb*.12;
 if(diffuseColor.g>.68 && diffuseColor.b>.72 && diffuseColor.r<.26)totalEmissiveRadiance+=vec3(.02,.58,.68);
 `,
          );
    };
  }
}
// Species share a longitudinal skeleton. Body profiles, fin placement and colors are species-specific.
export function animal(kind: number, variant: number, suit = -1) {
  const g = new T.Group(),
    b = new Sculpt(),
    jaw = new Sculpt();
  const mech = suit >= 0,
    pip = kind === -1 && !mech,
    boss = kind === 6,
    shark = kind === 4 || (boss && variant === 0);
  const ray = suit === 2 || (boss && variant === 2),
    eel = suit === 1 || (boss && variant === 1),
    lantern = boss && variant === 3;
  const type = boss ? variant : kind;
  const base = mech
    ? [0xba6140, 0x266b7b, 0xc3c6bd, 0x324557][suit]
    : pip
      ? species[variant].body
      : boss
        ? [0x365675, 0x257664, 0x45283e, 0x473570][variant]
        : [0xffc130, 0x145dff, 0xff6640, 0xf7f6d0, 0x456780][kind];
  const fin = mech
    ? 0x3f6376
    : pip
      ? species[variant].fin
      : boss
        ? [0x375272, 0x7abc78, 0xf85f3d, 0x7d56bf][variant]
        : [0xf9a245, 0xffd71d, 0xffb831, 0xf4d84e, 0x47667c][type];
  const h = ray
    ? 0.155
    : eel
      ? 0.175
      : shark
        ? 0.245
        : lantern
          ? 0.55
          : mech
            ? 0.363
            : pip
              ? 0.354
              : [0.55, 0.44, 0.29, 0.56][type];
  const w = ray
    ? 0.49
    : eel
      ? 0.138
      : shark
        ? 0.221
        : lantern
          ? 0.435
          : mech
            ? 0.344
            : pip
              ? 0.218
              : 0.158;
  const bright = mech ? 0x54ffff : shark ? 0x829bae : 0xffeda2;
  const large = pip || boss || mech,
    steps = large ? 74 : shark ? 40 : 26;
  const ratio = (u: number) => {
    const f = pow(max(0.00002, sin(u * PI)), 0.61);
    return min(
      1.06,
      (f * (1.61 - 1.32 * u) + 0.099 * smooth(u, 0.6, 1)) *
        (eel ? 1 + 0.48 * u : 1),
    );
  };
  const belly = new T.Color(mech ? 0x9eb8ba : shark ? 0xd8eff6 : 0xffefc5);
  const color = new T.Color(base),
    cc = new T.Color();
  const skin: Skin = (u, v) => {
    const z = u * 1.87 - 1,
      r = ratio(u),
      a = v * PI * 2,
      y = sin(a),
      x = cos(a);
    cc.copy(color).lerp(belly, smooth(-y, 0.18, 0.99) * 0.81);
    if (mech) {
      const k = u * 7.5 + 0.28 * y;
      if ((u > 0.3 && k % 1 < 0.11) || u < 0.17 || y < -0.45) cc.set(0x19324a);
      else if (u > 0.31 && Math.floor(k) % 2 === 1)
        cc.set(suit === 0 ? 0xd99755 : 0xacced7);
      if (abs(y - 0.14) < 0.075 && u > 0.31 && k % 1 > 0.3) cc.set(0x56ffff);
    } else if (pip) {
      if (u > 0.27 && y > -0.25 && sin(u * 56 + y * 6) > 0.79)
        cc.lerp(new T.Color(0x081b64), 0.47);
      if (sin(u * 96) * cos(y * 12 + u * 20) > 0.8) cc.set(0x58ffff);
    } else if (shark) {
      if (u < 0.4 && u > 0.236 && abs(y) < 0.42 && cos(173 * u - y * 0.9) > 0.6)
        cc.set(0x1e3346);
      if (boss && u > 0.31 && y > 0.1 && sin(u * 80 + 2 * y) > 0.49)
        cc.multiplyScalar(0.42);
    } else if (eel || lantern || ray) {
      if (sin(43 * u + sin(5 * y)) * cos(9 * y) > 0.55)
        cc.set(lantern ? 0x70ffff : 0x111f37);
    } else if (type === 0 || type === 3) {
      const n = cos((u + 0.05 * y * y) * 20);
      if (n > 0.04) cc.set(type === 0 ? 0xfdf7c1 : 0x13223c);
      if (type === 0 && abs(n - 0.04) < 0.26) cc.set(0x643427);
    } else if (
      type === 1 &&
      ((y > 0.28 && y < 0.68) || (abs(y) < 0.25 && u > 0.55))
    )
      cc.set(0x071f40);
    else if (type === 2 && abs(y - 0.05) < 0.09) cc.set(0xffdd9e);
    if (boss && u > 0.35 && u < 0.39) cc.set(0xff4520);
    cc.multiplyScalar(0.99 - 0.27 * max(y, 0));
    return [w * x * r, h * y * r + 0.049 * sin(u * PI * 2), z, cc.getHex()];
  };
  // A separately hinged lower surface meets the upper snout along the mouth seam.
  if (mech || shark || lantern) {
    const split = 0.265;
    b.surface(18, 22, (u, v) => skin(u * split, v * 0.51 - 0.005));
    jaw.surface(18, 18, (u, v) => {
      const p = skin(u * split, 0.51 + v * 0.48);
      p[1] -= 0.013 * (1 - u);
      return p;
    });
    for (const part of [b, jaw])
      part.surface(14, 6, (u, v) => {
        const p = skin(u * split, 0);
        return [
          p[0] * (2 * v - 1),
          p[1] - (part === jaw ? 0.016 : 0),
          p[2],
          0x261222,
        ];
      });
    b.surface(steps, 28, (u, v) => skin(split + u * (1 - split), v));
    for (const j of [-1, 1])
      for (let i = 0; i < 10; i++) {
        const u = 0.012 + i * 0.018,
          z = u * 1.87 - 1,
          x = j * w * ratio(u) * 0.89,
          y = 0.049 * sin(u * PI * 2);
        b.rod(
          0xf7f5da,
          new V(x, y, z),
          new V(x * 0.97, y - (lantern ? 0.134 : 0.044), z - 0.008),
          0.018,
          0.001,
        );
        jaw.rod(
          0xe5efff,
          new V(x, -0.012 + y, z + 0.02),
          new V(x, y + 0.032, z + 0.02),
          0.014,
          0.001,
        );
      }
  } else b.surface(steps, large ? 30 : 14, skin);
  const eyeZ = shark ? -0.705 : -0.66,
    eyeR = pip ? 0.105 : mech ? 0.064 : shark ? 0.031 : lantern ? 0.08 : 0.059;
  for (const j of [-1, 1]) {
    const x = w * ratio((eyeZ + 1) / 1.87) * 0.928 * j,
      y = h * 0.27 + 0.032;
    b.ball(
      mech ? 0x102737 : 0xffc445,
      x,
      y,
      eyeZ,
      eyeR * 0.55,
      eyeR,
      eyeR,
      0,
      large ? 22 : 10,
    );
    b.ball(
      mech ? 0x40ffff : 0x06101e,
      x + eyeR * 0.28 * j,
      y,
      eyeZ - 0.006,
      eyeR * 0.45,
      eyeR * 0.83,
      eyeR * 0.84,
      0,
      large ? 20 : 10,
    );
    b.ball(
      0xffffff,
      x + eyeR * 0.66 * j,
      y + eyeR * 0.31,
      eyeZ - 0.038 * eyeR,
      eyeR * 0.13,
      eyeR * 0.16,
      eyeR * 0.16,
      0,
      8,
    );
    if (ray) {
      b.fan(
        [
          [j * 0.06, 0.04, -0.79],
          [j * w * 0.8, 0.05, -0.24],
          [j * 0.16, 0, 0.58],
        ],
        [
          [j * 0.16, 0.06, -0.76],
          [j * 1.4, 0.07, -0.22],
          [j * 1.97, 0.22, 0.17],
          [j * 1.14, 0.02, 0.24],
          [j * 0.16, 0, 0.6],
        ],
        base,
        fin,
        30,
      );
    } else {
      const reach = shark ? 0.97 : mech ? 0.816 : pip ? 0.665 : 0.53;
      b.fan(
        [
          [j * w * 0.9, 0.04, -0.42],
          [j * w * 0.83, -h * 0.45, -0.145],
        ],
        [
          [j * w * 0.9, 0.04, -0.42],
          [j * reach, -0.18, 0.32],
          [j * reach * 0.78, -0.235, 0.36],
          [j * w * 0.83, -h * 0.45, -0.145],
        ],
        fin,
        bright,
      );
    }
    if (mech) {
      for (let k = 0; k < 5; k++)
        b.rod(
          0x082231,
          new V(j * w * 0.99, h * 0.45, -0.47 + 0.042 * k),
          new V(j * w * 1.046, -0.042, -0.39 + 0.042 * k),
          0.019,
        );
      const a = w * j * 0.88;
      b.rod(0x244059, new V(a, 0, -0.16), new V(a, 0, 0.47), 0.084, 0.104);
      b.rod(0x94bccc, new V(a, 0, 0.42), new V(a, 0, 0.53), 0.111, 0.095);
      b.rod(0x173347, new V(a, 0, 0.53), new V(a, 0, 0.565), 0.094, 0.092);
      b.rod(0x40ffff, new V(a, 0, 0.562), new V(a, 0, 0.578), 0.067, 0.063);
    }
  }
  const high = type === 3 && !mech && !boss ? 1.18 : shark ? 0.59 : h * 1.58;
  if (!ray) {
    b.fan(
      [
        [0, h * 0.78, -0.46],
        [0, h * 0.84, -0.16],
        [0, h * 0.34, 0.51],
      ],
      [
        [0, h * 0.8, -0.46],
        [0, high, 0.02],
        [0, shark ? h * 1.1 : high * 0.76, 0.19],
        [0, h * 0.42, 0.55],
      ],
      fin,
      bright,
      22,
    );
    b.fan(
      [
        [0, -h * 0.86, -0.13],
        [0, -h * 0.32, 0.45],
      ],
      [
        [0, -h * 0.85, -0.13],
        [0, -h * 0.92, 0.34],
        [0, -h * 0.28, 0.46],
      ],
      fin,
      bright,
    );
  }
  if (eel || ray) {
    b.rod(base, new V(0, 0, 0.78), new V(0, -0.06, 1.84), 0.044, 0.003);
  } else {
    const a = shark ? 0.58 : pip ? 0.53 : 0.398;
    b.fan(
      [
        [0, 0.11, 0.7],
        [0, 0, 0.84],
        [0, -0.095, 0.7],
      ],
      [
        [0, 0.089, 0.71],
        [0, a, 1.26],
        [0, a * 0.79, 1.24],
        [0, 0.03, shark ? 0.957 : 1.065],
        [0, -a * 0.7, 1.225],
        [0, -a * 0.84, 1.21],
        [0, -0.096, 0.71],
      ],
      fin,
      bright,
      28,
    );
  }
  if (lantern) {
    const pts = new T.CatmullRomCurve3([
      new V(0, 0.4, -0.6),
      new V(0, 0.98, -0.61),
      new V(0, 0.71, -1.24),
    ]);
    b.add(new T.TubeGeometry(pts, 22, 0.012, 7, false), 0x7bbbaa, 0, 0, 0);
    b.ball(0x50ffff, 0, 0.71, -1.24, 0.113, 0.128, 0.113);
  }
  if (mech) {
    // Recessed pilot canopy, pressure hoops and external navigation lamps.
    b.ball(0x132e42, 0, h * 0.89, -0.395, 0.192, 0.165, 0.325, 0, 24);
    b.ball(0x1598bc, 0, h * 0.98, -0.402, 0.17, 0.17, 0.293, 0, 28);
    for (const z of [-0.49, -0.29])
      b.add(
        new T.TorusGeometry(0.18, 0.013, 8, 26).scale(0.93, 1, 1),
        0xc6eeef,
        0,
        h * 0.94,
        z,
      );
    for (const j of [-1, 1])
      b.ball(0x55ffff, 0.183 * j, h * 0.85, -0.44, 0.02, 0.017, 0.068);
  }
  g.add(b.mesh());
  if (jaw.parts.length) {
    const lower = jaw.mesh();
    lower.name = "jaw";
    g.add(lower);
  }
  rig(g, mech, ray, eel);
  if (eel) g.scale.z = 1.74;
  return g;
}
