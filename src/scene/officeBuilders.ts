import * as THREE from 'three';
import type { EmployeeSpec } from '../sim/types';
import type { OfficeMaterialLibrary } from './materials';

export interface OfficeGeometryPool {
  track: <T extends THREE.BufferGeometry>(geo: T) => T;
  shared: {
    contactDisc: THREE.CircleGeometry;
    chairSpoke: THREE.CylinderGeometry;
    chairStem: THREE.CylinderGeometry;
    chairSeat: THREE.ExtrudeGeometry;
    chairSpine: THREE.CylinderGeometry;
    chairBack: THREE.CylinderGeometry;
    torsoLathe: THREE.LatheGeometry;
    neckCyl: THREE.CylinderGeometry;
    headSphere: THREE.SphereGeometry;
    hairCap: THREE.SphereGeometry;
    upperArm: THREE.CapsuleGeometry;
    forearm: THREE.CapsuleGeometry;
    handSphere: THREE.SphereGeometry;
    legCapsule: THREE.CapsuleGeometry;
    shoeBox: THREE.BoxGeometry;
    standBase: THREE.CylinderGeometry;
    standNeck: THREE.CylinderGeometry;
    planterPot: THREE.CylinderGeometry;
    planterRim: THREE.TorusGeometry;
    planterLeaf: THREE.ExtrudeGeometry;
  };
  dispose: () => void;
}

export interface CharacterRig {
  employeeId: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  phase: number;
}

export interface PrototypeWorkbenchHandles {
  group: THREE.Group;
  turntable: THREE.Group;
  pieces: Array<{
    mesh: THREE.Object3D;
    targetPos: THREE.Vector3;
    stagingPos: THREE.Vector3;
  }>;
}

export interface QaTestBenchHandles {
  group: THREE.Group;
  deviceLeds: Array<{ mat: THREE.MeshStandardMaterial; phase: number }>;
}

function createRoundedRectShape(width: number, depth: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw, hd);
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return s;
}

export function createOfficeGeometries(): OfficeGeometryPool {
  const list: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(geo: T): T => {
    list.push(geo);
    return geo;
  };

  const chairSpoke = track(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 6));
  chairSpoke.rotateZ(Math.PI / 2);

  const seatShape = createRoundedRectShape(0.46, 0.44, 0.12);
  const chairSeat = track(
    new THREE.ExtrudeGeometry(seatShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 1,
    })
  );
  chairSeat.rotateX(-Math.PI / 2);

  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.135, 0.02),
    new THREE.Vector2(0.145, 0.18),
    new THREE.Vector2(0.185, 0.42),
    new THREE.Vector2(0.115, 0.49),
    new THREE.Vector2(0.052, 0.52),
  ];
  const torsoLathe = track(new THREE.LatheGeometry(torsoProfile, 12));
  torsoLathe.scale(1.08, 1.0, 0.72);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.11, 0.18, 0, 0.46);
  leafShape.quadraticCurveTo(-0.11, 0.18, 0, 0);
  const planterLeaf = track(
    new THREE.ExtrudeGeometry(leafShape, { depth: 0.01, bevelEnabled: false })
  );

  const shared = {
    contactDisc: track(new THREE.CircleGeometry(0.62, 16)),
    chairSpoke,
    chairStem: track(new THREE.CylinderGeometry(0.034, 0.042, 0.38, 8)),
    chairSeat,
    chairSpine: track(new THREE.CylinderGeometry(0.022, 0.026, 0.54, 8)),
    chairBack: track(new THREE.CylinderGeometry(0.24, 0.21, 0.44, 10, 1, true, -0.75, 1.5)),
    torsoLathe,
    neckCyl: track(new THREE.CylinderGeometry(0.044, 0.052, 0.09, 8)),
    headSphere: track(new THREE.SphereGeometry(0.118, 12, 10)),
    hairCap: track(new THREE.SphereGeometry(0.123, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    upperArm: track(new THREE.CapsuleGeometry(0.042, 0.19, 4, 8)),
    forearm: track(new THREE.CapsuleGeometry(0.034, 0.2, 4, 8)),
    handSphere: track(new THREE.SphereGeometry(0.033, 8, 6)),
    legCapsule: track(new THREE.CapsuleGeometry(0.058, 0.26, 4, 8)),
    shoeBox: track(new THREE.BoxGeometry(0.09, 0.06, 0.18)),
    standBase: track(new THREE.CylinderGeometry(0.1, 0.115, 0.018, 12)),
    standNeck: track(new THREE.CylinderGeometry(0.022, 0.026, 0.28, 8)),
    planterPot: track(new THREE.CylinderGeometry(0.32, 0.24, 0.52, 12)),
    planterRim: track(new THREE.TorusGeometry(0.31, 0.02, 6, 16)),
    planterLeaf,
  };

  return {
    track,
    shared,
    dispose() {
      list.forEach((g) => g.dispose());
    },
  };
}

export function buildErgonomicChair(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool
): THREE.Group {
  const chair = new THREE.Group();
  const s = geos.shared;

  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(s.chairSpoke, mats.aluminumFrame);
    const a = (i / 5) * Math.PI * 2;
    spoke.position.set(Math.cos(a) * 0.16, 0.065, Math.sin(a) * 0.16);
    spoke.rotation.y = -a;
    chair.add(spoke);
  }
  const stem = new THREE.Mesh(s.chairStem, mats.brushedSteel);
  stem.position.y = 0.25;
  chair.add(stem);

  const seat = new THREE.Mesh(s.chairSeat, mats.chairFabric);
  seat.position.y = 0.44;
  seat.castShadow = true;
  chair.add(seat);

  const spine = new THREE.Mesh(s.chairSpine, mats.aluminumFrame);
  spine.position.set(0, 0.72, -0.23);
  spine.rotation.x = -0.14;
  chair.add(spine);

  const backrest = new THREE.Mesh(s.chairBack, mats.chairFabric);
  backrest.position.set(0, 0.78, -0.05);
  backrest.rotation.y = Math.PI;
  backrest.castShadow = true;
  chair.add(backrest);

  return chair;
}

