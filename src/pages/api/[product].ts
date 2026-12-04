import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { profileProductPath, readProduct } from '../../lib/product.server';
import { resolveEntityMeta } from '../../lib/data/entity-meta';
import { isProfileEntityType, type EntityMetadata } from '../../lib/types';
import type { RatingResponse } from '../../lib/data/rating';
export const GET: APIRoute = async ({ request, url, params }) => {
  const product = params.product ?? '';
  const path = profileProductPath(url, product);
  const headers = { 'Cache-Control': 'no-store' };
  if (!path) return Response.json({ error: 'Invalid product parameters' }, { status: 400, headers });
  const response = await readProduct(request, path, env);
  if (product === 'report' && response.ok && url.searchParams.get('view') === 'profile') {
    const data = await response.json() as RatingResponse | null;
    const c = data?.commentary;
    return Response.json(data && { commentary: c && { headline: c.headline, body: c.body, card_score: c.card_score } }, { headers });
  }
  if (product !== 'identity' || !response.ok) return response;
  const raw = await response.json() as EntityMetadata | null;
  const type = url.searchParams.get('type');
  return Response.json(raw && isProfileEntityType(type) ? resolveEntityMeta(raw, url.searchParams.get('sport')!, type) : null, { headers });
};
