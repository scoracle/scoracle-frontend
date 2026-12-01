import type { StatsRating } from './stats';
import { chartLabels } from '../charts/pizza-geometry';

/** Read the selected stats table, including measures outside the Scout's composite. */
export function breakdownPoints(r: StatsRating | null | undefined, rate: string, model: string) {
  if (!r) return [];
  if (model === 'fantasy') return r.fantasy?.[rate] ? r.template?.[rate] ?? [] : [];
  if (rate !== 'default') return r.rating_modes?.[rate]?.breakdown ?? [];
  return r.datapoints?.length ? r.datapoints : r.rating_breakdown ?? [];
}

export function breakdownMeasures(r: StatsRating | null | undefined, rate: string, scope: string, model: string) {
  return breakdownPoints(r, rate, model).map(p => ({
    key: 'key' in p ? p.key : p.label, label: p.label, value: p.value ?? null,
    percentile: scope === 'all' ? p.scoped_pct?.all ?? p.pct : p.scoped_pct?.[scope] ?? null,
  }));
}

export function measurementRows(left: ReturnType<typeof breakdownMeasures>, right: ReturnType<typeof breakdownMeasures>) {
  const a = new Map(left.map(s => [s.key, s]));
  const b = new Map(right.map(s => [s.key, s]));
  const rows = [...new Set([...a.keys(), ...b.keys()])].map(key => {
    const l = a.get(key), r = b.get(key);
    return { key, label: (l ?? r)!.label, leftValue: l?.value ?? null, leftPercentile: l?.percentile ?? null,
      rightValue: r?.value ?? null, rightPercentile: r?.percentile ?? null };
  });
  return chartLabels(rows).map((s, i) => ({ ...s, fullLabel: rows[i].label }));
}
