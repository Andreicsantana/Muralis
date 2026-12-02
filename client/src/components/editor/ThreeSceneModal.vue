<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-1 sm:p-4 select-none"
  >
    <div class="bg-concrete-900 border-2 border-concrete-600 rounded-xs shadow-brutalist max-w-5xl w-full flex flex-col h-[96vh] sm:h-[90vh] overflow-hidden relative">
      <div class="h-12 bg-concrete-950 border-b-2 border-paint px-3 sm:px-4 flex items-center justify-between shrink-0">
        <div class="flex items-center space-x-2 min-w-0">
          <span class="w-1.5 h-3.5 bg-paint shrink-0"></span>
          <span class="px-1.5 py-0.5 bg-paint text-paint-dark font-mono text-[10px] sm:text-[11px] font-bold uppercase rounded-xs shrink-0">
            CENA 3D
          </span>
          <h3 class="text-xs sm:text-sm font-display font-black text-paper uppercase tracking-wider truncate">
            Simulador 3D do Ambiente
          </h3>
        </div>
        <button
          type="button"
          class="p-1.5 text-concrete-300 hover:text-paper rounded-xs hover:bg-concrete-800 transition-colors shrink-0"
          aria-label="Fechar simulador 3D"
          @click="$emit('close')"
        >
          <XIcon class="w-4 h-4" />
        </button>
      </div>

      <div class="flex-1 flex flex-col md:flex-row overflow-hidden relative min-h-0">
        <div
          ref="canvasContainerRef"
          class="flex-1 w-full h-full bg-black relative cursor-grab active:cursor-grabbing overflow-hidden touch-none"
          @pointerdown="handlePointerDown"
          @pointermove="handlePointerMove"
          @pointerup="handlePointerUp"
          @pointercancel="handlePointerUp"
          @pointerleave="handlePointerUp"
          @wheel="handleWheel"
        >
          <div class="absolute top-2.5 left-2.5 bg-concrete-900/85 border border-concrete-700 px-2 py-1 rounded-xs font-mono text-[10px] text-concrete-300 pointer-events-none">
            Arraste para orbitar · Pinça/Scroll para zoom
          </div>

          <div class="hidden sm:block absolute top-2.5 right-2.5 bg-concrete-900/85 border border-concrete-700 px-2 py-1 rounded-xs font-mono text-[10px] text-paint pointer-events-none">
            {{ isOrthographic ? 'ORTOGRÁFICA' : 'PERSPECTIVA' }}
          </div>
        </div>

        <div
          class="md:w-72 md:static md:block md:border-t-0 md:border-l bg-concrete-800 border-t border-concrete-600 transition-all duration-200 shrink-0 z-20"
          :class="isDrawerOpen ? 'max-h-[54vh] md:max-h-none flex flex-col' : 'md:flex md:flex-col'"
        >
          <button
            type="button"
            class="md:hidden w-full h-11 px-4 bg-concrete-900 border-b border-concrete-700 flex items-center justify-between text-xs font-mono font-bold text-paper uppercase tracking-wider shrink-0"
            @click="isDrawerOpen = !isDrawerOpen"
          >
            <span class="flex items-center space-x-2">
              <SlidersIcon class="w-3.5 h-3.5 text-paint" />
              <span>Configurações 3D</span>
            </span>
            <ChevronDownIcon v-if="isDrawerOpen" class="w-4 h-4 text-paint" />
            <ChevronUpIcon v-else class="w-4 h-4 text-paint" />
          </button>

          <div
            class="p-4 overflow-y-auto space-y-4 text-xs font-mono"
            :class="isDrawerOpen ? 'block flex-1' : 'hidden md:block md:flex-1'"
          >
            <div v-if="fullSceneUrl && sceneTextureUrl">
              <span class="text-paint font-bold text-[11px] uppercase tracking-wider block mb-1.5">
                0. Enquadramento 3D
              </span>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="py-1.5 px-2 border rounded-xs font-mono text-center transition-colors"
                  :class="focusWallOnly ? 'bg-paint text-paint-dark border-paint font-bold' : 'bg-concrete-900 border-concrete-700 text-concrete-300'"
                  @click="toggleFocusMode(true)"
                >
                  Muro + Arte
                </button>
                <button
                  type="button"
                  class="py-1.5 px-2 border rounded-xs font-mono text-center transition-colors"
                  :class="!focusWallOnly ? 'bg-paint text-paint-dark border-paint font-bold' : 'bg-concrete-900 border-concrete-700 text-concrete-300'"
                  @click="toggleFocusMode(false)"
                >
                  Cena Inteira
                </button>
              </div>
            </div>

            <div>
              <span class="text-paint font-bold text-[11px] uppercase tracking-wider block mb-1.5">
                1. Projeção de Câmera
              </span>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="py-1.5 px-2 border rounded-xs font-mono text-center transition-colors"
                  :class="!isOrthographic ? 'bg-paint text-paint-dark border-paint font-bold' : 'bg-concrete-900 border-concrete-700 text-concrete-300'"
                  @click="setCameraMode(false)"
                >
                  Perspectiva
                </button>
                <button
                  type="button"
                  class="py-1.5 px-2 border rounded-xs font-mono text-center transition-colors"
                  :class="isOrthographic ? 'bg-paint text-paint-dark border-paint font-bold' : 'bg-concrete-900 border-concrete-700 text-concrete-300'"
                  @click="setCameraMode(true)"
                >
                  Ortográfica
                </button>
              </div>
            </div>

            <div class="space-y-3 pt-2 border-t border-concrete-700">
              <span class="text-paint font-bold text-[11px] uppercase tracking-wider block">
                2. Modelo de Iluminação
              </span>

              <div>
                <div class="flex justify-between text-concrete-300 mb-1">
                  <span>Luz Ambiente (Ka):</span>
                  <span class="text-paper">{{ ambientIntensity.toFixed(2) }}</span>
                </div>
                <input
                  v-model.number="ambientIntensity"
                  type="range"
                  min="0"
                  max="2"
                  step="0.05"
                  class="w-full accent-paint"
                  @input="updateLighting"
                />
              </div>

              <div>
                <div class="flex justify-between text-concrete-300 mb-1">
                  <span>Luz Direcional (Kd):</span>
                  <span class="text-paper">{{ lightIntensity.toFixed(2) }}</span>
                </div>
                <input
                  v-model.number="lightIntensity"
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                  class="w-full accent-paint"
                  @input="updateLighting"
                />
              </div>

              <div>
                <div class="flex justify-between text-concrete-300 mb-1">
                  <span>Rugosidade (Roughness):</span>
                  <span class="text-paper">{{ roughness.toFixed(2) }}</span>
                </div>
                <input
                  v-model.number="roughness"
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  class="w-full accent-paint"
                  @input="updateMaterial"
                />
              </div>

              <div>
                <div class="flex justify-between text-concrete-300 mb-1">
                  <span>Brilho (Metalness):</span>
                  <span class="text-paper">{{ metalness.toFixed(2) }}</span>
                </div>
                <input
                  v-model.number="metalness"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  class="w-full accent-paint"
                  @input="updateMaterial"
                />
              </div>
            </div>

            <div class="space-y-2 pt-2 border-t border-concrete-700">
              <span class="text-paint font-bold text-[11px] uppercase tracking-wider block">
                3. Posição da Luz 3D
              </span>

              <div>
                <div class="flex justify-between text-concrete-300 mb-1">
                  <span>Posição X:</span>
                  <span class="text-paper">{{ lightPos.x.toFixed(1) }}</span>
                </div>
                <input
                  v-model.number="lightPos.x"
                  type="range"
                  min="-8"
                  max="8"
                  step="0.2"
                  class="w-full accent-paint"
                  @input="updateLightPosition"
                />
              </div>

              <div>
                <div class="flex justify-between text-concrete-300 mb-1">
                  <span>Posição Y:</span>
                  <span class="text-paper">{{ lightPos.y.toFixed(1) }}</span>
                </div>
                <input
                  v-model.number="lightPos.y"
                  type="range"
                  min="0.5"
                  max="8"
                  step="0.2"
                  class="w-full accent-paint"
                  @input="updateLightPosition"
                />
              </div>

              <div>
                <div class="flex justify-between text-concrete-300 mb-1">
                  <span>Posição Z:</span>
                  <span class="text-paper">{{ lightPos.z.toFixed(1) }}</span>
                </div>
                <input
                  v-model.number="lightPos.z"
                  type="range"
                  min="1"
                  max="12"
                  step="0.2"
                  class="w-full accent-paint"
                  @input="updateLightPosition"
                />
              </div>
            </div>

            <button
              type="button"
              class="w-full py-2 bg-concrete-700 hover:bg-concrete-600 text-paper font-mono text-xs uppercase font-bold rounded-xs transition-colors"
              @click="resetCamera"
            >
              Resetar Câmera
            </button>
          </div>
        </div>
      </div>

      <div class="hidden sm:flex h-11 bg-concrete-950 border-t border-concrete-700 px-4 items-center justify-between shrink-0">
        <span class="text-[11px] font-mono text-concrete-300">
          Reconstrução 3D WebGL / Three.js
        </span>
        <button
          type="button"
          class="px-4 py-1.5 bg-concrete-700 hover:bg-concrete-600 text-paper font-mono text-xs uppercase font-bold rounded-xs transition-colors"
          @click="$emit('close')"
        >
          Fechar
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount, reactive } from 'vue';
import {
  X as XIcon,
  SlidersHorizontal as SlidersIcon,
  ChevronUp as ChevronUpIcon,
  ChevronDown as ChevronDownIcon
} from 'lucide-vue-next';
import * as THREE from 'three';
import { analyzeSceneImage, populateSceneEnvironment } from '../../engine/scene3dBuilder.js';

