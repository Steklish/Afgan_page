import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { MEDALS_DATA, type MedalItem } from '../config/medals';
import { Hotspot } from '../components/Hotspot';
import type { SectionKey } from '../components/ContestModal';
import { BookOpen, Award } from 'lucide-react';

interface MedalsSceneProps {
  onSelectSection: (key: SectionKey) => void;
  selectedMedalIndex: number;
  hidden?: boolean;
}

interface MedalReliefTextures {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  displacementMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Генерирует прозрачную маску (BFS flood-fill с краёв от чёрного фона),
 * карту нормалей (Sobel 3x3), карту смещения (выпуклый профиль + рельеф) и карту шероховатости.
 */
function buildMedalReliefMaps(image: HTMLImageElement): MedalReliefTextures {
  const size = 768;
  const total = size * size;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = size;
  srcCanvas.height = size;
  const srcCtx = srcCanvas.getContext('2d')!;
  srcCtx.drawImage(image, 0, 0, size, size);

  const imgData = srcCtx.getImageData(0, 0, size, size);
  const px = imgData.data;

  // 1. Flood-fill от всех 4 границ для удаления только внешнего #000000 фона
  // (тёмные детали внутри самой медали и лент остаются непрозрачными)
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (idx: number) => {
    if (isBg[idx]) return;
    const o = idx * 4;
    const maxC = Math.max(px[o], px[o + 1], px[o + 2]);
    if (maxC < 30) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < size; x++) {
    tryPush(x);
    tryPush((size - 1) * size + x);
  }
  for (let y = 1; y < size - 1; y++) {
    tryPush(y * size);
    tryPush(y * size + (size - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx - x) / size;
    if (x > 0) tryPush(idx - 1);
    if (x < size - 1) tryPush(idx + 1);
    if (y > 0) tryPush(idx - size);
    if (y < size - 1) tryPush(idx + size);
  }

  // 2. Мягкое сглаживание края силуэта и расчёт карты высот
  const alpha = new Float32Array(total);
  const height = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    if (isBg[i]) {
      px[i * 4 + 3] = 0;
      alpha[i] = 0;
      height[i] = 0;
    } else {
      const x = i % size;
      const y = (i - x) / size;
      let bgNeighbors = 0;
      if (x > 0 && isBg[i - 1]) bgNeighbors++;
      if (x < size - 1 && isBg[i + 1]) bgNeighbors++;
      if (y > 0 && isBg[i - size]) bgNeighbors++;
      if (y < size - 1 && isBg[i + size]) bgNeighbors++;

      const a = bgNeighbors > 0 ? Math.max(0.25, 1 - bgNeighbors * 0.22) : 1;
      px[i * 4 + 3] = Math.round(a * 255);
      alpha[i] = a;

      const o = i * 4;
      const lum = (0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]) / 255;
      // Базовая высота + микрорельеф яркости
      height[i] = a * (0.28 + lum * 0.72);
    }
  }
  srcCtx.putImageData(imgData, 0, 0);

  // Небольшое сглаживание карты высот для плавного 3D-скоса по краям
  const smoothHeight = new Float32Array(total);
  for (let y = 1; y < size - 1; y++) {
    const row = y * size;
    for (let x = 1; x < size - 1; x++) {
      const idx = row + x;
      if (alpha[idx] === 0) continue;
      smoothHeight[idx] =
        (height[idx - size - 1] +
          2 * height[idx - size] +
          height[idx - size + 1] +
          2 * height[idx - 1] +
          4 * height[idx] +
          2 * height[idx + 1] +
          height[idx + size - 1] +
          2 * height[idx + size] +
          height[idx + size + 1]) /
        16;
    }
  }

  // 3. Генерация Normal Map (оператор Собеля 3x3), Displacement Map и Roughness Map
  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const normCtx = normCanvas.getContext('2d')!;
  const normData = normCtx.createImageData(size, size);
  const np = normData.data;

  const dispCanvas = document.createElement('canvas');
  dispCanvas.width = size;
  dispCanvas.height = size;
  const dispCtx = dispCanvas.getContext('2d')!;
  const dispData = dispCtx.createImageData(size, size);
  const dp = dispData.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughData = roughCtx.createImageData(size, size);
  const rp = roughData.data;

  const normalStrength = 3.4;

