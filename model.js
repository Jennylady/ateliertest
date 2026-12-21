import * as T from "./vendor/three.js";
import { projects } from "./data.js";
export const levels = ["recherche", "competitions", "projets"];
const tau = Math.PI * 2;
let seed = 23;
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function mat(color, metalness = 0, roughness = 0.65) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
const ivory = mat(0xe3cfad),
  oak = mat(0xb27c47),
  bronze = mat(0xac8555, 0.86, 0.19),
  dark = mat(0x424441, 0.84, 0.22),
  paper = mat(0xfff2ce),
  gold = mat(0xe8b465, 0.91, 0.14),
  green = mat(0x617b49),
  jade = mat(0x96cac0, 0.22, 0.13),
  ember = mat(0xc26432),
  ink = mat(0x323c3c),
  blue = mat(0x50807f);
const glass = new T.MeshPhysicalMaterial({
  color: 0x79c8b9,
  transparent: true,
  opacity: 0.53,
  clearcoat: 1,
  clearcoatRoughness: 0.06,
  envMapIntensity: 1.55,
  roughness: 0.11,
  metalness: 0.38,
  side: T.DoubleSide,
  depthWrite: false,
});
function texture(draw, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
ivory.map = texture((c, s) => {
  c.fillStyle = "#fbf2df";
  c.fillRect(0, 0, s, s);
  for (let i = 0; i < 2300; i++) {
    c.fillStyle = "rgba(113,81,49," + random() * 0.18 + ")";
    c.fillRect(
      random() * s,
      random() * s,
      random() * 6 + 0.5,
      random() * 1.3 + 0.3,
    );
  }
});
oak.map = texture((ctx, size) => {
  ctx.fillStyle = "#ffdfb8";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 400; i++) {
    let y = random() * size;
    ctx.strokeStyle = "rgba(86,48,22," + random() * 0.15 + ")";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(80, y - 4, 160, y + 6, size, y);
    ctx.stroke();
  }
});
const occlusion = new T.MeshBasicMaterial({
  map: texture((ctx, size) => {
    const ramp = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    ramp.addColorStop(0, "rgba(37,26,18,.74)");
    ramp.addColorStop(0.5, "rgba(37,26,18,.38)");
    ramp.addColorStop(1, "rgba(37,26,18,0)");
    ctx.fillStyle = ramp;
    ctx.fillRect(0, 0, size, size);
  }),
  transparent: true,
  depthWrite: false,
});
function contactShadow(parent, x, y, z, w, d) {
  const o = mesh(parent, new T.PlaneGeometry(w, d), occlusion, x, y, z);
  o.rotation.x = -Math.PI / 2;
  o.castShadow = false;
  o.receiveShadow = false;
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 16, 12);
function mesh(p, geom, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geom, m);
  p.add(o);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