const props = defineProps<{
  isOpen: boolean;
  artAssetUrl: string | null;
  basePhotoUrl: string | null;
  sceneTextureUrl?: string | null;
  fullSceneUrl?: string | null;
  initialYaw?: number;
  initialRoughness?: number;
}>();

defineEmits<{
  (e: 'close'): void;
}>();

const canvasContainerRef = ref<HTMLDivElement | null>(null);
const isDrawerOpen = ref(false);

const isOrthographic = ref(false);
const focusWallOnly = ref(true);
const ambientIntensity = ref(0.75);
const lightIntensity = ref(2.2);
const roughness = ref(0.75);
const metalness = ref(0.08);

const lightPos = reactive({
  x: 2.5,
  y: 4.0,
  z: 5.0
});

let scene: THREE.Scene | null = null;
let perspectiveCamera: THREE.PerspectiveCamera | null = null;
let orthographicCamera: THREE.OrthographicCamera | null = null;
let activeCamera: THREE.Camera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let animationFrameId: number | null = null;
let resizeObserver: ResizeObserver | null = null;

let wallMesh: THREE.Mesh | null = null;
let wallMaterial: THREE.MeshStandardMaterial | null = null;
let sunLight: THREE.DirectionalLight | null = null;
let ambientLight: THREE.AmbientLight | null = null;
let lightHelper: THREE.Mesh | null = null;

