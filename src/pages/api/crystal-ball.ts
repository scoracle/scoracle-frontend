import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { readProduct } from '../../lib/product.server';

export const GET: APIRoute = ({ request, url }) => {
  if (url.search) return Response.json({ error: 'Invalid product parameters' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  return readProduct(request, 'crystal-ball', env);
};
