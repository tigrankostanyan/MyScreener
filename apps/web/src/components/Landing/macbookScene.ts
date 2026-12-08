import type * as ThreeTypes from 'three';
import type { RoomEnvironment as RoomEnvironmentType } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { RoundedBoxGeometry as RoundedBoxGeometryType } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Locale } from '@/i18n';
import {
  createBackdropTextTexture,
  createDashboardWindowCanvas,
  createKeyboardTexture,
  createSpeakerGrilleTexture,
} from './macbookTextures';

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function createRoundedRectGeometry(
  THREE: typeof ThreeTypes,
  width: number,
  height: number,
  radius: number
): ThreeTypes.ShapeGeometry {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uvs[i * 2] = (px - x) / width;
    uvs[i * 2 + 1] = (py - y) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

function createNotchGeometry(
  THREE: typeof ThreeTypes,
  width: number,
  height: number,
  bottomRadius: number
): ThreeTypes.ShapeGeometry {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(bottomRadius, width / 2, height);

  const shape = new THREE.Shape();
  shape.moveTo(x, y + height);
  shape.lineTo(x + width, y + height);
  shape.lineTo(x + width, y + r);
  shape.quadraticCurveTo(x + width, y, x + width - r, y);
  shape.lineTo(x + r, y);
  shape.quadraticCurveTo(x, y, x, y + r);
  shape.closePath();

  return new THREE.ShapeGeometry(shape, 12);
}

function createGlowTexture(THREE: typeof ThreeTypes): ThreeTypes.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 16, 256, 256, 256);
    grad.addColorStop(0, 'rgba(36, 196, 232, 0.30)');
    grad.addColorStop(0.45, 'rgba(22, 143, 214, 0.11)');
    grad.addColorStop(1, 'rgba(3, 5, 10, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface MacBookSceneHandle {
  scene: ThreeTypes.Scene;
  camera: ThreeTypes.PerspectiveCamera;
  renderer: ThreeTypes.WebGLRenderer;
  laptopGroup: ThreeTypes.Group;
  lidPivot: ThreeTypes.Group;
  screenGlowLight: ThreeTypes.PointLight;
  dashTex: ThreeTypes.CanvasTexture;
  drawDash: (t: number) => void;
  renderScreenRT: () => void;
  dispose: () => void;
}