const activePointers = new Map<number, { x: number; y: number }>();
let lastPinchDist: number | null = null;
let cameraOrbit = { sphericalTheta: 0, sphericalPhi: Math.PI / 2.2, radius: 7.5 };

watch(
  () => props.isOpen,
  (val) => {
    if (val) {
      isDrawerOpen.value = false;
      focusWallOnly.value = true;
      if (props.initialRoughness !== undefined) {
        roughness.value = Number(props.initialRoughness.toFixed(2));
      }
      cameraOrbit = {
        sphericalTheta: props.initialYaw ?? 0,
        sphericalPhi: Math.PI / 2.2,
        radius: 7.5
      };
      setTimeout(() => initThree(), 50);
    } else {
      disposeThree();
    }
  }
);

function handleResize() {
  if (!canvasContainerRef.value || !renderer) return;
  const width = canvasContainerRef.value.clientWidth || 320;
  const height = canvasContainerRef.value.clientHeight || 320;
  const aspect = width / height;

  renderer.setSize(width, height);
  if (perspectiveCamera) {
    perspectiveCamera.aspect = aspect;
    perspectiveCamera.updateProjectionMatrix();
  }
  if (orthographicCamera) {
    const orthoSize = 4.5;
    orthographicCamera.left = -orthoSize * aspect;
    orthographicCamera.right = orthoSize * aspect;
    orthographicCamera.top = orthoSize;
    orthographicCamera.bottom = -orthoSize;
    orthographicCamera.updateProjectionMatrix();
  }
}

