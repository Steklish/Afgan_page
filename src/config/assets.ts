const RAW_CDN_BASE = (import.meta.env.VITE_CDN_URL || '').trim().replace(/\/+$/, '');

export const CDN_BASE_URL = RAW_CDN_BASE;
export const IS_CDN_ENABLED = RAW_CDN_BASE.length > 0;

/**
 * Resolves a public asset path (e.g. "./models/tent.glb") against VITE_CDN_URL
 * when Cloudflare CDN is enabled, falling back to local relative paths otherwise.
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