/**
 * Composite 13-part stylized employee character.
 */
export function buildEmployeeCharacter(
  emp: EmployeeSpec,
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool,
  phase: number
): CharacterRig {
  const root = new THREE.Group();
  const s = geos.shared;

  const shadow = new THREE.Mesh(s.contactDisc, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.setScalar(0.76);
  shadow.position.y = 0.016;
  root.add(shadow);

  const suitMat = mats.getFlatColor(emp.suitColor, 0.82, 0.04);
  const pantsMat = mats.getFlatColor(0x232934, 0.86, 0.02);
  const skinMat = mats.getFlatColor(emp.skinColor, 0.64, 0.02);
  const hairMat = mats.getFlatColor(emp.hairColor, 0.78, 0.04);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, 0.76, 0);

    const thigh = new THREE.Mesh(s.legCapsule, pantsMat);
    thigh.position.set(0, -0.19, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.37, 0);

    const shin = new THREE.Mesh(s.legCapsule, pantsMat);
    shin.position.set(0, -0.19, 0);
    knee.add(shin);

    const shoe = new THREE.Mesh(s.shoeBox, mats.darkAnodized);
    shoe.position.set(0, -0.36, 0.04);
    knee.add(shoe);

    hip.add(knee);
    bodyGroup.add(hip);
    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const torso = new THREE.Group();
  torso.position.set(0, 0.76, 0);
  const torsoMesh = new THREE.Mesh(s.torsoLathe, suitMat);
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.54, 0.01);

  const neck = new THREE.Mesh(s.neckCyl, skinMat);
  neck.position.y = 0.02;
  head.add(neck);

  const headMesh = new THREE.Mesh(s.headSphere, skinMat);
  headMesh.scale.set(0.92, 1.05, 0.98);
  headMesh.position.y = 0.145;
  headMesh.castShadow = true;
  head.add(headMesh);

  const hairMesh = new THREE.Mesh(s.hairCap, hairMat);
  hairMesh.scale.set(0.95, 1.04, 1.02);
  hairMesh.position.set(0, 0.16, -0.015);
  hairMesh.rotation.x = -0.25;
  head.add(hairMesh);

  torso.add(head);

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.21, 0.4, 0);

    const upper = new THREE.Mesh(s.upperArm, suitMat);
    upper.position.set(0, -0.14, 0);
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);

    const forearm = new THREE.Mesh(s.forearm, suitMat);
    forearm.position.set(0, -0.13, 0);
    elbow.add(forearm);

    const hand = new THREE.Mesh(s.handSphere, skinMat);
    hand.position.set(0, -0.26, 0);
    elbow.add(hand);

    shoulder.add(elbow);
    torso.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  bodyGroup.add(torso);

  return {
    employeeId: emp.id,
    root,
    bodyGroup,
    torso,
    head,
    leftShoulder: leftArm.shoulder,
    rightShoulder: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    rightHip: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    phase,
  };
}

/**
 * Architectural warm brass & matte-black desk task lamp.
 */
function buildDeskLamp(mats: OfficeMaterialLibrary, geos: OfficeGeometryPool): THREE.Group {
  const lamp = new THREE.Group();

  const base = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.085, 0.095, 0.022, 12)),
    mats.darkAnodized
  );
  base.position.y = 0.011;
  lamp.add(base);

  const lowerStem = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8)),
    mats.warmBrass
  );
  lowerStem.position.set(0, 0.17, -0.02);
  lowerStem.rotation.x = -0.16;
  lamp.add(lowerStem);

  const upperArm = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 8)),
    mats.warmBrass
  );
  upperArm.position.set(0, 0.35, 0.05);
  upperArm.rotation.x = 0.95;
  lamp.add(upperArm);

  const shade = new THREE.Mesh(
    geos.track(new THREE.ConeGeometry(0.085, 0.12, 14, 1, false)),
    mats.darkAnodized
  );
  shade.position.set(0, 0.37, 0.15);
  shade.rotation.x = 0.32;
  lamp.add(shade);

  const bulb = new THREE.Mesh(
    geos.track(new THREE.SphereGeometry(0.032, 8, 6)),
    mats.warmLampBulb
  );
  bulb.position.set(0, 0.33, 0.16);
  lamp.add(bulb);

  return lamp;
}

