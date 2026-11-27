import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Hotspot } from '../components/Hotspot';
import { GlossaryTerm } from '../components/GlossaryTerm';
import type { SectionKey } from '../components/ContestModal';
import {
  BookOpen,
  Volume2,
  MapPin,
  Mountain,
  Compass,
  Shield,
  Clock,
  Move,
  AlertTriangle,
  Tent
} from 'lucide-react';

interface Panorama360SceneProps {
  onSelectSection: (key: SectionKey) => void;
  hidden?: boolean;
}

// Управление FOV зумом в режиме 360° панорамы (колесико мыши)
export function PanoramaZoomController({ disabled = false }: { disabled?: boolean }) {
  const { camera, gl } = useThree();

  useEffect(() => {
    if (disabled) return;
    const dom = gl.domElement.parentElement || gl.domElement;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if ('fov' in camera && typeof camera.fov === 'number') {
        const step = e.deltaY * 0.04;
        camera.fov = Math.max(25, Math.min(80, camera.fov + step));
        camera.updateProjectionMatrix();
      }
    };

    dom.addEventListener('wheel', handleWheel, { passive: false });
    return () => dom.removeEventListener('wheel', handleWheel);
  }, [camera, gl, disabled]);

  return null;
}

// Металлический корпус отдельной секции стенда с латунной рамкой и заклёпками
function PlaqueFrame({
  width,
  height,
  withCrest = false
}: {
  width: number;
  height: number;
  withCrest?: boolean;
}) {
  const frameThickness = 0.032;
  const rivetX = width / 2 - 0.07;
  const rivetY = height / 2 - 0.07;

  return (
    <group>
      {/* Основная бронеплита стенда */}
      <mesh position={[0, 0, -0.04]}>
        <boxGeometry args={[width, height, 0.045]} />
        <meshStandardMaterial color="#151c16" roughness={0.72} metalness={0.4} />
      </mesh>

      {/* Внутренняя углублённая подложка */}
      <mesh position={[0, 0, -0.015]}>
        <boxGeometry args={[width - 0.08, height - 0.08, 0.015]} />
        <meshStandardMaterial color="#0e140f" roughness={0.85} metalness={0.2} />
      </mesh>

      {/* Латунная окантовка */}
      <mesh position={[0, height / 2 + frameThickness / 2 - 0.01, -0.03]}>
        <boxGeometry args={[width + frameThickness * 2, frameThickness, 0.06]} />
        <meshStandardMaterial color="#b45309" roughness={0.32} metalness={0.85} />
      </mesh>
      <mesh position={[0, -height / 2 - frameThickness / 2 + 0.01, -0.03]}>
        <boxGeometry args={[width + frameThickness * 2, frameThickness, 0.06]} />
        <meshStandardMaterial color="#b45309" roughness={0.32} metalness={0.85} />
      </mesh>
      <mesh position={[-width / 2 - frameThickness / 2 + 0.01, 0, -0.03]}>
        <boxGeometry args={[frameThickness, height + frameThickness * 2, 0.06]} />
        <meshStandardMaterial color="#b45309" roughness={0.32} metalness={0.85} />
      </mesh>
      <mesh position={[width / 2 + frameThickness / 2 - 0.01, 0, -0.03]}>
        <boxGeometry args={[frameThickness, height + frameThickness * 2, 0.06]} />
        <meshStandardMaterial color="#b45309" roughness={0.32} metalness={0.85} />
      </mesh>

      {/* Верхняя табличка-гребень для центральной панели */}
      {withCrest && (
        <group position={[0, height / 2 + 0.075, -0.03]}>
          <mesh>
            <boxGeometry args={[1.18, 0.11, 0.05]} />
            <meshStandardMaterial color="#1b241c" roughness={0.55} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.062, 0]}>
            <boxGeometry args={[1.22, 0.02, 0.06]} />
            <meshStandardMaterial color="#d97706" roughness={0.3} metalness={0.88} />
          </mesh>
        </group>
      )}

      {/* Латунные заклёпки по углам */}
      {[
        [-rivetX, rivetY],
        [rivetX, rivetY],
        [-rivetX, -rivetY],
        [rivetX, -rivetY]
      ].map(([rx, ry], idx) => (
        <mesh key={idx} position={[rx, ry, -0.005]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.025, 10]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.28} metalness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

const BOARD_RADIUS = 5.45;

function wrapAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

interface DraggableTriptychBoardProps {
  initialAzimuth?: number;
  initialElevation?: number;
  hidden?: boolean;
  renderCenter: () => React.ReactNode;
  renderLeftWing: () => React.ReactNode;
  renderRightWing: () => React.ReactNode;
}

// Переиспользуемый объёмный трёхстворчатый стенд, свободно перетаскиваемый по 360° сфере
function DraggableTriptychBoard({
  initialAzimuth = 0,
  initialElevation = -0.08,
  hidden = false,
  renderCenter,
  renderLeftWing,
  renderRightWing
}: DraggableTriptychBoardProps) {
  const { camera, gl, controls } = useThree();
  const [angles, setAngles] = useState({
    azimuth: initialAzimuth,
    elevation: initialElevation
  });
  const [isDragging, setIsDragging] = useState(false);

  const anglesRef = useRef(angles);

  useEffect(() => {
    anglesRef.current = angles;
  }, [angles]);

  const dragOffsetRef = useRef<{ az: number; el: number } | null>(null);
  const wingAngle = 0.36;
  const wingX = 2.11;
  const wingZ = 0.28;

  const getRayAngles = useCallback(
    (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      const dir = new THREE.Vector3(ndcX, ndcY, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
      return {
        az: Math.atan2(dir.x, -dir.z),
        el: Math.asin(THREE.MathUtils.clamp(dir.y, -0.98, 0.98))
      };
    },
    [camera, gl]
  );

  const setControlsEnabled = useCallback(
    (enabled: boolean) => {
      const orbit = controls as unknown as { enabled?: boolean } | null;
      if (orbit && typeof orbit.enabled === 'boolean') {
        orbit.enabled = enabled;
      }
    },
    [controls]
  );

  const beginDrag = useCallback(
    (clientX: number, clientY: number) => {
      const ray = getRayAngles(clientX, clientY);
      if (!ray) return;
      dragOffsetRef.current = {
        az: wrapAngle(anglesRef.current.azimuth - ray.az),
        el: anglesRef.current.elevation - ray.el
      };
      setIsDragging(true);
      setControlsEnabled(false);
    },
    [getRayAngles, setControlsEnabled]
  );

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragOffsetRef.current) return;
      const ray = getRayAngles(e.clientX, e.clientY);
      if (!ray) return;
      const nextAz = wrapAngle(ray.az + dragOffsetRef.current.az);
      const nextEl = THREE.MathUtils.clamp(ray.el + dragOffsetRef.current.el, -1.05, 1.05);
      setAngles({ azimuth: nextAz, elevation: nextEl });
    };

    const handlePointerUp = () => {
      dragOffsetRef.current = null;
      setIsDragging(false);
      setControlsEnabled(true);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setControlsEnabled(true);
    };
  }, [isDragging, getRayAngles, setControlsEnabled]);

  useEffect(() => {
    if (!isDragging) return;
    document.body.style.cursor = 'grabbing';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [isDragging]);

  const { position, rotation } = useMemo(() => {
    const cosE = Math.cos(angles.elevation);
    const pos = new THREE.Vector3(
      Math.sin(angles.azimuth) * cosE * BOARD_RADIUS,
      Math.sin(angles.elevation) * BOARD_RADIUS,
      -Math.cos(angles.azimuth) * cosE * BOARD_RADIUS
    );
    const lookMatrix = new THREE.Matrix4().lookAt(
      new THREE.Vector3(0, 0, 0),
      pos,
      new THREE.Vector3(0, 1, 0)
    );
    const euler = new THREE.Euler().setFromRotationMatrix(lookMatrix);
    return {
      position: [pos.x, pos.y, pos.z] as [number, number, number],
      rotation: [euler.x, euler.y, euler.z] as [number, number, number]
    };
  }, [angles.azimuth, angles.elevation]);

  const handleDomPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      beginDrag(e.clientX, e.clientY);
    },
    [beginDrag]
  );

  const handleMeshPointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      beginDrag(e.nativeEvent.clientX, e.nativeEvent.clientY);
    },
    [beginDrag]
  );

  const handleMeshPointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (e.buttons === 0) {
        setControlsEnabled(false);
      }
    },
    [setControlsEnabled]
  );

  const handleMeshPointerOut = useCallback(() => {
    if (!dragOffsetRef.current) {
      setControlsEnabled(true);
    }
  }, [setControlsEnabled]);

  const panelStateClass = isDragging ? 'salang-panel--dragging' : '';

  return (
    <group
      position={position}
      rotation={rotation}
      onPointerDown={handleMeshPointerDown}
      onPointerOver={handleMeshPointerOver}
      onPointerOut={handleMeshPointerOut}
    >
      {/* Мягкая музейная подсветка латунных деталей стенда */}
      <pointLight position={[0, 1.1, 1.4]} intensity={2.2} distance={6} color="#fde68a" />

      {/* Латунные шарнирные стойки между центральной и боковыми створками */}
      {[-1.36, 1.36].map((hx, i) => (
        <group key={i} position={[hx, -0.02, 0.01]}>
          <mesh>
            <cylinderGeometry args={[0.024, 0.024, 1.56, 14]} />
            <meshStandardMaterial color="#d97706" roughness={0.3} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.25} metalness={0.9} />
          </mesh>
          <mesh position={[0, -0.8, 0]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.25} metalness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 1. ЦЕНТРАЛЬНАЯ ПАНЕЛЬ */}
      <group position={[0, 0, 0]}>
        <PlaqueFrame width={2.64} height={1.76} withCrest />
        {!hidden && (
          <Html transform distanceFactor={2.0} position={[0, 0, 0.012]} zIndexRange={[5, 1]}>
            <article
              className={`salang-panel salang-panel-center ${panelStateClass}`.trim()}
              onPointerDown={handleDomPointerDown}
            >
              {renderCenter()}
            </article>
          </Html>
        )}
      </group>

      {/* 2. ЛЕВОЕ КРЫЛО */}
      <group position={[-wingX, -0.02, wingZ]} rotation={[0, wingAngle, 0]}>
        <PlaqueFrame width={1.54} height={1.58} />
        {!hidden && (
          <Html transform distanceFactor={2.0} position={[0, 0, 0.012]} zIndexRange={[5, 1]}>
            <aside
              className={`salang-panel salang-panel-wing ${panelStateClass}`.trim()}
              onPointerDown={handleDomPointerDown}
            >
              {renderLeftWing()}
            </aside>
          </Html>
        )}
      </group>

      {/* 3. ПРАВОЕ КРЫЛО */}
      <group position={[wingX, -0.02, wingZ]} rotation={[0, -wingAngle, 0]}>
        <PlaqueFrame width={1.54} height={1.58} />
        {!hidden && (
          <Html transform distanceFactor={2.0} position={[0, 0, 0.012]} zIndexRange={[5, 1]}>
            <aside
              className={`salang-panel salang-panel-wing ${panelStateClass}`.trim()}
              onPointerDown={handleDomPointerDown}
            >
              {renderRightWing()}
            </aside>
          </Html>
        )}
      </group>
    </group>
  );
}

