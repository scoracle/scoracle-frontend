import { createMemo, For, Show } from 'solid-js';
import { createProfileContext, ProfileContext, useProfile, type RateMode, type RatingScope } from '../../lib/profile-context';
import { createProfileProducts, ProfileProductsContext, useProfileProducts, type ProductKey } from '../../lib/profile-products';
import { profilePath, type ProfilePathParts } from '../../lib/utils/profile-url';
import type { ResolvedMeta } from '../../lib/data/entity-meta';
import { ratingForMode, type StatsRating } from '../../lib/data/stats';
import { breakdownMeasures, breakdownPoints, measurementRows } from '../../lib/data/breakdown-measures';
import StatsTable from './StatsTable';
import PizzaChart from '../PizzaChart';
import ButterflyChart from '../ButterflyChart';
import CompareControl from '../CompareControl';
import './EntityMeasures.css';

export default function EntityMeasures(props: ProfilePathParts & { identity: ResolvedMeta; initialSearch: string }) {
  const ctx = createProfileContext(props, props.initialSearch, 'breakdown');
  const products = createProfileProducts(props, ctx, props.identity, 'breakdown');
  return <ProfileContext.Provider value={ctx}><ProfileProductsContext.Provider value={products}>
    <Measurements />
  </ProfileProductsContext.Provider></ProfileContext.Provider>;
}

const rateLabels: Record<string, string> = { per_game: 'Per game', per_season: 'Per season', per_36: 'Per 36', per_90: 'Per 90' };
const scopeLabels: Record<string, string> = { position: 'Position', conference: 'Conference', division: 'Division', league: 'League' };

