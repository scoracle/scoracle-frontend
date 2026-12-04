import { isEntityType, isProfileEntityType, type ProfileEntityType } from './types/index.ts';

/** Fixed-origin, read-only transport. The deadline covers JSON consumption too. */
export async function readProduct(request: Request, path: string, bindings: { SCORACLE_INTERNAL_KEY?: string; SCORACLE_API_TIMEOUT_MS?: string }): Promise<Response> {
  const configured = Number(bindings.SCORACLE_API_TIMEOUT_MS ?? 12000);
  const deadline = AbortSignal.timeout(Number.isFinite(configured) && configured > 0 ? configured : 12000);
  const signal = AbortSignal.any([request.signal, deadline]);
  const headers = new Headers();
  if (bindings.SCORACLE_INTERNAL_KEY) headers.set('X-Scoracle-Internal-Key', bindings.SCORACLE_INTERNAL_KEY);
  const breakdownOrigin = /(?:^|\/)breakdown(?:\?|$)/.test(path) && import.meta.env?.SCORACLE_DEV_BREAKDOWN_ORIGIN;
  const origin = import.meta.env?.DEV && (breakdownOrigin || import.meta.env.SCORACLE_DEV_API_ORIGIN) || 'https://api.scoracle.com';
  const url = `${origin}/api/v1/${path}`;
  const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  try {
    const caching = path === 'crystal-ball'
      ? { cache: 'no-store' as const }
      : { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 300, '300-599': -1 } } };
    let response = await fetch(url, { headers, signal, redirect: 'manual', ...caching });
    if (!response.ok && response.status !== 404 && ['HIT', 'STALE', 'UPDATING'].includes(response.headers.get('CF-Cache-Status') ?? '')) {
      await response.body?.cancel();
      response = await fetch(url, { headers, signal, redirect: 'manual', cache: 'no-store' });
    }
    if (response.status === 404) { await response.body?.cancel(); return reply(null); }
    if (!response.ok) {
      await response.body?.cancel();
      return reply({ error: 'Product unavailable' }, response.status >= 300 && response.status < 400 ? 502 : response.status);
    }
    return reply(await response.json());
  } catch {
    console.error("[scoracle:product]", { timedOut: deadline.aborted, cancelled: request.signal.aborted });
    return reply({ error: deadline.aborted ? 'Product timed out' : 'Product unavailable' }, deadline.aborted ? 504 : 502);
  }
}

export function vibePath(url: URL): string | null {
  const entity = productEntity(url.searchParams);
  return entity ? `${entity.sport}/${entity.type}/${entity.id}/vibe` : null;
}

function productEntity(params: URLSearchParams): { sport: string; type: ProfileEntityType; id: string } | null {
  if ([...params.keys()].some(key => !['sport', 'type', 'id'].includes(key) || params.getAll(key).length !== 1)) return null;
  const sport = params.get('sport') ?? '';
  const type = params.get('type');
  const id = params.get('id') ?? '';
  if (!['nba', 'nfl', 'football'].includes(sport) || !isProfileEntityType(type) || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return null;
  return { sport, type, id };
}

const profileEndpoints: Record<string, string> = { scouting: 'scouting', breakdown: 'breakdown', report: 'rating', transfers: 'transfers', vibe: 'vibe', momentum: 'momentum', summary: 'momentum/summary', sigil: 'sigil', identity: 'meta' };
export function profileProductPath(url: URL, product: string): string | null {
  if (!Object.hasOwn(profileEndpoints, product)) return null;
  const params = new URLSearchParams(url.search);
  if (product === 'report' && params.getAll('view').length === 1 && params.get('view') === 'profile') params.delete('view');
  const season = params.get('season');
  if (params.has('season')) {
    if (!['scouting', 'breakdown', 'report', 'momentum', 'summary'].includes(product) || params.getAll('season').length !== 1 || !/^[1-9]\d*$/.test(season ?? '') || !Number.isSafeInteger(Number(season))) return null;
    params.delete('season');
  }
  const entity = productEntity(params);
  if (!entity || (entity.type === 'person' && !['identity', 'vibe', 'transfers'].includes(product))) return null;
  return `${entity.sport}/${entity.type}/${entity.id}/${profileEndpoints[product]}${season ? `?season=${season}` : ''}`;
}

export function autofillPath(url: URL): string | null {
  const { searchParams: params } = url;
  if ([...params.keys()].some(key => !['q', 'sport', 'type', 'exclude_id', 'limit'].includes(key) || params.getAll(key).length !== 1)) return null;
  const q = (params.get('q') ?? '').trim();
  if (q.length < 2 || q.length > 80) return null;
  const sport = params.get('sport');
  if (sport !== null && !['nba', 'nfl', 'football'].includes(sport)) return null;
  const type = params.get('type');
  if (type !== null && !isEntityType(type)) return null;
  const excludeId = params.get('exclude_id');
  if (excludeId !== null && (!/^[1-9]\d*$/.test(excludeId) || !Number.isSafeInteger(Number(excludeId)))) return null;
  const limit = params.get('limit');
  if (limit !== null && (!/^[1-9]\d*$/.test(limit) || Number(limit) > 50)) return null;
  const query = new URLSearchParams({ q });
  if (sport) query.set('sport', sport);
  if (type) query.set('type', type);
  if (excludeId) query.set('exclude_id', excludeId);
  if (limit) query.set('limit', limit);
  return `autofill?${query}`;
}
