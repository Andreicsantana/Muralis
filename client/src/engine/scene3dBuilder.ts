import * as THREE from 'three';

export interface AnalyzedSceneEnvironment {
  skyColor: number;
  groundColor: number;
  wallColor: number;
  wallTextureCanvas: HTMLCanvasElement | null;
  foliagePositions: Array<{ x: number; scale: number; color: number }>;
  polePositions: Array<{ x: number; height: number }>;
  buildingBlocks: Array<{ x: number; width: number; height: number; color: number }>;
  carPositions: Array<{ x: number; z: number; color: number }>;
}

function rgbToHexNum(r: number, g: number, b: number): number {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return (cr << 16) | (cg << 8) | cb;
}

export async function analyzeSceneImage(imageUrl: string): Promise<AnalyzedSceneEnvironment> {
  const fallback: AnalyzedSceneEnvironment = {
    skyColor: 0x87b4d8,
    groundColor: 0x3a3b40,
    wallColor: 0xc2b8a8,
    wallTextureCanvas: null,
    foliagePositions: [{ x: 2.2, scale: 1.0, color: 0x2f5e2e }],
    polePositions: [{ x: 3.6, height: 4.8 }],
    buildingBlocks: [{ x: -4.2, width: 2.0, height: 3.5, color: 0x9b9288 }],
    carPositions: []
  };

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imageUrl;
    });

    const w = 96;
    const h = 64;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return fallback;

    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    let skyR = 0;
    let skyG = 0;
    let skyB = 0;
    let skyCount = 0;

    let groundR = 0;
    let groundG = 0;
    let groundB = 0;
    let groundCount = 0;

    let wallR = 0;
    let wallG = 0;
    let wallB = 0;
    let wallCount = 0;

    const colFoliage = new Float32Array(w);
    const colFoliageR = new Float32Array(w);
    const colFoliageG = new Float32Array(w);
    const colFoliageB = new Float32Array(w);
    const colDarkVert = new Float32Array(w);
    const colBuilding = new Float32Array(w);
    const colBuildingR = new Float32Array(w);
    const colBuildingG = new Float32Array(w);
    const colBuildingB = new Float32Array(w);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;

        if (y < h * 0.3 && ((b - r > 12 && lum > 100) || lum > 210)) {
          skyR += r;
          skyG += g;
          skyB += b;
          skyCount++;
        }

        if (y > h * 0.78) {
          groundR += r;
          groundG += g;
          groundB += b;
          groundCount++;
        }

        if (y > h * 0.28 && y < h * 0.7 && x > w * 0.2 && x < w * 0.75) {
          wallR += r;
          wallG += g;
          wallB += b;
          wallCount++;
        }

        if (g > r * 1.06 && g > b * 1.08 && g - r > 6 && y < h * 0.65) {
          colFoliage[x]++;
          colFoliageR[x] += r;
          colFoliageG[x] += g;
          colFoliageB[x] += b;
        }

        if (x > 2 && x < w - 3 && y > 4 && y < h * 0.75) {
          const leftIdx = (y * w + (x - 1)) * 4;
          const rightIdx = (y * w + (x + 1)) * 4;
          const leftLum = 0.299 * data[leftIdx] + 0.587 * data[leftIdx + 1] + 0.114 * data[leftIdx + 2];
          const rightLum = 0.299 * data[rightIdx] + 0.587 * data[rightIdx + 1] + 0.114 * data[rightIdx + 2];
          if (lum < 75 && Math.abs(leftLum - lum) > 35 && Math.abs(rightLum - lum) > 35) {
            colDarkVert[x]++;
          }
        }

        if ((x < w * 0.22 || x > w * 0.76) && y > h * 0.15 && y < h * 0.65 && !(g > r * 1.06 && g > b * 1.08)) {
          colBuilding[x]++;
          colBuildingR[x] += r;
          colBuildingG[x] += g;
          colBuildingB[x] += b;
        }
      }
    }

    const skyColor = skyCount > 10 ? rgbToHexNum(skyR / skyCount, skyG / skyCount, skyB / skyCount) : fallback.skyColor;
    const groundColor = groundCount > 10 ? rgbToHexNum(groundR / groundCount, groundG / groundCount, groundB / groundCount) : fallback.groundColor;
    const wallColor = wallCount > 10 ? rgbToHexNum(wallR / wallCount, wallG / wallCount, wallB / wallCount) : fallback.wallColor;

    const foliagePositions: AnalyzedSceneEnvironment['foliagePositions'] = [];
    for (let x = 4; x < w - 4; x += 7) {
      let sum = 0;
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let dx = -3; dx <= 3; dx++) {
        sum += colFoliage[x + dx];
        sr += colFoliageR[x + dx];
        sg += colFoliageG[x + dx];
        sb += colFoliageB[x + dx];
      }
      if (sum > 18) {
        const worldX = ((x / w) - 0.5) * 14;
        foliagePositions.push({
          x: worldX,
          scale: Math.min(1.6, 0.7 + sum / 90),
          color: rgbToHexNum(sr / sum, sg / sum, sb / sum)
        });
      }
    }

    const polePositions: AnalyzedSceneEnvironment['polePositions'] = [];
    for (let x = 4; x < w - 4; x++) {
      if (colDarkVert[x] >= 8) {
        const worldX = ((x / w) - 0.5) * 14;
        if (polePositions.every((p) => Math.abs(p.x - worldX) > 1.4)) {
          polePositions.push({ x: worldX, height: 4.8 });
        }
      }
    }

    const buildingBlocks: AnalyzedSceneEnvironment['buildingBlocks'] = [];
    const checkSide = (startX: number, endX: number) => {
      let sum = 0;
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let x = startX; x < endX; x++) {
        sum += colBuilding[x];
        sr += colBuildingR[x];
        sg += colBuildingG[x];
        sb += colBuildingB[x];
      }
      if (sum > 30) {
        const cx = ((startX + endX) / 2 / w - 0.5) * 14;
        buildingBlocks.push({
          x: cx,
          width: 2.4,
          height: 3.4,
          color: rgbToHexNum(sr / sum, sg / sum, sb / sum)
        });
      }
    };
    checkSide(2, Math.floor(w * 0.2));
    checkSide(Math.floor(w * 0.78), w - 2);

    const carPositions: AnalyzedSceneEnvironment['carPositions'] = [];
    if (colBuilding.slice(Math.floor(w * 0.72)).reduce((a, b) => a + b, 0) > 20) {
      carPositions.push({ x: 5.2, z: 2.2, color: 0x262930 });
    }

    const wallTextureCanvas = document.createElement('canvas');
    wallTextureCanvas.width = 128;
    wallTextureCanvas.height = 128;
    const wtCtx = wallTextureCanvas.getContext('2d');
    if (wtCtx) {
      const sx = Math.floor(img.width * 0.25);
      const sy = Math.floor(img.height * 0.28);
      const sw = Math.max(16, Math.floor(img.width * 0.3));
      const sh = Math.max(16, Math.floor(img.height * 0.36));
      wtCtx.drawImage(img, sx, sy, sw, sh, 0, 0, 64, 64);
      wtCtx.save();
      wtCtx.translate(128, 0);
      wtCtx.scale(-1, 1);
      wtCtx.drawImage(wallTextureCanvas, 0, 0, 64, 64, 0, 0, 64, 64);
      wtCtx.restore();
      wtCtx.save();
      wtCtx.translate(0, 128);
      wtCtx.scale(1, -1);
      wtCtx.drawImage(wallTextureCanvas, 0, 0, 128, 64, 0, 0, 128, 64);
      wtCtx.restore();
    }

    return {
      skyColor,
      groundColor,
      wallColor,
      wallTextureCanvas,
      foliagePositions,
      polePositions,
      buildingBlocks,
      carPositions
    };
  } catch {
    return fallback;
  }
}