function Measurements() {
  const ctx = useProfile();
  const products = useProfileProducts();
  const { reads } = products;
  const rating = () => reads.stats()?.rating;
  const season = () => ctx.season() ?? rating()?.season ?? reads.stats()?.season;
  const seasons = createMemo<number[]>((previous) => products.resources.stats.state().status === 'pending'
    ? previous : reads.stats()?.available_seasons ?? [], []);
  const rates = () => Object.keys(rating()?.rating_modes ?? {}).filter(rate => Object.hasOwn(rateLabels, rate));
  const scopes = createMemo(() => {
    const points = breakdownPoints(rating(), ctx.rateMode(), ctx.scoreModel());
    return Object.keys(scopeLabels).filter(scope => rating()?.rating_scoped_ranks?.[scope] != null ||
      points.some(p => p.scoped_pct?.[scope] != null));
  });
  const keys = (): ProductKey[] => ctx.vs() ? ['stats', 'comparisonStats', 'comparisonMeta'] : ['stats'];
  const failed = () => keys().filter(key => products.resources[key].state().status === 'error');
  const pending = () => keys().some(key => products.resources[key].state().status === 'pending');
  const measure = (r?: StatsRating | null) => breakdownMeasures(r, ctx.rateMode(), ctx.scope(), ctx.scoreModel());
  const left = createMemo(() => rating()?.season === season() ? measure(rating()) : []);
  const other = () => reads.comparisonStats()?.rating;
  const right = createMemo(() => ctx.vs() && other()?.season === season() ? measure(other()) : []);
  const primary = () => reads.meta()!.name;
  const opponent = () => reads.comparisonMeta()?.name ?? `Comparison ${ctx.type()}`;
  const rows = createMemo(() => measurementRows(left(), right()));
  const pizza = createMemo(() => rows().flatMap(s => s.leftPercentile == null ? [] :
    [{ key: s.key, label: s.label, value: s.leftValue ?? '—', percentile: s.leftPercentile }]));
  const score = (r: StatsRating | null | undefined) => {
    if (!r || (ctx.rateMode() !== 'default' && !r.rating_modes?.[ctx.rateMode()])) return '—';
    if (ctx.scoreModel() === 'fantasy') return r.fantasy?.[ctx.rateMode()]?.points ?? '—';
    const view = ratingForMode(r, ctx.rateMode());
    if (ctx.type() === 'team') return (ctx.scope() === 'all' ? view.composite_rank : view.scoped_ranks?.[ctx.scope()]) ?? '—';
    return (ctx.scope() === 'all' ? view.composite_score : view.scoped_scores?.[ctx.scope()])?.toFixed(1) ?? '—';
  };
  const scoreLabel = () => ctx.scoreModel() === 'fantasy' ? 'Fantasy points' : ctx.type() === 'team' ? 'Rating percentile' : 'Rating score';
  return <section class="entity-measures" aria-label="Explore measurements">
    <div class="measure-controls" role="group" aria-label="Chart conditions">
      <Show when={seasons().length}><label>Season
        <select value={String(season())} onChange={e => ctx.setSeason(Number(e.currentTarget.value))}>
          <For each={seasons()}>{year => <option value={year} selected={year === season()}>{year}</option>}</For>
        </select></label></Show>
      <Show when={ctx.type() === 'player' && rating()?.fantasy}><label>Model
        <select value={ctx.scoreModel()} onChange={e => ctx.setScoreModel(e.currentTarget.value === 'fantasy' ? 'fantasy' : 'regular')}>
          <option value="regular">Regular</option><option value="fantasy">Fantasy</option>
        </select></label></Show>
      <Show when={rates().length}><label>Rate
        <select value={ctx.rateMode()} onChange={e => ctx.setRateMode(e.currentTarget.value as RateMode)}>
          <option value="default">{ctx.sport() === 'nba' ? 'Per game' : 'Per season'}</option>
          <For each={rates()}>{rate => <option value={rate} selected={ctx.rateMode() === rate}>{rateLabels[rate]}</option>}</For>
        </select></label></Show>
      <Show when={scopes().length}><label>Peer group
        <select value={ctx.scope()} onChange={e => ctx.setScope(e.currentTarget.value as RatingScope)}>
          <option value="all">All peers</option>
          <For each={scopes()}>{scope => <option value={scope} selected={ctx.scope() === scope}>{scopeLabels[scope]}</option>}</For>
        </select></label></Show>
      <CompareControl />
      <Show when={ctx.vs() || ctx.season() || ctx.scope() !== 'all' || ctx.rateMode() !== 'default' || ctx.scoreModel() !== 'regular'}>
        <a href={profilePath(ctx.sport(), ctx.type(), ctx.id(), { section: 'breakdown', name: primary() })}>Reset view</a>
      </Show>
    </div>
    <Show when={!failed().length} fallback={<p role="alert">Measurements are unavailable. <button onClick={() => failed().forEach(key => void products.load(key))}>Try again</button></p>}>
      <Show when={!pending()} fallback={<p role="status">Loading measurements…</p>}>
        <Show when={left().length && (!ctx.vs() || right().length)} fallback={<p>No measurements for {ctx.vs() ? 'this comparison' : 'this entity'} under these conditions.</p>}>
          <h2>{primary()}{ctx.vs() && ` vs ${opponent()}`}</h2>
          <p>{season()} season · {scoreLabel()}: {score(rating())}{ctx.vs() && ` vs ${score(other())}`}</p>
          <div class="measure-grid">
            <Show when={(ctx.vs() ? rows() : pizza()).length > 1}><figure>
              <div class="measure-chart" aria-hidden="true">
                <Show when={ctx.vs()} fallback={<PizzaChart stats={pizza()}/>}>
                  <ButterflyChart stats={rows()}/>
                </Show>
              </div>
              <figcaption>{ctx.vs() && `${primary()} on the left; ${opponent()} on the right. `}Slice length shows peer percentile (0–100). A dash means unavailable.</figcaption>
            </figure></Show>
            <StatsTable rows={rows()} primary={primary()} opponent={ctx.vs() ? opponent() : undefined} />
          </div>
        </Show>
      </Show>
    </Show>
  </section>;
}
