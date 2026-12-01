import { eligiblePizzaDatapoints, PIZZA_FACETS, ratingForMode, type StatsRating } from '../data/stats';
import { nflSideOfBall } from '../utils/position-groups';
import type { PizzaChartStat } from './pizza-geometry';

/** Base composite for the profile Scouting chart. */
export function scoutMeasures(rating: StatsRating | null | undefined, sport: string, type: string): PizzaChartStat[] {
  if (!rating) return [];
  const nflPlayer = sport === 'nfl' && type === 'player';
  const template = rating.template?.default;
  if (nflPlayer && template?.length) {
    return template.map(s => ({ key: s.key, label: s.label, value: s.value ?? '—', percentile: s.scoped_pct?.all ?? s.pct, categoryId: s.facet ?? 'all' }));
  }
  const side = nflPlayer ? nflSideOfBall(rating.position) : null;
  return eligiblePizzaDatapoints(ratingForMode(rating, 'default'))
    .filter(s => !side || s.facet === side)
    .sort((a, b) => PIZZA_FACETS.indexOf(a.facet) - PIZZA_FACETS.indexOf(b.facet))
    .map(s => ({ key: s.label, label: s.label, value: s.value ?? '—', percentile: s.scoped_pct?.all ?? s.pct, categoryId: s.facet }));
}
