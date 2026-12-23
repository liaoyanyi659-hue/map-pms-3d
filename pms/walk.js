import { createWalkWorld } from 'pms/collide.js';
// v16.1: solid walls, lake, trees and cars; eye level follows the floor (see collide.js)
// v16 | First-Person Ground Walk Mode (1.75 m eye level, WASD/Arrows, drag-to-look, mobile D-pad, 9 landmark presets)
export const WALK_SPOT_IDS = ['gate', 'ring', 'jetty', 'pi', 'cafe', 'atas', 'jrkv', 'dewan', 'hall'];

function defaultSpots(anchors = {}) {
  // Static curated spots in Three.js Y-up coords (x = bx, z = -by); dynamic anchors override jetty/pi with exact world coords!
  const lookYaw = (x0, z0, x1, z1) => Math.atan2(-(x1 - x0), -(z1 - z0));
  return {
    gate: { x: -49.2, y: 0.12, z: -242.5, yaw: lookYaw(-49.2, -242.5, -32.0, -229.0), pitch: 0.04 },
    ring: { x: 74.4, y: 0.0, z: -169.6, yaw: lookYaw(74.4, -169.6, 83.6, -150.2), pitch: 0.04 },
    jetty: anchors.jetty
      ? { ...anchors.jetty, pitch: -0.02 }
      : { x: -16.0, y: 0.2, z: 12.0, yaw: lookYaw(-16.0, 12.0, -34.0, 26.0), pitch: -0.02 },
    pi: anchors.pi
      ? { ...anchors.pi, pitch: 0.08 }
      : { x: 52.0, y: 0.24, z: 95.0, yaw: lookYaw(52.0, 95.0, 38.0, 88.0), pitch: 0.08 },
    jrkv: { x: 171.6, y: 0.2, z: -166.6, yaw: lookYaw(171.6, -166.6, 156.0, -182.0), pitch: 0.06 },
    // v16.2: indoors - cafeteria, Cafe Akademik and the Dewan Besar hall
    cafe: anchors.cafe ? { ...anchors.cafe, pitch: 0.06 } : { x: 102, y: 0.28, z: 88, yaw: lookYaw(102, 88, 130, 90), pitch: 0.06 },
    atas: anchors.atas ? { ...anchors.atas, pitch: 0.06 } : { x: 136, y: 0.28, z: -245, yaw: lookYaw(136, -245, 150, -250), pitch: 0.06 },
    hall: anchors.hall ? { ...anchors.hall, pitch: 0.08 } : { x: 92, y: 0.42, z: -246, yaw: lookYaw(92, -246, 92, -290), pitch: 0.08 },
    // v16.1: on the lawn SE of the hall (the straight-ahead spot was inside the curved Admin block)
    dewan: { x: 117.5, y: 0.0, z: -217.6, yaw: lookYaw(117.5, -217.6, 97.0, -229.0), pitch: 0.18 },
  };
}

