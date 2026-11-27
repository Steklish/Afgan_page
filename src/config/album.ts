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

export const ALBUM_MANIFEST_URL = assetUrl('./album/album.json');
export const ALBUM_IMAGES_BASE = './album/photos/';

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
