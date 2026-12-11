import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { MEDALS_DATA, type MedalItem } from '../config/medals';
import { buildMedalReliefMaps } from '../utils/medalRelief';

interface MedalsSceneProps {
  selectedMedalIndex: number;
}

/** 3D-иллюзия реальной награды на базе выделенного фото и карт нормалей */
function NormalMappedMedal({ medal }: { medal: MedalItem }) {
  const groupRef = useRef<THREE.Group>(null);
  const sourceTex = useTexture(medal.imageFile);
  const normalIntensity = medal.normalIntensity ?? 2.3;
  const displacementScale = medal.displacementScale ?? 0.08;

  const maps = useMemo(() => {
    const img = sourceTex.image as HTMLImageElement | undefined;
    if (!img) return null;
    return buildMedalReliefMaps(img, 768);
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
          normalScale={new THREE.Vector2(normalIntensity, normalIntensity)}
          displacementMap={maps.displacementMap}
          displacementScale={displacementScale}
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

export function MedalsScene({ selectedMedalIndex }: MedalsSceneProps) {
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
      </group>
    </group>
  );
}
