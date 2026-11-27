const MIME_TYPES = {
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
  wasm: 'application/wasm',
  js: 'application/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  svg: 'image/svg+xml',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8'
};

function getContentType(key, fallback) {
  const ext = key.split('.').pop()?.toLowerCase() || '';
  return MIME_TYPES[ext] || fallback || 'application/octet-stream';
}

function getCacheControl(key) {
  const lower = key.toLowerCase();
  if (lower.endsWith('.json')) {
    return 'public, max-age=60, s-maxage=60, stale-while-revalidate=300';
  }
  return 'public, max-age=31536000, s-maxage=31536000, immutable';
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, Content-Type, If-None-Match, If-Modified-Since',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, ETag, Cache-Control'
  };
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const key = decodeURIComponent(url.pathname.replace(/^\/+/, ''));

    if (!key) {
      return new Response(
        JSON.stringify({ status: 'ok', bucket: 'afgan-page-assets' }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json', ...corsHeaders() }
        }
      );
    }

    const cache = caches.default;
    const isRange = request.headers.has('Range');
    const cacheKey = new Request(url.toString(), { method: 'GET' });

    if (!isRange) {
      const cached = await cache.match(cacheKey);
      if (cached) {
        if (request.method === 'HEAD') {
          return new Response(null, { status: cached.status, headers: cached.headers });
        }
        return cached;
      }
    }

    const object = isRange
      ? await env.ASSETS_BUCKET.get(key, { range: request.headers })
      : await env.ASSETS_BUCKET.get(key);

    if (!object) {
      return new Response('Not Found', { status: 404, headers: corsHeaders() });
    }

    const headers = new Headers(corsHeaders());
    object.writeHttpMetadata(headers);
    headers.set('Content-Type', getContentType(key, headers.get('Content-Type')));
    headers.set('Cache-Control', getCacheControl(key));
    headers.set('ETag', object.httpEtag);
    headers.set('Accept-Ranges', 'bytes');

    if (isRange && object.range) {
      const { offset, length } = object.range;
      headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
      headers.set('Content-Length', String(length));
      return new Response(request.method === 'HEAD' ? null : object.body, {
        status: 206,
        headers
      });
    }

    headers.set('Content-Length', String(object.size));
    const response = new Response(request.method === 'HEAD' ? null : object.body, {
      status: 200,
      headers
    });

    if (request.method === 'GET' && object.size <= 50 * 1024 * 1024) {
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    }

    return response;
  }
};