function box(p, x, y, z, w, h, d, m) {
  const o = mesh(p, cube, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function sphere(p, x, y, z, w, h, d, m) {
  const o = mesh(p, ball, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function cyl(p, x, y, z, a, b, h, m, n = 48) {
  return mesh(p, new T.CylinderGeometry(a, b, h, n), m, x, y, z);
}
function rod(p, a, b, r, m) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    v = B.clone().sub(A),
    c = A.lerp(B, 0.5);
  const o = cyl(p, c.x, c.y, c.z, r, r, v.length(), m, 8);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return o;
}
function ring(p, r, y, h, start, len, m) {
  const o = mesh(
    p,
    new T.CylinderGeometry(r, r, h, 80, 1, true, start, len),
    m,
    0,
    y,
    0,
  );
  o.material.side = T.DoubleSide;
  return o;
}
function tree(p, x, z, height) {
  const g = group(p, x, 0, z);
  cyl(g, 0, 0.23, 0, 0.27, 0.21, 0.46, ivory);
  rod(g, [0, 0.32, 0], [0, height, 0], 0.045, oak);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      h = height * (0.46 + 0.49 * random()),
      r = 0.2 + 0.28 * random();
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    rod(g, [0, h - 0.3, 0], [x, h, z], 0.013, oak);
    for (let j = 0; j < 9; j++) {
      const t = j / 9,
        side = j % 2 ? 1 : -1;
      const leaf = sphere(
        g,
        x * (0.55 + t * 0.55) + Math.sin(a) * 0.065 * side,
        h - 0.12 + t * 0.17,
        z * (0.55 + t * 0.55) - Math.cos(a) * 0.065 * side,
        0.1 + 0.045 * random(),
        0.018,
        0.035,
        green,
      );
      leaf.rotation.set(0.3 * random(), -a + side * 0.63, side * 0.35);
    }
  }
}
function desk(p, x, z, w) {
  box(p, x, 0.93, z, w, 0.11, 0.88, oak);
  for (let xx of [-1, 1])
    for (let zz of [-1, 1])
      box(
        p,
        x + xx * (w / 2 - 0.13),
        0.46,
        z + zz * 0.32,
        0.065,
        0.92,
        0.065,
        dark,
      );
}
function lamp(p, x, z) {
  cyl(p, x, 1.02, z, 0.16, 0.18, 0.04, bronze);
  rod(p, [x, 1.04, z], [x, 1.56, z], 0.025, bronze);
  cyl(p, x, 1.59, z, 0.07, 0.21, 0.16, ember);
}
function books(p, x, y, z) {
  for (let k = 0; k < 6; k++) {
    let h = 0.26 + random() * 0.18;
    const o = box(
      p,
      x + k * 0.115,
      y + h / 2,
      z,
      0.09,
      h,
      0.28,
      [ember, paper, blue, oak][k % 4],
    );
    o.rotation.z = k === 5 ? -0.13 : 0;
  }
}
function device(p, i) {
  if (i === 5) {
    rod(p, [-0.23, 0.04, 0], [-0.23, 0.78, 0], 0.025, bronze);
    const flag = new T.Shape();
    flag.moveTo(-0.23, 0.76);
    flag.lineTo(0.32, 0.65);
    flag.lineTo(0.11, 0.53);
    flag.lineTo(0.31, 0.42);
    flag.lineTo(-0.23, 0.5);
    flag.closePath();
    mesh(
      p,
      new T.ExtrudeGeometry(flag, { depth: 0.045, bevelEnabled: false }),
      ember,
    );
  }
  if (i === 0) {
    for (const [x, y] of [
      [0, 0.68],
      [-0.32, 0.2],
      [0.32, 0.2],
    ]) {
      box(p, x, y, 0, 0.31, 0.24, 0.2, jade);
      if (y < 0.3) rod(p, [0, 0.6, 0], [x, 0.29, 0], 0.035, bronze);
    }
  }
  if (i === 1) {
    box(p, 0, 0.34, 0, 0.82, 0.47, 0.23, dark);
    for (let k = 0; k < 7; k++)
      for (let d of [-1, 1])
        box(p, -0.35 + k * 0.115, 0.34 + d * 0.29, 0, 0.045, 0.12, 0.1, gold);
    box(p, 0, 0.35, 0.13, 0.46, 0.22, 0.02, blue);
  }
  if (i === 2 || i === 4) {
    if (i === 2) {
      for (const d of [-1, 1]) {
        let o = box(p, d * 0.21, 0.28, 0, 0.44, 0.09, 0.63, paper);
        o.rotation.z = d * 0.26;
      }
      box(p, 0, 0.15, 0, 0.9, 0.06, 0.68, ember);
    } else books(p, -0.32, 0, 0);
  }
  if (i === 3) {
    for (let k = 0; k < 9; k++) {
      let h = 0.14 + Math.abs(Math.sin(k * 1.29)) * 0.62;
      box(p, (k - 4) * 0.105, h / 2, 0, 0.07, h, 0.19, k % 3 ? jade : ember);
    }
  }
}
function trophy(p, i) {
  const m = [gold, jade, bronze, ivory][i];
  cyl(p, 0, 0.12, 0, 0.34, 0.4, 0.21, dark);
  cyl(p, 0, 0.33, 0, 0.09, 0.17, 0.25, m);
  cyl(p, 0, 0.68, 0, 0.34, 0.08, 0.48, m);
  for (let d of [-1, 1]) {
    let o = mesh(
      p,
      new T.TorusGeometry(0.16, 0.036, 10, 28),
      m,
      d * 0.27,
      0.7,
      0,
    );
    o.scale.y = 1.17;
  }
}
const perforated = dark.clone();
perforated.alphaMap = texture((c, s) => {
  c.fillStyle = "white";
  c.fillRect(0, 0, s, s);
  c.fillStyle = "black";
  for (let x = 4; x < s; x += 10)
    for (let y = 4; y < s; y += 12) {
      c.beginPath();
      c.arc(x, y, 2.4, 0, tau);
      c.fill();
    }
});
perforated.alphaMap.wrapS = perforated.alphaMap.wrapT = T.RepeatWrapping;
perforated.alphaMap.repeat.set(4, 1);
perforated.alphaTest = 0.45;
function spiral(p) {
  const pts = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= 60; j++) {
    const t = j / 60,
      a = -1.2 + t * 2.3 - 1.25,
      r = 3.14,
      y = 0.1 + 2.7 * t;
    pts.push(
      r * Math.sin(a),
      y,
      r * Math.cos(a),
      r * Math.sin(a),
      y + 0.56,
      r * Math.cos(a),
    );
    uv.push(t, 0, t, 1);
    if (j) idx.push(j * 2 - 2, j * 2, j * 2 - 1, j * 2, j * 2 + 1, j * 2 - 1);
    if (j % 3 === 0) {
      let step = box(
        p,
        2.85 * Math.sin(a),
        y - 0.06,
        2.85 * Math.cos(a),
        0.68,
        0.09,
        0.56,
        oak,
      );
      step.rotation.y = a;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  perforated.side = T.DoubleSide;
  mesh(p, geo, perforated);
  for (const dy of [0, 0.565]) {
    const curve = new T.CatmullRomCurve3(
      Array.from({ length: 32 }, (_, i) => {
        const t = i / 31,
          a = -2.45 + t * 2.3;
        return new T.Vector3(
          3.14 * Math.sin(a),
          0.1 + 2.7 * t + dy,
          3.14 * Math.cos(a),
        );
      }),
    );
    mesh(p, new T.TubeGeometry(curve, 70, 0.022, 7, false), bronze);
  }
}
export function build(scene) {
  const root = group(scene),
    floors = [],
    wheels = {},
    items = {},
    seals = [];
  const step = 2.7;
  const edgeLight = new T.MeshStandardMaterial({
    color: 0xffd198,
    emissive: 0xffa44c,
    emissiveIntensity: 1.8,
    metalness: 0.1,
    roughness: 0.3,
  });
  const cutGlassEdge = mat(0x406f65, 0.63, 0.12);
  contactShadow(root, 0, -0.265, 0, 8.7, 7.8);
  for (let i = 0; i < 3; i++) {
    const p = group(root, 0, i * step, 0);
    floors.push(p);
    const name = levels[i];
    cyl(p, 0, -0.11, 0, 3.05, 3.05, 0.22, ivory, 88);
    cyl(p, 0, -0.24, 0, 3.01, 2.99, 0.055, bronze, 88);
    ring(p, 3.043, -0.168, 0.019, -Math.PI, Math.PI * 2, edgeLight);
    ring(p, 2.97, 0.03, 0.048, -0.78, 2.15, cutGlassEdge);
    const lampLight = new T.PointLight(0xffac52, 14, 4.4, 2);
    lampLight.position.set(0.68, 1.75, -1.24);
    p.add(lampLight);
    ring(p, 2.97, 0.42, 0.81, -0.78, 2.15, glass);
    ring(p, 2.97, 0.836, 0.028, -0.78, 2.15, bronze);
    for (let k = 0; k < 5; k++) {
      let a = -0.78 + k * 0.537;
      box(
        p,
        2.97 * Math.sin(a),
        0.42,
        2.97 * Math.cos(a),
        0.025,
        0.84,
        0.025,
        bronze,
      );
    }
    ring(p, 2.9, 1.15, 2.3, 2.0, 2.3, i === 1 ? ember : ivory);
    for (let k = 0; k < 20; k++) {
      let a = 2.12 + k * 0.08;
      let s = box(
        p,
        2.78 * Math.sin(a),
        1.15,
        2.78 * Math.cos(a),
        0.045,
        2.3,
        0.06,
        oak,
      );
      s.rotation.y = a;
    }
    for (let a of [-1.48, 1.83, 3.52])
      cyl(
        p,
        2.65 * Math.sin(a),
        1.22,
        2.65 * Math.cos(a),
        0.057,
        0.057,
        2.44,
        bronze,
        12,
      );
    if (i < 2) spiral(p);
    else {
      ring(p, 3.07, 2.49, 0.39, 2.1, 2.88, perforated);
      ring(p, 3.07, 2.69, 0.035, 2.1, 2.88, bronze);
    }
    contactShadow(p, 0, 0.004, 0.65, 2.6, 2.15);
    contactShadow(p, 0, 0.005, -1.63, 3.4, 1.9);
    tree(p, 1.88, -1, 1.93);
    desk(p, 0, -1.63, 2.4);
    books(p, -0.88, 1, -1.66);
    lamp(p, 0.9, -1.58);
    if (i === 2) {
      box(p, 0.08, 1.44, -1.7, 1, 0.55, 0.06, dark);
      box(p, 0.08, 1.44, -1.657, 0.9, 0.46, 0.02, blue);
      box(p, 0.08, 1.12, -1.7, 0.055, 0.26, 0.05, dark);
    }
    const wheel = group(p, 0, 0.88, 0.65);
    wheels[name] = wheel;
    items[name] = [];
    cyl(p, 0, 0.38, 0.65, 0.42, 0.63, 0.76, bronze);
    cyl(p, 0, 0.81, 0.65, 1.48, 1.51, 0.14, oak);
    cyl(wheel, 0, 0.035, 0, 1.44, 1.44, 0.065, dark);
    const n = [2, 4, projects.length][i];
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n;
      const stand = group(wheel, Math.sin(a) * 0.97, 0.1, Math.cos(a) * 0.97);
      stand.rotation.y = a;
      items[name].push(stand);
      cyl(stand, 0, 0, 0, 0.44, 0.47, 0.08, ivory);
      if (i === 1) trophy(stand, j);
      else device(stand, i === 2 ? j : [2, 0][j]);
      stand.userData.slot = j;
    }
  }
  const cp = group(floors[0], -1.48, 0.81, 1.28);
  cp.rotation.y = -0.54;
  box(cp, 0, 0, 0, 0.95, 0.1, 0.65, oak);
  box(cp, 0, -0.42, 0, 0.12, 0.84, 0.14, bronze);
  box(cp, 0, 0.23, 0, 0.68, 0.41, 0.08, paper);
  const lid = group(cp, 0, 0.43, 0.055);
  const tri = new T.Shape();
  tri.moveTo(-0.33, 0);
  tri.lineTo(0.33, 0);
  tri.lineTo(0, -0.26);
  tri.closePath();
  mesh(lid, new T.ShapeGeometry(tri), ember);
  seals.push(lid);
  cp.userData.contact = true;
  return { root, floors, wheels, items, seal: lid, contactObject: cp, step };
}