export function populateSceneEnvironment(
  scene: THREE.Scene,
  env: AnalyzedSceneEnvironment,
  wallWidth: number,
  wallHeight: number,
  yawAngle: number
): THREE.Group {
  const envGroup = new THREE.Group();
  scene.background = new THREE.Color(env.skyColor);
  scene.fog = new THREE.FogExp2(env.skyColor, 0.012);

  const groundY = -wallHeight / 2 + 0.1;
  const totalLen = wallWidth + 20;
  const recedeDir = yawAngle <= 0 ? 1 : -1;

  let wallTex: THREE.CanvasTexture | null = null;
  if (env.wallTextureCanvas) {
    wallTex = new THREE.CanvasTexture(env.wallTextureCanvas);
    wallTex.colorSpace = THREE.SRGBColorSpace;
    wallTex.wrapS = THREE.RepeatWrapping;
    wallTex.wrapT = THREE.RepeatWrapping;
    wallTex.repeat.set(3, 1);
  }

  const streetGeo = new THREE.PlaneGeometry(42, 26);
  const streetMat = new THREE.MeshStandardMaterial({
    color: env.groundColor,
    roughness: 0.92,
    metalness: 0.05
  });
  const streetMesh = new THREE.Mesh(streetGeo, streetMat);
  streetMesh.rotation.x = -Math.PI / 2;
  streetMesh.position.set(recedeDir * 4, groundY, 4.5);
  streetMesh.receiveShadow = true;
  envGroup.add(streetMesh);

  const dashMat = new THREE.MeshBasicMaterial({ color: 0xd4d0c8 });
  for (let i = -3; i <= 5; i++) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.12), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(i * 3.0, groundY + 0.01, 5.2);
    envGroup.add(dash);
  }

  const sidewalkGeo = new THREE.BoxGeometry(totalLen, 0.14, 2.6);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0x6b6862,
    roughness: 0.9
  });
  const sidewalkMesh = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalkMesh.position.set(recedeDir * 5, groundY + 0.07, 1.3);
  sidewalkMesh.receiveShadow = true;
  envGroup.add(sidewalkMesh);

  const curbGeo = new THREE.BoxGeometry(totalLen, 0.18, 0.16);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x8a867e,
    roughness: 0.88
  });
  const curbMesh = new THREE.Mesh(curbGeo, curbMat);
  curbMesh.position.set(recedeDir * 5, groundY + 0.09, 2.62);
  curbMesh.receiveShadow = true;
  envGroup.add(curbMesh);

  const contLen = 14;
  const contHeight = wallHeight;
  const sideWallGeo = new THREE.BoxGeometry(contLen, contHeight, 0.36);
  const sideWallMat = new THREE.MeshStandardMaterial({
    color: wallTex ? 0xffffff : env.wallColor,
    map: wallTex,
    bumpMap: wallTex,
    bumpScale: 0.05,
    roughness: 0.9,
    metalness: 0.05
  });
  const sideWall = new THREE.Mesh(sideWallGeo, sideWallMat);
  sideWall.position.set(recedeDir * (wallWidth / 2 + contLen / 2), 0.1, -0.18);
  sideWall.castShadow = true;
  sideWall.receiveShadow = true;
  envGroup.add(sideWall);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.95 });
  for (const tree of env.foliagePositions) {
    const group = new THREE.Group();
    const trunkH = 1.6 * tree.scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * tree.scale, 0.16 * tree.scale, trunkH, 8), trunkMat);
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    group.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: tree.color, roughness: 0.88 });
    const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95 * tree.scale, 1), leafMat);
    crown1.position.y = trunkH + 0.55 * tree.scale;
    crown1.castShadow = true;
    group.add(crown1);

    const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 * tree.scale, 1), leafMat);
    crown2.position.set(0.45 * tree.scale, trunkH + 0.9 * tree.scale, 0.2);
    crown2.castShadow = true;
    group.add(crown2);

    group.position.set(tree.x, groundY, -1.6);
    envGroup.add(group);
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2d3036, roughness: 0.6, metalness: 0.4 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff2cc });
  for (const pole of env.polePositions) {
    const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, pole.height, 8), poleMat);
    poleMesh.position.set(pole.x, groundY + pole.height / 2, 2.35);
    poleMesh.castShadow = true;
    envGroup.add(poleMesh);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.06), poleMat);
    arm.position.set(pole.x - 0.25, groundY + pole.height - 0.2, 2.35);
    envGroup.add(arm);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), lampMat);
    lamp.position.set(pole.x - 0.5, groundY + pole.height - 0.25, 2.35);
    envGroup.add(lamp);
  }

  scene.add(envGroup);
  return envGroup;
}