// Первый стенд: Паспорт и хроника перевала Саланг (впереди)
function SalangInfoBoard({ hidden = false }: { hidden?: boolean }) {
  return (
    <DraggableTriptychBoard
      initialAzimuth={0}
      initialElevation={-0.08}
      hidden={hidden}
      renderCenter={() => (
        <>
          <div className="salang-crest-label">
            <GlossaryTerm
              title="Трасса № 1 (Хайратон — Кабул)"
              description="Главная стратегическая автодорога Афганистана протяжённостью около 420 км, связывавшая границу СССР со столицей страны."
              placement="bottom"
            >
              Трасса № 1
            </GlossaryTerm>
            {' • '}
            <GlossaryTerm
              title="ОКСВА"
              description="Ограниченный контингент советских войск в Афганистане — официальное наименование группировки советских войск в 1979–1989 гг."
              placement="bottom"
            >
              ОКСВА
            </GlossaryTerm>
          </div>

          <header className="salang-center-header">
            <div className="salang-kicker">
              <Compass size={13} />
              <span>
                <GlossaryTerm
                  title="Координаты перевала"
                  description="35°19′ северной широты, 69°02′ восточной долготы — граница провинций Парван и Баглан в северо-восточном Афганистане."
                  placement="bottom"
                  align="left"
                >
                  35°19′ с. ш. 69°02′ в. д.
                </GlossaryTerm>
                {' • '}
                <GlossaryTerm
                  title="Горная система Гиндукуш"
                  description="Мощный высокогорный хребет в Центральной Азии высотой свыше 7 000 м, разделяющий север и центр Афганистана."
                  placement="bottom"
                  align="right"
                >
                  Главный хребет Гиндукуша
                </GlossaryTerm>
              </span>
            </div>
            <div className="salang-title-row">
              <h2>Перевал Саланг</h2>
              <span className="salang-interactive-hint">
                <Move size={11} />
                перетащите доску • наведите на термины
              </span>
            </div>
          </header>

          <div className="salang-telemetry-grid">
            <div className="salang-stat-box">
              <span className="salang-stat-value">
                <GlossaryTerm
                  title="Высота перевала (3 878 м)"
                  description="Отметка старой перевальной дороги через гребень Гиндукуша, использовавшейся до открытия тоннеля и в обходных рейдах."
                  align="left"
                >
                  3 878 м
                </GlossaryTerm>
              </span>
              <span className="salang-stat-label">Высота перевала</span>
            </div>
            <div className="salang-stat-box">
              <span className="salang-stat-value">
                <GlossaryTerm
                  title="Тоннель Саланг (2,67 км)"
                  description="Высокогорная транспортная галерея на отметке 3 363 м над уровнем моря; в 1980-е гг. один из самых высокогорных автотоннелей мира."
                >
                  2,67 км
                </GlossaryTerm>
              </span>
              <span className="salang-stat-label">Тоннель (3 363 м)</span>
            </div>
            <div className="salang-stat-box">
              <span className="salang-stat-value">
                <GlossaryTerm
                  title="Дистанция до Кабула"
                  description="После прокладки тоннеля путь от северных провинций до столицы сократился примерно на 110 км, а трасса стала круглогодичной."
                  align="right"
                >
                  110 км
                </GlossaryTerm>
              </span>
              <span className="salang-stat-label">До Кабула</span>
            </div>
          </div>

          <div className="salang-center-copy">
            <p>
              <GlossaryTerm
                title="«Дорога жизни»"
                description="Фронтовое название трассы через Саланг: от её сохранности напрямую зависели боеспособность и снабжение гарнизонов в Кабуле и южных провинциях."
                align="left"
              >
                <strong>«Дорога жизни»</strong>
              </GlossaryTerm>{' '}
              <GlossaryTerm
                title="40-я общевойсковая армия"
                description="Основное войсковое объединение ОКСВА в составе Туркестанского военного округа (1979–1989 гг.), насчитывавшее свыше 100 тыс. военнослужащих."
              >
                <strong>40-й армии</strong>
              </GlossaryTerm>
              : единственная всесезонная автомобильная магистраль от границы{' '}
              <GlossaryTerm
                title="СССР"
                description="Союз Советских Социалистических Республик; южная государственная граница проходила по реке Амударья."
              >
                СССР
              </GlossaryTerm>{' '}
              (
              <GlossaryTerm
                title="Хайратон — Термез"
                description="Крупнейший приграничный логистический узел и «Мост Дружбы» через Амударью, через который шли военные и гражданские грузы из Узбекской ССР."
              >
                Хайратон — Термез
              </GlossaryTerm>
              ) к Кабулу. Через скальный массив на высоте свыше трёх километров шли
              бесконечные колонны с топливом, боеприпасами и продовольствием.
            </p>
          </div>

          <footer className="salang-callout">
            <Shield size={15} />
            <span>
              Оборону{' '}
              <GlossaryTerm
                title="Высокогорные заставы"
                description="Укреплённые опорные пункты боевого охранения вдоль серпантинов и у порталов тоннеля, круглосуточно защищавшие трассу от засад и диверсий."
                align="left"
              >
                высокогорных застав
              </GlossaryTerm>{' '}
              несли десантники{' '}
              <GlossaryTerm
                title="103-я гвардейская ВДД"
                description="103-я гвардейская Краснознамённая ордена Кутузова воздушно-десантная дивизия (Витебская) — вошла в Афганистан в декабре 1979 г. и вышла последней в феврале 1989 г."
              >
                103-й гв. ВДД
              </GlossaryTerm>{' '}
              и{' '}
              <GlossaryTerm
                title="350-й гвардейский ПДП"
                description="350-й гвардейский парашютно-десантный Краснознамённый ордена Суворова полк («полтинник»), где служил Алексей Козлов."
              >
                350-го полка
              </GlossaryTerm>{' '}
              — боевые будни которых запечатлел{' '}
              <GlossaryTerm
                title="Военкор (военный корреспондент)"
                description="Военнослужащий или журналист, снимавший боевые операции и фронтовую жизнь на передовой; рядовой А. Козлов совмещал службу пулемётчика и фотолетописца."
                align="right"
              >
                военкор
              </GlossaryTerm>{' '}
              Алексей Козлов.
            </span>
          </footer>
        </>
      )}
      renderLeftWing={() => (
        <>
          <div className="salang-wing-title">
            <Mountain size={14} />
            <span>Профиль высоты</span>
          </div>

          <div className="salang-profile-chart">
            <svg viewBox="0 0 260 116" className="salang-svg" aria-hidden="true">
              <defs>
                <linearGradient id="salangPeakFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d97706" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#151c16" stopOpacity="0.05" />
                </linearGradient>
              </defs>
              <line x1="8" y1="92" x2="252" y2="92" stroke="rgba(255,255,255,0.14)" strokeDasharray="3 3" />
              <path
                d="M 12 88 L 62 72 L 106 34 L 132 18 L 160 34 L 204 62 L 248 56 L 248 92 L 12 92 Z"
                fill="url(#salangPeakFill)"
              />
              <path
                d="M 12 88 L 62 72 L 106 34 L 132 18 L 160 34 L 204 62 L 248 56"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
              />
              <line x1="106" y1="34" x2="160" y2="34" stroke="#fef08a" strokeWidth="2.5" strokeDasharray="4 3" />
              <circle cx="16" cy="86" r="3" fill="#fbbf24" />
              <circle cx="132" cy="18" r="3.5" fill="#fef08a" />
              <circle cx="244" cy="56" r="3" fill="#fbbf24" />
              <text x="12" y="106" fill="#94a3b8" fontSize="9">Хайратон 300 м</text>
              <text x="95" y="12" fill="#fef08a" fontSize="9.5" fontWeight="bold">3 878 м</text>
              <text x="103" y="47" fill="#fde68a" fontSize="8.5">Тоннель 3 363 м</text>
              <text x="192" y="106" fill="#94a3b8" fontSize="9">Кабул 1 800 м</text>
            </svg>
          </div>

          <ul className="salang-conditions-list">
            <li>
              <strong>Климат:</strong> морозы до −30 °C, шквальные ветры и сходы{' '}
              <GlossaryTerm
                title="Снежные лавины"
                description="Зимой и весной лавины нередко засыпали подъезды к порталам и сбрасывали машины в ущелье; расчистку вели инженерные и сапёрные подразделения."
                align="left"
              >
                снежных лавин
              </GlossaryTerm>
              .
            </li>
            <li>
              <strong>Трасса:</strong> крутые{' '}
              <GlossaryTerm
                title="Горные серпантины"
                description="Узкая дорога с резкими петлями над отвесными обрывами без ограждений, где малейшая ошибка или подрыв техники перекрывали всю колонну."
                align="left"
              >
                серпантины
              </GlossaryTerm>{' '}
              и{' '}
              <GlossaryTerm
                title="Разрежённый горный воздух"
                description="На высоте более 3 000 м из-за нехватки кислорода бойцы быстро уставали, а двигатели грузовиков и БТРов теряли до трети мощности."
                align="right"
              >
                разрежённый воздух
              </GlossaryTerm>
              .
            </li>
            <li>
              <strong>Тоннель:</strong> 2,67 км{' '}
              <GlossaryTerm
                title="Загазованная галерея"
                description="При заторах внутри тоннеля выхлопные газы дизельных колонн не выветривались из-за слабой вентиляции — пребывание там угрожало тяжёлым отравлением угарным газом."
                align="left"
              >
                загазованной галереи
              </GlossaryTerm>{' '}
              под толщей скал.
            </li>
          </ul>
        </>
      )}
      renderRightWing={() => (
        <>
          <div className="salang-wing-title">
            <Clock size={14} />
            <span>Хроника рубежа</span>
          </div>

          <ol className="salang-timeline">
            <li>
              <span className="salang-year">
                <GlossaryTerm
                  title="1964 год — открытие тоннеля"
                  description="Высокогорный тоннель Саланг возведён афганскими строителями совместно с советскими специалистами («Метрострой») и стал крупнейшим инженерным объектом региона."
                  placement="bottom"
                  align="left"
                >
                  1964
                </GlossaryTerm>
              </span>
              <p>Открытие высокогорного тоннеля Саланг, построенного с помощью советских инженеров.</p>
            </li>
            <li>
              <span className="salang-year">1979–1989</span>
              <p>
                Круглосуточная проводка{' '}
                <GlossaryTerm
                  title="Автоколонны («наливники»)"
                  description="Колонны грузовиков и топливозаправщиков, следовавшие под прикрытием бронетехники и вертолётов огневой поддержки для снабжения войск в Кабуле."
                  align="left"
                >
                  автоколонн
                </GlossaryTerm>{' '}
                и{' '}
                <GlossaryTerm
                  title="Боевое охранение"
                  description="Система сторожевых застав, инженерной разведки и бронегрупп, обеспечивавшая прохождение колонн через горные ущелья."
                  align="right"
                >
                  боевое охранение
                </GlossaryTerm>{' '}
                застав 40-й армии.
              </p>
            </li>
            <li>
              <span className="salang-year">1984–1986</span>
              <p>
                Рейды и служба{' '}
                <GlossaryTerm
                  title="4-я парашютно-десантная рота"
                  description="Подразделение 2-го батальона 350-го гв. ПДП, в котором с октября 1984 по апрель 1986 гг. служил гвардии рядовой А. Р. Козлов."
                  align="left"
                >
                  4-й роты
                </GlossaryTerm>{' '}
                <GlossaryTerm
                  title="350-й гв. ПДП"
                  description="350-й гвардейский парашютно-десантный полк 103-й Витебской гвардейской дивизии ВДВ, участвовавший в операциях на Гиндукуше и в Панджшере."
                  align="right"
                >
                  350-го гв. ПДП
                </GlossaryTerm>{' '}
                на постах выше 3 000 метров.
              </p>
            </li>
            <li>
              <span className="salang-year">
                <GlossaryTerm
                  title="Февраль 1989 — вывод ОКСВА"
                  description="Финальный этап вывода советских войск: по зимней трассе через перевал Саланг последние колонны 40-й армии ушли к границе в Термезе к 15 февраля 1989 года."
                  align="left"
                >
                  Февраль 1989
                </GlossaryTerm>
              </span>
              <p>Вывод советских войск из Афганистана через заснеженный перевал Саланг.</p>
            </li>
          </ol>
        </>
      )}
    />
  );
}

