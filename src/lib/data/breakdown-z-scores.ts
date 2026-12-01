import type { StatsRating } from './stats';

/** Only the core measures have comparable, backend-calculated z-scores. */
export function breakdownMeasures(rating: StatsRating | null | undefined, rate: string) {
  const points = rate === 'default' ? rating?.rating_breakdown : rating?.rating_modes?.[rate]?.breakdown;
  return (points ?? []).filter(point => point.in_comp).map(point => ({
    key: point.measure ?? point.label,
    label: point.label,
    z: Number.isFinite(point.z) ? point.z : null,
  }));
}

export function measurementRows(left: ReturnType<typeof breakdownMeasures>, right: ReturnType<typeof breakdownMeasures>) {
  const a = new Map(left.map(point => [point.key, point]));
  const b = new Map(right.map(point => [point.key, point]));
  return [...new Set([...a.keys(), ...b.keys()])].map(key => ({
    label: (a.get(key) ?? b.get(key))!.label,
    left: a.get(key)?.z ?? null,
    right: b.get(key)?.z ?? null,
  }));
}

const signed = new Intl.NumberFormat('en', { signDisplay: 'exceptZero', maximumFractionDigits: 2 });
export const formatZ = (z: number | null) => z == null ? '—' : signed.format(z);
