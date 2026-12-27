import { createWalkWorld } from 'pms/collide.js';
// v16.1: solid walls, lake, trees and cars; eye level follows the floor (see collide.js)
// v16 | First-Person Ground Walk Mode (1.75 m eye level, WASD/Arrows, drag-to-look, on-screen stick for touch and D-pad for the mouse, 9 landmark presets)
export const WALK_SPOT_IDS = ['gate', 'ring', 'jp', 'jetty', 'pi', 'cafe', 'atas', 'jrkv', 'dewan', 'hall'];

function defaultSpots(anchors = {}) {
  // Static curated spots in Three.js Y-up coords (x = bx, z = -by); dynamic anchors override jetty/pi with exact world coords!
  const lookYaw = (x0, z0, x1, z1) => Math.atan2(-(x1 - x0), -(z1 - z0));
  return {
    gate: { x: -49.2, y: 0.12, z: -242.5, yaw: lookYaw(-49.2, -242.5, -32.0, -229.0), pitch: 0.04 },
    ring: { x: 74.4, y: 0.0, z: -169.6, yaw: lookYaw(74.4, -169.6, 83.6, -150.2), pitch: 0.04 },
    jp: anchors.jp,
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

// Only enabled with the JP mesh that has openings in the five bridge parapets.
// In each stair's frame t points uphill on the first flight, q across the well.
// Keep the lower storey while turning: two flights share the same x,z footprint.
export function createJPFloors(jp) {
  const rad = Math.PI / 180, run = 3.12, rise = 3.6;
  const frames = jp.axes.map(angle => {
    const c = Math.cos(angle * rad), s = Math.sin(angle * rad);
    return { c, s, x: jp.x + 84.3*c, z: jp.z + 84.3*s };
  });
  const tAt = (f, x, z) => (x-f.x)*f.s - (z-f.z)*f.c;
  const qAt = (f, x, z) => (x-f.x)*f.c + (z-f.z)*f.s;
  const put = (p, f, t, q) => { p.x = f.x + f.s*t + f.c*q; p.z = f.z - f.c*t + f.s*q; };
  const height = level => level ? rise * level : .176;
  const near = (x,z) => x > -7 && x < 50 && z > -157 && z < -66;
  const lane = q => Math.abs(q) >= .38 && Math.abs(q) <= 1.05;
  // The columns are in the curved parapet. Allow for their radius and the walker.
  const clearRadius = 1.05;
  function closest(x,z) {
    let best = Infinity, chosen;
    for (const f of frames) {
      const d = (f.x-x)**2 + (f.z-z)**2;
      if (d < best) { chosen = f; best = d; }
    }
    return chosen;
  }
  // Radius limits include body clearance. Bridge ends narrow between the posts.
  function onDeck(x,z,level) {
    const dx = x-jp.x, dz = z-jp.z, r = Math.hypot(dx,dz);
    const a = Math.atan2(-dz,-dx) / rad + 180;
    if (a < 122.36 || a > 183.64) return false;
    if (r >= 76 && r <= 77.26) return true;
    if (r >= 91.62 && r <= 92.6 && (a < 154.15 || a > 160.86)) return true;
    const f = closest(x,z), t = tAt(f,x,z), q = qAt(f,x,z);
    if (Math.abs(q) > 7.49) return false;
    if (Math.abs(q) > 5.23) return t >= -1.87 && t <= -.71;
    if (t < -2.18) return false;
    if (t <= -.14) return true;
    // Mouth of the stair, leaving the centre rail and the top guard clear.
    return t <= 0 && lane(q) && (q > 0 || level < 2);
  }
  let level = 0, flight = null;
  function reset() { level = 0; flight = null; }
  function jump(p, to) {
    const f = closest(p.x,p.z);
    level = to; flight = null;
    put(p,f,-1.56, to === 2 ? .774 : -.774);
    return Math.atan2(-f.s,f.c);
  }
  function floor(p) {
    if (!flight) return height(level);
    const t = Math.min(run, Math.max(0,tAt(flight,p.x,p.z)));
    const distance = qAt(flight,p.x,p.z) < 0 ? t : 2*run-t;
    return height(level) + distance/(2*run)*(height(level+1)-height(level));
  }
  // Reopen only valid deck and flight positions on reload or context restoration.
  function restore(p, tag) {
    reset();
    if (!near(p.x,p.z)) return false;
    if (tag === 'd1' || tag === 'd2') {
      const to = Number(tag[1]);
      if (!onDeck(p.x,p.z,to)) return false;
      level = to;
      return true;
    }
    if (tag !== 's0' && tag !== 's1') return false;
    const f = closest(p.x,p.z), t = tAt(f,p.x,p.z), q = qAt(f,p.x,p.z);
    const landing = t >= run && Math.hypot(t-run,q) <= clearRadius + .0001;
    if (!(t >= 0 && t <= run && lane(q)) && !landing) return false;
    level = Number(tag[1]); flight = f;
    return true;
  }
  function piece(p,dx,dz,world) {
    const x = p.x+dx, z = p.z+dz;
    const f = flight || closest(p.x,p.z);
    let t = tAt(f,x,z), q = qAt(f,x,z);
    const oldT = tAt(f,p.x,p.z), oldQ = qAt(f,p.x,p.z);
    if (flight) {
      // Keep the body on its side of the central railing until clear of its end.
      if (t < run+.36) {
        if (oldT >= run && Math.abs(oldQ) < .38) t = Math.max(run+.36,t);
        else if (q * Math.sign(oldQ) < .38) q = Math.sign(oldQ)*.38;
      }
      if (t < run) q = Math.max(-1.05,Math.min(1.05,q));
      else {
        const d = Math.hypot(t-run,q);
        if (d > clearRadius) {
          t = run + (t-run)*clearRadius/d;
          q *= clearRadius/d;
        }
      }
      if (t <= 0) {
        if (q > 0) level++;
        flight = null;
      }
      put(p,f,t,q);
    } else if (oldT <= 0 && t > 0 && lane(q) && (q < 0 ? level < 2 : level > 0)) {
      if (q > 0) level--;
      flight = f;
      put(p,f,t,q);
    } else if (!level) {
      world.move(p,dx,dz);
    } else if (onDeck(x,z,level)) {
      p.x=x; p.z=z;
    } else {
      // Slide parallel to the railing. Try the bridge axes and the local arc.
      const rx=p.x-jp.x, rz=p.z-jp.z, r=Math.hypot(rx,rz);
      const along=dx*f.s-dz*f.c, across=dx*f.c+dz*f.s;
      const tryMove = (vx,vz) => {
        if (!onDeck(p.x+vx,p.z+vz,level)) return false;
        p.x+=vx; p.z+=vz; return true;
      };
      if (r < 77.34 || r > 91.54) {
        const tangent=(dx*rz-dz*rx)/r;
        if (tryMove(tangent*rz/r,-tangent*rx/r)) return;
      }
      if (!tryMove(along*f.s,-along*f.c)) tryMove(across*f.c,across*f.s);
    }
  }
  return {
    reset, jump, floor, restore,
    get elevated() { return !!flight || level !== 0; },
    get tag() { return flight ? 's'+level : level ? 'd'+level : ''; },
    get level() { return level; },
    get onStairs() { return !!flight; },
    move(p,dx,dz,world) {
      if (!level && !flight && !near(p.x,p.z)) return world.move(p,dx,dz);
      const n = Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075));
      for (let i=0;i<n;i++) piece(p,dx/n,dz/n,world);
      return p;
    },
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
  const spotIds = WALK_SPOT_IDS.filter(id => spots[id]);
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
  let thumb = null;                                                      // finger on the on-screen stick

  function gotoDeck(i) {
    // From the JP entrance, frame the semicircular return across the courtyard.
    // A walk up the stairs never moves the camera or takes over the user's yaw.
    if (i === 2 && Math.hypot(pos.x - spots.jp.x, pos.z - spots.jp.z) < .45) {
      const view = { x: .4243, z: -122.0726 };
      if (floors.restore(view,'d2')) {
        pos.set(view.x,0,view.z);
        yaw = -.8583;
        pitch = -.33;
        baseGroundY = floors.floor(pos);
        return;
      }
    }
    yaw = floors.jump(pos,i);
    pitch = i === 2 ? -.49 : .12;
    if (!i) place(pos.x,pos.z,0);
    else baseGroundY = floors.floor(pos);
  }
  // This control lives only in the courtyard. Any floor can also be reached
  // with the normal walk controls. Clicking a level starts at the nearest stairs.
  const floors = anchors?.jp?.stairs ? createJPFloors(anchors.jp.stairs) : null;
  const levels = document.getElementById('jpFloors');
  let displayed = '';
  function updateLevels(force = false) {
    if (!levels || !floors) return;
    const show = active && (floors.elevated || anchors.jp.contains(pos));
    const state = show ? floors.tag || 'd0' : '';
    if (!force && displayed === state) return;
    displayed = state;
    levels.hidden = !show;
    if (!show) return;
    const L = getStr();
    levels.ariaLabel = L.jpFloors[0];
    levels.querySelector('span').textContent = floors.onStairs ? L.jpFloors[1] : 'JP';
    levels.querySelectorAll('button').forEach((b,i) => {
      b.textContent = L.jpFloors[i+2];
      b.setAttribute('aria-pressed', String(!floors.onStairs && i === floors.level));
      b.classList.toggle('between', floors.onStairs && (i === floors.level || i === floors.level+1));
    });
  }
  if (floors && levels) levels.querySelectorAll('button').forEach((btn,i) => {
    btn.onclick = () => {
      if (!active || levels.hidden) return;
      gotoDeck(i);
      vel.set(0,0,0);
      bobPhase = 0;
      highlightSpot('jp');
      syncCamera();
      wake();
    };
  });

  // Collision world: built in short slices once the page is idle, or finished at once when a walk starts earlier
  let world = null, builder = null;
  function buildStep() {
    builder ||= createWalkWorld({ THREE, ...getSolids(), bounds: BOUNDS, seeds: spotIds.map((id) => spots[id]) });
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
  function place(x, z, y, tag) {
    floors?.reset();
    pos.set(clamp(x, BOUNDS.minX, BOUNDS.maxX), 0, clamp(z, BOUNDS.minZ, BOUNDS.maxZ));
    ready();
    if (tag && floors?.restore(pos,tag)) { baseGroundY = floors.floor(pos); return; }
    const at = world?.settle(pos.x, pos.z);
    if (at) { pos.x = at.x; pos.z = at.z; y = world.floorAt(pos.x, pos.z); }
    baseGroundY = y;
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function syncCamera(bob = 0) {
    pos.y = baseGroundY;
    updateLevels();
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
    const upper = floors && !customPose && (spotId === 'jp2' || spotId === 'jp3');
    if (upper) {
      place(spots.jp.x, spots.jp.z, 0);
      gotoDeck(Number(spotId[2])-1);
      spotId = 'jp';
    } else {
      const sp = customPose || spots[spotId] || spots.gate;
      place(sp.x, sp.z, sp.y || 0, sp.deck);
      yaw = sp.yaw ?? 0;
      pitch = clamp(sp.pitch ?? 0.03, -0.68, 0.92);
    }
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
    floors?.reset(); updateLevels();
    releaseInput();
    sprintToggle = false;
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
    const spd = floors?.onStairs ? (sprinting ? 3.1 : 2.05) : floors?.elevated ? (sprinting ? 5.3 : 3.45) : sprinting ? SPRINT_SPEED : WALK_SPEED;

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
        if (floors) floors.move(pos,vel.x*dt,vel.z*dt,world);
        else world.move(pos, vel.x * dt, vel.z * dt);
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
      const gap = (floors?.elevated ? floors.floor(pos) : world.floorAt(pos.x, pos.z)) - baseGroundY;
      if (Math.abs(gap) > 0.002) { baseGroundY += gap * (1 - Math.exp((floors?.elevated ? -20 : -9) * dt)); wake(); }
    }

    const bob = (document.getElementById('tBob')?.checked && !reduceMotion() && curSpeed > 0.25) ? Math.sin(bobPhase) * (floors?.onStairs ? .012 : .031) * Math.min(1, curSpeed / 4) : 0;
    syncCamera(bob);
    return true;
  }

  function refreshUI() {
    updateLevels(true);
    const L = getStr();
    const exitBtn = document.getElementById('walkExitBtn');
    if (exitBtn) exitBtn.textContent = L.walkExit;
    const hint = document.getElementById('walkHint');
    if (hint) hint.textContent = matchMedia('(max-width:899px),(pointer:coarse)').matches ? L.walkHintMobile : L.walkHint;
    const spBtn = document.getElementById('walkSprintBtn');
    if (spBtn) spBtn.title = spBtn.ariaLabel = L.walkSprint;
    if (stick) stick.ariaLabel = L.walkStick;
    const btnWalk = document.getElementById('btnWalk');
    if (btnWalk) btnWalk.title = btnWalk.ariaLabel = L.walkTitle;
    const host = document.getElementById('walkSpots');
    if (host) {
      host.innerHTML = spotIds.map((id) =>
        `<button type="button" data-spot="${id}" class="${id === currentSpot ? 'on' : ''}">${L.walkSpots?.[id] || id}</button>`
      ).join('');
      host.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', () => teleport(b.dataset.spot));
      });
    }
  }

  // On-screen stick (touch): its ring jumps to where the thumb lands; the further it is pushed, the faster the walk
  const stick = document.getElementById('walkStick'), REACH = 46, REST = 0.14;
  function letGo() {
    thumb = null;
    pad.fwd = pad.back = pad.left = pad.right = 0;
    stick?.classList.remove('on');
    stick?.removeAttribute('style');
  }
  function releaseInput() {
    keys.clear();
    drag = null;
    letGo();
    vel.set(0, 0, 0);
    document.querySelectorAll('#walkPad [data-dir].on').forEach(b => b.classList.remove('on'));
  }
  function push(e) {
    const dx = e.clientX - thumb.x, dy = e.clientY - thumb.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / REACH);
    const amount=Math.max(0,k-REST)/(1-REST);
    // Small thumb movements have extra precision near a landing.
    const v=amount*(.64+.36*amount)/d;
    pad.fwd = -dy * v; pad.right = dx * v;                 // negative = back / left
    stick.style.setProperty('--kx', `${dx / d * k * REACH}px`);
    stick.style.setProperty('--ky', `${dy / d * k * REACH}px`);
    wake();
  }
  stick?.addEventListener('pointerdown', (e) => {
    if (!active || thumb || e.button !== 0) return;
    e.preventDefault();
    const r = stick.getBoundingClientRect(), half = 56;
    thumb = { id: e.pointerId, x: clamp(e.clientX, r.left + half, r.right - half), y: clamp(e.clientY, r.top + half, r.bottom - half) };
    stick.style.setProperty('--bx', `${thumb.x - r.left}px`);
    stick.style.setProperty('--by', `${thumb.y - r.top}px`);
    stick.classList.add('on');
    try { stick.setPointerCapture(e.pointerId); } catch {}
    push(e);
  });
  stick?.addEventListener('pointermove', (e) => { if (thumb && e.pointerId === thumb.id) push(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stick?.addEventListener(t, (e) => { if (thumb && e.pointerId === thumb.id) letGo(); });
  stick?.addEventListener('contextmenu', (e) => e.preventDefault());

  // Keyboard movement (only while Walk Mode is active & no input focused)
  window.addEventListener('keydown', (e) => {
    if (!active || e.defaultPrevented || document.body.classList.contains('sheet-open')) return;
    if (e.target.matches('input,select,textarea')) return;
    if (e.key === 'Escape') { e.preventDefault(); exit(true); return; }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
      keys.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
      wake();
    }
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });
  window.addEventListener('blur', releaseInput);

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
    get moving() { return keys.size>0 || !!thumb || pad.fwd || pad.back || pad.right || pad.left || vel.lengthSq()>.001; },
    get yaw() { return yaw; },
    get pitch() { return pitch; },
    get pos() { return pos; },
    get deck() { return floors?.tag || ''; },
    get world() { return world; },
    prepare,
    enter,
    exit,
    releaseInput,
    teleport,
    teleportXZ,
    step,
    refreshUI,
  };
}