// Второй стенд (напротив): Обстановка Афганской войны, тактика и фронтовой быт (1979–1989)
function AfghanContextBoard({ hidden = false }: { hidden?: boolean }) {
  return (
    <DraggableTriptychBoard
      initialAzimuth={Math.PI}
      initialElevation={-0.08}
      hidden={hidden}
      renderCenter={() => (
        <>
          <div className="salang-crest-label">
            <GlossaryTerm
              title="ДРА (Демократическая Республика Афганистан)"
              description="Государство, существовавшее в Афганистане в 1978–1987 гг. (затем Республика Афганистан), на территории которого советские войска выполняли интернациональный долг."
              placement="bottom"
            >
              ДРА
            </GlossaryTerm>
            {' • '}
            <GlossaryTerm
              title="ТВД (Театр боевых действий)"
              description="Территория со сложнейшим горно-пустынным рельефом площадью ~652 тыс. км², без сплошной линии фронта и тыла."
              placement="bottom"
            >
              ТВД 1979–1989
            </GlossaryTerm>
          </div>

          <header className="salang-center-header">
            <div className="salang-kicker">
              <Compass size={13} />
              <span>
                <GlossaryTerm
                  title="Декабрь 1979 — ввод ОКСВА"
                  description="25 декабря 1979 г. начался ввод советских подразделений в ДРА (включая десантирование 103-й гв. ВДД на аэродромы Кабул и Баграм)."
                  placement="bottom"
                  align="left"
                >
                  1979–1989 гг.
                </GlossaryTerm>
                {' • '}
                <GlossaryTerm
                  title="Интернациональный долг"
                  description="Официальная формулировка советской эпохи, обозначавшая военную, инженерную и гуманитарную миссию в Афганистане."
                  placement="bottom"
                  align="right"
                >
                  Интернациональный долг
                </GlossaryTerm>
              </span>
            </div>
            <div className="salang-title-row">
              <h2>Обстановка и быт войны</h2>
              <span className="salang-interactive-hint">
                <Move size={11} />
                перетащите доску • наведите на термины
              </span>
            </div>
          </header>

          <div className="salang-telemetry-grid">
            <div className="salang-stat-box">
              <span className="salang-stat-value">
                <GlossaryTerm
                  title="~620 тысяч человек"
                  description="Общая численность советских военнослужащих и вольнонаёмных специалистов, прошедших службу в Афганистане за 9 лет кампании."
                  align="left"
                >
                  ~620 тыс.
                </GlossaryTerm>
              </span>
              <span className="salang-stat-label">Прошли через ДРА</span>
            </div>
            <div className="salang-stat-box">
              <span className="salang-stat-value">
                <GlossaryTerm
                  title="Около 80% гор и плато"
                  description="Основную часть страны занимают труднодоступные хребты Гиндукуша и Памира, что ограничивало манёвр бронетехники и требовало десантов и авиации."
                >
                  ~80% гор
                </GlossaryTerm>
              </span>
              <span className="salang-stat-label">Сложный рельеф</span>
            </div>
            <div className="salang-stat-box">
              <span className="salang-stat-value">
                <GlossaryTerm
                  title="9 лет 1 месяц и 21 день"
                  description="Длительность пребывания советских войск в Афганистане — с 25 декабря 1979 г. по 15 февраля 1989 г."
                  align="right"
                >
                  9 лет 51 д.
                </GlossaryTerm>
              </span>
              <span className="salang-stat-label">Длительность войны</span>
            </div>
          </div>

          <div className="salang-center-copy">
            <p>
              <GlossaryTerm
                title="«Война без линии фронта»"
                description="В Афганистане не было привычных окопов и тыла: боестолкновение могло начаться у любого ущелья, моста или поливного сада вдоль трассы."
                align="left"
              >
                <strong>Война без линии фронта:</strong>
              </GlossaryTerm>{' '}
              гарнизоны контролировали города, аэродромы и дороги, а в ущельях,{' '}
              <GlossaryTerm
                title="«Зелёнка» (зелёная зона)"
                description="Густые орошаемые сады, виноградники и заросли вдоль рек и арыков, пересечённые глиняными стенами — крайне опасный район для засад."
              >
                «зелёнках»
              </GlossaryTerm>{' '}
              и{' '}
              <GlossaryTerm
                title="Кишлак"
                description="Традиционное укреплённое сельское поселение в Афганистане, окружённое высокими глинобитными стенами (дувалами)."
              >
                кишлаках
              </GlossaryTerm>{' '}
              действовали отряды{' '}
              <GlossaryTerm
                title="Моджахеды («духи»)"
                description="Вооружённые формирования афганской оппозиции, опиравшиеся на знание гор, поддержку из-за рубежа и партизанскую тактику внезапных налётов."
                align="right"
              >
                моджахедов
              </GlossaryTerm>
              . Главной опасностью оставались{' '}
              <GlossaryTerm
                title="Минная война"
                description="Массовое минирование дорог, троп и площадок высадки: на минах и фугасах приходилась значительная доля потерь автоколонн и бронетехники."
              >
                минная война
              </GlossaryTerm>{' '}
              и обстрелы колонн с господствующих высот.
            </p>
          </div>

          <footer className="salang-callout">
            <Shield size={15} />
            <span>
              <GlossaryTerm
                title="ВДВ и тактические десанты"
                description="Воздушно-десантные войска на вертолётах Ми-8 и Ми-24 первыми захватывали горные гребни («блоки»), прикрывая проход колонн и зачищая ущелья."
                align="left"
              >
                Подразделения ВДВ
              </GlossaryTerm>{' '}
              несли основную тяжесть горных рейдов в{' '}
              <GlossaryTerm
                title="Панджшер и Гардез"
                description="Районы наиболее ожесточённых боёв 350-го полка; именно в бою на Гардезской дороге рядовой Алексей Козлов заслужил медаль «За отвагу»."
                align="right"
              >
                Панджшере и под Гардезом
              </GlossaryTerm>
              , сутками действуя в отрыве от баз.
            </span>
          </footer>
        </>
      )}
      renderLeftWing={() => (
        <>
          <div className="salang-wing-title">
            <AlertTriangle size={14} />
            <span>Тактика и угрозы</span>
          </div>

          <div className="salang-profile-chart">
            <svg viewBox="0 0 260 116" className="salang-svg" aria-hidden="true">
              <defs>
                <linearGradient id="contextDangerGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#b91c1c" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="#d97706" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#15803d" stopOpacity="0.3" />
                </linearGradient>
              </defs>
              <rect x="10" y="16" width="240" height="84" rx="5" fill="url(#contextDangerGrad)" stroke="rgba(217,119,6,0.35)" />
              <path d="M 16 86 L 54 32 L 92 86 Z" fill="rgba(220,38,38,0.28)" stroke="#f87171" strokeWidth="1.5" />
              <line x1="100" y1="78" x2="162" y2="78" stroke="#fbbf24" strokeWidth="3" strokeDasharray="5 3" />
              <circle cx="131" cy="78" r="6" fill="none" stroke="#fef08a" strokeWidth="1.8" />
              <circle cx="131" cy="78" r="2" fill="#ef4444" />
              <rect x="174" y="46" width="66" height="40" rx="3" fill="rgba(34,197,94,0.22)" stroke="#4ade80" strokeWidth="1.4" />
              <text x="26" y="96" fill="#fca5a5" fontSize="8.5" fontWeight="bold">Высоты</text>
              <text x="108" y="96" fill="#fde68a" fontSize="8.5" fontWeight="bold">Фугасы</text>
              <text x="180" y="96" fill="#86efac" fontSize="8.5" fontWeight="bold">«Зелёнка»</text>
              <text x="34" y="27" fill="#fef08a" fontSize="8.5">Обстрелы сверху</text>
              <text x="179" y="39" fill="#bbf7d0" fontSize="8.5">Засады у дувалов</text>
            </svg>
          </div>

          <ul className="salang-conditions-list">
            <li>
              <strong>Дороги:</strong>{' '}
              <GlossaryTerm
                title="Фугасы и пластиковые мины"
                description="Противотанковые фугасы с дистанционным подрывом и мины в пластиковых корпусах (TS-6.1), которые не всегда брали обычные миноискатели."
                align="left"
              >
                фугасы и мины
              </GlossaryTerm>{' '}
              на горных дорогах и подъездах к заставам.
            </li>
            <li>
              <strong>Укрытия:</strong> прочные глиняные{' '}
              <GlossaryTerm
                title="Дувалы"
                description="Глинобитные заборы толщиной до метра вокруг кишлаков и садов: за ними скрывались огневые точки, практически неуязвимые для обычных пуль."
                align="left"
              >
                дувалы
              </GlossaryTerm>{' '}
              и густая «зелёнка» вдоль арыков.
            </li>
            <li>
              <strong>Оружие:</strong>{' '}
              <GlossaryTerm
                title="РПГ и пулемёты ДШК"
                description="Ручные противотанковые гранатомёты и крупнокалиберные 12,7-мм пулемёты ДШК, пробивавшие броню БТРов и поражавшие вертолёты на горных высотах."
                align="left"
              >
                РПГ, ДШК
              </GlossaryTerm>{' '}
              и с 1986 г. —{' '}
              <GlossaryTerm
                title="ПЗРК «Стингер»"
                description="Американский переносной зенитный ракетный комплекс, появление которого резко изменило тактику советской транспортной и штурмовой авиации."
                align="right"
              >
                ПЗРК «Стингер»
              </GlossaryTerm>
              .
            </li>
          </ul>
        </>
      )}
      renderRightWing={() => (
        <>
          <div className="salang-wing-title">
            <Tent size={14} />
            <span>Фронтовой быт</span>
          </div>

          <ol className="salang-timeline">
            <li>
              <span className="salang-year">Выкладка 30–40 кг</span>
              <p>
                В горах боец нёс бронежилет, фляги,{' '}
                <GlossaryTerm
                  title="БК (боекомплект)"
                  description="Увеличенный запас патронов, гранат и пулемётных лент, рассчитанный на автономный многодневный рейд без подвоза."
                  placement="bottom"
                  align="left"
                >
                  БК
                </GlossaryTerm>{' '}
                и оружие — у пулемётчика{' '}
                <GlossaryTerm
                  title="ПКМ (7,62 мм)"
                  description="Пулемёт Калашникова модернизированный с коробами патронных лент — тяжёлое, но незаменимое оружие огневой поддержки роты."
                  placement="bottom"
                  align="right"
                >
                  ПКМ
                </GlossaryTerm>
                .
              </p>
            </li>
            <li>
              <span className="salang-year">Климат и вода</span>
              <p>
                Жара до +45 °C, дефицит чистой воды,{' '}
                <GlossaryTerm
                  title="Инфекции (гепатит, брюшной тиф)"
                  description="Из-за нехватки обеззараженной воды и тяжёлой санитарной обстановки значительная часть потерь строя приходилась на «желтуху» и малярию."
                  align="left"
                >
                  гепатит
                </GlossaryTerm>{' '}
                и резкие морозы в горах.
              </p>
            </li>
            <li>
              <span className="salang-year">Память и песня</span>
              <p>
                Редкие письма{' '}
                <GlossaryTerm
                  title="Полевая почта"
                  description="Солдатские письма из частей ОКСВА шли по номеру полевой почты; за каждой весточкой из дома и кадром плёнки стояла особая ценность."
                  align="left"
                >
                  полевой почтой
                </GlossaryTerm>{' '}
                и песни в 350-м полку — рождение{' '}
                <GlossaryTerm
                  title="Ансамбль «Голубые береты»"
                  description="Легендарный ансамбль десантников, основанный в ноябре 1985 г. в 350-м полку; первые концерты и будни ансамбля запечатлел А. Козлов."
                  align="right"
                >
                  «Голубых беретов»
                </GlossaryTerm>
                .
              </p>
            </li>
            <li>
              <span className="salang-year">1988–1989</span>
              <p>
                <GlossaryTerm
                  title="Женевские соглашения и вывод"
                  description="После подписания Женевских соглашений в апреле 1988 г. начался поэтапный вывод частей 40-й армии, завершившийся 15 февраля 1989 г."
                  align="left"
                >
                  Женевские соглашения
                </GlossaryTerm>{' '}
                и возвращение частей на Родину.
              </p>
            </li>
          </ol>
        </>
      )}
    />
  );
}

export function Panorama360Scene({ onSelectSection, hidden = false }: Panorama360SceneProps) {
  return (
    <group>
      <PanoramaZoomController disabled={hidden} />
      <SalangInfoBoard hidden={hidden} />
      <AfghanContextBoard hidden={hidden} />
      <Hotspot
        position={[0, 1.3, -6.2]}
        icon={<BookOpen size={18} />}
        label="Биография и боевые заслуги"
        onClick={() => onSelectSection('biography')}
        hidden={hidden}
      />
      <Hotspot
        position={[5.6, 0.6, -2.8]}
        icon={<Volume2 size={18} />}
        label="Голоса памяти: аудиоархив"
        onClick={() => onSelectSection('audio')}
        hidden={hidden}
      />
      <Hotspot
        position={[-5.2, 0.4, -3.8]}
        icon={<MapPin size={18} />}
        label="Увековечение памяти земляка"
        onClick={() => onSelectSection('memory')}
        hidden={hidden}
      />
    </group>
  );
}
