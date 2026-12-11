import { assetUrl } from './assets';

export interface RawAlbumPhoto {
  id?: number | string;
  name?: string;
  title?: string;
  description?: string;
  path?: string;
  src?: string;
  year?: string;
  location?: string;
}

export interface AlbumPhoto {
  id: number | string;
  name?: string;
  description?: string;
  src: string;
  year?: string;
  location?: string;
}

export const ALBUM_MANIFEST_URL = assetUrl('./album/afghan_report.json');
export const ALBUM_IMAGES_BASE = './album/photos/';

export interface AlbumCollection {
  id: string;
  pillLabel: string;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  staticPhotos?: AlbumPhoto[];
}

export const GGOL_MEETING_PHOTOS: AlbumPhoto[] = [
  {
    id: 'ggol-1',
    name: 'Выступление перед лицеистами',
    description:
      '16 февраля 2024 в лицее выступил ветеран 350 Гвардейского ПДП Козлов Алексей Ремович, который в 1984-1986 годах служил в Афганистане. Он рассказал о службе с показом собственных цветных и чёрно-белых фотографий.',
    src: assetUrl('./album/photos/встреча в ггол/выступление.jpg'),
    year: '2024',
    location: 'ГГОЛ, Гомель'
  },
  {
    id: 'ggol-2',
    name: 'Рассказ о службе и фотоархиве',
    description:
      'Демонстрация собственных цветных и чёрно-белых фотографий времён службы в 350-м гвардейском ПДП (1984–1986 гг.) на встрече с учащимися лицея.',
    src: assetUrl('./album/photos/встреча в ггол/выступление 2.jpg'),
    year: '2024',
    location: 'ГГОЛ, Гомель'
  },
  {
    id: 'ggol-3',
    name: 'Алексей Козлов и Антон Козлов',
    description:
      'Ветеран 350-го гвардейского парашютно-десантного полка Алексей Рэмович Козлов на памятной встрече 16 февраля 2024 года.',
    src: assetUrl('./album/photos/встреча в ггол/алексей козлов и антон козлов.jpg'),
    year: '2024',
    location: 'ГГОЛ, Гомель'
  },
  {
    id: 'ggol-4',
    name: 'Возложение цветов',
    description: 'Памятное возложение цветов в честь воинов-интернационалистов.',
    src: assetUrl('./album/photos/встреча в ггол/возложение цветов.jpg'),
    year: '2024',
    location: 'Гомель'
  }
];

export const ALBUM_COLLECTIONS: AlbumCollection[] = [
  {
    id: 'afghan',
    pillLabel: '«Афганский репортаж»',
    tag: 'Архивный фотоальбом',
    title: '«Афганский репортаж»',
    subtitle: 'Полный авторский архив 1984–1986 гг.',
    description:
      'Уникальная фотохроника войны, снятая на фотоаппараты ФЭД-2 и «Зенит». Все снимки отреставрированы и переданы в музейные фонды.'
  },
  {
    id: 'ggol',
    pillLabel: 'Встреча в лицее (ГГОЛ)',
    tag: 'Памятная встреча • 2024',
    title: 'Встреча в лицее (ГГОЛ)',
    subtitle: '16 февраля 2024 г. • Гомель',
    description:
      '16 февраля 2024 в лицее выступил ветеран 350 Гвардейского ПДП Козлов Алексей Ремович, который в 1984-1986 годах служил в Афганистане. Он рассказал о службе с показом собственных цветных и чёрно-белых фотографий.',
    staticPhotos: GGOL_MEETING_PHOTOS
  }
];

export function resolveAlbumImagePath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('./')) {
    return assetUrl(trimmed);
  }
  if (trimmed.startsWith('/')) {
    return assetUrl(`.${trimmed}`);
  }
  if (trimmed.startsWith('album/')) {
    return assetUrl(`./${trimmed}`);
  }
  if (trimmed.startsWith('photos/')) {
    return assetUrl(`./album/${trimmed}`);
  }
  return assetUrl(`${ALBUM_IMAGES_BASE}${trimmed}`);
}

export function normalizeAlbumPhotos(rawList: unknown): AlbumPhoto[] {
  if (!Array.isArray(rawList)) return [];

  const result: AlbumPhoto[] = [];
  rawList.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as RawAlbumPhoto;
    const rawPath = item.path ?? item.src ?? '';
    const src = resolveAlbumImagePath(String(rawPath));
    if (!src) return;

    const rawName = item.name ?? item.title;
    const name = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : undefined;
    const description =
      typeof item.description === 'string' && item.description.trim()
        ? item.description.trim()
        : undefined;
    const year =
      typeof item.year === 'string' && item.year.trim() ? item.year.trim() : undefined;
    const location =
      typeof item.location === 'string' && item.location.trim()
        ? item.location.trim()
        : undefined;

    result.push({
      id: item.id ?? index + 1,
      name,
      description,
      src,
      year,
      location
    });
  });

  return result;
}

export async function loadAlbumPhotos(): Promise<AlbumPhoto[]> {
  const response = await fetch(ALBUM_MANIFEST_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${ALBUM_MANIFEST_URL}: ${response.status}`);
  }
  const data = await response.json();
  return normalizeAlbumPhotos(data);
}