async function initThree() {
  if (!canvasContainerRef.value) return;
  disposeThree();

  const width = canvasContainerRef.value.clientWidth || 600;
  const height = canvasContainerRef.value.clientHeight || 450;
  const aspect = width / height;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x16181d);

  perspectiveCamera = new THREE.PerspectiveCamera(48, aspect, 0.1, 120);
  const orthoSize = 4.5;
  orthographicCamera = new THREE.OrthographicCamera(
    -orthoSize * aspect,
    orthoSize * aspect,
    orthoSize,
    -orthoSize,
    0.1,
    120
  );

  activeCamera = isOrthographic.value ? orthographicCamera : perspectiveCamera;
  updateCameraPosition();

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  canvasContainerRef.value.appendChild(renderer.domElement);

  resizeObserver = new ResizeObserver(() => handleResize());
  resizeObserver.observe(canvasContainerRef.value);

  ambientLight = new THREE.AmbientLight(0xffffff, ambientIntensity.value);
  scene.add(ambientLight);

  sunLight = new THREE.DirectionalLight(0xfff6e8, lightIntensity.value);
  sunLight.position.set(lightPos.x, lightPos.y, lightPos.z);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  scene.add(sunLight);

  const lightGeo = new THREE.SphereGeometry(0.14, 16, 16);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffe680 });
  lightHelper = new THREE.Mesh(lightGeo, lightMat);
  lightHelper.position.copy(sunLight.position);
  scene.add(lightHelper);

  const wallHeight = 4.0;
  let wallWidth = 5.6;

  wallMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: roughness.value,
    metalness: metalness.value
  });

  const textureSource = props.sceneTextureUrl || props.fullSceneUrl || props.basePhotoUrl || props.artAssetUrl;

  if (focusWallOnly.value) {
    const floorGeo = new THREE.PlaneGeometry(12, 10);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x222226,
      roughness: 0.85,
      metalness: 0.1
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(12, 12, 0x00e699, 0x333339);
    grid.position.y = -1.99;
    scene.add(grid);

    wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(wallWidth, wallHeight), wallMaterial);
    wallMesh.position.set(0, 0.1, 0);
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);

    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(wallWidth + 0.2, wallHeight + 0.2, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.6 })
    );
    frameMesh.position.set(0, 0.1, -0.04);
    scene.add(frameMesh);

    if (textureSource) {
      const loader = new THREE.TextureLoader();
      loader.load(textureSource, (texture) => {
        if (!scene || !wallMesh || !wallMaterial) return;
        texture.colorSpace = THREE.SRGBColorSpace;
        const img = texture.image as { width?: number; height?: number } | undefined;
        if (img?.width && img?.height) {
          const texAspect = img.width / img.height;
          wallWidth = Math.max(2.8, Math.min(9.0, wallHeight * texAspect));
          wallMesh.geometry.dispose();
          wallMesh.geometry = new THREE.PlaneGeometry(wallWidth, wallHeight);
          frameMesh.geometry.dispose();
          frameMesh.geometry = new THREE.BoxGeometry(wallWidth + 0.2, wallHeight + 0.2, 0.06);
        }
        wallMaterial.map = texture;
        wallMaterial.bumpMap = texture;
        wallMaterial.bumpScale = 0.04;
        wallMaterial.needsUpdate = true;
      });
    }
  } else {
    const envSource = props.basePhotoUrl || props.fullSceneUrl || props.sceneTextureUrl || props.artAssetUrl;
    const env = envSource ? await analyzeSceneImage(envSource) : null;
    if (!scene) return;

    let concreteTex: THREE.CanvasTexture | null = null;
    if (env?.wallTextureCanvas) {
      concreteTex = new THREE.CanvasTexture(env.wallTextureCanvas);
      concreteTex.colorSpace = THREE.SRGBColorSpace;
      concreteTex.wrapS = THREE.RepeatWrapping;
      concreteTex.wrapT = THREE.RepeatWrapping;
    }

    const concreteMat = new THREE.MeshStandardMaterial({
      color: concreteTex ? 0xffffff : (env?.wallColor ?? 0xb8b0a2),
      map: concreteTex,
      bumpMap: concreteTex,
      bumpScale: 0.05,
      roughness: 0.9,
      metalness: 0.05
    });

    const wallBody = new THREE.Mesh(new THREE.BoxGeometry(wallWidth, wallHeight, 0.36), concreteMat);
    wallBody.position.set(0, 0.1, -0.18);
    wallBody.castShadow = true;
    wallBody.receiveShadow = true;
    scene.add(wallBody);

    const nearSign = (props.initialYaw ?? 0) <= 0 ? -1 : 1;
    const pillarMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallHeight + 0.25, 0.44), concreteMat);
    pillarMesh.position.set(nearSign * (wallWidth / 2 + 0.21), 0.2, -0.16);
    pillarMesh.castShadow = true;
    pillarMesh.receiveShadow = true;
    scene.add(pillarMesh);

    wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(wallWidth, wallHeight), wallMaterial);
    wallMesh.position.set(0, 0.1, 0.01);
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);

    let envGroup: THREE.Group | null = null;
    if (env) {
      envGroup = populateSceneEnvironment(scene, env, wallWidth, wallHeight, props.initialYaw ?? 0);
    }

    if (textureSource) {
      const loader = new THREE.TextureLoader();
      loader.load(textureSource, (texture) => {
        if (!scene || !wallMesh || !wallMaterial) return;
        texture.colorSpace = THREE.SRGBColorSpace;
        const img = texture.image as { width?: number; height?: number } | undefined;
        if (img?.width && img?.height) {
          const texAspect = img.width / img.height;
          wallWidth = Math.max(2.8, Math.min(8.4, wallHeight * texAspect));
          wallMesh.geometry.dispose();
          wallMesh.geometry = new THREE.PlaneGeometry(wallWidth, wallHeight);
          wallBody.geometry.dispose();
          wallBody.geometry = new THREE.BoxGeometry(wallWidth, wallHeight, 0.36);
          pillarMesh.position.x = nearSign * (wallWidth / 2 + 0.21);
          if (env) {
            if (envGroup) scene.remove(envGroup);
            envGroup = populateSceneEnvironment(scene, env, wallWidth, wallHeight, props.initialYaw ?? 0);
          }
        }
        wallMaterial.map = texture;
        wallMaterial.bumpMap = texture;
        wallMaterial.bumpScale = 0.04;
        wallMaterial.needsUpdate = true;
      });
    }
  }

  animate();
}

