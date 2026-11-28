export const DEFAULT_CDN_URL = 'https://afgan-page-cdn.afgan-page.workers.dev';

const envCdnUrl = import.meta.env.VITE_CDN_URL;
const RAW_CDN_BASE = (
  envCdnUrl !== undefined
    ? envCdnUrl
    : import.meta.env.PROD
      ? DEFAULT_CDN_URL
      : ''
)
  .trim()
  .replace(/\/+$/, '');

export const CDN_BASE_URL = RAW_CDN_BASE;
export const IS_CDN_ENABLED = RAW_CDN_BASE.length > 0;

/**
 * Resolves a public asset path (e.g. "./models/tent.glb") against VITE_CDN_URL
 * (or DEFAULT_CDN_URL in production builds) when Cloudflare CDN is enabled,
 * falling back to local relative paths in development.
 */
export function assetUrl(path: string): string {
  const trimmed = path.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  const normalized = trimmed.replace(/^\.\//, '').replace(/^\/+/, '');
  if (!RAW_CDN_BASE) {
    return `./${normalized}`;
  }

  return `${RAW_CDN_BASE}/${encodeURI(normalized)}`;
}
