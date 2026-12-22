import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { species } from "./data";
type Color = number;
export const V = T.Vector3;
// Bake vertex colors and static pieces together, leaving only the tail articulated.
export class Parts {
  parts: T.BufferGeometry[] = [];
  add(g: T.BufferGeometry, c: Color, x: number, y: number, z: number) {
    const geom = g.index ? g.toNonIndexed() : g;
    geom.deleteAttribute("uv");
    geom.translate(x, y, z);
    const n = geom.attributes.position.count,
      buf = new Float32Array(n * 3),
      color = new T.Color(c);
    for (let i = 0; i < n; i++) color.toArray(buf, 3 * i);
    geom.setAttribute("color", new T.BufferAttribute(buf, 3));
    this.parts.push(geom);
  }
  ball(
    c: Color,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    detail = 12,
  ) {
    this.add(
      new T.SphereGeometry(1, detail, Math.max(5, detail / 2))
        .scale(w, h, d)
        .rotateX(r),
      c,
      x,
      y,
      z,
    );
  }
  block(
    c: Color,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rot = 0,
  ) {
    this.add(new T.BoxGeometry(w, h, d).rotateZ(rot), c, x, y, z);
  }
  rod(c: number, p: T.Vector3, q: T.Vector3, r: number, t = r) {
    const delta = q.clone().sub(p),
      mid = q.clone().add(p).multiplyScalar(0.5);
    const g = new T.CylinderGeometry(t, r, delta.length(), 6);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), delta.normalize()),
    );
    this.add(g, c, mid.x, mid.y, mid.z);
  }
  fin(c: number, ...points: number[]) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    const idx = [];
    for (let i = 1; i < points.length / 3 - 1; i++) idx.push(0, i, i + 1);
    g.setIndex(idx);
    g.computeVertexNormals();
    this.add(g, c, 0, 0, 0);
  }
  mesh(glow = 0) {
    const g = mergeGeometries(this.parts);
    this.parts = [];
    return new T.Mesh(
      g,
      new T.MeshPhongMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        shininess: 30,
        specular: 0x366072,
        emissive: glow,
      }),
    );
  }
}
export function vessel(base: boolean) {
  const b = new Parts();
  if (base) {
    for (const j of [-1, 1]) {
      b.rod(0x64758a, new V(j * 2, -12, 0), new V(j * 2, 0, 0), 0.32);
      b.block(0x0c2a43, j * 1.9, 0, 0, 1, 1.8, 3);
      b.block(0x65ffff, j * 1.9, 0, -1.52, 0.18, 1.28, 0.1);
    }
    b.block(0xe1effc, 0, 0, 0, 4, 3, 2.7);
    b.block(0x162f44, 0, 0, 0, 3.4, 2.4, 2.8);
    b.ball(0x42d6ee, 0, 1.43, 0, 1.15, 0.83, 1.15);
  } else {
    b.ball(0x3d5366, 0, 0, 0, 9, 2.1, 2.4);
    b.block(0x304961, 1, 2, 0, 3.2, 2.6, 1.6);
    b.block(0xf83825, 1, 2.94, 0, 3.24, 0.12, 1.62);
    b.block(0x293b51, 7, 0, 0, 2.6, 0.32, 6);
    for (let i = -4; i <= 4; i++)
      b.ball(0xffae4e, i, 0, 2.4 - i * i * 0.015, 0.21, 0.21, 0.12);
  }
  return b.mesh();
}
export function cleanup(obj: T.Object3D) {
  obj.traverse((n) => {
    const m = n as T.Mesh;
    if (m.geometry) {
      m.geometry.dispose();
      if (!Array.isArray(m.material)) m.material.dispose();
    }
  });
}
export function octopus() {
  const g = new T.Group(),
    b = new Parts();
  const contour = new T.CatmullRomCurve3([
    new V(0, 0.67),
    new V(0.25, 0.58),
    new V(0.336, 0.31),
    new V(0.28, 0.12),
    new V(0.305, -0.12),
    new V(0.18, -0.22),
    new V(0, -0.23),
  ]);
  const shape = contour.getPoints(30).map((p) => new T.Vector2(p.x, p.y));
  b.add(new T.LatheGeometry(shape, 28), 0xcb476b, 0, 0, 0);
  for (let j of [-1, 1]) {
    b.ball(0xffb17b, j * 0.203, 0.03, 0.18, 0.132, 0.13, 0.121);
    b.ball(0x13122e, j * 0.214, 0.03, 0.26, 0.079, 0.061, 0.069);
    b.ball(0xffffff, j * 0.221, 0.051, 0.319, 0.016, 0.02, 0.029);
  }
  for (let i = 0; i < 16; i++)
    b.ball(
      0xffb787,
      Math.cos(i * 2.4) * 0.322,
      0.266 + 0.061 * Math.sin(i),
      Math.sin(i * 2.4) * 0.322,
      0.023,
      0.028,
      0.022,
    );
  g.add(b.mesh());
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const path = new T.CatmullRomCurve3([
      new V(0, 0, 0),
      new V(0.098, -0.26, 0),
      new V(0.29, -0.56, 0.11),
      new V(0.495, -0.49, 0.06),
      new V(0.43, -0.44, 0.046),
    ]);
    const tube = new T.TubeGeometry(path, 25, 0.113, 10, false);
    const attr = tube.attributes.position;
    for (let j = 0; j < attr.count; j++) {
      const t = Math.floor(j / 11) / 25;
      const v = new V()
        .fromBufferAttribute(attr, j)
        .lerp(path.getPointAt(t), t * 0.91);
      attr.setXYZ(j, v.x, v.y, v.z);
    }
    tube.computeVertexNormals();
    const arm = new T.Mesh(tube, new T.MeshPhongMaterial({ color: 0xe46077 }));
    arm.position.set(0.14 * Math.cos(a), -0.099, 0.14 * Math.sin(a));
    arm.rotation.order = "YXZ";
    arm.rotation.y = -a;
    g.add(arm);
  }
  return g;
}