function updateCameraPosition() {
  const x = cameraOrbit.radius * Math.sin(cameraOrbit.sphericalPhi) * Math.sin(cameraOrbit.sphericalTheta);
  const y = Math.max(-1.4, cameraOrbit.radius * Math.cos(cameraOrbit.sphericalPhi));
  const z = cameraOrbit.radius * Math.sin(cameraOrbit.sphericalPhi) * Math.cos(cameraOrbit.sphericalTheta);

  if (perspectiveCamera) {
    perspectiveCamera.position.set(x, y, z);
    perspectiveCamera.lookAt(0, 0.1, 0);
  }
  if (orthographicCamera) {
    orthographicCamera.position.set(x, y, z);
    orthographicCamera.lookAt(0, 0.1, 0);
  }
}

function animate() {
  animationFrameId = requestAnimationFrame(animate);
  if (renderer && scene && activeCamera) {
    renderer.render(scene, activeCamera);
  }
}

function setCameraMode(ortho: boolean) {
  isOrthographic.value = ortho;
  activeCamera = ortho ? orthographicCamera : perspectiveCamera;
  updateCameraPosition();
}

function toggleFocusMode(wallOnly: boolean) {
  focusWallOnly.value = wallOnly;
  cameraOrbit.sphericalTheta = props.initialYaw ?? 0;
  cameraOrbit.radius = wallOnly ? 7.5 : 9.8;
  initThree();
}