/**
 * Open brushed-aluminum laptop prop for executive conference table & workbenches.
 */
function buildLaptop(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool,
  screenMat: THREE.MeshStandardMaterial
): THREE.Group {
  const laptop = new THREE.Group();
  const base = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.36, 0.014, 0.25)),
    mats.brushedSteel
  );
  base.position.y = 0.007;
  laptop.add(base);

  const kb = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.3, 0.004, 0.13)),
    mats.darkAnodized
  );
  kb.position.set(0, 0.015, -0.02);
  laptop.add(kb);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.014, -0.12);
  lidGroup.rotation.x = -0.28;

  const lidBack = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.36, 0.24, 0.01)),
    mats.brushedSteel
  );
  lidBack.position.set(0, 0.12, 0);
  lidGroup.add(lidBack);

  const lidScreen = new THREE.Mesh(
    geos.track(new THREE.PlaneGeometry(0.33, 0.21)),
    screenMat
  );
  lidScreen.position.set(0, 0.12, 0.007);
  lidGroup.add(lidScreen);

  laptop.add(lidGroup);
  return laptop;
}

/**
 * Grounded modern architectural workstation with warm oak/walnut top, brass desk lamp,
 * dual monitors (or drawing tablet for Design Studio), ceramic coffee mug, and ergonomic chair.
 */
export function buildWorkstation(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool,
  screenMat: THREE.MeshStandardMaterial,
  options?: { dualMonitors?: boolean; withDrawingTablet?: boolean; woodTop?: boolean }
): THREE.Group {
  const dual = options?.dualMonitors ?? true;
  const withTablet = options?.withDrawingTablet ?? false;
  const woodTop = options?.woodTop ?? false;

  const group = new THREE.Group();
  const width = 2.05;
  const depth = 0.9;
  const deskY = 0.74;

  const deskShadow = new THREE.Mesh(geos.shared.contactDisc, mats.contactShadow);
  deskShadow.rotation.x = -Math.PI / 2;
  deskShadow.scale.set(2.35, 1.45, 1);
  deskShadow.position.y = 0.012;
  group.add(deskShadow);

  // Clean architectural desk slab (warm oak or matte charcoal)
  const top = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(width, 0.048, depth)),
    woodTop ? mats.lightOak : mats.deskSurface
  );
  top.position.y = deskY;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Matte steel architectural legs & crossbar
  const legGeo = geos.track(new THREE.BoxGeometry(0.046, deskY, 0.046));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, mats.aluminumFrame);
      leg.position.set(sx * (width / 2 - 0.12), deskY / 2, sz * (depth / 2 - 0.12));
      leg.castShadow = true;
      group.add(leg);
    }
  }

  // Warm brass/matte-black architectural desk lamp on left corner
  const lamp = buildDeskLamp(mats, geos);
  lamp.position.set(-0.78, deskY + 0.024, -0.2);
  lamp.rotation.y = 0.48;
  group.add(lamp);

  // Ceramic white coffee mug on right side
  const mug = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 10)),
    mats.ceramicWhite
  );
  mug.position.set(0.76, deskY + 0.068, 0.14);
  group.add(mug);

  if (withTablet) {
    // Design Studio grounded angled pen-display drawing tablet (Wacom Cintiq style)
    const tabletGroup = new THREE.Group();
    tabletGroup.position.set(-0.04, deskY + 0.075, 0.14);
    tabletGroup.rotation.x = -0.35;

    const frame = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.64, 0.024, 0.42)),
      mats.darkAnodized
    );
    frame.castShadow = true;
    tabletGroup.add(frame);

    const surface = new THREE.Mesh(
      geos.track(new THREE.PlaneGeometry(0.56, 0.34)),
      mats.designScreenMat
    );
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = 0.014;
    tabletGroup.add(surface);

    const stylus = new THREE.Mesh(
      geos.track(new THREE.CylinderGeometry(0.008, 0.006, 0.18, 6)),
      mats.brushedSteel
    );
    stylus.rotation.z = Math.PI / 2;
    stylus.rotation.y = 0.35;
    stylus.position.set(0.38, -0.02, 0.08);
    tabletGroup.add(stylus);
    group.add(tabletGroup);
  } else {
    // Standard felt desk mat, low-profile mechanical keyboard & mouse
    const deskMat = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.92, 0.006, 0.34)),
      mats.chairFabric
    );
    deskMat.position.set(0, deskY + 0.028, 0.14);
    group.add(deskMat);

    const kb = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.42, 0.016, 0.14)),
      mats.darkAnodized
    );
    kb.position.set(-0.06, deskY + 0.036, 0.14);
    group.add(kb);

    const mouse = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.06, 0.02, 0.1)),
      mats.darkAnodized
    );
    mouse.position.set(0.28, deskY + 0.036, 0.14);
    group.add(mouse);
  }

  // Realistic Monitors (dual angled or wide studio display)
  const monCount = dual ? 2 : 1;
  const monW = dual ? 0.74 : 1.08;
  const monH = 0.43;
  const bezelGeo = geos.track(new THREE.BoxGeometry(monW + 0.032, monH + 0.032, 0.028));
  const faceGeo = geos.track(new THREE.PlaneGeometry(monW, monH));

  for (let i = 0; i < monCount; i++) {
    const mon = new THREE.Group();
    const xOff = dual ? (i === 0 ? -0.39 : 0.39) : 0.04;
    mon.position.set(xOff, deskY + 0.024, -0.22);
    mon.rotation.y = dual ? (i === 0 ? 0.18 : -0.18) : 0;

    const standBase = new THREE.Mesh(geos.shared.standBase, mats.brushedSteel);
    standBase.position.y = 0.01;
    const standNeck = new THREE.Mesh(geos.shared.standNeck, mats.aluminumFrame);
    standNeck.position.set(0, 0.15, -0.02);

    const bezel = new THREE.Mesh(bezelGeo, mats.darkAnodized);
    bezel.position.set(0, 0.36, 0);
    bezel.castShadow = true;

    const screen = new THREE.Mesh(faceGeo, screenMat);
    screen.position.set(0, 0.36, 0.016);

    mon.add(standBase, standNeck, bezel, screen);
    group.add(mon);
  }

  const chair = buildErgonomicChair(mats, geos);
  chair.position.set(0, 0, depth / 2 + 0.36);
  chair.rotation.y = Math.PI;
  group.add(chair);

  return group;
}

