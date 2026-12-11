import { useState, useEffect, Suspense, lazy } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, useTexture, Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  ArrowLeft,
  RotateCw,
  Compass,
  FileText,
  Images,
  Shield,
  Camera,
  Info,
  X
} from 'lucide-react';

import { SCENES, type SceneKey, getSceneByHash } from './config/scenes';
import { MEDALS_DATA } from './config/medals';
import { CAMERAS_DATA } from './config/cameras';
import { loadAlbumPhotos, ALBUM_COLLECTIONS, type AlbumPhoto } from './config/album';
import { assetUrl } from './config/assets';

import { TentScene } from './scenes/TentScene';
const MedalsScene = lazy(() => import('./scenes/MedalsScene').then((m) => ({ default: m.MedalsScene })));
const AlbumScene = lazy(() => import('./scenes/AlbumScene').then((m) => ({ default: m.AlbumScene })));
const CamerasScene = lazy(() => import('./scenes/CamerasScene').then((m) => ({ default: m.CamerasScene })));
const Panorama360Scene = lazy(() =>
  import('./scenes/Panorama360Scene').then((m) => ({ default: m.Panorama360Scene }))
);

import type { SectionKey } from './components/ContestModal';
const ContestModal = lazy(() =>
  import('./components/ContestModal').then((m) => ({ default: m.ContestModal }))
);
const LightboxModal = lazy(() =>
  import('./components/LightboxModal').then((m) => ({ default: m.LightboxModal }))
);
const MagazineModal = lazy(() =>
  import('./components/MagazineModal').then((m) => ({ default: m.MagazineModal }))
);
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { GlossaryText } from './components/GlossaryTerm';

// Панорамный фон (Skybox)
function PaperCardStamps() {
  return (
    <div className="medals-paper-stamps" aria-hidden="true">
      <span className="medals-stamp-secret">СЕКРЕТНО</span>
      <svg className="medals-paper-ornament" viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="44" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" />
        <circle cx="50" cy="50" r="34" stroke="currentColor" strokeWidth="0.9" />
        <circle cx="50" cy="50" r="18" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 2" />
        <path d="M50 4V16M50 84V96M4 50H16M84 50H96" stroke="currentColor" strokeWidth="1.1" />
        <path d="M18 18L26 26M74 74L82 82M82 18L74 26M26 74L18 82" stroke="currentColor" strokeWidth="0.9" />
        <polygon points="50,35 54,46 65,50 54,54 50,65 46,54 35,50 46,46" stroke="currentColor" strokeWidth="0.9" />
      </svg>
    </div>
  );
}

function PanoramaSkybox({ url }: { url: string }) {
  const texture = useTexture(url);
  const { scene } = useThree();

  useEffect(() => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    scene.background = texture;
    scene.environment = texture;
    return () => {
      scene.background = null;
      scene.environment = null;
    };
  }, [texture, scene]);

  return null;
}

useTexture.preload(assetUrl('./images/360_night.png'));
useTexture.preload(assetUrl('./images/360_01.webp'));

// Контроллер камеры с плавной адаптацией под активную сцену
function CameraRig({ sceneKey }: { sceneKey: SceneKey }) {
  const { camera } = useThree();
  const sceneDef = SCENES.find((s) => s.key === sceneKey) || SCENES[0];

  useEffect(() => {
    camera.position.set(...sceneDef.cameraPosition);
    if ('fov' in camera && typeof camera.fov === 'number') {
      camera.fov = sceneDef.fov;
      camera.updateProjectionMatrix();
    }
  }, [sceneKey, camera, sceneDef]);

  return null;
}

