import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  COFFEE_STATION_POS,
  DEPARTMENTS,
  EMPLOYEES,
  OVERVIEW_CAMERA_STATE,
} from '../sim/presets';
import type { DepartmentId, InspectionSelection, SimulationState } from '../sim/types';
import { createOfficeTextures } from './dynamicTextures';
import { createOfficeMaterials } from './materials';
import {
  buildAcousticGlassWall,
  buildCoffeeStation,
  buildColorSwatchBoard,
  buildEmployeeCharacter,
  buildExecutiveConferenceTable,
  buildPlanter,
  buildPrototypeWorkbench,
  buildQaTestBench,
  buildServerCabinet,
  buildWallDisplay,
  buildWorkstation,
  type CharacterRig,
  createOfficeGeometries,
} from './officeBuilders';

export interface CameraFocusGoal {
  target: [number, number, number];
  zoom: number;
  nonce: number;
}

interface IsometricOfficeViewportProps {
  simStateRef: React.MutableRefObject<SimulationState>;
  activeDept: DepartmentId;
  selection: InspectionSelection | null;
  cameraGoal: CameraFocusGoal;
  showOverlays: boolean;
  onSelect: (sel: InspectionSelection | null) => void;
  onHoverLabelChange?: (label: string | null) => void;
  onUserCameraInteract?: () => void;
}

interface RayMeta {
  kind: 'department' | 'employee';
  id: string;
  label: string;
}

// Closer default orthographic frustum so rooms, staff, and props read clearly on desktop & mobile
const BASE_FRUSTUM_SIZE = 19.2;
const ISO_OFFSET = new THREE.Vector3(24, 21, 24);

// World anchor positions for each room's floating header label (positioned cleanly inside camera view)
const ROOM_HEADER_ANCHORS: Record<DepartmentId, [number, number, number]> = {
  executive: [-9.2, 2.7, -4.4],
  engineering: [7.4, 2.7, -4.4],
  design: [-10.6, 2.75, 2.8],
  marketing: [0.6, 2.75, 2.8],
  qa: [11.2, 2.75, 2.8],
};

// Scratch vectors outside render loop (zero per-frame GC)
const _targetGoal = new THREE.Vector3();
const _panDelta = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _tmpVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