/**
 * Clean architectural acoustic glass partition with matte anodized aluminum mullions.
 * ZERO neon edge glow lines.
 */
export function buildAcousticGlassWall(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool,
  length: number,
  height = 2.6,
  doorGap?: { offset: number; width: number }
): THREE.Group {
  const group = new THREE.Group();

  const addSeg = (segStart: number, segEnd: number) => {
    const segLen = segEnd - segStart;
    if (segLen <= 0.12) return;
    const mid = (segStart + segEnd) / 2;

    const glass = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(segLen, height - 0.14, 0.036)),
      mats.acousticGlass
    );
    glass.position.set(mid, height / 2, 0);
    glass.renderOrder = 4;
    group.add(glass);

    const bottomTrack = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(segLen, 0.09, 0.08)),
      mats.aluminumFrame
    );
    bottomTrack.position.set(mid, 0.045, 0);
    group.add(bottomTrack);

    const topTrack = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(segLen, 0.065, 0.08)),
      mats.aluminumFrame
    );
    topTrack.position.set(mid, height - 0.032, 0);
    group.add(topTrack);

    // Subtle acoustic horizontal mullion band at waist height
    const midRail = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(segLen, 0.025, 0.048)),
      mats.aluminumFrame
    );
    midRail.position.set(mid, 1.05, 0);
    group.add(midRail);

    const postCount = Math.max(2, Math.ceil(segLen / 3.2) + 1);
    const postGeo = geos.track(new THREE.BoxGeometry(0.052, height, 0.082));
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const px = segStart + t * segLen;
      const post = new THREE.Mesh(postGeo, mats.aluminumFrame);
      post.position.set(px, height / 2, 0);
      group.add(post);
    }
  };

  if (doorGap) {
    const half = length / 2;
    const gStart = doorGap.offset - doorGap.width / 2;
    const gEnd = doorGap.offset + doorGap.width / 2;
    addSeg(-half, gStart);
    addSeg(gEnd, half);

    const header = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(doorGap.width + 0.08, 0.08, 0.088)),
      mats.aluminumFrame
    );
    header.position.set(doorGap.offset, height - 0.04, 0);
    group.add(header);

    const jambGeo = geos.track(new THREE.BoxGeometry(0.055, height, 0.088));
    for (const x of [gStart, gEnd]) {
      const jamb = new THREE.Mesh(jambGeo, mats.aluminumFrame);
      jamb.position.set(x, height / 2, 0);
      group.add(jamb);
    }
  } else {
    addSeg(-length / 2, length / 2);
  }

  return group;
}

/**
 * Room 1 Centerpiece: Real tempered-glass & warm walnut executive conference table
 * with laptops, ceramic coffee mugs, notebooks, and 4 conference chairs.
 */