export default function App() {
  // Навигация и синхронизация с URL Hash
  const [currentSceneKey, setCurrentSceneKey] = useState<SceneKey>(() => {
    const initial = getSceneByHash(window.location.hash);
    return initial.key;
  });

  const [autoRotate, setAutoRotate] = useState<boolean>(false);

  // Выбор конкретной медали, камеры и альбома
  const [selectedMedalIndex, setSelectedMedalIndex] = useState<number>(0);
  const [selectedCameraIndex, setSelectedCameraIndex] = useState<number>(0);
  const [selectedAlbumIndex, setSelectedAlbumIndex] = useState<number>(0);
  const [isMobileCardOpen, setIsMobileCardOpen] = useState<boolean>(false);

  // Модальные окна конкурса
  const [activeContestModal, setActiveContestModal] = useState<SectionKey | null>(null);

  // Фотоальбом и Lightbox
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState<number>(0);

  // Периодика и статьи (журналы и газеты)
  const [isMagazineModalOpen, setIsMagazineModalOpen] = useState<boolean>(false);
  const [currentMagazineIndex, setCurrentMagazineIndex] = useState<number>(0);

  // Загрузка метаданных альбома
  useEffect(() => {
    loadAlbumPhotos()
      .then((data) => setPhotos(data))
      .catch((err) => console.error('Error loading album.json:', err));
  }, []);

  // Слушатель изменения хэша в URL браузера
  useEffect(() => {
    const handleHashChange = () => {
      const scene = getSceneByHash(window.location.hash);
      setCurrentSceneKey(scene.key);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSelectScene = (key: SceneKey) => {
    const scene = SCENES.find((s) => s.key === key);
    if (scene) {
      window.location.hash = `#/${scene.hash}`;
      setCurrentSceneKey(key);
      setIsMobileCardOpen(false);
    }
  };

  const currentSceneDef = SCENES.find((s) => s.key === currentSceneKey) || SCENES[0];
  const activeMedal = MEDALS_DATA[selectedMedalIndex] || MEDALS_DATA[0];
  const activeCamera = CAMERAS_DATA[selectedCameraIndex] || CAMERAS_DATA[0];
  const activeAlbum = ALBUM_COLLECTIONS[selectedAlbumIndex] || ALBUM_COLLECTIONS[0];
  const activeAlbumPhotos = selectedAlbumIndex === 0 ? photos : (activeAlbum.staticPhotos ?? []);
  const lightboxPhotos = currentSceneKey === 'album' ? activeAlbumPhotos : photos;

  const isAnyModalOpen = activeContestModal !== null || isLightboxOpen || isMagazineModalOpen;
  const isNightTent = currentSceneKey === 'tent';
  const useNightSkybox = currentSceneKey !== 'panorama360';
  const skyboxUrl = assetUrl(useNightSkybox ? './images/360_night.png' : './images/360_01.webp');

  const hasBottomSelector =
    currentSceneKey === 'medals' || currentSceneKey === 'cameras' || currentSceneKey === 'album';

  return (
    <div
      className={`app-root ${hasBottomSelector ? 'app-root--has-selector' : ''} ${isAnyModalOpen ? 'modal-open' : ''}`}
      style={{ width: '100vw', height: '100vh', position: 'relative' }}
    >
      {(currentSceneKey === 'medals' || currentSceneKey === 'cameras') && (
        <div className="medals-tactical-grid" aria-hidden="true" />
      )}
      {/* 1. Верхняя навигационная панель выставки */}
      <div className={`header-overlay ${currentSceneKey === 'tent' ? 'tent-header-overlay' : ''}`}>
        {currentSceneKey === 'tent' ? (
          <div className="tent-header-inner">
            <div className="header-badge">
              {/* <span className="badge-unit">350-й гв. ПДП • Полевой штаб</span> */}
              {/* <span className="header-fold-icon" aria-hidden="true">▾</span> */}
            </div>
            <h1>Алексей Рэмович Козлов</h1>
            <p className="header-desc">
            <h2>воин и фотолетописец</h2>
              Интерактивная 3D-палатка военкора. Осмотрите предметы на столе и у входа, чтобы перейти в выставочные залы.
            </p>
          </div>
        ) : (
          <div className="subscene-header-nav">
            <button
              className="back-to-tent-btn"
              onClick={() => handleSelectScene('tent')}
              title="Вернуться в штабную палатку"
            >
              <ArrowLeft size={16} />
              <span>В штабную палатку</span>
            </button>
            <div className="subscene-title-wrap">
              <h2>{currentSceneDef.title}</h2>
              <p>{currentSceneDef.description}</p>
            </div>
          </div>
        )}
      </div>

      {/* 2. Правая музейная карточка экспоната */}
      {currentSceneKey === 'medals' && (
        <div className={`museum-card museum-card--rich ${isMobileCardOpen ? 'mobile-card-open' : ''}`}>
          <button
            className="mobile-card-close-btn"
            onClick={() => setIsMobileCardOpen(false)}
            aria-label="Свернуть карточку"
          >
            <X size={16} />
          </button>
          <PaperCardStamps />
          <div className="museum-card-top">
            <div className="museum-card-tag">Наградной формуляр</div>
            <span className="salang-interactive-hint">наведите на термины</span>
          </div>

          <h3>
            <GlossaryText text={activeMedal.title} placement="bottom" align="right" />
          </h3>
          <div className="museum-card-subtitle-row">
            <span className="museum-card-subtitle">
              <GlossaryText text={activeMedal.subtitle} placement="bottom" align="right" />
            </span>
            <div className="museum-ribbon-bar" title="Лента / колодка награды">
              {activeMedal.ribbonColors.map((col, idx) => (
                <span key={idx} style={{ backgroundColor: col }} />
              ))}
            </div>
          </div>

          <div className="museum-telemetry-grid">
            <div className="salang-stat-box">
              <span className="salang-stat-value">{activeMedal.year}</span>
              <span className="salang-stat-label">Год вручения</span>
            </div>
            <div className="salang-stat-box">
              <span className="salang-stat-value">
                <GlossaryText text={activeMedal.authority} placement="bottom" align="right" />
              </span>
              <span className="salang-stat-label">Ведомство</span>
            </div>
            <div className="salang-stat-box">
              <span className="salang-stat-value">{activeMedal.categoryLabel}</span>
              <span className="salang-stat-label">Статус</span>
            </div>
          </div>

          <p>
            <GlossaryText text={activeMedal.citation} placement="top" align="right" />
          </p>

          <div className="museum-callout">
            <Shield size={15} />
            <span>
              <GlossaryText text={activeMedal.contextNote} placement="top" align="right" />
            </span>
          </div>

          <div className="museum-card-note">
            <span>3D-файл (GLB):</span>
            <code>{activeMedal.modelFile}</code>
          </div>
        </div>
      )}

      {currentSceneKey === 'cameras' && (
        <div className={`museum-card museum-card--rich ${isMobileCardOpen ? 'mobile-card-open' : ''}`}>
          <button
            className="mobile-card-close-btn"
            onClick={() => setIsMobileCardOpen(false)}
            aria-label="Свернуть карточку"
          >
            <X size={16} />
          </button>
          <PaperCardStamps />
          <div className="museum-card-top">
            <div className="museum-card-tag">Фотоаппаратура военкора</div>
            <span className="salang-interactive-hint">наведите на термины</span>
          </div>

          <h3>
            <GlossaryText text={activeCamera.name} placement="bottom" align="right" />
          </h3>
          <div className="museum-card-subtitle">
            <GlossaryText text={activeCamera.type} placement="bottom" align="right" />
          </div>

          <div className="museum-telemetry-grid">
            <div className="salang-stat-box">
              <span className="salang-stat-value">{activeCamera.era}</span>
              <span className="salang-stat-label">Годы выпуска</span>
            </div>
            <div className="salang-stat-box">
              <span className="salang-stat-value">{activeCamera.apertureSummary}</span>
              <span className="salang-stat-label">Оптика</span>
            </div>
            <div className="salang-stat-box">
              <span className="salang-stat-value">
                <GlossaryText text={activeCamera.filmShort} placement="bottom" align="right" />
              </span>
              <span className="salang-stat-label">Формат</span>
            </div>
          </div>

          <div className="museum-specs-list">
            <div>
              <strong>Объектив:</strong>{' '}
              <GlossaryText text={activeCamera.lens} placement="top" align="right" />
            </div>
            <div>
              <strong>Затвор:</strong>{' '}
              <GlossaryText text={activeCamera.shutter} placement="top" align="right" />
            </div>
            <div>
              <strong>Пленка:</strong>{' '}
              <GlossaryText text={activeCamera.filmType} placement="top" align="right" />
            </div>
          </div>

          <p>
            <GlossaryText text={activeCamera.story} placement="top" align="right" />
          </p>

          <div className="museum-callout">
            <Camera size={15} />
            <span>
              <GlossaryText text={activeCamera.fieldNote} placement="top" align="right" />
            </span>
          </div>

          <div className="museum-card-note">
            <span>3D-модель:</span>
            <code>{activeCamera.modelFile ? activeCamera.modelFile : 'Историческая 3D-реконструкция'}</code>
          </div>
        </div>
      )}

      {currentSceneKey === 'album' && (
        <div className={`museum-card ${isMobileCardOpen ? 'mobile-card-open' : ''}`}>
          <button
            className="mobile-card-close-btn"
            onClick={() => setIsMobileCardOpen(false)}
            aria-label="Свернуть карточку"
          >
            <X size={16} />
          </button>
          <PaperCardStamps />
          <div className="museum-card-tag">{activeAlbum.tag}</div>
          <h3>{activeAlbum.title}</h3>
          <div className="museum-card-subtitle">{activeAlbum.subtitle}</div>
          <p>{activeAlbum.description}</p>
          <button
            className="album-open-all-btn"
            onClick={() => {
              setCurrentPhotoIndex(0);
              setIsLightboxOpen(true);
            }}
          >
            <Images size={16} />
            {activeAlbumPhotos.length > 0
              ? `Смотреть все ${activeAlbumPhotos.length} фото`
              : 'Открыть фотоальбом'}
          </button>
        </div>
      )}

      {/* 3. Нижняя панель переключения элементов в зале */}
      {currentSceneKey === 'medals' && (
        <div className="sub-selector-container">
          <div className="sub-selector-bar">
            {MEDALS_DATA.map((m, idx) => (
              <button
                key={m.id}
                className={`sub-pill-btn ${idx === selectedMedalIndex ? 'active' : ''}`}
                onClick={() => setSelectedMedalIndex(idx)}
              >
                {m.title.split(' ')[0]} {m.title.split(' ')[1] || ''}
              </button>
            ))}
          </div>
        </div>
      )}

      {currentSceneKey === 'cameras' && (
        <div className="sub-selector-container">
          <div className="sub-selector-bar">
            {CAMERAS_DATA.map((c, idx) => (
              <button
                key={c.id}
                className={`sub-pill-btn ${idx === selectedCameraIndex ? 'active' : ''}`}
                onClick={() => setSelectedCameraIndex(idx)}
              >
                {c.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {currentSceneKey === 'album' && (
        <div className="sub-selector-container">
          <div className="sub-selector-bar">
            {ALBUM_COLLECTIONS.map((album, idx) => (
              <button
                key={album.id}
                className={`sub-pill-btn ${idx === selectedAlbumIndex ? 'active' : ''}`}
                onClick={() => {
                  setSelectedAlbumIndex(idx);
                  setCurrentPhotoIndex(0);
                }}
              >
                {album.pillLabel}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Мобильная кнопка открытия/скрытия карточки экспоната */}
      {hasBottomSelector && (
        <button
          className={`mobile-info-toggle-btn ${isMobileCardOpen ? 'active' : ''}`}
          onClick={() => setIsMobileCardOpen((v) => !v)}
          aria-expanded={isMobileCardOpen}
        >
          {isMobileCardOpen ? <X size={14} /> : <Info size={14} />}
          <span>{isMobileCardOpen ? 'Скрыть' : currentSceneKey === 'medals' ? 'Формуляр' : 'Описание'}</span>
        </button>
      )}

      {/* 4. Бейдж локации и кнопка авто-вращения */}
      <div className="location-badge">
        <Compass size={17} className="location-badge-icon" />
        <span className="location-badge-title">
          {currentSceneDef.badge === '--' ? 'Штабная палатка' : currentSceneDef.badge}
        </span>
        {currentSceneKey !== 'panorama360' && (
          <button
            className="autorotate-toggle-btn"
            onClick={() => setAutoRotate(!autoRotate)}
            title="Переключить авто-вращение 3D-модели"
          >
            <RotateCw size={11} className={autoRotate ? 'spin-slow' : ''} />
            <span>{autoRotate ? 'Вращение: Вкл' : 'Пауза'}</span>
          </button>
        )}
      </div>

      {/* 5. Инструкция по управлению */}
      <div className="controls-hint">
        {currentSceneKey === 'panorama360' ? (
          'Вращение: Потяните курсор / Касание • Приближение: Колесо мыши'
        ) : currentSceneKey === 'tent' ? (
          'ЛКМ, Колесо мыши - вращение и масштаб'
        ) : (
          'Вращение: Зажмите ЛКМ • Масштаб: Колесо мыши'
        )}
      </div>

      {/* 6. Кнопка источников (требование положения конкурса) */}
      <button 
        className="sources-btn" 
        onClick={() => setActiveContestModal('sources')}
        title="Источники и архивные фонды (кликните для просмотра)"
        aria-label="Источники и архивы"
      >
        <FileText size={15} className="sources-btn-icon" />
        <span className="sources-btn-label">Источники и архивы</span>
      </button>

      {/* 7. Главный 3D Canvas */}
      <Canvas
        camera={{ position: [0, 1.2, 2.5], fov: 48 }}
        shadows
      >
        {/* Адаптивное глобальное освещение: приглушённое ночное для палатки, чтобы ярко выделялись лампы */}
        <ambientLight
          intensity={isNightTent ? 0.22 : 0.7}
          color={isNightTent ? '#cbd5e1' : '#ffffff'}
        />
        <directionalLight
          position={isNightTent ? [3, 8, 3] : [5, 10, 5]}
          intensity={isNightTent ? 0.42 : 1.6}
          color={isNightTent ? '#93c5fd' : '#ffffff'}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <pointLight
          position={[-4, 3, -2]}
          intensity={isNightTent ? 0.12 : 0.4}
          color="#60a5fa"
        />

        <Suspense fallback={
          <Html center>
            <div className="canvas-loader-box">
              Загрузка 3D-экспоната...
            </div>
          </Html>
        }>
          {/* Панорама перевала: дневная только для 360° панорамы, ночная 360_night.png для остальных сцен */}
          <PanoramaSkybox url={skyboxUrl} />
          <CameraRig sceneKey={currentSceneKey} />

          {/* Зал 0: Полевая палатка военкора (Центральный интерактивный штаб) */}
          {currentSceneKey === 'tent' && (
            <SceneErrorBoundary resetKey="tent">
              <TentScene
                onNavigate={handleSelectScene}
                onSelectSection={setActiveContestModal}
                onOpenAlbum={() => {
                  setCurrentPhotoIndex(0);
                  setIsLightboxOpen(true);
                }}
                onOpenMagazine={(index) => {
                  setCurrentMagazineIndex(index);
                  setIsMagazineModalOpen(true);
                }}
                hidden={isAnyModalOpen}
              />
              <OrbitControls
                enablePan={false}
                minDistance={1.4}
                maxDistance={4.5}
                maxPolarAngle={Math.PI / 2 + 0.05}
                minPolarAngle={Math.PI / 6}
                target={[0, 0.85, 0.4]}
                autoRotate={autoRotate}
                autoRotateSpeed={0.3}
              />
            </SceneErrorBoundary>
          )}

          {/* Зал 1: Медали и награды */}
          {currentSceneKey === 'medals' && (
            <SceneErrorBoundary resetKey={selectedMedalIndex}>
              <MedalsScene selectedMedalIndex={selectedMedalIndex} />
              <OrbitControls
                enablePan={false}
                minDistance={1.4}
                maxDistance={5.5}
                target={[0, 0, 0]}
                autoRotate={autoRotate}
                autoRotateSpeed={1.0}
              />
            </SceneErrorBoundary>
          )}

          {/* Зал 2: Фотоальбом */}
          {currentSceneKey === 'album' && (
            <SceneErrorBoundary resetKey={activeAlbum.id}>
              <AlbumScene
                key={activeAlbum.id}
                photos={activeAlbumPhotos}
                onOpenLightbox={(idx) => {
                  setCurrentPhotoIndex(idx);
                  setIsLightboxOpen(true);
                }}
                hidden={isAnyModalOpen}
              />
              <OrbitControls
                enablePan={true}
                minDistance={0.5}
                maxDistance={18}
                target={[0, 0, 0]}
                autoRotate={autoRotate}
                autoRotateSpeed={0.4}
              />
            </SceneErrorBoundary>
          )}

          {/* Зал 3: Фотоаппаратура военкора */}
          {currentSceneKey === 'cameras' && (
            <SceneErrorBoundary resetKey={selectedCameraIndex}>
              <CamerasScene
                onSelectSection={setActiveContestModal}
                selectedCameraIndex={selectedCameraIndex}
                hidden={isAnyModalOpen}
              />
              <OrbitControls
                enablePan={false}
                minDistance={1.4}
                maxDistance={5.5}
                target={[0, 0.1, 0]}
                autoRotate={autoRotate}
                autoRotateSpeed={1.0}
              />
            </SceneErrorBoundary>
          )}

          {/* Зал 4: 360° Панорама перевала */}
          {currentSceneKey === 'panorama360' && (
            <SceneErrorBoundary resetKey="pano">
              <Panorama360Scene
                onSelectSection={setActiveContestModal}
                hidden={isAnyModalOpen}
              />
              <OrbitControls
                makeDefault
                enablePan={false}
                enableZoom={false}
                rotateSpeed={-0.6}
                minDistance={0.005}
                maxDistance={0.02}
                target={[0, 0, 0]}
              />
            </SceneErrorBoundary>
          )}

        </Suspense>
      </Canvas>

      {/* 8–10. Лениво загружаемые модальные окна (подгружаются только при открытии) */}
      <Suspense fallback={null}>
        {activeContestModal && (
          <ContestModal
            activeModal={activeContestModal}
            onClose={() => setActiveContestModal(null)}
          />
        )}

        {isLightboxOpen && (
          <LightboxModal
            photos={lightboxPhotos}
            currentIndex={currentPhotoIndex}
            isOpen={isLightboxOpen}
            onClose={() => setIsLightboxOpen(false)}
            onSelectIndex={setCurrentPhotoIndex}
          />
        )}

        {isMagazineModalOpen && (
          <MagazineModal
            isOpen={isMagazineModalOpen}
            currentIndex={currentMagazineIndex}
            onClose={() => setIsMagazineModalOpen(false)}
            onSelectIndex={setCurrentMagazineIndex}
          />
        )}
      </Suspense>

      {/* 11. Поверхностные ретро-слои (плёночное зерно и потёртости) */}
      <div className="retro-noise-overlay" aria-hidden="true" />
      <div className="retro-screen-damage-overlay" aria-hidden="true" />
    </div>
  );
}
