import * as T from "./vendor/three.js";
import { lightStudio, studioFloor } from "./studio.js";
import { build, levels } from "./model.js";
const TAU = Math.PI * 2;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = T.MathUtils.clamp;
function combine(group, skip) {
  group.updateWorldMatrix(true, true);
  const inv = group.matrixWorld.clone().invert(),
    sets = new Map(),
    remove = [];
  function visit(o) {
    if (skip.has(o)) return;
    if (o.isMesh && !o.material.transparent) {
      let bucket = sets.get(o.material);
      if (!bucket) {
        bucket = { position: [], normal: [], uv: [], index: [] };
        sets.set(o.material, bucket);
      }
      const geo = o.geometry.clone();
      geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      const n = bucket.position.length / 3;
      for (const k of ["position", "normal", "uv"]) {
        const attr = geo.attributes[k];
        if (attr) for (const a of attr.array) bucket[k].push(a);
      }
      if (geo.index) {
        for (const i of geo.index.array) bucket.index.push(n + i);
      } else
        for (let i = 0; i < geo.attributes.position.count; i++)
          bucket.index.push(n + i);
      remove.push(o);
      geo.dispose();
    } else o.children.forEach(visit);
  }
  group.children.forEach(visit);
  for (const o of remove) o.removeFromParent();
  for (const [material, b] of sets) {
    const g = new T.BufferGeometry();
    for (const k of ["position", "normal", "uv"])
      g.setAttribute(k, new T.Float32BufferAttribute(b[k], k === "uv" ? 2 : 3));
    g.setIndex(b.index);
    const m = new T.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
}
export function createWorld(host, events) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  host.append(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color(0x564a40);
  scene.fog = new T.FogExp2(0x554b44, 0.009);
  const camera = new T.PerspectiveCamera(40, 1, 0.045, 220);
  const sky = new T.HemisphereLight(0xffefd8, 0x605443, 0.46);
  scene.add(sky);
  const sun = new T.DirectionalLight(0xffe2b8, 2.5);
  sun.position.set(-7, 10, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -8,
    right: 8,
    top: 11,
    bottom: -8,
    far: 45,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0002;
  scene.add(sun);
  const ground = new T.Mesh(new T.PlaneGeometry(300, 300), studioFloor());
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.49;
  ground.receiveShadow = true;
  scene.add(ground);
  const m = build(scene);
  for (const name of levels) {
    const w = m.wheels[name];
    const slots = m.items[name];
    slots.forEach((o) => combine(o, new Set()));
    combine(w, new Set(slots));
    combine(m.floors[levels.indexOf(name)], new Set([w, m.contactObject]));
  }
  let mode = "",
    index = 0,
    angle = -0.26,
    pitch = 0.2,
    spread = 0,
    distance = 1,
    localTurn = 0,
    drag = null,
    anim = 0,
    last = 0,
    first = true,
    spinTarget = 0;
  const aim = v(),
    dest = v(),
    goal = v(),
    ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const markers = [...document.querySelectorAll("[data-floor]")];
  function wake() {
    if (!anim) anim = requestAnimationFrame(draw);
  }
  function draw(now) {
    anim = 0;
    const dt = clamp((now - last) / 1000, 0.008, 0.065);
    last = now;
    const gain = first || reduce.matches ? 1 : 1 - Math.exp(-dt * 6.5);
    let moving = false;
    for (let i = 0; i < 3; i++) {
      const f = m.floors[i],
        y = i * (m.step + spread * 1.3);
      f.position.y = T.MathUtils.lerp(f.position.y, y, gain);
      moving ||= Math.abs(f.position.y - y) > 0.002;
    }
    const contact = mode === "contact",
      floor = m.floors[Math.max(0, levels.indexOf(mode))];
    const y = floor.position.y;
    if (!mode) {
      const height = 8.15 + spread * 2.6;
      const radius =
        (Math.max(height * 0.52, 3.52 / camera.aspect) /
          Math.tan(T.MathUtils.degToRad(20))) *
        distance *
        (camera.aspect < 0.82 ? 1.16 : 1.24);
      goal.set(0, height * 0.46, 0);
      dest.set(
        Math.sin(angle) * radius * Math.cos(pitch),
        goal.y + Math.sin(pitch) * radius,
        Math.cos(angle) * radius * Math.cos(pitch),
      );
    } else if (contact) {
      goal.set(-1.48, 1.04, 1.28);
      dest.set(-1.43 + localTurn * 0.24, 1.54, 2.83);
    } else {
      goal.set(0, y + 1.2, 1.26);
      const mobile = camera.aspect < 0.85;
      dest.set(
        Math.sin(localTurn) * 1.35,
        y + (mobile ? 2.16 : 2.01),
        mobile ? 5.7 : 4.05,
      );
      const wheel = m.wheels[mode];
      wheel.rotation.y = T.MathUtils.lerp(wheel.rotation.y, spinTarget, gain);
      moving ||= Math.abs(wheel.rotation.y - spinTarget) > 0.001;
    }
    const lidTarget = contact ? -2.4 : 0;
    m.seal.rotation.x = T.MathUtils.lerp(m.seal.rotation.x, lidTarget, gain);
    moving ||= Math.abs(m.seal.rotation.x - lidTarget) > 0.002;
    if (first) {
      camera.position.copy(dest);
      aim.copy(goal);
    } else {
      camera.position.lerp(dest, gain);
      aim.lerp(goal, gain);
    }
    first = false;
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    renderer.render(scene, camera);
    if (!mode && host.clientWidth >= 720) {
      for (const el of markers) {
        const p = m.floors[levels.indexOf(el.dataset.floor)]
          .localToWorld(v(0, 1.18, 0))
          .project(camera);
        const x = clamp(
          host.clientWidth * (0.5 + p.x / 2) +
            Math.min(host.clientWidth * 0.32, host.clientHeight * 0.46),
          12,
          host.clientWidth - el.offsetWidth - 12,
        );
        el.style.transform =
          "translate(" +
          x +
          "px," +
          clamp(
            (0.5 - p.y / 2) * host.clientHeight - 14,
            92,
            host.clientHeight - 120,
          ) +
          "px)";
      }
    }
    if (
      moving ||
      camera.position.distanceTo(dest) + aim.distanceTo(goal) > 0.002
    )
      wake();
  }
  function resize() {
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    wake();
  }
  lightStudio(scene, wake);
  resize();
  new ResizeObserver(resize).observe(host);
  addEventListener("resize", resize);
  function pick(e) {
    pointer.set(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    );
    ray.setFromCamera(pointer, camera);
    if (!mode) {
      let hit = ray.intersectObjects(m.floors, true)[0]?.object;
      while (hit) {
        if (hit === m.contactObject) {
          events.room("contact");
          return;
        }
        const i = m.floors.indexOf(hit);
        if (i >= 0) {
          events.room(levels[i]);
          return;
        }
        hit = hit.parent;
      }
    } else if (m.wheels[mode]) {
      let hit = ray.intersectObjects(m.items[mode], true)[0]?.object;
      while (hit) {
        if (Number.isInteger(hit.userData.slot)) {
          events.select(hit.userData.slot);
          return;
        }
        hit = hit.parent;
      }
    }
  }
  host.onpointerdown = (e) => {
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      a: angle,
      p: pitch,
      r: spinTarget,
      moved: false,
    };
    host.setPointerCapture(e.pointerId);
  };
  host.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (!mode) {
      angle = drag.a - dx * 0.008;
      pitch = clamp(drag.p + dy * 0.005, -0.04, 0.78);
    } else if (m.wheels[mode]) {
      spinTarget = drag.r + dx * 0.011;
    } else localTurn = clamp(dx * 0.004, -1, 1);
    wake();
  };
  host.onpointerup = (e) => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (!moved) pick(e);
    else if (m.wheels[mode]) {
      const n = m.items[mode].length;
      const snap = Math.round((-spinTarget * n) / TAU);
      spinTarget = (-snap * TAU) / n;
      events.select(((snap % n) + n) % n);
      wake();
    }
  };
  host.onpointercancel = () => {
    drag = null;
    if (m.wheels[mode]) select(index);
  };
  host.onwheel = (e) => {
    if (mode) return;
    e.preventDefault();
    distance = clamp(distance + e.deltaY * 0.0006, 0.82, 1.5);
    wake();
  };
  function select(i) {
    index = i;
    if (m.wheels[mode]) {
      const n = m.items[mode].length;
      const ideal = (-TAU * i) / n;
      spinTarget =
        ideal + TAU * Math.round((m.wheels[mode].rotation.y - ideal) / TAU);
    }
    wake();
  }
  return {
    room(k, i) {
      if (mode !== k) {
        localTurn = 0;
        mode = k;
      }
      select(i);
    },
    spread(value) {
      spread = value;
      wake();
    },
    orbit(d) {
      angle += d;
      wake();
    },
  };
}