export function buildExecutiveConferenceTable(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(geos.shared.contactDisc, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(4.2, 2.5, 1);
  shadow.position.y = 0.012;
  group.add(shadow);

  // Sculpted walnut twin architectural trestle legs
  for (const sx of [-1.25, 1.25]) {
    const leg = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.18, 0.72, 1.35)),
      mats.warmWalnut
    );
    leg.position.set(sx, 0.36, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  // Structural walnut under-apron beam
  const beam = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(2.6, 0.08, 0.46)),
    mats.warmWalnut
  );
  beam.position.set(0, 0.68, 0);
  group.add(beam);

  // Tempered architectural glass table surface
  const glassTop = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(3.8, 0.04, 1.85)),
    mats.tableGlass
  );
  glassTop.position.set(0, 0.74, 0);
  glassTop.receiveShadow = true;
  group.add(glassTop);

  // Perimeter brushed-aluminum edge bezel
  const trimFront = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(3.82, 0.036, 0.025)),
    mats.aluminumFrame
  );
  trimFront.position.set(0, 0.74, 0.925);
  group.add(trimFront);
  const trimBack = trimFront.clone();
  trimBack.position.z = -0.925;
  group.add(trimBack);

  // 2 Open Aluminum Laptops on the conference table
  const laptop1 = buildLaptop(mats, geos, mats.kanbanScreenMat);
  laptop1.position.set(-0.95, 0.76, -0.25);
  laptop1.rotation.y = 0.35;
  group.add(laptop1);

  const laptop2 = buildLaptop(mats, geos, mats.marketingScreenMat);
  laptop2.position.set(0.88, 0.76, 0.25);
  laptop2.rotation.y = Math.PI - 0.3;
  group.add(laptop2);

  // Physical notebooks & ceramic coffee mugs
  const notebookGeo = geos.track(new THREE.BoxGeometry(0.24, 0.016, 0.32));
  const nb1 = new THREE.Mesh(notebookGeo, mats.getFlatColor(0x2b3a4a, 0.85, 0.02));
  nb1.position.set(0.05, 0.768, -0.35);
  nb1.rotation.y = 0.14;
  group.add(nb1);

  const nb2 = new THREE.Mesh(notebookGeo, mats.getFlatColor(0x6b4c35, 0.85, 0.02));
  nb2.position.set(-0.15, 0.768, 0.38);
  nb2.rotation.y = -0.22;
  group.add(nb2);

  const mugGeo = geos.track(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 10));
  const mugSpots: Array<[number, number]> = [
    [-0.45, -0.32],
    [0.42, 0.32],
    [1.35, -0.18],
  ];
  mugSpots.forEach(([mx, mz]) => {
    const mug = new THREE.Mesh(mugGeo, mats.ceramicWhite);
    mug.position.set(mx, 0.805, mz);
    group.add(mug);
  });

  // 4 Surrounding Conference Chairs
  const chairSpots: Array<{ x: number; z: number; ry: number }> = [
    { x: -0.95, z: -1.18, ry: 0 },
    { x: 0.95, z: -1.18, ry: 0 },
    { x: -0.95, z: 1.18, ry: Math.PI },
    { x: 0.95, z: 1.18, ry: Math.PI },
  ];
  chairSpots.forEach((c) => {
    const ch = buildErgonomicChair(mats, geos);
    ch.position.set(c.x, 0, c.z);
    ch.rotation.y = c.ry;
    group.add(ch);
  });

  return group;
}

/**
 * Clean Wall-Mounted 4K Architectural Display TV / Storyboard with optional walnut credenza.
 */
export function buildWallDisplay(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool,
  screenMat: THREE.MeshStandardMaterial,
  width = 3.4,
  height = 1.56,
  withCredenza = true
): THREE.Group {
  const group = new THREE.Group();

  if (withCredenza) {
    const credenza = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(width + 0.3, 0.62, 0.52)),
      mats.warmWalnut
    );
    credenza.position.set(0, 0.31, 0.08);
    credenza.castShadow = true;
    credenza.receiveShadow = true;
    group.add(credenza);

    const topStone = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(width + 0.34, 0.035, 0.56)),
      mats.deskSurface
    );
    topStone.position.set(0, 0.635, 0.08);
    group.add(topStone);
  }

  // Thin matte-black architectural TV bezel
  const bezel = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(width + 0.1, height + 0.1, 0.065)),
    mats.darkAnodized
  );
  bezel.position.set(0, 1.56, -0.06);
  bezel.castShadow = true;
  group.add(bezel);

  // Crisp glare-free 4K display surface
  const screen = new THREE.Mesh(geos.track(new THREE.PlaneGeometry(width, height)), screenMat);
  screen.position.set(0, 1.56, -0.022);
  group.add(screen);

  return group;
}

/**
 * Room 2 Engineering Centerpiece: Grounded Physical Prototyping Workbench displaying a
 * tangible 12-piece miniature 3D hardware model (Orbital Cargo Satellite / Autonomous Drone)
 * assembling step-by-step on a machined rotary fixture — ZERO abstract floating spheres/rings.
 */
