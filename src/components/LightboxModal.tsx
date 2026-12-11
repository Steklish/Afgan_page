import { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Calendar, MapPin } from 'lucide-react';
import type { AlbumPhoto } from '../config/album';

export type { AlbumPhoto };

interface LightboxModalProps {
  photos: AlbumPhoto[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

export function LightboxModal({
  photos,
  currentIndex,
  isOpen,
  onClose,
  onSelectIndex
}: LightboxModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') {
        onSelectIndex((currentIndex - 1 + photos.length) % photos.length);
      }
      if (e.key === 'ArrowRight') {
        onSelectIndex((currentIndex + 1) % photos.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentIndex, photos.length, onClose, onSelectIndex]);

  // Ленивая предзагрузка только соседних снимков (предыдущий и следующий)
  useEffect(() => {
    if (!isOpen || photos.length <= 1) return;
    const prevIdx = (currentIndex - 1 + photos.length) % photos.length;
    const nextIdx = (currentIndex + 1) % photos.length;
    [prevIdx, nextIdx].forEach((idx) => {
      const preloadImg = new Image();
      preloadImg.decoding = 'async';
      preloadImg.src = photos[idx].src;
    });
  }, [isOpen, currentIndex, photos]);

  if (!isOpen || photos.length === 0) return null;

  const current = photos[currentIndex];
  const displayName = current.name || `Снимок № ${currentIndex + 1}`;

  const handlePrev = () => {
    onSelectIndex((currentIndex - 1 + photos.length) % photos.length);
  };

  const handleNext = () => {
    onSelectIndex((currentIndex + 1) % photos.length);
  };

  return (
    <div className="lightbox-backdrop" onClick={onClose}>
      <div className="lightbox-container" onClick={(e) => e.stopPropagation()}>
        {/* Top Header */}
        <div className="lightbox-header">
          <div className="lightbox-title-block">
            {current.name && <h3>{current.name}</h3>}
            <div className="lightbox-meta">
              {current.year && (
                <span><Calendar size={13} /> {current.year} г.</span>
              )}
              {current.location && (
                <span><MapPin size={13} /> {current.location}</span>
              )}
              <span className="lightbox-counter">{currentIndex + 1} / {photos.length}</span>
            </div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Закрыть">
            <X size={24} />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="lightbox-content">
          <button className="lightbox-nav-btn prev" onClick={handlePrev} aria-label="Предыдущее фото">
            <ChevronLeft size={32} />
          </button>

          <div className="lightbox-image-wrapper">
            <img
              src={current.src}
              alt={displayName}
              className="lightbox-image"
              decoding="async"
            />
            {current.description && (
              <p className="lightbox-caption">{current.description}</p>
            )}
          </div>

          <button className="lightbox-nav-btn next" onClick={handleNext} aria-label="Следующее фото">
            <ChevronRight size={32} />
          </button>
        </div>

        {/* Thumbnail Strip */}
        <div className="lightbox-thumbs">
          {photos.map((p, idx) => {
            const thumbLabel = p.name || `Снимок № ${idx + 1}`;
            return (
              <button
                key={p.id}
                className={`lightbox-thumb-btn ${idx === currentIndex ? 'active' : ''}`}
                onClick={() => onSelectIndex(idx)}
                title={thumbLabel}
              >
                <img
                  src={p.src}
                  alt={thumbLabel}
                  loading="lazy"
                  decoding="async"
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