// Short broad-bladed lawn grass round the walker's feet, only while walking: one drawing call, no pictures. The tufts stand on
// a fixed pattern, so each one is always at the same place; the material takes the colour of the lawn below it (app.js).
export function createTurf({ THREE, material }) {
  const STEP = 0.24, MAX = 9000, BLADES = 14;
  const rnd = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const P = [], N = [], T = [];
  for (let b = 0; b < BLADES; b++) {
    const a = rnd(b, 1, 9) * 6.283, r = 0.19 * Math.sqrt((b + 0.5) / BLADES), q = b * 2.4, x = Math.cos(q) * r, z = Math.sin(q) * r;
    const w = 0.007 + 0.005 * rnd(b, 2, 9), h = 0.05 + 0.055 * rnd(b, 3, 9), lean = 0.03 + 0.06 * rnd(b, 4, 9), c = Math.cos(a), s = Math.sin(a);
    // two triangles up to a bend, one to the tip
    const at = (u, v, y) => [x + c * u - s * v, y, z + s * u + c * v];
    const q0 = at(-w, 0, 0), q1 = at(w, 0, 0), q2 = at(w * 0.85, lean * 0.35, h * 0.62), q3 = at(-w * 0.85, lean * 0.35, h * 0.62), q4 = at(0, lean, h);
    for (const [v, t] of [[q0, 0], [q1, 0], [q2, 0.6], [q0, 0], [q2, 0.6], [q3, 0.6], [q3, 0.6], [q2, 0.6], [q4, 1]]) { P.push(...v); N.push(-s * 0.25, 1, c * 0.25); T.push(t); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aTip', new THREE.Float32BufferAttribute(T, 1));
  const mesh = new THREE.InstancedMesh(geo, material, MAX);
  mesh.name = 'Turf'; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false;
  let ax = 1e9, az = 1e9, ar = 0;
  function update(world, x, z, radius) {              // radius 0: off
    mesh.visible = !!(world?.lawnAt && radius > 0);
    if (!mesh.visible || (radius === ar && Math.hypot(x - ax, z - az) < 1.2)) return;
    ax = x; az = z; ar = radius;
    material.userData.turfR.value = radius;
    const R = radius + 1.2, m = mesh.instanceMatrix.array, i0 = Math.floor((x - R) / STEP), i1 = Math.ceil((x + R) / STEP), j0 = Math.floor((z - R) / STEP), j1 = Math.ceil((z + R) / STEP);
    let n = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = (i + rnd(i, j, 1)) * STEP, pz = (j + rnd(i, j, 2)) * STEP, d = Math.hypot(px - x, pz - z);
      if (d > R || rnd(i, j, 3) < (d - 5) / radius * 0.75 || n >= MAX) continue;     // thinner towards the edge
      const y = world.lawnAt(px, pz);
      if (!y || !world.lawnAt(px - 0.11, pz) || !world.lawnAt(px + 0.11, pz) || !world.lawnAt(px, pz - 0.11) || !world.lawnAt(px, pz + 0.11)) continue;
      const a = rnd(i, j, 4) * 6.283, s = 0.75 + 0.6 * rnd(i, j, 5), h = y > 0.2 ? s * 0.5 : s, c = Math.cos(a) * s, e = Math.sin(a) * s, o = n++ * 16;
      m[o] = c; m[o + 1] = 0; m[o + 2] = -e; m[o + 3] = 0; m[o + 4] = 0; m[o + 5] = h; m[o + 6] = 0; m[o + 7] = 0;
      m[o + 8] = e; m[o + 9] = 0; m[o + 10] = c; m[o + 11] = 0; m[o + 12] = px; m[o + 13] = y - 0.002; m[o + 14] = pz; m[o + 15] = 1;
    }
    mesh.count = n;
    mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16);
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}

// Students walking their rounds along the covered walkways and paths (closed lines x, y, z, ... in data/scene.json).
// Only those near the camera are drawn, the closest ones in full detail. A soft dark spot stands in for their shadow.
export function createWalkers({ THREE, rounds, models, count, colours, near, far }) {
  const group = new THREE.Group(); group.name = 'Walkers';
  const rnd = (i, k) => { const v = Math.sin(i * 91.7 + k * 37.3 + 4.1) * 43758.5453; return v - Math.floor(v); };
  const lines = rounds.map((r) => {
    const n = r.length / 3, at = [0];
    for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(r[i * 3] - r[i * 3 - 3], r[i * 3 + 2] - r[i * 3 - 1]));
    return { r, at, len: at[n - 1] };
  });
  const people = Array.from({ length: count }, (_, i) => {
    const line = lines[i % lines.length];
    return { line, s: line.len * ((Math.floor(i / lines.length) + 0.15 + 0.7 * rnd(i, 1)) / Math.ceil(count / lines.length)), k: 0, v: 1.0 + 0.4 * rnd(i, 2), size: 0.95 + 0.09 * rnd(i, 3), sex: rnd(i, 4) < 0.5 ? 0 : 1, step: rnd(i, 6) * 6.28, yaw: null, pace: 1, bend: 0,
      col: new THREE.Color(...colours[Math.floor(rnd(i, 5) * colours.length)]).multiplyScalar(0.93 + 0.12 * rnd(i, 7)), x: 0, y: 0, z: 0 };
  });
  // Keep every walker on a tested path. A few walk in single file to avoid
  // placing either person on an unverified shoulder or inside a railing.
  for(let i=0;i<people.length;i++){
    const w=people[i];
    w.pair=null;w.pause=0;w.clock=10+42*rnd(i,10);
    w.rank=(i*13 % count)/count;
    if(i%8===3){
      const lead=people[i-1];
      w.pair=lead;w.rank=lead.rank;w.line=lead.line;
      w.gap=1.45+.32*rnd(i,9);w.s=lead.s-w.gap;w.v=lead.v;
    }
  }
  const shapes = (m) => (g) => {
    const geo = new THREE.BufferGeometry();
    geo.setIndex(g.index); for (const [k, a] of Object.entries(g.attributes)) geo.setAttribute(k, a);
    const step = new THREE.InstancedBufferAttribute(new Float32Array(count), 1); step.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aStep', step);
    const im = new THREE.InstancedMesh(geo, m.mat, count);
    im.setColorAt(0, new THREE.Color(1, 1, 1)); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(im);
    return { im, step };
  };
  const sets = models.map((m) => [m.near, m.far].map(shapes(m)));
  let reach = 0, most = 0;                              // full detail for the closest (app.js loadCloseUp)
  const addClose = (geos, r, max) => { if (geos.every(Boolean)) { sets.forEach((s, k) => s.push(shapes(models[k])(geos[k]))); reach = r; most = max; } };
  const px = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++) { const d = Math.hypot(i % 32 - 15.5, (i >> 5) - 15.5) / 15.5; px[i * 4 + 3] = 255 * Math.max(0, 1 - d) ** 1.4; }
  const tex = new THREE.DataTexture(px, 32, 32); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), count);
  spots.count = 0; spots.frustumCulled = false; group.add(spots);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3(), frustum = new THREE.Frustum(), ball = new THREE.Sphere(new THREE.Vector3(), 1.4);
  const here = new THREE.Vector3(), ahead = new THREE.Vector3();
  // Cache the segment under the feet, never the next one across a corner.
  const place = (w, s, out) => {
    const { r, at, len } = w.line; s = ((s % len) + len) % len;
    let k = w.k; if (s < at[k]) k = 0; while (k < at.length - 2 && s > at[k + 1]) k++;
    const t = (s - at[k]) / (at[k + 1] - at[k] || 1), o = k * 3;
    if (out === here) w.k = k;
    out.set(r[o] + (r[o + 3] - r[o]) * t, r[o + 1] + (r[o + 4] - r[o + 1]) * t, r[o + 2] + (r[o + 5] - r[o + 2]) * t);
  };
  let last = 0;
  const api = { group, people, seen: false, update, addClose };
  function update(now, camera, move, walking, hour=8.5,raining=false) {
    const dt = move && last ? Math.min(Math.max(now - last, 0) / 1000, 0.15) : 0, c = camera.position, first = !last;
    last = now; api.seen = false;
    if (!group.visible) return;
    // The highest path is well below this. Skip culling and animation high
    // above campus, even when the user keeps dragging the map.
    if(c.y > far+25){group.children.forEach(o=>o.visible=false);return}
    const dayShare=hour<7 ? .48:hour<10 ? 1:hour<12 ? .8:hour<14 ? 1:hour<17 ? .83:hour<19 ? .68:hour<21 ? .38:.20;
    const density=dayShare*(raining?.58:1);
    frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const n = [[0, 0, 0], [0, 0, 0]]; let spot = 0;
    for (const w of people) {
      if(w.rank>=density)continue;
      if (dt || first || w.yaw===null) {
        // Ease into bends and give way to a visitor on the same floor.
        // Stride phase follows distance travelled, including while slowing down.
        let pace = 1 - .33 * w.bend;
        if(w.pair){
          const drift=w.pair.s-w.s-w.gap;
          pace=Math.min(pace+.10,Math.max(0,w.pair.pace+drift*1.3));
        }else{
          w.clock-=dt;
          if(w.clock<=0 && w.bend<.12){
            w.pause=(raining?.35:1)*(1.2+2*w.rank);w.clock=29+31*w.rank;
          }
          if(w.pause>0){w.pause-=dt;pace=0}
        }
        if (walking && w.yaw !== null && Math.abs(c.y - w.y - 1.6) < 1.2) {
          const dx = c.x - w.x, dz = c.z - w.z, d2 = dx*dx+dz*dz;
          if (d2 < 5.76) {
            const distance = Math.sqrt(d2);
            if (dx*Math.sin(w.yaw) + dz*Math.cos(w.yaw) > .2*distance)
              pace *= Math.min(1,Math.max(0,(distance-1.28)/1.12));
          }
        }
        w.pace += (pace - w.pace) * Math.min(1,dt*(pace < w.pace ? 7 : 3));
        const d = Math.min(w.v * dt * w.pace,w.pair?Math.max(0,w.pair.s-w.s-1.02):Infinity);
        w.s += d; w.step += d / (models[w.sex].stride * w.size) * 6.2832;
        place(w, w.s, here); place(w, w.s + .6, ahead);
        const yaw = Math.atan2(ahead.x - here.x, ahead.z - here.z);
        w.x=here.x; w.y=here.y; w.z=here.z;
        if (w.yaw === null) w.yaw = yaw;
        const turn = Math.atan2(Math.sin(yaw - w.yaw), Math.cos(yaw - w.yaw)); w.yaw += turn * (1 - Math.exp(-dt * 5));
        w.bend = Math.min(1, Math.abs(turn)*1.3);
      }
      const d2=(w.x-c.x)**2+(w.y-c.y)**2+(w.z-c.z)**2;
      if (d2 > far*far) continue;
      const D = Math.sqrt(d2);
      ball.center.set(w.x, w.y + 0.9, w.z);
      if (!frustum.intersectsSphere(ball)) continue;
      const lod = D < reach && n[0][2] + n[1][2] < most ? 2 : D < near ? 0 : 1, { im, step } = sets[w.sex][lod], i = n[w.sex][lod]++;
      m4.compose(p.set(w.x, w.y, w.z), q.setFromAxisAngle(up, w.yaw), sc.setScalar(w.size));
      im.setMatrixAt(i, m4); im.setColorAt(i, w.col); step.array[i] = w.step % 6.2832;
      m4.setPosition(w.x, w.y + 0.012, w.z); spots.setMatrixAt(spot++, m4);
      if (move) api.seen = true;
    }
    sets.forEach((s, a) => s.forEach(({ im, step }, b) => { im.count = n[a][b]; im.visible = im.count > 0; if (im.count) im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = step.needsUpdate = true; }));
    spots.count = spot; spots.visible = spot > 0; if (spot) spots.instanceMatrix.needsUpdate = true;
  }
  return api;
}