export function buildPrototypeWorkbench(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool
): PrototypeWorkbenchHandles {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(geos.shared.contactDisc, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(4.1, 2.7, 1);
  shadow.position.y = 0.012;
  group.add(shadow);

  // Heavy industrial steel workbench frame + lower storage shelf
  const benchW = 3.2;
  const benchD = 1.65;
  const benchH = 0.84;

  const legGeo = geos.track(new THREE.BoxGeometry(0.075, benchH, 0.075));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, mats.aluminumFrame);
      leg.position.set(sx * (benchW / 2 - 0.14), benchH / 2, sz * (benchD / 2 - 0.14));
      leg.castShadow = true;
      group.add(leg);
    }
  }

  const lowerShelf = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(benchW - 0.24, 0.04, benchD - 0.24)),
    mats.darkAnodized
  );
  lowerShelf.position.y = 0.24;
  group.add(lowerShelf);

  // Butcher-block oak workbench slab
  const slab = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(benchW, 0.07, benchD)),
    mats.lightOak
  );
  slab.position.y = benchH;
  slab.castShadow = true;
  slab.receiveShadow = true;
  group.add(slab);

  // Anti-static ESD work mat
  const esd = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(2.1, 0.01, 1.25)),
    mats.esdMat
  );
  esd.position.set(-0.18, benchH + 0.04, 0);
  group.add(esd);

  // Diagnostic laptop on right end of workbench
  const benchLaptop = buildLaptop(mats, geos, mats.codeScreenMat);
  benchLaptop.position.set(1.18, benchH + 0.036, 0.18);
  benchLaptop.rotation.y = -0.65;
  group.add(benchLaptop);

  // Overhead workbench task gantry light (warm studio illumination, no neon)
  for (const sx of [-1.42, 1.42]) {
    const post = new THREE.Mesh(
      geos.track(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 8)),
      mats.aluminumFrame
    );
    post.position.set(sx, benchH + 0.68, -0.66);
    group.add(post);
  }
  const lightHood = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(2.96, 0.06, 0.18)),
    mats.darkAnodized
  );
  lightHood.position.set(0, benchH + 1.36, -0.66);
  group.add(lightHood);
  const diffuser = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(2.75, 0.018, 0.11)),
    mats.warmLampBulb
  );
  diffuser.position.set(0, benchH + 1.325, -0.66);
  group.add(diffuser);

  // Machined aluminum turntable fixture holding the physical 3D satellite/drone prototype
  const standBase = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.56, 0.62, 0.06, 24)),
    mats.brushedSteel
  );
  standBase.position.set(-0.22, benchH + 0.075, 0);
  group.add(standBase);

  const mountPost = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.055, 0.07, 0.34, 12)),
    mats.aluminumFrame
  );
  mountPost.position.set(-0.22, benchH + 0.25, 0);
  group.add(mountPost);

  const turntable = new THREE.Group();
  turntable.position.set(-0.22, benchH + 0.58, 0);
  group.add(turntable);

  // 12 tangible miniature hardware satellite/drone components mounted cleanly on the fixture
  const pieces: PrototypeWorkbenchHandles['pieces'] = [];
  const specs: Array<{
    geo: THREE.BufferGeometry;
    mat: THREE.Material;
    target: [number, number, number];
    staging: [number, number, number];
    rot?: [number, number, number];
  }> = [
    // 1. Carbon-fiber octagonal satellite bus fuselage
    {
      geo: geos.track(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 8)),
      mat: mats.carbonFiber,
      target: [0, 0, 0],
      staging: [0, 0.45, 0],
    },
    // 2. Gold thermal foil lower equipment bay
    {
      geo: geos.track(new THREE.CylinderGeometry(0.21, 0.23, 0.14, 8)),
      mat: mats.warmBrass,
      target: [0, -0.24, 0],
      staging: [0, 0.35, 0],
    },
    // 3. Machined titanium upper payload collar
    {
      geo: geos.track(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 16)),
      mat: mats.brushedSteel,
      target: [0, 0.22, 0],
      staging: [0, 0.65, 0],
    },
    // 4. Optical LiDAR & camera gimbal turret
    {
      geo: geos.track(new THREE.CylinderGeometry(0.11, 0.14, 0.14, 14)),
      mat: mats.darkAnodized,
      target: [0, 0.34, 0],
      staging: [0, 0.78, 0],
    },
    // 5. Left solar array boom arm
    {
      geo: geos.track(new THREE.BoxGeometry(0.32, 0.04, 0.04)),
      mat: mats.brushedSteel,
      target: [-0.36, 0.04, 0],
      staging: [-0.85, 0.25, 0],
    },
    // 6. Right solar array boom arm
    {
      geo: geos.track(new THREE.BoxGeometry(0.32, 0.04, 0.04)),
      mat: mats.brushedSteel,
      target: [0.36, 0.04, 0],
      staging: [0.85, 0.25, 0],
    },
    // 7. Left inner photovoltaic solar wing panel
    {
      geo: geos.track(new THREE.BoxGeometry(0.42, 0.022, 0.3)),
      mat: mats.solarPanelBlue,
      target: [-0.62, 0.04, 0],
      staging: [-1.0, 0.42, 0],
      rot: [0.22, 0, 0],
    },
    // 8. Right inner photovoltaic solar wing panel
    {
      geo: geos.track(new THREE.BoxGeometry(0.42, 0.022, 0.3)),
      mat: mats.solarPanelBlue,
      target: [0.62, 0.04, 0],
      staging: [1.0, 0.42, 0],
      rot: [0.22, 0, 0],
    },
    // 9. Left outer photovoltaic wing panel
    {
      geo: geos.track(new THREE.BoxGeometry(0.36, 0.022, 0.3)),
      mat: mats.solarPanelBlue,
      target: [-1.04, 0.04, 0],
      staging: [-1.25, 0.5, 0],
      rot: [0.22, 0, 0],
    },
    // 10. Right outer photovoltaic wing panel
    {
      geo: geos.track(new THREE.BoxGeometry(0.36, 0.022, 0.3)),
      mat: mats.solarPanelBlue,
      target: [1.04, 0.04, 0],
      staging: [1.25, 0.5, 0],
      rot: [0.22, 0, 0],
    },
    // 11. High-gain parabolic comms dish antenna
    {
      geo: geos.track(new THREE.ConeGeometry(0.15, 0.09, 16, 1, true)),
      mat: mats.ceramicWhite,
      target: [0, 0.12, 0.28],
      staging: [0, 0.55, 0.65],
      rot: [-Math.PI / 2.4, 0, 0],
    },
    // 12. Dual ion propulsion thruster bell
    {
      geo: geos.track(new THREE.CylinderGeometry(0.06, 0.11, 0.12, 12)),
      mat: mats.brushedSteel,
      target: [0, -0.36, 0],
      staging: [0, -0.1, 0.5],
    },
  ];

  specs.forEach((sp) => {
    const mesh = new THREE.Mesh(sp.geo, sp.mat);
    if (sp.rot) mesh.rotation.set(...sp.rot);
    mesh.position.set(...sp.staging);
    mesh.castShadow = true;
    mesh.visible = false;
    turntable.add(mesh);
    pieces.push({
      mesh,
      targetPos: new THREE.Vector3(...sp.target),
      stagingPos: new THREE.Vector3(...sp.staging),
    });
  });

  return { group, turntable, pieces };
}