export function buildMacBookScene(
  THREE: typeof ThreeTypes,
  RoomEnvironment: typeof RoomEnvironmentType,
  RoundedBoxGeometry: typeof RoundedBoxGeometryType,
  container: HTMLDivElement,
  locale: Locale
): MacBookSceneHandle {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  camera.position.set(0, 1.35, 6.6);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.52;

  const keyLight = new THREE.DirectionalLight('#dceeff', 1.35);
  keyLight.position.set(4.0, 6.0, 3.8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#24c4e8', 1.35);
  rimLight.position.set(-4.5, 3.2, -3.6);
  scene.add(rimLight);

  const rightRimLight = new THREE.DirectionalLight('#24C4E8', 0.65);
  rightRimLight.position.set(4.5, 2.2, -3.2);
  scene.add(rightRimLight);

  const fillLight = new THREE.DirectionalLight('#168FD6', 0.42);
  fillLight.position.set(-3.2, 1.4, 4.2);
  scene.add(fillLight);

  const screenGlowLight = new THREE.PointLight('#6ce0ff', 0.0, 5.5, 1.8);
  screenGlowLight.position.set(0, 1.15, -0.35);
  scene.add(screenGlowLight);

  const screenRT = new THREE.WebGLRenderTarget(1600, 1000, {
    samples: 4,
    type: THREE.UnsignedByteType,
  });
  screenRT.texture.colorSpace = THREE.SRGBColorSpace;
  screenRT.texture.anisotropy = 8;

  const screenScene = new THREE.Scene();
  screenScene.background = new THREE.Color('#03050A');

  const screenCam = new THREE.PerspectiveCamera(34, 1600 / 1000, 0.1, 40);
  screenCam.position.set(0, 0.06, 5.25);
  screenCam.lookAt(0, -0.02, 0);

  const glowTex = createGlowTexture(THREE);
  const glowGeo = new THREE.PlaneGeometry(5.6, 3.6);
  const glowMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    depthWrite: false,
  });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.position.set(0, 0.18, -0.9);
  screenScene.add(glowMesh);

  const backdropTex = createBackdropTextTexture(locale);
  const backdropGeo = new THREE.PlaneGeometry(4.15, 0.675);
  const backdropMat = new THREE.MeshBasicMaterial({
    map: backdropTex,
    transparent: true,
    depthWrite: false,
  });
  const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
  backdropMesh.position.set(0, 0.66, -0.58);
  screenScene.add(backdropMesh);

  const { texture: dashTex, drawFrame: drawDash } = createDashboardWindowCanvas(locale);
  const dashW = 3.55;
  const dashH = dashW * (920 / 1600);
  const dashGeo = new THREE.PlaneGeometry(dashW, dashH);
  const dashMat = new THREE.MeshBasicMaterial({
    map: dashTex,
    transparent: true,
    toneMapped: false,
  });

  const dashPivot = new THREE.Group();
  dashPivot.position.set(0, -1.06, 0.18);
  dashPivot.rotation.x = -(26 * Math.PI) / 180;
  const dashMesh = new THREE.Mesh(dashGeo, dashMat);
  dashMesh.position.set(0, dashH * 0.5, 0);
  dashPivot.add(dashMesh);
  screenScene.add(dashPivot);

  const renderScreenRT = () => {
    const prevTarget = renderer.getRenderTarget();
    const prevTone = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(screenRT);
    renderer.render(screenScene, screenCam);
    renderer.setRenderTarget(prevTarget);
    renderer.toneMapping = prevTone;
  };
  renderScreenRT();

  const aluminumMat = new THREE.MeshPhysicalMaterial({
    color: '#2c313b',
    metalness: 0.90,
    roughness: 0.27,
    clearcoat: 0.16,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.62,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: '#0d1017',
    metalness: 0.6,
    roughness: 0.44,
    envMapIntensity: 0.35,
  });

  const trackpadMat = new THREE.MeshPhysicalMaterial({
    color: '#21262f',
    metalness: 0.72,
    roughness: 0.20,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.42,
  });

  const bezelGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#030407',
    metalness: 0.04,
    roughness: 0.24,
    clearcoat: 0.28,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.12,
  });

  const notchMat = new THREE.MeshStandardMaterial({
    color: '#020305',
    metalness: 0.04,
    roughness: 0.58,
    envMapIntensity: 0.04,
  });

  const camRingMat = new THREE.MeshStandardMaterial({
    color: '#111622',
    metalness: 0.4,
    roughness: 0.3,
    envMapIntensity: 0.25,
  });

  const camLensMat = new THREE.MeshPhysicalMaterial({
    color: '#0a1c38',
    metalness: 0.2,
    roughness: 0.12,
    clearcoat: 0.8,
    envMapIntensity: 0.5,
  });

  const keyboardTex = createKeyboardTexture();
  const keyboardMat = new THREE.MeshStandardMaterial({
    map: keyboardTex,
    roughness: 0.56,
    metalness: 0.16,
    envMapIntensity: 0.3,
  });

  const speakerTex = createSpeakerGrilleTexture();
  const speakerMat = new THREE.MeshStandardMaterial({
    map: speakerTex,
    transparent: true,
    roughness: 0.7,
    metalness: 0.2,
  });

  const screenMat = new THREE.MeshBasicMaterial({
    map: screenRT.texture,
    toneMapped: false,
  });

  const bodyW = 3.56;
  const bodyD = 2.38;
  const baseH = 0.095;
  const lidH = 2.28;
  const lidThick = 0.046;

  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(0, -0.58, 0);
  scene.add(laptopGroup);

  const baseGeo = new RoundedBoxGeometry(bodyW, baseH, bodyD, 5, 0.036);
  const baseMesh = new THREE.Mesh(baseGeo, aluminumMat);
  baseMesh.position.set(0, baseH * 0.5, 0);
  laptopGroup.add(baseMesh);

  const footGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.018, 20);
  const footCoords: [number, number][] = [
    [-bodyW * 0.4, -bodyD * 0.38],
    [bodyW * 0.4, -bodyD * 0.38],
    [-bodyW * 0.4, bodyD * 0.38],
    [bodyW * 0.4, bodyD * 0.38],
  ];
  footCoords.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, darkTrimMat);
    foot.position.set(fx, -0.004, fz);
    laptopGroup.add(foot);
  });

  const notchLipGeo = new RoundedBoxGeometry(0.54, 0.024, 0.055, 2, 0.01);
  const notchLip = new THREE.Mesh(notchLipGeo, darkTrimMat);
  notchLip.position.set(0, baseH - 0.008, bodyD * 0.5 - 0.015);
  laptopGroup.add(notchLip);

  const kbW = bodyW * 0.77;
  const kbD = bodyD * 0.47;
  const kbGeo = new THREE.PlaneGeometry(kbW, kbD);
  const kbMesh = new THREE.Mesh(kbGeo, keyboardMat);
  kbMesh.rotation.x = -Math.PI / 2;
  kbMesh.position.set(0, baseH + 0.0018, -bodyD * 0.14);
  laptopGroup.add(kbMesh);

  const spkGeo = new THREE.PlaneGeometry(0.24, kbD * 0.94);
  const leftSpk = new THREE.Mesh(spkGeo, speakerMat);
  leftSpk.rotation.x = -Math.PI / 2;
  leftSpk.position.set(-(kbW * 0.5 + 0.165), baseH + 0.002, -bodyD * 0.14);
  laptopGroup.add(leftSpk);

  const rightSpk = new THREE.Mesh(spkGeo, speakerMat);
  rightSpk.rotation.x = -Math.PI / 2;
  rightSpk.position.set(kbW * 0.5 + 0.165, baseH + 0.002, -bodyD * 0.14);
  laptopGroup.add(rightSpk);

  const tpFrameGeo = new THREE.PlaneGeometry(bodyW * 0.368, bodyD * 0.318);
  const tpFrame = new THREE.Mesh(tpFrameGeo, darkTrimMat);
  tpFrame.rotation.x = -Math.PI / 2;
  tpFrame.position.set(0, baseH + 0.0012, bodyD * 0.29);
  laptopGroup.add(tpFrame);

  const tpGeo = new THREE.PlaneGeometry(bodyW * 0.36, bodyD * 0.31);
  const tpMesh = new THREE.Mesh(tpGeo, trackpadMat);
  tpMesh.rotation.x = -Math.PI / 2;
  tpMesh.position.set(0, baseH + 0.0022, bodyD * 0.29);
  laptopGroup.add(tpMesh);

  const hingeGeo = new THREE.CylinderGeometry(0.034, 0.034, bodyW * 0.72, 20);
  hingeGeo.rotateZ(Math.PI / 2);
  const hingeMesh = new THREE.Mesh(hingeGeo, darkTrimMat);
  hingeMesh.position.set(0, baseH + 0.012, -bodyD * 0.48);
  laptopGroup.add(hingeMesh);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, baseH + 0.012, -bodyD * 0.48);
  laptopGroup.add(lidPivot);

  const lidShellGeo = new RoundedBoxGeometry(bodyW, lidH, lidThick, 5, 0.022);
  const lidShell = new THREE.Mesh(lidShellGeo, aluminumMat);
  lidShell.position.set(0, lidH * 0.5, 0);
  lidPivot.add(lidShell);

  const bezelGeo = createRoundedRectGeometry(THREE, bodyW - 0.044, lidH - 0.044, 0.055);
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelGlassMat);
  bezelMesh.position.set(0, lidH * 0.5, lidThick * 0.5 + 0.0012);
  lidPivot.add(bezelMesh);

  const screenW = bodyW - 0.14;
  const screenH = lidH - 0.16;
  const screenGeo = createRoundedRectGeometry(THREE, screenW, screenH, 0.042);
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(0, lidH * 0.5 + 0.014, lidThick * 0.5 + 0.0028);
  lidPivot.add(screenMesh);

  const notchW = 0.34;
  const notchH = 0.068;
  const camNotchGeo = createNotchGeometry(THREE, notchW, notchH, 0.018);
  const camNotch = new THREE.Mesh(camNotchGeo, notchMat);
  const screenTopY = lidH * 0.5 + 0.014 + screenH * 0.5;
  camNotch.position.set(0, screenTopY - notchH * 0.5 + 0.004, lidThick * 0.5 + 0.0045);
  lidPivot.add(camNotch);

  const camRingGeo = new THREE.CircleGeometry(0.016, 20);
  const camRing = new THREE.Mesh(camRingGeo, camRingMat);
  camRing.position.set(0, screenTopY - notchH * 0.52, lidThick * 0.5 + 0.0052);
  lidPivot.add(camRing);

  const camLensGeo = new THREE.CircleGeometry(0.009, 20);
  const camLens = new THREE.Mesh(camLensGeo, camLensMat);
  camLens.position.set(0, screenTopY - notchH * 0.52, lidThick * 0.5 + 0.0058);
  lidPivot.add(camLens);

  const disposables = [
    envRT,
    pmrem,
    screenRT,
    glowTex,
    backdropTex,
    dashTex,
    keyboardTex,
    speakerTex,
    glowGeo,
    backdropGeo,
    dashGeo,
    baseGeo,
    footGeo,
    notchLipGeo,
    kbGeo,
    spkGeo,
    tpFrameGeo,
    tpGeo,
    hingeGeo,
    lidShellGeo,
    bezelGeo,
    screenGeo,
    camNotchGeo,
    camRingGeo,
    camLensGeo,
    glowMat,
    backdropMat,
    dashMat,
    aluminumMat,
    darkTrimMat,
    trackpadMat,
    bezelGlassMat,
    notchMat,
    camRingMat,
    camLensMat,
    keyboardMat,
    speakerMat,
    screenMat,
    renderer,
  ];

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    laptopGroup,
    lidPivot,
    screenGlowLight,
    dashTex,
    drawDash,
    renderScreenRT,
    dispose,
  };
}