export function IsometricOfficeViewport({
  simStateRef,
  activeDept,
  selection,
  cameraGoal,
  showOverlays,
  onSelect,
  onHoverLabelChange,
  onUserCameraInteract,
}: IsometricOfficeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Direct DOM refs for 60fps zero-React-re-render projected room headers & staff status bubbles
  const roomHeaderElRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const roomPctElRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const roomActiveTagRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const empBubbleElRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const empStatusElRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onHoverRef = useRef(onHoverLabelChange);
  onHoverRef.current = onHoverLabelChange;
  const onUserCameraInteractRef = useRef(onUserCameraInteract);
  onUserCameraInteractRef.current = onUserCameraInteract;
  const selectionRef = useRef(selection);
  selectionRef.current = selection;
  const activeDeptRef = useRef<DepartmentId>(activeDept);
  activeDeptRef.current = activeDept;
  const showOverlaysRef = useRef(showOverlays);
  showOverlaysRef.current = showOverlays;
  const latestCameraGoalRef = useRef(cameraGoal);
  latestCameraGoalRef.current = cameraGoal;

  const focusTriggerRef = useRef<((goal: CameraFocusGoal) => void) | null>(null);
  const syncOverlayStateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    focusTriggerRef.current?.(cameraGoal);
  }, [cameraGoal]);

  useEffect(() => {
    syncOverlayStateRef.current?.();
  }, [activeDept, selection, showOverlays]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    if (isSoftwareGl) {
      document.documentElement.classList.add('sw-webgl');
    } else {
      document.documentElement.classList.remove('sw-webgl');
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    let viewportW = container.clientWidth || window.innerWidth;
    let viewportH = container.clientHeight || window.innerHeight;
    renderer.setSize(viewportW, viewportH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Clean warm architectural studio backdrop (zero sci-fi black void)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#16191f');

    // Studio IBL for natural matte slate, warm wood, brushed steel & glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.42;
    roomEnv.dispose();
    pmrem.dispose();

    // True Orthographic Isometric Camera with responsive mobile frustum balance
    const getFrustumSize = (w: number, h: number) => {
      const ratio = w / Math.max(1, h);
      return ratio < 0.78 ? BASE_FRUSTUM_SIZE * 1.08 : BASE_FRUSTUM_SIZE;
    };
    const initAspect = viewportW / Math.max(1, viewportH);
    const initFrustum = getFrustumSize(viewportW, viewportH);
    const camera = new THREE.OrthographicCamera(
      (-initFrustum * initAspect) / 2,
      (initFrustum * initAspect) / 2,
      initFrustum / 2,
      -initFrustum / 2,
      -40,
      140
    );
    const initGoal = latestCameraGoalRef.current;
    camera.position.set(
      initGoal.target[0] + ISO_OFFSET.x,
      initGoal.target[1] + ISO_OFFSET.y,
      initGoal.target[2] + ISO_OFFSET.z
    );
    camera.zoom = initGoal.zoom;
    camera.updateProjectionMatrix();

    // Smooth Isometric OrbitControls (Left-drag = Pan, Scroll = Zoom, Right-drag = rotate)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initGoal.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.minZoom = 0.65;
    controls.maxZoom = 2.65;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = 1.15;
    controls.panSpeed = 1.1;
    controls.rotateSpeed = 0.55;
    controls.update();

    // Drastically reduced Bloom on GPU (zero glare / zero light bleeding)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(viewportW, viewportH), 0.06, 0.16, 0.96);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Warm Natural Architectural Studio Lighting Rig (Overhead diffused + warm daylight key + cool window fill)
    const hemi = new THREE.HemisphereLight('#f6f0e6', '#2a2520', 1.12);
    scene.add(hemi);

    const sunKey = new THREE.DirectionalLight('#fff3e0', 2.35);
    sunKey.position.set(18, 30, 14);
    sunKey.castShadow = !isSoftwareGl;
    sunKey.shadow.mapSize.width = 1024;
    sunKey.shadow.mapSize.height = 1024;
    sunKey.shadow.camera.near = 2;
    sunKey.shadow.camera.far = 75;
    sunKey.shadow.camera.left = -24;
    sunKey.shadow.camera.right = 24;
    sunKey.shadow.camera.top = 20;
    sunKey.shadow.camera.bottom = -20;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.02;
    sunKey.shadow.radius = 3.5;
    scene.add(sunKey);

    const windowFill = new THREE.DirectionalLight('#d6e5f5', 0.62);
    windowFill.position.set(-22, 16, 10);
    scene.add(windowFill);

    // Soft warm overhead architectural ceiling pendant pools (boosted subtly for currently active room)
    const roomLightConfig: Array<{ id: DepartmentId; pos: [number, number, number]; base: number }> = [
      { id: 'executive', pos: [-9.2, 4.4, -5.8], base: 1.25 },
      { id: 'engineering', pos: [7.4, 4.4, -5.6], base: 1.3 },
      { id: 'design', pos: [-10.6, 4.4, 6.2], base: 1.2 },
      { id: 'marketing', pos: [0.6, 4.4, 6.2], base: 1.2 },
      { id: 'qa', pos: [11.2, 4.4, 6.2], base: 1.2 },
    ];
    const roomLights = {} as Record<DepartmentId, { light: THREE.PointLight; base: number }>;
    roomLightConfig.forEach(({ id, pos, base }) => {
      const pt = new THREE.PointLight('#ffebd2', base, 17, 1.6);
      pt.position.set(...pos);
      scene.add(pt);
      roomLights[id] = { light: pt, base };
    });

    // Textures, Materials & Shared Geometries
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createOfficeTextures(maxAniso);
    const mats = createOfficeMaterials(textures, isSoftwareGl);
    const geos = createOfficeGeometries();
    const extraMats: THREE.Material[] = [];

    // 1. Matte Architectural Floor Slab (34m x 24m) with Mixed Slate & Warm Walnut Wood Flooring
    const backdropPlane = new THREE.Mesh(
      geos.track(new THREE.PlaneGeometry(180, 180)),
      mats.outerBackdrop
    );
    backdropPlane.rotation.x = -Math.PI / 2;
    backdropPlane.position.y = -0.52;
    scene.add(backdropPlane);

    const slabW = 34.0;
    const slabD = 24.0;
    const slabH = 0.48;
    const floorSlab = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(slabW, slabH, slabD)),
      [
        mats.slabSide,
        mats.slabSide,
        mats.floorSlate,
        mats.slabSide,
        mats.slabSide,
        mats.slabSide,
      ]
    );
    floorSlab.position.set(0, -slabH / 2, 0);
    floorSlab.receiveShadow = true;
    scene.add(floorSlab);

    // Flush Architectural Warm Walnut Wood Floor Zones (Executive Hub, Design Studio, Central Hallway)
    const addWoodZone = (x: number, z: number, w: number, d: number) => {
      const zone = new THREE.Mesh(geos.track(new THREE.BoxGeometry(w, 0.022, d)), mats.floorWood);
      zone.position.set(x, 0.011, z);
      zone.receiveShadow = true;
      scene.add(zone);
    };
    addWoodZone(-9.35, -6.55, 14.3, 9.9);
    addWoodZone(-11.0, 6.75, 10.9, 9.8);
    addWoodZone(0, 0.15, 33.1, 3.15);

    // Subtle Matte Brushed-Brass Architectural Perimeter Frame (highlights active room cleanly with zero neon)
    const activeBorderMat = new THREE.MeshStandardMaterial({
      color: '#cfa062',
      roughness: 0.42,
      metalness: 0.58,
    });
    extraMats.push(activeBorderMat);

    const roomActiveBorders = {} as Record<DepartmentId, THREE.Group>;
    DEPARTMENTS.forEach((dept) => {
      const frame = new THREE.Group();
      const fw = dept.bounds.w - 0.55;
      const fd = dept.bounds.d - 0.55;
      const stripT = 0.1;
      const stripH = 0.026;

      const north = new THREE.Mesh(geos.track(new THREE.BoxGeometry(fw, stripH, stripT)), activeBorderMat);
      north.position.set(dept.bounds.x, 0.028, dept.bounds.z - fd / 2);
      const south = north.clone();
      south.position.z = dept.bounds.z + fd / 2;

      const west = new THREE.Mesh(geos.track(new THREE.BoxGeometry(stripT, stripH, fd)), activeBorderMat);
      west.position.set(dept.bounds.x - fw / 2, 0.028, dept.bounds.z);
      const east = west.clone();
      east.position.x = dept.bounds.x + fw / 2;

      frame.add(north, south, west, east);
      frame.visible = dept.id === simStateRef.current.activeDepartmentId;
      scene.add(frame);
      roomActiveBorders[dept.id] = frame;
    });

    // Subtle matte anodized perimeter architectural fascia
    const fasciaFront = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(slabW + 0.16, 0.14, 0.08)),
      mats.aluminumFrame
    );
    fasciaFront.position.set(0, -0.05, slabD / 2 + 0.04);
    scene.add(fasciaFront);
    const fasciaBack = fasciaFront.clone();
    fasciaBack.position.z = -slabD / 2 - 0.04;
    scene.add(fasciaBack);

    const fasciaLeft = new THREE.Mesh(
      geos.track(new THREE.BoxGeometry(0.08, 0.14, slabD + 0.16)),
      mats.aluminumFrame
    );
    fasciaLeft.position.set(-slabW / 2 - 0.04, -0.05, 0);
    scene.add(fasciaLeft);
    const fasciaRight = fasciaLeft.clone();
    fasciaRight.position.x = slabW / 2 + 0.04;
    scene.add(fasciaRight);

    // 2. Clean Acoustic Architectural Glass Partitions (ZERO neon edge lines!)
    const walls = new THREE.Group();

    const outerBack = buildAcousticGlassWall(mats, geos, slabW - 0.6, 2.75);
    outerBack.position.set(0, 0, -slabD / 2 + 0.35);
    walls.add(outerBack);

    const outerLeft = buildAcousticGlassWall(mats, geos, slabD - 0.6, 2.75);
    outerLeft.rotation.y = Math.PI / 2;
    outerLeft.position.set(-slabW / 2 + 0.35, 0, 0);
    walls.add(outerLeft);

    const execFront = buildAcousticGlassWall(mats, geos, 14.0, 2.45, { offset: 2.2, width: 2.8 });
    execFront.position.set(-9.6, 0, -1.5);
    walls.add(execFront);

    const engFront = buildAcousticGlassWall(mats, geos, 18.2, 2.45, { offset: -3.2, width: 3.0 });
    engFront.position.set(7.4, 0, -1.5);
    walls.add(engFront);

    const divExecEng = buildAcousticGlassWall(mats, geos, 9.8, 2.5, { offset: 0.8, width: 2.6 });
    divExecEng.rotation.y = Math.PI / 2;
    divExecEng.position.set(-2.1, 0, -6.5);
    walls.add(divExecEng);

    const designNorth = buildAcousticGlassWall(mats, geos, 10.6, 2.35, { offset: 1.5, width: 2.6 });
    designNorth.position.set(-11.2, 0, 1.8);
    walls.add(designNorth);

    const marketingNorth = buildAcousticGlassWall(mats, geos, 10.6, 2.35, { offset: 0.0, width: 2.8 });
    marketingNorth.position.set(0.2, 0, 1.8);
    walls.add(marketingNorth);

    const qaNorth = buildAcousticGlassWall(mats, geos, 10.4, 2.35, { offset: -1.4, width: 2.6 });
    qaNorth.position.set(11.3, 0, 1.8);
    walls.add(qaNorth);

    const divDesMkt = buildAcousticGlassWall(mats, geos, 9.6, 2.35, { offset: -0.6, width: 2.4 });
    divDesMkt.rotation.y = Math.PI / 2;
    divDesMkt.position.set(-5.5, 0, 6.6);
    walls.add(divDesMkt);

    const divMktQa = buildAcousticGlassWall(mats, geos, 9.6, 2.35, { offset: -0.6, width: 2.4 });
    divMktQa.rotation.y = Math.PI / 2;
    divMktQa.position.set(5.8, 0, 6.6);
    walls.add(divMktQa);

    scene.add(walls);

    // Subtle flush architectural signage plaques
    const addRoomPlate = (id: string, x: number, z: number, widthM = 3.8) => {
      const tex = textures.roomPlates[id];
      if (!tex) return;
      const pMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      extraMats.push(pMat);
      const plate = new THREE.Mesh(
        geos.track(new THREE.PlaneGeometry(widthM, widthM * (88 / 512))),
        pMat
      );
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(x, 0.032, z);
      scene.add(plate);
    };
    addRoomPlate('executive', -12.4, -2.15, 3.8);
    addRoomPlate('engineering', 11.4, -2.15, 3.8);
    addRoomPlate('design', -10.8, 11.1, 3.8);
    addRoomPlate('marketing', 0.4, 11.1, 3.8);
    addRoomPlate('qa', 11.2, 11.1, 3.6);

    // 3. Populate All 5 Rooms with Realistic Grounded Furniture & Props
    const execTable = buildExecutiveConferenceTable(mats, geos);
    execTable.position.set(-9.2, 0, -5.5);
    scene.add(execTable);

    const execKanbanWall = buildWallDisplay(mats, geos, mats.kanbanScreenMat, 3.8, 1.72, true);
    execKanbanWall.position.set(-9.2, 0, -10.95);
    scene.add(execKanbanWall);

    const protoWorkbench = buildPrototypeWorkbench(mats, geos);
    protoWorkbench.group.position.set(7.4, 0, -5.5);
    scene.add(protoWorkbench.group);

    const allServerLeds: Array<{ mat: THREE.MeshStandardMaterial; phase: number }> = [];
    for (let i = 0; i < 4; i++) {
      const cabinet = buildServerCabinet(mats, geos);
      cabinet.group.position.set(5.2 + i * 1.4, 0, -10.55);
      scene.add(cabinet.group);
      cabinet.leds.forEach((l) => {
        allServerLeds.push(l);
        extraMats.push(l.mat);
      });
    }

    const designTvWall = buildWallDisplay(mats, geos, mats.designScreenMat, 3.6, 1.64, true);
    designTvWall.rotation.y = Math.PI / 2;
    designTvWall.position.set(-16.1, 0, 7.6);
    scene.add(designTvWall);

    const swatchBoard = buildColorSwatchBoard(mats, geos);
    swatchBoard.position.set(-10.8, 0, 3.2);
    swatchBoard.rotation.y = 0.24;
    scene.add(swatchBoard);

    const marketingTv = buildWallDisplay(mats, geos, mats.marketingScreenMat, 3.9, 1.74, true);
    marketingTv.position.set(0.4, 0, 2.55);
    scene.add(marketingTv);

    const qaBench = buildQaTestBench(mats, geos);
    qaBench.group.position.set(11.3, 0, 6.7);
    scene.add(qaBench.group);
    qaBench.deviceLeds.forEach((l) => extraMats.push(l.mat));

    const qaTv = buildWallDisplay(mats, geos, mats.qaScreenMat, 3.4, 1.56, false);
    qaTv.position.set(11.6, 0, 2.45);
    scene.add(qaTv);

    const coffeeStation = buildCoffeeStation(mats, geos);
    coffeeStation.position.set(...COFFEE_STATION_POS);
    scene.add(coffeeStation);

    const planterSpots: Array<[number, number]> = [
      [-15.6, -10.6],
      [-3.1, -10.6],
      [15.6, -10.6],
      [-15.6, 2.8],
      [-4.6, 10.6],
      [15.6, 10.6],
      [-2.8, 0.15],
      [3.2, 0.15],
    ];
    planterSpots.forEach(([px, pz], idx) => {
      const p = buildPlanter(mats, geos, idx * 0.9);
      p.position.set(px, 0, pz);
      scene.add(p);
    });

    // 4. Build All 10 Workstations + Articulated Autonomous Employees
    const employeeRigs: Record<string, CharacterRig> = {};
    const rayTargets: THREE.Object3D[] = [];
    const hitInvisibleMat = new THREE.MeshBasicMaterial({ visible: false });
    extraMats.push(hitInvisibleMat);

    const screenByDept = {
      executive: mats.kanbanScreenMat,
      engineering: mats.codeScreenMat,
      design: mats.designScreenMat,
      marketing: mats.marketingScreenMat,
      qa: mats.qaScreenMat,
    };

    const empHitGeo = geos.track(new THREE.CylinderGeometry(0.55, 0.55, 1.9, 8));

    EMPLOYEES.forEach((emp, idx) => {
      const isDesign = emp.departmentId === 'design';
      const isExec = emp.departmentId === 'executive';
      const ws = buildWorkstation(mats, geos, screenByDept[emp.departmentId], {
        dualMonitors: !isDesign,
        withDrawingTablet: isDesign,
        woodTop: isExec || isDesign,
      });
      ws.position.set(...emp.deskPos);
      ws.rotation.y = emp.deskRotY;
      scene.add(ws);

      const rig = buildEmployeeCharacter(emp, mats, geos, idx * 1.15);
      rig.root.position.set(...emp.chairPos);
      rig.root.rotation.y = emp.deskRotY + Math.PI;
      scene.add(rig.root);
      employeeRigs[emp.id] = rig;

      const hitMesh = new THREE.Mesh(empHitGeo, hitInvisibleMat);
      hitMesh.position.y = 0.95;
      hitMesh.userData.meta = {
        kind: 'employee',
        id: emp.id,
        label: `${emp.name} · ${emp.role}`,
      } satisfies RayMeta;
      rig.root.add(hitMesh);
      rayTargets.push(hitMesh);
    });

    // Room click hit pads
    DEPARTMENTS.forEach((dept) => {
      const pad = new THREE.Mesh(
        geos.track(new THREE.BoxGeometry(dept.bounds.w, 0.14, dept.bounds.d)),
        hitInvisibleMat
      );
      pad.position.set(dept.bounds.x, 0.07, dept.bounds.z);
      pad.userData.meta = {
        kind: 'department',
        id: dept.id,
        label: `${dept.roomLabel} · ${dept.subtitle}`,
      } satisfies RayMeta;
      scene.add(pad);
      rayTargets.push(pad);
    });

    // Subtle understated architectural floor focus ring (shown ONLY on active hover/selection)
    const ringGeo = geos.track(new THREE.RingGeometry(0.86, 0.96, 36));
    const selectionRingMat = new THREE.MeshBasicMaterial({
      color: '#d4a36a',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hoverRingMat = new THREE.MeshBasicMaterial({
      color: '#e2e8f0',
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    extraMats.push(selectionRingMat, hoverRingMat);

    const selectionRing = new THREE.Mesh(ringGeo, selectionRingMat);
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.042;
    selectionRing.visible = false;
    scene.add(selectionRing);

    const hoverRing = new THREE.Mesh(ringGeo, hoverRingMat);
    hoverRing.rotation.x = -Math.PI / 2;
    hoverRing.position.y = 0.038;
    hoverRing.visible = false;
    scene.add(hoverRing);

    // 5. Camera Focus Transitions + WASD / Arrow Keyboard Panning
    let isFocusing = false;
    let zoomGoal = initGoal.zoom;
    _targetGoal.set(...initGoal.target);

    const applyActiveRoomBorders = () => {
      const currentActiveDept = activeDeptRef.current;
      DEPARTMENTS.forEach((dept) => {
        const border = roomActiveBorders[dept.id];
        if (border) border.visible = currentActiveDept === dept.id;
      });
    };

    focusTriggerRef.current = (goal: CameraFocusGoal) => {
      _targetGoal.set(...goal.target);
      zoomGoal = goal.zoom;
      if (isSoftwareGl) {
        _tmpVec.subVectors(camera.position, controls.target);
        controls.target.copy(_targetGoal);
        camera.position.copy(controls.target).add(_tmpVec);
        camera.zoom = zoomGoal;
        camera.updateProjectionMatrix();
        controls.update();
        isFocusing = false;
        applyActiveRoomBorders();
        renderFrame();
      } else {
        isFocusing = true;
      }
    };

    syncOverlayStateRef.current = () => {
      applyActiveRoomBorders();
      if (isSoftwareGl) {
        renderFrame();
      } else {
        updateProjectedOverlays(simStateRef.current);
      }
    };

    const onControlStart = () => {
      isFocusing = false;
      onUserCameraInteractRef.current?.();
    };
    controls.addEventListener('start', onControlStart);

    const pressedKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        pressedKeys.add(k);
        isFocusing = false;
        onUserCameraInteractRef.current?.();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // 6. Pointer Picking (Employee priority over Room)
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;
    let lastHoverTime = 0;

    const pickPointer = (ev: PointerEvent): { meta: RayMeta; x: number; z: number; scale: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);

      const hits = raycaster.intersectObjects(rayTargets, false);
      if (hits.length === 0) return null;

      const empHit = hits.find((h) => (h.object.userData.meta as RayMeta | undefined)?.kind === 'employee');
      const chosen = empHit ?? hits[0];
      const meta = chosen.object.userData.meta as RayMeta | undefined;
      if (!meta) return null;

      if (meta.kind === 'employee') {
        chosen.object.getWorldPosition(_tmpVec);
        return { meta, x: _tmpVec.x, z: _tmpVec.z, scale: 0.7 };
      }
      const dept = DEPARTMENTS.find((d) => d.id === meta.id);
      return {
        meta,
        x: dept ? dept.floorCenter[0] : chosen.point.x,
        z: dept ? dept.floorCenter[2] : chosen.point.z,
        scale: 3.4,
      };
    };

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      const picked = pickPointer(ev);
      if (picked) {
        onSelectRef.current({ kind: picked.meta.kind, id: picked.meta.id } as InspectionSelection);
      }
    };
    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 60) return;
      lastHoverTime = now;
      const picked = pickPointer(ev);
      if (picked) {
        hoverRing.position.set(picked.x, 0.038, picked.z);
        hoverRing.scale.set(picked.scale, picked.scale, 1);
        hoverRing.visible = true;
        renderer.domElement.style.cursor = 'pointer';
        onHoverRef.current?.(picked.meta.label);
      } else {
        hoverRing.visible = false;
        renderer.domElement.style.cursor = 'grab';
        onHoverRef.current?.(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // 7. Projected 3D -> 2D Floating Room Headers & Staff Status Bubbles (zero React re-renders)
    const lastRoomPctCache: Record<string, string> = {};
    const lastEmpStatusCache: Record<string, string> = {};

    const updateProjectedOverlays = (sim: SimulationState) => {
      const visible = showOverlaysRef.current && sim.initialized;
      const isMobile = viewportW < 640;
      const sel = selectionRef.current;
      const topSafe = isMobile ? 128 : 114;
      const bottomSafe = viewportH - (isMobile ? 112 : 76);
      const rightSafe = !isMobile && sel ? viewportW - 392 : viewportW - 18;
      const leftSafe = 18;

      // Project 5 Room Header Labels
      const headerHalfPad = isMobile ? 104 : 108;
      const clampedLeft = Math.min(viewportW / 2, leftSafe + headerHalfPad);
      const clampedRight = Math.max(clampedLeft, rightSafe - headerHalfPad);

      DEPARTMENTS.forEach((dept) => {
        const el = roomHeaderElRefs.current[dept.id];
        if (!el) return;

        const isActive = activeDeptRef.current === dept.id;
        const isSelectedDept = sel?.kind === 'department' && sel.id === dept.id;
        el.dataset.active = isActive ? 'true' : 'false';
        el.dataset.selected = isSelectedDept ? 'true' : 'false';

        const pctText = `${sim.departmentProgress[dept.id]}%`;
        if (lastRoomPctCache[dept.id] !== pctText) {
          lastRoomPctCache[dept.id] = pctText;
          const pctEl = roomPctElRefs.current[dept.id];
          if (pctEl) pctEl.textContent = pctText;
        }
        const activeTag = roomActiveTagRefs.current[dept.id];
        if (activeTag) {
          activeTag.style.display = isActive ? 'inline-flex' : 'none';
        }

        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        const anchor = ROOM_HEADER_ANCHORS[dept.id];
        _projVec.set(anchor[0], anchor[1], anchor[2]).project(camera);
        const rawSx = (_projVec.x * 0.5 + 0.5) * viewportW;
        const rawSy = (-_projVec.y * 0.5 + 0.5) * viewportH;

        const isHighlighted = isActive || isSelectedDept;
        const inBounds = isHighlighted
          ? _projVec.z < 1 &&
            rawSx >= -120 &&
            rawSx <= viewportW + 120 &&
            rawSy >= topSafe - 56 &&
            rawSy <= bottomSafe + 56
          : _projVec.z < 1 &&
            rawSx >= clampedLeft &&
            rawSx <= clampedRight &&
            rawSy >= topSafe &&
            rawSy <= bottomSafe;

        if (!inBounds || (isMobile && !isHighlighted && camera.zoom > 1.2)) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        const sx = isHighlighted
          ? THREE.MathUtils.clamp(rawSx, clampedLeft, clampedRight)
          : rawSx;
        const sy = isHighlighted
          ? THREE.MathUtils.clamp(rawSy, topSafe, bottomSafe)
          : rawSy;

        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = isHighlighted ? '1' : '0.84';
        el.style.pointerEvents = 'auto';
      });

      // Project 10 Staff Status Bubbles
      const bubbleHalfPad = isMobile ? 66 : 74;
      const bubbleLeft = Math.min(viewportW / 2, leftSafe + bubbleHalfPad);
      const bubbleRight = Math.max(bubbleLeft, rightSafe - bubbleHalfPad);

      EMPLOYEES.forEach((spec) => {
        const el = empBubbleElRefs.current[spec.id];
        const rig = employeeRigs[spec.id];
        const runtime = sim.employees[spec.id];
        if (!el || !rig || !runtime) return;

        const isSelectedEmp = sel?.kind === 'employee' && sel.id === spec.id;
        const isInSelectedDept = sel?.kind === 'department' && sel.id === spec.departmentId;
        const isInActiveDept = activeDeptRef.current === spec.departmentId;
        el.dataset.active = isInActiveDept || isSelectedEmp ? 'true' : 'false';

        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        // On mobile viewports, display staff bubbles only for the active/selected room to stay crisp & uncluttered
        if (isMobile && !isInActiveDept && !isSelectedEmp && !isInSelectedDept) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        _projVec
          .set(rig.root.position.x, rig.root.position.y + 2.02, rig.root.position.z)
          .project(camera);
        const rawSx = (_projVec.x * 0.5 + 0.5) * viewportW;
        const rawSy = (-_projVec.y * 0.5 + 0.5) * viewportH;

        const inBounds =
          _projVec.z < 1 &&
          rawSx >= leftSafe + 24 &&
          rawSx <= rightSafe - 24 &&
          rawSy >= topSafe + 20 &&
          rawSy <= bottomSafe - 8;

        if (!inBounds) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        const sx = THREE.MathUtils.clamp(rawSx, bubbleLeft, bubbleRight);
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${rawSy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = isSelectedEmp || isInActiveDept || isInSelectedDept ? '1' : '0.78';
        el.style.pointerEvents = 'auto';

        if (lastEmpStatusCache[spec.id] !== runtime.shortStatus) {
          lastEmpStatusCache[spec.id] = runtime.shortStatus;
          const statusEl = empStatusElRefs.current[spec.id];
          if (statusEl) statusEl.textContent = runtime.shortStatus;
        }
      });
    };

    // 8. Render & Resize Handler
    const renderFrame = () => {
      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      updateProjectedOverlays(simStateRef.current);
    };

    const handleResize = () => {
      viewportW = container.clientWidth || window.innerWidth;
      viewportH = container.clientHeight || window.innerHeight;
      const nextAspect = viewportW / Math.max(1, viewportH);
      const frustum = getFrustumSize(viewportW, viewportH);
      camera.left = (-frustum * nextAspect) / 2;
      camera.right = (frustum * nextAspect) / 2;
      camera.top = frustum / 2;
      camera.bottom = -frustum / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(viewportW, viewportH);
      if (composer && bloomPass) {
        composer.setSize(viewportW, viewportH);
        bloomPass.setSize(viewportW, viewportH);
      }
      renderFrame();
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 9. Main Animation Loop (paced with fence-sync afterDraw on Software WebGL)
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let lastScreenUpdate = 0;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync =
          typeof gl.fenceSync === 'function'
            ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
            : null;
        if (sync) {
          gl.flush();
          const poll = () => {
            if (disposed) {
              gl.deleteSync(sync);
              return;
            }
            const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              timerId = window.setTimeout(poll, 8);
            } else {
              gl.deleteSync(sync);
              timerId = window.setTimeout(cb, 120);
            }
          };
          timerId = window.setTimeout(poll, 8);
        } else {
          timerId = window.setTimeout(cb, 180);
        }
      } else {
        rafId = window.requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;
      const sim = simStateRef.current;

      // Keyboard WASD / Arrow panning
      if (pressedKeys.size > 0) {
        const panSpeed = (14 / Math.max(0.6, camera.zoom)) * dt;
        camera.getWorldDirection(_forward);
        _forward.y = 0;
        _forward.normalize();
        _right.crossVectors(_forward, THREE.Object3D.DEFAULT_UP).normalize();
        _panDelta.set(0, 0, 0);
        if (pressedKeys.has('w') || pressedKeys.has('arrowup')) _panDelta.addScaledVector(_forward, panSpeed);
        if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) _panDelta.addScaledVector(_forward, -panSpeed);
        if (pressedKeys.has('d') || pressedKeys.has('arrowright')) _panDelta.addScaledVector(_right, panSpeed);
        if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) _panDelta.addScaledVector(_right, -panSpeed);

        controls.target.add(_panDelta);
        camera.position.add(_panDelta);
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -18, 18);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -14, 14);
      }

      // Smooth damped camera focus & zoom
      if (isFocusing) {
        const lerpA = isSoftwareGl ? 1 : 1 - Math.exp(-5.8 * dt);
        _tmpVec.subVectors(camera.position, controls.target);
        controls.target.lerp(_targetGoal, lerpA);
        camera.position.copy(controls.target).add(_tmpVec);
        camera.zoom = THREE.MathUtils.lerp(camera.zoom, zoomGoal, lerpA);
        camera.updateProjectionMatrix();

        if (
          isSoftwareGl ||
          (controls.target.distanceTo(_targetGoal) < 0.04 &&
            Math.abs(camera.zoom - zoomGoal) < 0.01)
        ) {
          isFocusing = false;
        }
      }

      controls.update();

      // Subtle architectural lighting & brushed-brass floor border highlight for currently active room
      const currentActiveDept = activeDeptRef.current;
      DEPARTMENTS.forEach((dept) => {
        const isActive = currentActiveDept === dept.id;
        const border = roomActiveBorders[dept.id];
        if (border) border.visible = isActive;
        const rl = roomLights[dept.id];
        if (rl) {
          const targetIntensity = isActive ? rl.base + 0.65 : rl.base * 0.92;
          rl.light.intensity = THREE.MathUtils.lerp(rl.light.intensity, targetIntensity, 1 - Math.exp(-4 * dt));
        }
      });

      // Throttled realistic LCD/TV screen updates
      if (now - lastScreenUpdate > (isSoftwareGl ? 650 : 140)) {
        lastScreenUpdate = now;
        textures.updateAnimatedScreens(
          t,
          sim.currentStage,
          sim.ventureName,
          sim.metrics.marketingActive,
          sim.metrics.testsPassing / Math.max(1, sim.metrics.testsTotal)
        );
      }

      // Room 2: Physical 3D Satellite/Drone Model assembling cleanly on workbench turntable
      protoWorkbench.turntable.rotation.y = t * 0.28;
      const unlocked = sim.metrics.prototypePieces;
      protoWorkbench.pieces.forEach((p, idx) => {
        if (idx < unlocked) {
          p.mesh.visible = true;
          p.mesh.position.lerp(p.targetPos, 1 - Math.exp(-5 * dt));
        } else {
          p.mesh.visible = false;
          p.mesh.position.copy(p.stagingPos);
        }
      });

      // Room 2: Subtle server cabinet status LED blinks (no neon glare)
      allServerLeds.forEach((led) => {
        led.mat.emissiveIntensity = Math.sin(t * 4.5 + led.phase) > -0.2 ? 0.65 : 0.14;
      });

      // Room 5: QA Hardware Test Rig phones/tablets status screens
      const passCount = Math.round(
        (sim.metrics.testsPassing / Math.max(1, sim.metrics.testsTotal)) * qaBench.deviceLeds.length
      );
      qaBench.deviceLeds.forEach((dev, idx) => {
        const isGreen = idx < passCount;
        dev.mat.color.set(isGreen ? '#10b981' : '#d97706');
        dev.mat.emissive.set(isGreen ? '#10b981' : '#d97706');
        dev.mat.emissiveIntensity = isGreen ? 0.52 : 0.62;
      });

      // Update All 10 Articulated Employees
      EMPLOYEES.forEach((spec) => {
        const runtime = sim.employees[spec.id];
        const rig = employeeRigs[spec.id];
        if (!runtime || !rig) return;

        const moveLerp = 1 - Math.exp(-8 * dt);
        rig.root.position.x = THREE.MathUtils.lerp(rig.root.position.x, runtime.worldPos[0], moveLerp);
        rig.root.position.z = THREE.MathUtils.lerp(rig.root.position.z, runtime.worldPos[2], moveLerp);

        let dYaw = runtime.facingY - rig.root.rotation.y;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        rig.root.rotation.y += dYaw * moveLerp;

        const p = rig.phase;
        if (runtime.activity === 'typing') {
          rig.bodyGroup.position.y = -0.22;
          rig.leftHip.rotation.x = -1.42;
          rig.rightHip.rotation.x = -1.42;
          rig.leftKnee.rotation.x = 1.42;
          rig.rightKnee.rotation.x = 1.42;

          rig.torso.rotation.x = 0.08 + Math.sin(t * 1.9 + p) * 0.025;
          rig.head.rotation.y = Math.sin(t * 0.85 + p) * 0.24;
          rig.head.rotation.x = 0.06;

          rig.leftShoulder.rotation.x = -0.68;
          rig.rightShoulder.rotation.x = -0.68;
          rig.leftElbow.rotation.x = -1.05 + Math.sin(t * 9.5 + p) * 0.14;
          rig.rightElbow.rotation.x = -1.05 + Math.cos(t * 10.2 + p) * 0.14;
        } else if (runtime.activity === 'walking') {
          const stride = Math.sin(t * 7.5 + p);
          rig.bodyGroup.position.y = Math.abs(Math.cos(t * 7.5 + p)) * 0.04;
          rig.leftHip.rotation.x = stride * 0.52;
          rig.rightHip.rotation.x = -stride * 0.52;
          rig.leftKnee.rotation.x = Math.max(0, -stride * 0.55);
          rig.rightKnee.rotation.x = Math.max(0, stride * 0.55);

          rig.torso.rotation.x = 0.04;
          rig.head.rotation.y = Math.sin(t * 1.4 + p) * 0.08;
          rig.head.rotation.x = 0;

          rig.leftShoulder.rotation.x = -stride * 0.42;
          rig.rightShoulder.rotation.x = stride * 0.42;
          rig.leftElbow.rotation.x = -0.22;
          rig.rightElbow.rotation.x = -0.22;
        } else {
          rig.bodyGroup.position.y = 0;
          rig.leftHip.rotation.x = 0;
          rig.rightHip.rotation.x = 0;
          rig.leftKnee.rotation.x = 0;
          rig.rightKnee.rotation.x = 0;

          rig.torso.rotation.x = Math.sin(t * 1.4 + p) * 0.03;
          rig.head.rotation.y = Math.sin(t * 1.2 + p) * 0.2;
          rig.head.rotation.x = -0.05;

          rig.leftShoulder.rotation.x = -0.5 + Math.sin(t * 2.8 + p) * 0.25;
          rig.rightShoulder.rotation.x = -0.85 + Math.cos(t * 3.2 + p) * 0.32;
          rig.leftElbow.rotation.x = -0.75;
          rig.rightElbow.rotation.x = -0.95 + Math.sin(t * 3.8 + p) * 0.2;
        }
      });

      // Selection indicator tracking
      const sel = selectionRef.current;
      if (sel) {
        if (sel.kind === 'employee') {
          const rig = employeeRigs[sel.id];
          if (rig) {
            selectionRing.position.set(rig.root.position.x, 0.045, rig.root.position.z);
            selectionRing.scale.set(0.74, 0.74, 1);
            selectionRing.visible = true;
          }
        } else {
          const dept = DEPARTMENTS.find((d) => d.id === sel.id);
          if (dept) {
            selectionRing.position.set(dept.floorCenter[0], 0.042, dept.floorCenter[2]);
            selectionRing.scale.set(3.5, 3.5, 1);
            selectionRing.visible = true;
          }
        }
      } else {
        selectionRing.visible = false;
      }

      renderFrame();
      afterDraw(tick);
    };

    renderFrame();
    afterDraw(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      composer?.dispose();
      envTarget.dispose();
      geos.dispose();
      mats.dispose();
      extraMats.forEach((m) => m.dispose());
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simStateRef]);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#16191f] text-slate-300 px-6">
        <div className="glass-surface rounded-2xl p-8 max-w-md text-center space-y-2">
          <h2 className="text-lg font-semibold text-white">3D Viewport Unavailable</h2>
          <p className="text-sm text-slate-400">
            WebGL is unavailable in this browser session. Please enable hardware acceleration to view the studio.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <div
        ref={mountRef}
        data-testid="isometric-office-viewport"
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 2.5D Isometric Architectural Startup Office"
      />

      {/* Projected 3D-Anchored Room Headers & Floating Staff Status Bubbles */}
      <div
        data-testid="scene-floating-overlays"
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      >
        {DEPARTMENTS.map((dept) => (
          <button
            key={dept.id}
            ref={(el) => {
              roomHeaderElRefs.current[dept.id] = el;
            }}
            type="button"
            data-testid={`room-header-${dept.id}`}
            data-active="false"
            data-selected="false"
            onClick={() => onSelect({ kind: 'department', id: dept.id })}
            style={{ opacity: 0, willChange: 'transform' }}
            className="absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold tracking-tight text-slate-100 bg-[#181d25]/92 hover:bg-[#232a36] border border-white/15 data-[active=true]:border-amber-300/65 data-[active=true]:bg-[#1f242e]/96 data-[selected=true]:border-white/50 shadow-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: dept.accentHex }}
            />
            <span>{dept.roomLabel}</span>
            <span
              ref={(el) => {
                roomPctElRefs.current[dept.id] = el;
              }}
              className="font-mono text-[10px] text-slate-300 tabular-nums"
            >
              0%
            </span>
            <span
              ref={(el) => {
                roomActiveTagRefs.current[dept.id] = el;
              }}
              style={{ display: 'none' }}
              className="items-center rounded px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-amber-300/20 text-amber-200"
            >
              Active
            </span>
          </button>
        ))}

        {EMPLOYEES.map((emp) => {
          const dept = DEPARTMENTS.find((d) => d.id === emp.departmentId);
          const firstName = emp.name.split(' ')[0];
          return (
            <button
              key={emp.id}
              ref={(el) => {
                empBubbleElRefs.current[emp.id] = el;
              }}
              type="button"
              data-testid={`staff-bubble-${emp.id}`}
              data-active="false"
              onClick={() => onSelect({ kind: 'employee', id: emp.id })}
              style={{ opacity: 0, willChange: 'transform' }}
              className="absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium text-slate-100 bg-[#141922]/90 hover:bg-[#1f2735] border border-white/14 data-[active=true]:border-amber-300/50 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: dept?.accentHex ?? '#d97706' }}
              />
              <span className="text-slate-400 font-semibold hidden sm:inline">{firstName}:</span>
              <span
                ref={(el) => {
                  empStatusElRefs.current[emp.id] = el;
                }}
                className="text-slate-100"
              >
                {emp.shortStatusByStage.idea}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
