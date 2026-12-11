import { useState, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { loadAlbumPhotos, type AlbumPhoto } from '../config/album';
import { Maximize2 } from 'lucide-react';

const THUMB_MAX_W = 512;
const THUMB_MAX_H = 384;
const MAX_CONCURRENT_LOADS = 4;

const textureCache = new Map<string, THREE.Texture>();
const pendingListeners = new Map<string, Set<(tex: THREE.Texture | null) => void>>();
const loadQueue: string[] = [];
let activeLoads = 0;

function pumpTextureQueue() {
  while (activeLoads < MAX_CONCURRENT_LOADS && loadQueue.length > 0) {
    const src = loadQueue.shift()!;
    if (textureCache.has(src)) {
      const cached = textureCache.get(src)!;
      pendingListeners.get(src)?.forEach((cb) => cb(cached));
      pendingListeners.delete(src);
      continue;
    }

    activeLoads++;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {});
        }
        const scale = Math.min(THUMB_MAX_W / img.naturalWidth, THUMB_MAX_H / img.naturalHeight, 1);
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.needsUpdate = true;
        textureCache.set(src, tex);
        pendingListeners.get(src)?.forEach((cb) => cb(tex));
      } catch {
        pendingListeners.get(src)?.forEach((cb) => cb(null));
      } finally {
        pendingListeners.delete(src);
        activeLoads--;
        pumpTextureQueue();
      }
    };
    img.onerror = () => {
      pendingListeners.get(src)?.forEach((cb) => cb(null));
      pendingListeners.delete(src);
      activeLoads--;
      pumpTextureQueue();
    };
    img.src = src;
  }
}

function useLazyAlbumTexture(src: string, shouldLoad: boolean): THREE.Texture | null {
  const [loadedTexture, setLoadedTexture] = useState<THREE.Texture | null>(
    () => textureCache.get(src) ?? null
  );
  const cached = textureCache.get(src);

  useEffect(() => {
    if (textureCache.has(src) || !shouldLoad) return;

    let cancelled = false;
    const listener = (tex: THREE.Texture | null) => {
      if (!cancelled && tex) setLoadedTexture(tex);
    };

    let set = pendingListeners.get(src);
    if (!set) {
      set = new Set();
      pendingListeners.set(src, set);
      loadQueue.push(src);
    }
    set.add(listener);
    pumpTextureQueue();

    return () => {
      cancelled = true;
      pendingListeners.get(src)?.delete(listener);
    };
  }, [src, shouldLoad]);

  return cached ?? loadedTexture;
}

interface AlbumSceneProps {
  photos?: AlbumPhoto[];
  onOpenLightbox: (index: number) => void;
  hidden?: boolean;
}

