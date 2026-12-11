import * as THREE from 'three';

export interface MedalReliefTextures {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  displacementMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Генерирует прозрачную маску (BFS flood-fill с краёв от чёрного фона),
 * карту нормалей (Sobel 3x3), карту смещения и карту шероховатости.
 */
export function buildMedalReliefMaps(image: HTMLImageElement, size = 768): MedalReliefTextures {
  const total = size * size;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = size;
  srcCanvas.height = size;
  const srcCtx = srcCanvas.getContext('2d')!;
  srcCtx.drawImage(image, 0, 0, size, size);

  const imgData = srcCtx.getImageData(0, 0, size, size);
  const px = imgData.data;

  // 1. Flood-fill от всех 4 границ для удаления только внешнего #000000 фона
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
      height[i] = a * (0.28 + lum * 0.72);
    }
  }
  srcCtx.putImageData(imgData, 0, 0);

  // Сглаживание карты высот для плавного 3D-скоса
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

  // 3. Генерация Normal Map (Sobel 3x3), Displacement Map и Roughness Map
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