export function createWalkController({
  THREE, camera, controls, canvas, anchors,
  wake, closeSheets, pauseTour, stopRide, clearRoute,
  resetTilt, flyTo, toast, getStr, reduceMotion, getSolids,
}) {
  const EYE_H = 1.75;
  const WALK_SPEED = 5.8;
  const SPRINT_SPEED = 12.5;
  const BOUNDS = { minX: -430, maxX: 430, minZ: -652, maxZ: 652 };

  const spots = defaultSpots(anchors);
  const keys = new Set();
  const pad = { fwd: 0, back: 0, left: 0, right: 0 };
  const vel = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const fwdVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();

  let active = false;
  let yaw = 0;
  let pitch = 0.03;
  let baseGroundY = 0;
  let sprintToggle = false;
  let bobPhase = 0;
  let lastT = 0;
  let drag = null;
  let currentSpot = 'gate';
  let savedFov = 42;

  // Collision world: built in short slices once the page is idle, or finished at once when a walk starts earlier
  let world = null, builder = null;
  function buildStep() {
    builder ||= createWalkWorld({ THREE, ...getSolids(), bounds: BOUNDS, seeds: WALK_SPOT_IDS.map((id) => spots[id]) });
    const r = builder.next();
    if (r.done) { world = r.value; builder = null; }
  }
  function prepare() {
    if (world) return;
    buildStep();
    if (!world) setTimeout(prepare, 24);
  }
  function ready() {
    try { while (!world) buildStep(); } catch (e) { console.error('walk collision', e); builder = null; getSolids = () => ({ root: new THREE.Group() }); }
    return world;
  }
  // stand at the nearest spot that can be reached on foot, eyes 1.75 m above the floor there
  function place(x, z, y) {
    pos.set(clamp(x, BOUNDS.minX, BOUNDS.maxX), 0, clamp(z, BOUNDS.minZ, BOUNDS.maxZ));
    const at = ready()?.settle(pos.x, pos.z);
    if (at) { pos.x = at.x; pos.z = at.z; y = world.floorAt(pos.x, pos.z); }
    baseGroundY = y;
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function syncCamera(bob = 0) {
    camera.position.set(pos.x, baseGroundY + EYE_H + bob, pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitch, yaw, 0);
    // Keep OrbitControls target 14 m ahead so sun shadow box, LOD, mirror, and detail streaming follow smoothly
    fwdVec.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    controls.target.set(pos.x + fwdVec.x * 14, baseGroundY + 1.5, pos.z + fwdVec.z * 14);
  }

  function highlightSpot(id) {
    currentSpot = id || '';
    document.querySelectorAll('#walkSpots button').forEach((b) => {
      b.classList.toggle('on', b.dataset.spot === currentSpot);
      if (b.dataset.spot === currentSpot) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
  }

  function teleport(spotId, customPose = null) {
    const sp = customPose || spots[spotId] || spots.gate;
    place(sp.x, sp.z, sp.y || 0);
    yaw = sp.yaw ?? 0;
    pitch = clamp(sp.pitch ?? 0.03, -0.68, 0.92);
    vel.set(0, 0, 0);
    bobPhase = 0;
    highlightSpot(customPose ? '' : spotId);
    syncCamera(0);
    wake();
  }

  function enter(spotId = 'gate', customPose = null, silent = false) {
    closeSheets();
    pauseTour();
    stopRide();
    clearRoute();
    resetTilt(false);
    if (!active) {
      savedFov = camera.fov;
      active = true;
      controls.enabled = false;
      document.body.classList.add('walking');
      const hud = document.getElementById('walkHud');
      if (hud) hud.hidden = false;
      camera.fov = window.innerWidth < 760 ? 64 : 56;
      camera.near = 0.22;
      camera.updateProjectionMatrix();
    }
    teleport(spotId, customPose);
    lastT = performance.now();
    if (!silent && toast) toast(getStr().walkEnterToast);
  }

  function exit(flyOut = true) {
    if (!active) return;
    active = false;
    keys.clear();
    pad.fwd = pad.back = pad.left = pad.right = 0;
    sprintToggle = false;
    drag = null;
    document.getElementById('walkSprintBtn')?.classList.remove('on');
    document.body.classList.remove('walking');
    const hud = document.getElementById('walkHud');
    if (hud) hud.hidden = true;
    camera.rotation.order = 'XYZ';
    camera.fov = savedFov;
    camera.near = 0.5;
    camera.updateProjectionMatrix();
    controls.enabled = true;
    const center = new THREE.Vector3(pos.x, 2, pos.z);
    if (flyOut) {
      flyTo(center, 74, { polar: 1.08, azim: yaw, dur: 820 });
    } else {
      controls.target.copy(center);
      controls.update();
    }
    wake();
  }

  function teleportXZ(x, z) {
    if (!active) return;
    place(x, z, 0);
    vel.set(0, 0, 0);
    highlightSpot('');
    syncCamera(0);
    wake();
  }

  function step(now) {
    if (!active) return false;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    const inFwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + pad.fwd
      - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - pad.back;
    const inStrafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) + pad.right
      - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - pad.left;

    const sprinting = sprintToggle || keys.has('ShiftLeft') || keys.has('ShiftRight');
    const spd = sprinting ? SPRINT_SPEED : WALK_SPEED;

    fwdVec.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    rightVec.set(Math.cos(yaw), 0, -Math.sin(yaw));

    let tx = fwdVec.x * inFwd + rightVec.x * inStrafe;
    let tz = fwdVec.z * inFwd + rightVec.z * inStrafe;
    const mag = Math.hypot(tx, tz);
    if (mag > 1) { tx /= mag; tz /= mag; }
    tx *= spd; tz *= spd;

    const damp = 1 - Math.exp(-11 * dt);
    vel.x += (tx - vel.x) * damp;
    vel.z += (tz - vel.z) * damp;

    let curSpeed = Math.hypot(vel.x, vel.z);
    if (curSpeed > 0.02) {
      const x0 = pos.x, z0 = pos.z;
      if (world) {
        world.move(pos, vel.x * dt, vel.z * dt);
        // speed after sliding along a wall: no head-bob while pushing against it
        vel.x = (pos.x - x0) / dt; vel.z = (pos.z - z0) / dt;
        curSpeed = Math.hypot(vel.x, vel.z);
      } else {
        pos.x = clamp(pos.x + vel.x * dt, BOUNDS.minX, BOUNDS.maxX);
        pos.z = clamp(pos.z + vel.z * dt, BOUNDS.minZ, BOUNDS.maxZ);
      }
      if (!reduceMotion()) bobPhase += dt * (sprinting ? 11.5 : 8.2);
      wake();
    } else {
      vel.set(0, 0, 0);
    }

    if (world) {                         // step softly up and down kerbs, slabs and decks
      const gap = world.floorAt(pos.x, pos.z) - baseGroundY;
      if (Math.abs(gap) > 0.002) { baseGroundY += gap * (1 - Math.exp(-9 * dt)); wake(); }
    }

    const bob = (!reduceMotion() && curSpeed > 0.25) ? Math.sin(bobPhase) * 0.045 * Math.min(1, curSpeed / 4) : 0;
    syncCamera(bob);
    return true;
  }

  function refreshUI() {
    const L = getStr();
    const exitBtn = document.getElementById('walkExitBtn');
    if (exitBtn) exitBtn.textContent = L.walkExit;
    const hint = document.getElementById('walkHint');
    if (hint) hint.textContent = window.innerWidth < 900 ? L.walkHintMobile : L.walkHint;
    const spBtn = document.getElementById('walkSprintBtn');
    if (spBtn) spBtn.title = spBtn.ariaLabel = L.walkSprint;
    const btnWalk = document.getElementById('btnWalk');
    if (btnWalk) btnWalk.title = btnWalk.ariaLabel = L.walkTitle;
    const host = document.getElementById('walkSpots');
    if (host) {
      host.innerHTML = WALK_SPOT_IDS.map((id) =>
        `<button type="button" data-spot="${id}" class="${id === currentSpot ? 'on' : ''}">${L.walkSpots?.[id] || id}</button>`
      ).join('');
      host.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', () => teleport(b.dataset.spot));
      });
    }
  }

  // Keyboard movement (only while Walk Mode is active & no input focused)
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.target.matches('input,select,textarea')) return;
    if (e.key === 'Escape') { e.preventDefault(); exit(true); return; }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
      keys.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
      wake();
    }
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });
  window.addEventListener('blur', () => { keys.clear(); drag = null; pad.fwd = pad.back = pad.left = pad.right = 0; });

  // Canvas drag-to-look (smooth natural drag without pointer-lock traps)
  canvas.addEventListener('pointerdown', (e) => {
    if (!active || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!active || !drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    yaw -= dx * 0.0042;
    pitch = clamp(pitch - dy * 0.0034, -0.68, 0.92);
    syncCamera(0);
    wake();
  });
  const endDrag = (e) => {
    if (drag && e.pointerId === drag.id) {
      drag = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Wire HUD buttons & mobile on-screen D-pad
  document.getElementById('walkExitBtn')?.addEventListener('click', () => exit(true));
  document.getElementById('walkSprintBtn')?.addEventListener('click', (e) => {
    sprintToggle = !sprintToggle;
    e.currentTarget.classList.toggle('on', sprintToggle);
  });
  document.querySelectorAll('#walkPad button[data-dir]').forEach((b) => {
    const dir = b.dataset.dir;
    const setD = (v) => { pad[dir] = v; b.classList.toggle('on', !!v); if (v) wake(); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); setD(1); });
    b.addEventListener('pointerup', () => setD(0));
    b.addEventListener('pointerleave', () => setD(0));
    b.addEventListener('pointercancel', () => setD(0));
  });

  refreshUI();

  return {
    get active() { return active; },
    get yaw() { return yaw; },
    get pitch() { return pitch; },
    get pos() { return pos; },
    get world() { return world; },
    prepare,
    enter,
    exit,
    teleport,
    teleportXZ,
    step,
    refreshUI,
  };
}