// 3D Карточка фотографии в пространственной галерее
function PhotoCard3D({
  photo,
  position,
  rotation,
  index,
  onClick,
  hidden = false
}: {
  photo: AlbumPhoto;
  position: [number, number, number];
  rotation: [number, number, number];
  index: number;
  onClick: () => void;
  hidden?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(() => textureCache.has(photo.src));
  const texture = useLazyAlbumTexture(photo.src, shouldLoad);
  const cardVec = useMemo(() => new THREE.Vector3(...position), [position]);
  const camDirRef = useRef(new THREE.Vector3());
  const toCardRef = useRef(new THREE.Vector3());

  useFrame(({ camera }) => {
    if (shouldLoad) return;
    camera.getWorldDirection(camDirRef.current);
    toCardRef.current.copy(cardVec).sub(camera.position).normalize();
    if (camDirRef.current.dot(toCardRef.current) > -0.15) {
      setShouldLoad(true);
    }
  });
  const cardLabel = photo.name
    ? `№ ${index + 1}: ${photo.name.length > 24 ? `${photo.name.slice(0, 24)}...` : photo.name}`
    : `Снимок № ${index + 1}`;

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const cardScale = hovered ? 1.07 : 1;
  const imgEl = texture?.image as { width?: number; height?: number } | undefined;
  const aspect = imgEl?.width && imgEl?.height ? imgEl.width / imgEl.height : 1.5 / 1.1;
  const maxSpan = 1.55;
  const photoW = aspect >= 1 ? maxSpan : maxSpan * aspect;
  const photoH = aspect >= 1 ? maxSpan / aspect : maxSpan;
  const frameW = photoW + 0.14;
  const frameH = photoH + 0.14;

  return (
    <group
      position={position}
      rotation={rotation}
      scale={[cardScale, cardScale, cardScale]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
        onClick();
      }}
    >
      {/* Рамка и паспарту фотографии */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[frameW, frameH, 0.04]} />
        <meshStandardMaterial
          color={hovered ? '#475569' : '#1e242d'}
          roughness={0.55}
          metalness={0.15}
        />
      </mesh>

      {/* Лицевая сторона фотографии (к центру пространства) */}
      <mesh position={[0, 0, 0.023]}>
        <planeGeometry args={[photoW, photoH]} />
        {texture ? (
          <meshBasicMaterial map={texture} />
        ) : (
          <meshStandardMaterial color="#28313d" roughness={0.8} metalness={0.05} />
        )}
      </mesh>

      {/* Тыльная сторона фотографии (видна при внешнем облёте) */}
      <mesh position={[0, 0, -0.023]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[photoW, photoH]} />
        {texture ? (
          <meshBasicMaterial map={texture} />
        ) : (
          <meshStandardMaterial color="#28313d" roughness={0.8} metalness={0.05} />
        )}
      </mesh>

      {/* Подсказка при наведении (скрыта при модальных окнах) */}
      {!hidden && hovered && (
        <Html distanceFactor={9} position={[0, -(frameH / 2 + 0.16), 0.05]} center zIndexRange={[1, 5]}>
          <button
            className="album-card-btn"
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            title="Нажмите для открытия снимка в высоком разрешении"
          >
            <Maximize2 size={13} />
            <span>{cardLabel}</span>
          </button>
        </Html>
      )}
    </group>
  );
}

// Равномерное сферическое распределение (спираль Фибоначчи) по всему 3D-пространству
function computeSpatialLayout(count: number): Array<{
  position: [number, number, number];
  rotation: [number, number, number];
}> {
  if (count === 0) return [];
  if (count === 1) {
    return [{ position: [0, 0, -2.5], rotation: [0, 0, 0] }];
  }

  const radius = Math.max(4.2, Math.sqrt(count) * 1.05);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const lookMatrix = new THREE.Matrix4();
  const target = new THREE.Vector3(0, 0, 0);
  const up = new THREE.Vector3(0, 1, 0);
  const euler = new THREE.Euler();

  return Array.from({ length: count }, (_, idx) => {
    const yUnit = (1 - (2 * (idx + 0.5)) / count) * 0.82;
    const rXZ = Math.sqrt(Math.max(0, 1 - yUnit * yUnit));
    const theta = idx * goldenAngle;

    const x = Math.cos(theta) * rXZ * radius;
    const y = yUnit * radius;
    const z = Math.sin(theta) * rXZ * radius;

    const pos = new THREE.Vector3(x, y, z);
    lookMatrix.lookAt(target, pos, up);
    euler.setFromRotationMatrix(lookMatrix);

    return {
      position: [x, y, z],
      rotation: [euler.x, euler.y, euler.z]
    };
  });
}

export function AlbumScene({
  photos: externalPhotos,
  onOpenLightbox,
  hidden = false
}: AlbumSceneProps) {
  const [loadedPhotos, setLoadedPhotos] = useState<AlbumPhoto[]>([]);

  useEffect(() => {
    if (externalPhotos && externalPhotos.length > 0) return;
    loadAlbumPhotos()
      .then((data) => setLoadedPhotos(data))
      .catch((err) => console.error('Failed to load album.json:', err));
  }, [externalPhotos]);

  const photos = externalPhotos && externalPhotos.length > 0 ? externalPhotos : loadedPhotos;
  const spatialLayout = useMemo(() => computeSpatialLayout(photos.length), [photos.length]);

  return (
    <group position={[0, 0, 0]}>
      {/* Равномерное 3D-размещение всех фотографий по всему пространству */}
      {photos.map((p, idx) => {
        const placement = spatialLayout[idx];
        if (!placement) return null;

        return (
          <PhotoCard3D
            key={p.id}
            photo={p}
            position={placement.position}
            rotation={placement.rotation}
            index={idx}
            onClick={() => onOpenLightbox(idx)}
            hidden={hidden}
          />
        );
      })}
    </group>
  );
}
