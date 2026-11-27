import * as THREE from 'three';
import type { OfficeTextureSet } from './dynamicTextures';

export interface OfficeMaterialLibrary {
  floorSlate: THREE.MeshStandardMaterial;
  floorWood: THREE.MeshStandardMaterial;
  slabSide: THREE.MeshStandardMaterial;
  outerBackdrop: THREE.MeshStandardMaterial;
  aluminumFrame: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  darkAnodized: THREE.MeshStandardMaterial;
  warmWalnut: THREE.MeshStandardMaterial;
  lightOak: THREE.MeshStandardMaterial;
  deskSurface: THREE.MeshStandardMaterial;
  esdMat: THREE.MeshStandardMaterial;
  acousticGlass: THREE.MeshStandardMaterial;
  tableGlass: THREE.MeshStandardMaterial;
  chairFabric: THREE.MeshStandardMaterial;
  ceramicWhite: THREE.MeshStandardMaterial;
  planterStone: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  warmBrass: THREE.MeshStandardMaterial;
  warmLampBulb: THREE.MeshStandardMaterial;
  solarPanelBlue: THREE.MeshStandardMaterial;
  carbonFiber: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  codeScreenMat: THREE.MeshStandardMaterial;
  designScreenMat: THREE.MeshStandardMaterial;
  marketingScreenMat: THREE.MeshStandardMaterial;
  qaScreenMat: THREE.MeshStandardMaterial;
  kanbanScreenMat: THREE.MeshStandardMaterial;
  getFlatColor: (hexNum: number, roughness?: number, metalness?: number) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createOfficeMaterials(
  textures: OfficeTextureSet,
  isSoftwareGl: boolean
): OfficeMaterialLibrary {
  const tracked: THREE.Material[] = [];
  const track = <T extends THREE.Material>(mat: T): T => {
    tracked.push(mat);
    return mat;
  };

  // Matte honed dark slate architectural stone tiles
  const floorSlate = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.floorSlateAlbedo,
      bumpMap: isSoftwareGl ? null : textures.floorSlateBump,
      bumpScale: 0.014,
      roughness: 0.72,
      metalness: 0.08,
      envMapIntensity: 0.45,
    })
  );

  // Warm satin smoked-walnut architectural wood flooring
  const floorWood = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.floorWoodAlbedo,
      bumpMap: isSoftwareGl ? null : textures.floorWoodBump,
      bumpScale: 0.012,
      roughness: 0.58,
      metalness: 0.04,
      envMapIntensity: 0.48,
    })
  );

  const slabSide = track(
    new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.65,
      metalness: 0.18,
    })
  );

  const outerBackdrop = track(
    new THREE.MeshStandardMaterial({
      color: 0x16191f,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.08,
    })
  );

  const aluminumFrame = track(
    new THREE.MeshStandardMaterial({
      color: 0x353b45,
      roughness: 0.36,
      metalness: 0.72,
      envMapIntensity: 0.95,
    })
  );

  const brushedSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xbec5ce,
      roughness: 0.28,
      metalness: 0.86,
      envMapIntensity: 1.15,
    })
  );

  const darkAnodized = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e222a,
      roughness: 0.38,
      metalness: 0.62,
      envMapIntensity: 0.85,
    })
  );

  const warmWalnut = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c402c,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.42,
    })
  );

  const lightOak = track(
    new THREE.MeshStandardMaterial({
      color: 0xa6835c,
      roughness: 0.6,
      metalness: 0.03,
      envMapIntensity: 0.38,
    })
  );

  const deskSurface = track(
    new THREE.MeshStandardMaterial({
      color: 0x343942,
      roughness: 0.58,
      metalness: 0.08,
      envMapIntensity: 0.45,
    })
  );

  const esdMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x293b47,
      roughness: 0.82,
      metalness: 0.04,
    })
  );

  // Clean architectural acoustic glass partitions (realistic subtle daylight tint, zero neon)
  const acousticGlass: THREE.MeshStandardMaterial = track(
    isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0xd6e2ec,
          metalness: 0.12,
          roughness: 0.1,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xdbe7f0,
          metalness: 0.02,
          roughness: 0.08,
          transmission: 0.86,
          transparent: true,
          opacity: 0.94,
          ior: 1.5,
          thickness: 0.12,
          clearcoat: 0.85,
          clearcoatRoughness: 0.08,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
  );

  // Tempered architectural conference table glass
  const tableGlass: THREE.MeshStandardMaterial = track(
    isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0xcbd9e6,
          metalness: 0.18,
          roughness: 0.12,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xd8e6f0,
          metalness: 0.04,
          roughness: 0.08,
          transmission: 0.72,
          transparent: true,
          opacity: 0.92,
          ior: 1.52,
          thickness: 0.18,
          clearcoat: 1.0,
        })
  );

  const chairFabric = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c323c,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const ceramicWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xebe6de,
      roughness: 0.34,
      metalness: 0.04,
    })
  );

  const planterStone = track(
    new THREE.MeshStandardMaterial({
      color: 0x4b4e54,
      roughness: 0.84,
      metalness: 0.04,
    })
  );

  const foliage = track(
    new THREE.MeshStandardMaterial({
      color: 0x3a6b4c,
      roughness: 0.72,
      metalness: 0.02,
    })
  );

  const warmBrass = track(
    new THREE.MeshStandardMaterial({
      color: 0xc79e63,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.1,
    })
  );

  const warmLampBulb = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff1dc,
      emissive: 0xffdfba,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    })
  );

  const solarPanelBlue = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.22,
      metalness: 0.55,
      envMapIntensity: 1.0,
    })
  );

  const carbonFiber = track(
    new THREE.MeshStandardMaterial({
      color: 0x262a33,
      roughness: 0.36,
      metalness: 0.42,
    })
  );

  const contactShadow = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );

  // Natural LCD/OLED office display brightness (crisp readability, zero bloom bleed)
  const makeDisplayMat = (tex: THREE.CanvasTexture, emissiveIntensity = 0.68) =>
    track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity,
        roughness: 0.22,
        metalness: 0.04,
      })
    );

  const codeScreenMat = makeDisplayMat(textures.codeScreen.texture, 0.72);
  const designScreenMat = makeDisplayMat(textures.designScreen.texture, 0.66);
  const marketingScreenMat = makeDisplayMat(textures.marketingScreen.texture, 0.68);
  const qaScreenMat = makeDisplayMat(textures.qaScreen.texture, 0.68);
  const kanbanScreenMat = makeDisplayMat(textures.kanbanScreen.texture, 0.64);

  const flatCache: Record<string, THREE.MeshStandardMaterial> = {};
  const getFlatColor = (hexNum: number, roughness = 0.78, metalness = 0.04) => {
    const key = `${hexNum}_${roughness}_${metalness}`;
    if (!flatCache[key]) {
      flatCache[key] = track(
        new THREE.MeshStandardMaterial({
          color: hexNum,
          roughness,
          metalness,
        })
      );
    }
    return flatCache[key];
  };

  return {
    floorSlate,
    floorWood,
    slabSide,
    outerBackdrop,
    aluminumFrame,
    brushedSteel,
    darkAnodized,
    warmWalnut,
    lightOak,
    deskSurface,
    esdMat,
    acousticGlass,
    tableGlass,
    chairFabric,
    ceramicWhite,
    planterStone,
    foliage,
    warmBrass,
    warmLampBulb,
    solarPanelBlue,
    carbonFiber,
    contactShadow,
    codeScreenMat,
    designScreenMat,
    marketingScreenMat,
    qaScreenMat,
    kanbanScreenMat,
    getFlatColor,
    dispose() {
      tracked.forEach((m) => m.dispose());
    },
  };
}