/**
 * Clean matte-black 42U server cabinet with realistic understated status indicator LEDs.
 */
export function buildServerCabinet(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool
): { group: THREE.Group; leds: Array<{ mat: THREE.MeshStandardMaterial; phase: number }> } {
  const group = new THREE.Group();
  const leds: Array<{ mat: THREE.MeshStandardMaterial; phase: number }> = [];

  const body = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.76, 2.1, 0.72)),
    mats.darkAnodized
  );
  body.position.y = 1.05;
  body.castShadow = true;
  group.add(body);

  const frontDoor = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.68, 1.94, 0.025)),
    mats.aluminumFrame
  );
  frontDoor.position.set(0, 1.05, 0.36);
  group.add(frontDoor);

  const bladeGeo = geos.track(new THREE.BoxGeometry(0.58, 0.075, 0.02));
  const ledGeo = geos.track(new THREE.BoxGeometry(0.04, 0.015, 0.015));
  for (let i = 0; i < 8; i++) {
    const y = 0.28 + i * 0.21;
    const blade = new THREE.Mesh(bladeGeo, mats.deskSurface);
    blade.position.set(0, y, 0.372);
    group.add(blade);

    const ledColor = i % 4 === 0 ? '#d97706' : '#10b981';
    const mat = new THREE.MeshStandardMaterial({
      color: ledColor,
      emissive: ledColor,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const led = new THREE.Mesh(ledGeo, mat);
    led.position.set(-0.22, y, 0.386);
    group.add(led);
    leds.push({ mat, phase: i * 1.4 });
  }

  return { group, leds };
}

/**
 * Room 3 Design Studio Prop: Grounded physical Color Swatch & Material Sample Easel Board.
 */
export function buildColorSwatchBoard(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool
): THREE.Group {
  const group = new THREE.Group();

  // Oak easel frame legs
  for (const sx of [-0.62, 0.62]) {
    const leg = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.045, 1.65, 0.045)),
      mats.lightOak
    );
    leg.position.set(sx, 0.82, 0);
    leg.castShadow = true;
    group.add(leg);

    const foot = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.05, 0.04, 0.52)),
      mats.lightOak
    );
    foot.position.set(sx, 0.02, 0);
    group.add(foot);
  }

  // Matte architectural pinboard panel
  const board = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(1.38, 1.04, 0.045)),
    mats.ceramicWhite
  );
  board.position.set(0, 1.18, 0.02);
  board.castShadow = true;
  group.add(board);

  // 12 Tactile Color Swatch Chips arranged in a 4x3 designer grid
  const swatches = [
    0x0284c7, 0x38bdf8, 0xd97706, 0xf59e0b,
    0x059669, 0x34d399, 0x6366f1, 0x8b5cf6,
    0x1e293b, 0x475569, 0xa8a29e, 0xe7e5e4,
  ];
  const chipGeo = geos.track(new THREE.BoxGeometry(0.24, 0.22, 0.016));
  swatches.forEach((hex, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const chip = new THREE.Mesh(chipGeo, mats.getFlatColor(hex, 0.65, 0.04));
    chip.position.set(-0.44 + col * 0.295, 1.46 - row * 0.28, 0.052);
    group.add(chip);
  });

  return group;
}

/**
 * Room 5 QA & Ops Centerpiece: Grounded Hardware QA Device Test Rig Bench
 * holding real smartphones & tablets on charging docks (ZERO floating octahedrons/rings).
 */
