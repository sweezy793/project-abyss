import * as T from "three";
import {
  bed,
  blend,
  band,
  floor,
  lairs,
  havens,
  prison,
  random,
  sites,
} from "./geography";
import { Parts, V, vessel } from "./models";
import { settings } from "./data";
export { floor } from "./geography";
const { sin, cos, PI } = Math;
const noise = `
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`;
const caustics = `
float lines(vec2 p,float t){
 float a=sin(p.x+2.*sin(p.y*.58+t)+t*.7);
 float b=sin(1.3*p.y+1.6*cos(p.x*.81+t)-t*.67);
 return pow(max(0.,1.-abs(a+b)),7.);
}`;
const palette = [0x086e8a, 0x08565a, 0x302338, 0x041633];
const sunlight = [0x76edff, 0x74eebb, 0xfd7861, 0x296fcd];
function gradient(list: number[], n: number) {
  const i = Math.floor(n);
  return new T.Color(list[i]).lerp(
    new T.Color(list[Math.min(3, i + 1)]),
    n - i,
  );
}
export function reef(scene: T.Scene) {
  const lite =
    settings.quality === 0 || Math.min(innerWidth, innerHeight) < 600;
  const pilot = { value: new V() },
    clock = { value: 0 },
    water = { value: new T.Color() },
    light = { value: new T.Color() },
    sun = { value: 1 },
    hot = { value: 0 };
  scene.background = water.value;
  scene.fog = new T.FogExp2(0x086e8a, 0.035);
  const hemi = new T.HemisphereLight(0xbbedfa, 0x20577b, 1.58);
  const key = new T.DirectionalLight(0xfff6d3, 2.48);
  key.position.set(4, 10, -3);
  scene.add(key, hemi);
  const sky = new T.Mesh(
    new T.SphereGeometry(145, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clock, water, light, sun },
      vertexShader: `
 varying vec3 v;
 void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader:
        noise +
        `
 varying vec3 v; uniform float clock,sun;uniform vec3 water,light;
 void main(){
 vec3 d=normalize(v);float t=clock*.25;
 vec2 p=d.xz/max(.05,d.y)*2.6+cameraPosition.xz*.04;
 float r=noise(p+t)+.5*noise(p*2.6-t)+.26*noise(p*6.+t)+.15*noise(p*14.-t);
 float flash=pow(smoothstep(.94,1.39,r),4.);
 float spec=pow(max(0.,dot(d,normalize(vec3(.32,.65,-.8)))),16.);
 vec3 col=water*(1.+.45*d.y)+light*smoothstep(.04,.76,d.y)*(.09+r*.12+sun*(flash+.18*r*r));
 col+=light*spec*(.65+flash)*sun;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);
  // A moving, snapped fine grid follows the diver. Its vertices sample the same fixed seabed as physics.
  const grid = lite ? 88 : 154,
    spacing = lite ? 1.8 : 1.1;
  const plane = new T.PlaneGeometry(
    spacing * grid,
    spacing * grid,
    grid,
    grid,
  ).rotateX(-PI / 2);
  const sand = new T.ShaderMaterial({
    uniforms: { clock, water, sun, hot },
    vertexShader: `
 varying vec3 v; varying vec3 n;
 void main(){v=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
    fragmentShader:
      noise +
      caustics +
      `
 varying vec3 v;varying vec3 n;uniform float clock,sun,hot;uniform vec3 water;
 void main(){
 vec2 p=v.xz;float t=clock*.43;
 float tide=lines(p*1.81+noise(p*1.2+t*.24),t);
 float lo=noise(p*.24);float grit=noise(p*5.)*.14+noise(p*19.)*.13;
 float ripple=sin(p.y*12.+noise(p*.48)*13.+p.x)*.045;
 vec3 earth=mix(vec3(.033,.087,.123),vec3(.34,.63,.58),smoothstep(.18,.83,lo)*sun);
 float lambert=max(.16,dot(n,normalize(vec3(.48,.84,-.3))));
 float d=distance(cameraPosition,v);
 vec3 col=earth*(grit+lo*.34+.27+ripple+tide*.48)*lambert*(.26+sun*.8);
 col+=hot*vec3(.4,.05,.01)*pow(max(0.,1.-abs(noise(p*.32)*2.-1.)),16.);
 col+=vec3(.044,.14,.16)*exp(-.12*d);
 gl_FragColor=vec4(mix(col,water,1.-exp(-.0012*d*d)),1.);
 #include <colorspace_fragment>
 }`,
  });
  const seabed = new T.Mesh(plane, sand);
  seabed.frustumCulled = false;
  scene.add(seabed);
  let prevX = 1e6,
    prevZ = 1e6;
  function ground(p: T.Vector3) {
    const x = Math.round(p.x / spacing / 9) * spacing * 9,
      z = Math.round(p.z / spacing / 9) * spacing * 9;
    if (x === prevX && z === prevZ) return;
    seabed.position.set((prevX = x), 0, (prevZ = z));
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; i++)
      pos.setY(i, floor(x + pos.getX(i), z + pos.getZ(i)));
    pos.needsUpdate = true;
    plane.computeVertexNormals();
  }
  // Fade only the scenery on the segment from chase camera to the pilot.
  const clipping = `
 uniform vec3 pilot;
 void protect(vec3 w){
 vec3 axis=pilot-cameraPosition;
 float len=length(axis);
 if(len<.1)return;
 float u=clamp(dot(w-cameraPosition,axis)/(len*len),0.,1.);
 float dist=distance(w,cameraPosition+u*axis);
 float radius=clamp(len*.197,.23,3.8);
 float fade=smoothstep(radius*.7,radius*1.3,dist);
 if(fade<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
 }
 `;
  function protect(mat: T.MeshPhongMaterial) {
    mat.customProgramCacheKey = () => "occlusion";
    mat.onBeforeCompile = (s) => {
      s.uniforms.pilot = pilot;
      s.vertexShader =
        "varying vec3 pos3;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n pos3=(modelMatrix*vec4(position,1.)).xyz;",
        );
      s.fragmentShader =
        clipping +
        "varying vec3 pos3;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n protect(pos3);",
        );
    };
  }
  const bank: T.InstancedMesh[] = [];
  function populate(geometry: T.BufferGeometry, count: number, leaf = 0) {
    const mat = new T.MeshLambertMaterial({
      side: leaf ? T.DoubleSide : T.FrontSide,
    });
    mat.customProgramCacheKey = () => String(leaf);
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { clock, sun, hot, pilot });
      s.vertexShader =
        "varying vec3 world;varying float heightLocal;uniform float clock;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
 vec3 transformed=position;
 heightLocal=position.y;
 world=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 ${leaf === 1 ? "transformed.x+=.17*position.y*sin(clock*.92+world.y*.64+world.x*.54);transformed.z+=.1*position.y*sin(world.y+clock);" : ""}
 `,
        );
      s.fragmentShader =
        noise +
        caustics +
        clipping +
        "varying vec3 world;varying float heightLocal;uniform float clock,sun,hot;\n" +
        s.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
 protect(world);float caustic=lines(world.xz*1.84+world.y*.84,clock*.48);
 float grain=noise(world.xz*7.+world.y)*.21;
 diffuseColor.rgb*=.64+grain+.32*noise(world.xz*1.5+world.y*1.3)+.54*sun*caustic;
 if(heightLocal>0.45)diffuseColor.rgb+=vec3(.012,.034,.022)*sun;
 
 ${leaf === 1 ? "diffuseColor.rgb*=.5+.72*heightLocal;" : ""}
 ${leaf === 0 ? "diffuseColor.rgb*=.5+.6*smoothstep(-.4,.75,heightLocal);" : ""}
 ${leaf === 2 ? "totalEmissiveRadiance+=diffuseColor.rgb*(.18+.51*smoothstep(.54,1.1,heightLocal));" : ""}
 `,
        );
    };
    const inst = new T.InstancedMesh(geometry, mat, count);
    inst.frustumCulled = false;
    scene.add(inst);
    bank.push(inst);
    return inst;
  }
  const r = random(3457);
  const stone = new T.IcosahedronGeometry(1, lite ? 1 : 2),
    vert = stone.attributes.position;
  for (let i = 0; i < vert.count; i++) {
    const x = vert.getX(i),
      y = vert.getY(i),
      z = vert.getZ(i);
    const a =
      1 + 0.102 * sin(x * 6 + y * 4) * cos(z * 7) + 0.06 * sin(y * 13 + z * 4);
    vert.setXYZ(i, x * a, y * a, z * a);
  }
  const rocks = populate(stone, 960);
  const blades = new Parts();
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4,
      h = 0.48 + 0.52 * r(),
      w = 0.024 + 0.042 * r();
    let old = new V(),
      side = new V();
    for (let i = 1; i <= 9; i++) {
      const t = i / 9,
        rad = 0.13 * t + sin(t * 3) * 0.11;
      const v = new V(
        cos(a) * rad + 0.075 * sin(t * 7 + a),
        t * h,
        sin(a) * rad,
      );
      const s = new V(cos(a + t * 2), 0, sin(a + t * 2)).multiplyScalar(
        w * sin(PI * t) ** 0.55,
      );
      blades.fin(
        0xffffff,
        ...old.clone().sub(side).toArray(),
        ...old.clone().add(side).toArray(),
        ...v.clone().add(s).toArray(),
        ...v.clone().sub(s).toArray(),
      );
      old = v;
      side = s;
    }
  }
  const plants = populate(blades.mesh().geometry, 530, 1);
  const grass = new Parts();
  for (let i = 0; i < 26; i++) {
    const x = r() * 2 - 1,
      z = r() * 2 - 1,
      y = 0.31 + 0.62 * r(),
      dx = 0.26 * r() - 0.13;
    grass.fin(
      0xffffff,
      x - 0.018,
      0,
      z,
      x + 0.018,
      0,
      z,
      x + 0.016 + dx,
      y * 0.48,
      z + 0.07,
      x + dx - 0.016,
      y * 0.48,
      z + 0.07,
    );
    grass.fin(
      0xffffff,
      x + dx - 0.016,
      y * 0.48,
      z + 0.07,
      x + 0.016 + dx,
      y * 0.48,
      z + 0.07,
      x + dx + 0.074,
      y,
      z + 0.18,
    );
  }
  const meadow = populate(grass.mesh().geometry, 440, 1);
  const tubes = new Parts();
  for (let i = 0; i < 7; i++) {
    const x = cos(2.39 * i) * 0.41,
      z = sin(2.39 * i) * 0.31,
      y = 0.38 + 0.47 * r();
    tubes.rod(
      0xffffff,
      new V(x * 0.7, 0, z * 0.75),
      new V(x, y, z),
      0.077,
      0.111,
    );
    tubes.add(
      new T.TorusGeometry(0.102, 0.027, 5, 10).rotateX(PI * 0.5),
      0xffffff,
      x,
      y,
      z,
    );
    tubes.ball(0x302339, x, y + 0.002, z, 0.087, 0.014, 0.087);
  }
  const sponge = populate(tubes.mesh().geometry, 98, 2);
  const coral = new Parts();
  function branch(p: T.Vector3, a: number, s: number, l: number) {
    const q = p.clone().add(new V(s * sin(a), s * cos(a), s * (r() - 0.5)));
    coral.rod(0xffffff, p, q, s * 0.14, s * 0.092);
    if (l > 0)
      for (const j of [-1, 1])
        branch(q, a * 0.63 + j * (0.13 + r() * 0.64), s * 0.74, l - 1);
  }
  branch(new V(), 0, 0.37, 3);
  const fans = populate(coral.mesh().geometry, 300, 2);
  const table = populate(new T.SphereGeometry(1, 12, 6), 540, 2);
  const chimney = populate(
    new T.CylinderGeometry(0.38, 1, 1, 9).translate(0, 0.5, 0),
    210,
  );
  const ring = populate(
    new T.TorusGeometry(0.38, 0.092, 6, 15).rotateX(PI / 2).translate(0, 1, 0),
    200,
    2,
  );
  const o = new T.Object3D(),
    color = new T.Color();
  function put(
    m: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    a = 0,
    b = 0,
  ) {
    if (m.count >= m.instanceMatrix.count) return;
    o.position.set(x, y, z);
    o.rotation.set(b, a, 0);
    o.scale.set(w, h, d);
    o.updateMatrix();
    m.setMatrixAt(m.count, o.matrix);
    m.setColorAt(m.count++, color.setHex(col));
  }
  let cell = "";
  function garden(p: T.Vector3) {
    const X = Math.round(p.x / 16),
      Z = Math.round(p.z / 16),
      next = X + "," + Z;
    if (cell === next) return;
    cell = next;
    bank.forEach((m) => (m.count = 0));
    if (p.z > -43 && Math.abs(p.x) < 58) {
      const sea = random(842);
      for (let k = 0; k < 52; k++) {
        const side = k % 2 === 0 ? 1 : -1;
        const x = side * (1.18 + sea() * 7),
          z = 1 - sea() * 21,
          y = floor(x, z);
        const size = 0.43 + sea() ** 2 * 1.3,
          col = [0xce4578, 0xff6321, 0xefb748, 0x02e6c4, 0xb049bf][k % 5];
        put(rocks, x, y - 0.12, z, size, size * 1.14, size, 0x21516a, k * 0.62);
        put(
          fans,
          x,
          y + size * 0.83,
          z,
          size,
          size * 1.7,
          size,
          col,
          0.21 * side,
        );
        put(meadow, x, y - 0.11, z, 1.6, 1.3, 1.6, 0x50c888, side * k);
        put(
          sponge,
          x + side * 0.16,
          y + 0.81 * size,
          z + 0.41,
          size * 0.8,
          size * 1.1,
          size,
          col,
          k,
        );
        if (k % 3 === 0)
          put(
            plants,
            x,
            y + 0.35,
            z,
            1.55,
            4 + sea() * 6,
            1.65,
            0x309058,
            k * 3,
          );
      }
    }
    const radius = lite ? 3 : 4;
    for (let k = 0; k <= radius; k++)
      for (let i = X - k; i <= X + k; i++)
        for (let j = Z - k; j <= Z + k; j++) {
          if (Math.max(Math.abs(i - X), Math.abs(j - Z)) !== k) continue;
          const rand = random(827123 + 17123 * (i + 34) + 127 * (j + 222));
          const n = band(j * 16),
            near = k < 2;
          const rockcolor = [0x276076, 0x1f544d, 0x382d45, 0x243355][n];
          const colors = [
            [0xf94167, 0xff9139, 0xce4bb5, 0x38dfc5],
            [0xff8a42, 0xadd136, 0x37c4b3, 0xff678c],
            [0xff5128, 0xffab36, 0xf13721, 0xffba19],
            [0x6861fa, 0x34eeff, 0x5599ff, 0xbd83ff],
          ][n];
          for (let m = 0; m < 10; m++) {
            const x = 16 * i + rand() * 16 - 8,
              z = 16 * j + rand() * 16 - 8,
              y = floor(x, z);
            const size = 0.45 + rand() ** 2 * 3.15,
              angle = rand() * 6.28;
            const gap =
              (Math.abs(x + z * 0.16) < 2.3 && z > -108) ||
              Math.hypot(x - lairs[n].x, z - lairs[n].z) < 35 ||
              Math.hypot(x - 16, z + 96) < 6;
            const pillar = !gap && m === 1 && Math.abs(x) > 7;
            const h = pillar
              ? size * (1.7 + n * 0.8)
              : gap
                ? 0.17
                : size * 0.56;
            put(rocks, x, y - 0.41, z, size, h, size * 0.86, rockcolor, angle);
            if ((m % 3 === 0 || n === 1) && !gap && (near || k < 3 || m < 5)) {
              const length = (1 + rand() ** 2 * 7) * [1, 2.64, 0.24, 0.54][n];
              put(
                plants,
                x,
                y + h * 0.5 - 0.54,
                z,
                length * 0.54,
                length,
                length * 0.61,
                [
                  m % 2 ? 0x35b070 : 0x90b847,
                  m % 2 ? 0x92b438 : 0x219c64,
                  0x923954,
                  0x4157c0,
                ][n],
                angle,
              );
            }
            if (n === 2 && m % 4 === 1 && !gap) {
              put(chimney, x, y, z, 1, h + 4, 1, 0x241931);
              put(ring, x, y + h + 4 - 0.3, z, 1, 0.29, 1, 0xff661a);
            }
            if (near || k === 2) {
              if (n !== 2 && !gap)
                put(
                  meadow,
                  x + size * 0.8,
                  y - 0.27,
                  z + size * 0.5,
                  2.1,
                  1.44,
                  2.6,
                  [0x3eac6a, 0x92bc39, 0xff4527, 0x3647a7][n],
                  angle,
                );
              if (near && m % 2 === 0 && !gap)
                put(
                  sponge,
                  x - 0.23,
                  y + h * 0.78 - 0.35,
                  z,
                  1.3,
                  1.56,
                  1.1,
                  colors[m % 4],
                  angle,
                );
            }
            if (!gap && (near || (k < 3 && m % 3 === 0))) {
              const c = colors[Math.floor(rand() * 4)],
                s = 0.48 + rand() * 1.34;
              if (m % 2) put(fans, x, y + h - 0.6, z, s, s * 1.19, s, c, angle);
              else
                for (let l = 0; l < 4; l++)
                  put(
                    table,
                    x + size * 0.47 * cos(angle + l),
                    y + 0.73 * h - 0.28 + l * 0.136,
                    z + size * 0.51 * sin(angle + l),
                    s * 0.47,
                    0.095,
                    s * 0.57,
                    c,
                    angle,
                    0.08 * l,
                  );
            }
          }
        }
    for (const m of bank) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  // Rows of whale ribs, basalt stacks, volcanic chimneys and glowing stone arches.
  for (let n = 0; n < 4; n++) {
    const center = lairs[n],
      parts = new Parts();
    for (let i = 0; i < 22; i++) {
      const a = i * 2.3999,
        d = 35 + r() * 16;
      if (sin(a) > 0.77) continue;
      const pos = bed(center.x + cos(a) * d, center.z + sin(a) * d, -3);
      const top = pos.clone().add(new V(0, 16 + 12 * r(), 0));
      if (n === 0 || n === 3) {
        const path = new T.CatmullRomCurve3([
          pos,
          top,
          top
            .clone()
            .lerp(center, 0.29)
            .add(new V(0, 10, 0)),
          center.clone().add(new V(8 * cos(a), 18 + r() * 9, 8 * sin(a))),
        ]);
        parts.add(
          new T.TubeGeometry(path, 18, n === 0 ? 0.78 : 1.86, 9, false),
          n ? 0x4a598d : 0xc3bb90,
          0,
          0,
          0,
        );
      } else {
        parts.rod(n === 1 ? 0x2f544e : 0x291c36, pos, top, 4 + r() * 3, 2);
        parts.rod(
          n === 1 ? 0xb7d286 : 0xf65813,
          top,
          top.clone().add(new V(0, 1, 0)),
          2,
          1.85,
        );
      }
    }
    const gate = parts.mesh(n === 2 ? 0x250b0c : n === 3 ? 0x0e2047 : 0);
    protect(gate.material);
    scene.add(gate);
    const gleam = new Parts();
    for (let k = 0; k < 32; k++) {
      const a = 2.4 * k,
        d = 17 + r() * 15;
      const pos = bed(center.x + d * cos(a), center.z + d * sin(a), -0.4),
        q = pos.clone();
      q.y += 1.1 + r() * (n === 1 ? 14 : 3);
      if (n === 1) {
        const vine = new T.CatmullRomCurve3([
          pos,
          q
            .clone()
            .lerp(pos, 0.5)
            .add(new V(1, 0, -1)),
          q,
        ]);
        parts.add(
          new T.TubeGeometry(vine, 15, 0.142, 5, false),
          0x48a374,
          0,
          0,
          0,
        );
      } else
        parts.rod(
          [0xc4c6b0, 0x35562a, 0x341d26, 0x293b56][n],
          pos,
          q,
          n === 2 ? 2 : 0.55,
          n === 2 ? 0.81 : 0.19,
        );
      gleam.ball(
        0xffffff,
        q.x,
        q.y,
        q.z,
        n === 2 ? 0.82 : 0.29,
        0.17,
        n === 2 ? 0.82 : 0.29,
      );
    }
    const spires = parts.mesh();
    protect(spires.material);
    scene.add(spires);
    const bloom = gleam.mesh();
    bloom.material.color.set(0x08111a);
    bloom.material.emissive.set([0x76fce8, 0xb2ff7d, 0xff420b, 0x45d2ff][n]);
    scene.add(bloom);
    const base = vessel(true);
    base.position.copy(havens[n]);
    base.position.x -= 7;
    base.position.y -= 2;
    protect(base.material);
    scene.add(base);
  }
  const ship = vessel(false);
  ship.position.copy(prison);
  ship.scale.setScalar(2);
  scene.add(ship);
  for (const site of sites) {
    const ruin = vessel(true);
    ruin.position.copy(site.pos);
    ruin.rotation.z = 0.29;
    protect(ruin.material);
    scene.add(ruin);
  }
  // Warm vent particles rise and spread in the thermal basin. The trench has lantern blooms instead.
  const sprites = new T.BufferGeometry(),
    points: number[] = [];
  const randomPoint = random(894);
  for (let i = 0; i < 32; i++) {
    const angle = i * 2.4,
      d = 19 + randomPoint() * 10;
    for (let j = 0; j < 36; j++)
      points.push(cos(angle) * d, randomPoint(), sin(angle) * d);
  }
  sprites.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  for (let n = 2; n <= 3; n++) {
    const spray = new T.Points(
      sprites,
      new T.ShaderMaterial({
        depthWrite: false,
        blending: T.AdditiveBlending,
        transparent: true,
        uniforms: { clock, heat: { value: n === 2 ? 1 : 0 } },
        vertexShader: `
 uniform float clock,heat;varying float intensity;
 void main(){
 float t=fract(position.y+clock*(.035+.046*heat));
 vec3 pos=position;
 pos.xz+=vec2(cos(93.*position.y+t*6.),sin(97.*position.y+t*4.))*(.24+pow(t,1.4)*(10.-heat*7.));
 pos.y=-11.+t*32.;
 vec4 view=modelViewMatrix*vec4(pos,1.);
 intensity=(1.-smoothstep(25.,69.,length(view.xyz)))*sin(t*3.14159)*(.4+heat*.44);
 gl_Position=projectionMatrix*view;
 gl_PointSize=clamp(231./(-view.z),1.,32.);
 }`,
        fragmentShader: `
 uniform float heat;varying float intensity;
 void main(){
 float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(mix(vec3(.21,.83,1.),vec3(1.,.31,.055),heat),intensity*pow(1.-smoothstep(.02,.49,r),3.));
 }`,
      }),
    );
    spray.position.copy(lairs[n]);
    scene.add(spray);
  }
  const shaft = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { clock, light, sun },
      vertexShader: `varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec2 v;varying vec3 w;uniform float clock,sun;uniform vec3 light;
 void main(){
 float f=1.-smoothstep(0.,.5,abs(v.x-.5+sin(clock*.4+w.y*.09)*.018));
 float d=distance(w,cameraPosition);
 float beam=f*smoothstep(.03,.66,v.y)*smoothstep(1.,12.,d)*(1.-smoothstep(25.,59.,d));
 gl_FragColor=vec4(light,.165*beam*(.18+sun));}`,
    }),
    115,
  );
  for (let i = 0; i < shaft.count; i++) {
    o.position.set(120 * r() - 60, 5, 120 * r() - 60);
    o.rotation.set(0.2, r() * 0.61, -0.34);
    o.scale.set(1 + 9 * r() ** 2, 56, 1);
    o.updateMatrix();
    shaft.setMatrixAt(i, o.matrix);
  }
  scene.add(shaft);
  const dust = new T.BufferGeometry();
  dust.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 7200 }, () => r()),
      3,
    ),
  );
  const motes = new T.Points(
    dust,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { clock },
      vertexShader: `
 uniform float clock;varying float a;void main(){
 vec3 p=mod(position*45.+vec3(sin(clock*.41+position.y*40.),clock*.22,0.)-cameraPosition+22.5,45.)-22.5;
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
 gl_PointSize=clamp(28./max(.1,gl_Position.w),1.,7.);a=(1.-smoothstep(8.,22.,length(p)))*.6;}`,
      fragmentShader: `varying float a;void main(){gl_FragColor=vec4(.6,.96,1.,a*(1.-smoothstep(.19,.5,length(gl_PointCoord-.5))));}`,
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);
  return (pos: T.Vector3, t: number) => {
    const n = blend(pos.z);
    pilot.value.copy(pos);
    clock.value = t;
    water.value.copy(gradient(palette, n));
    light.value.copy(gradient(sunlight, n));
    sun.value = Math.max(0.025, 1 - n * 0.45);
    hot.value = Math.max(0, 1 - Math.abs(n - 2));
    hemi.intensity = 0.68 + 0.99 * sun.value;
    key.intensity = 0.3 + 2.13 * sun.value;
    (scene.fog as T.FogExp2).color.copy(water.value);
    shaft.position.set(
      Math.round(pos.x / 24) * 24,
      pos.y,
      Math.round(pos.z / 24) * 24,
    );
    garden(pos);
    ground(pos);
  };
}
