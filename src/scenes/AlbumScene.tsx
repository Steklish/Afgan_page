import { useState, useEffect, useMemo } from 'react';
import { useTexture, Html } from '@react-three/drei';
import * as THREE from 'three';
import { loadAlbumPhotos, type AlbumPhoto } from '../config/album';
import { Maximize2 } from 'lucide-react';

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
  const texture = useTexture(photo.src);
  const cardLabel = photo.name
    ? `№ ${index + 1}: ${photo.name.length > 24 ? `${photo.name.slice(0, 24)}...` : photo.name}`
    : `Снимок № ${index + 1}`;

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const cardScale = hovered ? 1.07 : 1;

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
        <boxGeometry args={[1.65, 1.25, 0.04]} />
        <meshStandardMaterial
          color={hovered ? '#475569' : '#1e242d'}
          roughness={0.55}
          metalness={0.15}
        />
      </mesh>

      {/* Лицевая сторона фотографии (к центру пространства) */}
      <mesh position={[0, 0, 0.023]}>
        <planeGeometry args={[1.5, 1.1]} />
        <meshBasicMaterial map={texture} />
      </mesh>

      {/* Тыльная сторона фотографии (видна при внешнем облёте) */}
      <mesh position={[0, 0, -0.023]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.5, 1.1]} />
        <meshBasicMaterial map={texture} />
      </mesh>

      {/* Подсказка при наведении (скрыта при модальных окнах) */}
      {!hidden && hovered && (
        <Html distanceFactor={9} position={[0, -0.78, 0.05]} center zIndexRange={[1, 5]}>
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