export function buildQaTestBench(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool
): QaTestBenchHandles {
  const group = new THREE.Group();
  const deviceLeds: QaTestBenchHandles['deviceLeds'] = [];

  const shadow = new THREE.Mesh(geos.shared.contactDisc, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(2.9, 1.7, 1);
  shadow.position.y = 0.012;
  group.add(shadow);

  const benchW = 2.45;
  const benchD = 1.05;
  const benchH = 0.78;

  const legGeo = geos.track(new THREE.BoxGeometry(0.055, benchH, 0.055));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, mats.aluminumFrame);
      leg.position.set(sx * (benchW / 2 - 0.12), benchH / 2, sz * (benchD / 2 - 0.12));
      leg.castShadow = true;
      group.add(leg);
    }
  }

  const top = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(benchW, 0.05, benchD)),
    mats.deskSurface
  );
  top.position.y = benchH;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Angled Brushed-Aluminum Device Test Dock Rack
  const rack = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(1.55, 0.14, 0.42)),
    mats.brushedSteel
  );
  rack.position.set(-0.28, benchH + 0.09, -0.1);
  group.add(rack);

  // 6 Test Smartphones & Tablets upright in dock slots with realistic green/amber status indicators
  const phoneGeo = geos.track(new THREE.BoxGeometry(0.14, 0.26, 0.018));
  const ledGeo = geos.track(new THREE.BoxGeometry(0.1, 0.18, 0.008));

  for (let i = 0; i < 6; i++) {
    const px = -0.9 + i * 0.25;
    const phone = new THREE.Mesh(phoneGeo, mats.darkAnodized);
    phone.position.set(px, benchH + 0.24, -0.1);
    phone.rotation.x = -0.25;
    phone.castShadow = true;
    group.add(phone);

    const statusMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 0.55,
      roughness: 0.24,
    });
    const screen = new THREE.Mesh(ledGeo, statusMat);
    screen.position.set(px, benchH + 0.24, -0.088);
    screen.rotation.x = -0.25;
    group.add(screen);
    deviceLeds.push({ mat: statusMat, phase: i * 0.8 });
  }

  // Test Runner Laptop on right end of QA bench
  const qaLaptop = buildLaptop(mats, geos, mats.qaScreenMat);
  qaLaptop.position.set(0.84, benchH + 0.028, 0.08);
  qaLaptop.rotation.y = -0.35;
  group.add(qaLaptop);

  return { group, deviceLeds };
}

/**
 * Shared Central Coffee & Espresso Bar (warm walnut + honed stone counter, zero neon).
 */
export function buildCoffeeStation(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(geos.shared.contactDisc, mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(2.5, 1.5, 1);
  shadow.position.y = 0.012;
  group.add(shadow);

  const counter = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(2.3, 0.9, 0.84)),
    mats.warmWalnut
  );
  counter.position.y = 0.45;
  counter.castShadow = true;
  group.add(counter);

  const topSlab = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(2.4, 0.055, 0.92)),
    mats.ceramicWhite
  );
  topSlab.position.y = 0.93;
  group.add(topSlab);

  // Commercial Stainless Espresso Machine
  const machineBody = new THREE.Mesh(
    geos.track(new THREE.BoxGeometry(0.64, 0.44, 0.42)),
    mats.brushedSteel
  );
  machineBody.position.set(-0.46, 1.18, -0.06);
  machineBody.castShadow = true;
  group.add(machineBody);

  const hopper = new THREE.Mesh(
    geos.track(new THREE.CylinderGeometry(0.085, 0.05, 0.22, 10)),
    mats.darkAnodized
  );
  hopper.position.set(0.08, 1.07, -0.08);
  group.add(hopper);

  // Ceramic Espresso Mugs
  const cupGeo = geos.track(new THREE.CylinderGeometry(0.044, 0.036, 0.088, 10));
  for (let i = 0; i < 3; i++) {
    const cup = new THREE.Mesh(cupGeo, mats.ceramicWhite);
    cup.position.set(0.4 + i * 0.2, 1.0, 0.08 - (i % 2) * 0.14);
    group.add(cup);
  }

  return group;
}

export function buildPlanter(
  mats: OfficeMaterialLibrary,
  geos: OfficeGeometryPool,
  seed = 0
): THREE.Group {
  const group = new THREE.Group();
  const s = geos.shared;

  const pot = new THREE.Mesh(s.planterPot, mats.planterStone);
  pot.position.y = 0.26;
  pot.castShadow = true;
  group.add(pot);

  const rim = new THREE.Mesh(s.planterRim, mats.ceramicWhite);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.52;
  group.add(rim);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed;
    const leaf = new THREE.Mesh(s.planterLeaf, mats.foliage);
    leaf.position.set(Math.cos(a) * 0.06, 0.5, Math.sin(a) * 0.06);
    leaf.rotation.y = a;
    leaf.rotation.x = 0.35 + (i % 3) * 0.16;
    leaf.scale.setScalar(0.88 + (i % 3) * 0.16);
    group.add(leaf);
  }
  return group;
}