  for (let y = 0; y < size; y++) {
    const row = y * size;
    for (let x = 0; x < size; x++) {
      const idx = row + x;
      const o = idx * 4;

      if (alpha[idx] === 0 || x === 0 || y === 0 || x === size - 1 || y === size - 1) {
        np[o] = 128;
        np[o + 1] = 128;
        np[o + 2] = 255;
        np[o + 3] = 255;

        dp[o] = dp[o + 1] = dp[o + 2] = 0;
        dp[o + 3] = 255;

        rp[o] = rp[o + 1] = rp[o + 2] = 180;
        rp[o + 3] = 255;
        continue;
      }

      // Sobel X / Y по сглаженной карте высот
      const tl = smoothHeight[idx - size - 1];
      const t = smoothHeight[idx - size];
      const tr = smoothHeight[idx - size + 1];
      const l = smoothHeight[idx - 1];
      const r = smoothHeight[idx + 1];
      const bl = smoothHeight[idx + size - 1];
      const b = smoothHeight[idx + size];
      const br = smoothHeight[idx + size + 1];

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * normalStrength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * normalStrength;

      let nx = -dX;
      let ny = dY;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      np[o] = Math.round((nx * 0.5 + 0.5) * 255);
      np[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      np[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      np[o + 3] = 255;

      const dVal = Math.round(THREE.MathUtils.clamp(smoothHeight[idx], 0, 1) * 255);
      dp[o] = dp[o + 1] = dp[o + 2] = dVal;
      dp[o + 3] = 255;

      // Металлические блики — более гладкие (низкий roughness), лента — более матовая
      const lum = (0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]) / 255;
      const rVal = Math.round(THREE.MathUtils.clamp(0.75 - lum * 0.48, 0.22, 0.85) * 255);
      rp[o] = rp[o + 1] = rp[o + 2] = rVal;
      rp[o + 3] = 255;
    }
  }

  normCtx.putImageData(normData, 0, 0);
  dispCtx.putImageData(dispData, 0, 0);
  roughCtx.putImageData(roughData, 0, 0);

  const albedoMap = new THREE.CanvasTexture(srcCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = 8;

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.anisotropy = 8;

  const displacementMap = new THREE.CanvasTexture(dispCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  return {
    albedoMap,
    normalMap,
    displacementMap,
    roughnessMap,
    dispose: () => {
      albedoMap.dispose();
      normalMap.dispose();
      displacementMap.dispose();
      roughnessMap.dispose();
    }
  };
}

/** 3D-иллюзия реальной награды на базе выделенного фото и карт нормалей */
function NormalMappedMedal({ medal }: { medal: MedalItem }) {
  const groupRef = useRef<THREE.Group>(null);
  const sourceTex = useTexture(medal.imageFile);

  const maps = useMemo(() => {
    const img = sourceTex.image as HTMLImageElement | undefined;
    if (!img) return null;
    return buildMedalReliefMaps(img);
  }, [sourceTex]);

  useEffect(() => {
    return () => {
      maps?.dispose();
    };
  }, [maps]);

  // Лёгкий параллакс-наклон за движением курсора, чтобы рельеф на карте нормалей «играл» в свете софитов
  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const targetRotY = state.pointer.x * 0.16;
    const targetRotX = -state.pointer.y * 0.12;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, Math.min(1, delta * 5));
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, Math.min(1, delta * 5));
  });

  if (!maps) return null;

  return (
    <group ref={groupRef} position={[0, 0.04, 0]}>
      {/* Лицевая рельефная плоскость с картой нормалей и микро-смещением */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[1.65, 1.65, 96, 96]} />
        <meshStandardMaterial
          map={maps.albedoMap}
          normalMap={maps.normalMap}
          normalScale={new THREE.Vector2(2.3, 2.3)}
          displacementMap={maps.displacementMap}
          displacementScale={0.08}
          roughnessMap={maps.roughnessMap}
          metalness={0.58}
          roughness={0.62}
          transparent
          alphaTest={0.08}
        />
      </mesh>

      {/* Тыльная металлическая сторона медали (видна при развороте на 180°) */}
      <mesh position={[0, 0, -0.008]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[1.65, 1.65, 1, 1]} />
        <meshStandardMaterial
          color={medal.metalColor}
          alphaMap={maps.displacementMap}
          normalMap={maps.normalMap}
          normalScale={new THREE.Vector2(0.8, 0.8)}
          metalness={0.85}
          roughness={0.34}
          transparent
          alphaTest={0.08}
        />
      </mesh>
    </group>
  );
}

MEDALS_DATA.forEach((m) => {
  useTexture.preload(m.imageFile);
});

export function MedalsScene({
  onSelectSection,
  selectedMedalIndex,
  hidden = false
}: MedalsSceneProps) {
  const medal = MEDALS_DATA[selectedMedalIndex] || MEDALS_DATA[0];

  return (
    <group position={[0, 0, 0]}>
      {/* Выставочное освещение под углом, подчёркивающее рельеф карты нормалей */}
      <spotLight
        position={[1.8, 2.8, 3.0]}
        intensity={3.2}
        angle={0.65}
        penumbra={0.55}
        color="#fffbeb"
      />
      <pointLight position={[-2.2, 1.4, 2.2]} intensity={1.8} color="#fde68a" />
      <pointLight position={[2.2, -1.2, 1.8]} intensity={1.1} color="#93c5fd" />
      <pointLight position={[0, 0, -2.5]} intensity={1.0} color="#cbd5e1" />

      <group position={[0, 0, 0]}>
        <NormalMappedMedal key={medal.id} medal={medal} />

        {/* Интерактивный хотспот 1: Описание подвига */}
        <Hotspot
          position={[0, -0.9, 0.25]}
          icon={<BookOpen size={18} />}
          label="Подвиг и основание награждения"
          onClick={() => onSelectSection('biography')}
          color="#d97706"
          hidden={hidden}
        />

        {/* Интерактивный хотспот 2: Исторический формуляр */}
        <Hotspot
          position={[0.72, 0.45, 0.2]}
          icon={<Award size={18} />}
          label="Статус и лента награды"
          onClick={() => onSelectSection('sources')}
          color="#2563eb"
          hidden={hidden}
        />
      </group>
    </group>
  );
}