function updateLighting() {
  if (ambientLight) ambientLight.intensity = ambientIntensity.value;
  if (sunLight) sunLight.intensity = lightIntensity.value;
}

function updateMaterial() {
  if (wallMaterial) {
    wallMaterial.roughness = roughness.value;
    wallMaterial.metalness = metalness.value;
    wallMaterial.needsUpdate = true;
  }
}

function updateLightPosition() {
  if (sunLight && lightHelper) {
    sunLight.position.set(lightPos.x, lightPos.y, lightPos.z);
    lightHelper.position.copy(sunLight.position);
  }
}

function resetCamera() {
  cameraOrbit = { sphericalTheta: props.initialYaw ?? 0, sphericalPhi: Math.PI / 2.2, radius: 7.5 };
  updateCameraPosition();
}

function handlePointerDown(e: PointerEvent) {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }
}

function handlePointerMove(e: PointerEvent) {
  const prev = activePointers.get(e.pointerId);
  if (!prev) return;

  const deltaX = e.clientX - prev.x;
  const deltaY = e.clientY - prev.y;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    if (lastPinchDist !== null) {
      const diff = lastPinchDist - dist;
      cameraOrbit.radius = Math.max(3, Math.min(18, cameraOrbit.radius + diff * 0.025));
      updateCameraPosition();
    }
    lastPinchDist = dist;
    return;
  }

  if (activePointers.size === 1) {
    cameraOrbit.sphericalTheta -= deltaX * 0.01;
    cameraOrbit.sphericalPhi = Math.max(0.15, Math.min(Math.PI / 2.02, cameraOrbit.sphericalPhi - deltaY * 0.01));
    updateCameraPosition();
  }
}

function handlePointerUp(e: PointerEvent) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) {
    lastPinchDist = null;
  }
}

function handleWheel(e: WheelEvent) {
  e.preventDefault();
  cameraOrbit.radius = Math.max(3, Math.min(18, cameraOrbit.radius + e.deltaY * 0.01));
  updateCameraPosition();
}

function disposeThree() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (renderer && renderer.domElement && canvasContainerRef.value) {
    if (canvasContainerRef.value.contains(renderer.domElement)) {
      canvasContainerRef.value.removeChild(renderer.domElement);
    }
    renderer.dispose();
  }
  scene = null;
  renderer = null;
  wallMesh = null;
  wallMaterial = null;
  sunLight = null;
  ambientLight = null;
  lightHelper = null;
}

onBeforeUnmount(() => {
  disposeThree();
});
</script>
