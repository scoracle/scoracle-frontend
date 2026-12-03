import { createMemo, createSignal, Show } from 'solid-js';
import { createArrival } from '../../lib/arrival';
import { createProfileContext, ProfileContext, useProfile, type RateMode, type RatingScope } from '../../lib/profile-context';
import { createProfileProducts, ProfileProductsContext, useProfileProducts, type ProductKey } from '../../lib/profile-products';
import type { ProfilePathParts } from '../../lib/utils/profile-url';
import { imageUrl } from '../../lib/utils/image-url';
import type { ResolvedMeta } from '../../lib/data/entity-meta';
import { ratingForMode, type StatsRating } from '../../lib/data/stats';
import { fantasySupported } from '../../lib/cards/card-meta';
import { breakdownMeasures, measurementRows } from '../../lib/data/breakdown-z-scores';
import StatsTable from './StatsTable';
import ButterflyChart from '../ButterflyChart';
import CompareControl from '../CompareControl';
import Board, { BoardLoading } from '../Board';
import Select from '../Select';
import { NavWellFrame } from '../NavWell';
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

function ChartIdentity(props: { meta: ResolvedMeta | null; name: string; rating?: StatsRating | null }) {
  const ctx = useProfile();
  const [failedLogo, setFailedLogo] = createSignal('');
  const team = () => props.rating?.team;
  const detail = (label: string) => props.meta?.details?.find(d => d.label === label)?.value;
  const logo = () => imageUrl(team()?.logo_url || (ctx.type() === 'team' || !team() || team()?.name === props.meta?.subtitle
    ? props.meta?.teamLogoUrl : null) || props.meta?.photoUrl, 64, ctx.sport());
  const details = () => ctx.type() === 'player'
    ? [team()?.name ?? props.meta?.subtitle, props.rating?.position ?? detail('Position'), detail('Age') && `Age ${detail('Age')} today`]
    : [detail('League') ?? ctx.sport().toUpperCase(), props.rating?.conference ?? detail('Conference'), props.rating?.division ?? detail('Division')];
  return <div class="chart-identity">
    <h2><Show when={logo() && logo() !== failedLogo()} fallback={<span class="chart-monogram" aria-hidden="true">{team()?.short_code || props.name.split(/\s+/).slice(0, 2).map(word => word.charAt(0)).join('')}</span>}>
      <img src={logo()} alt="" width="32" height="32" onError={e => setFailedLogo(e.currentTarget.src)} />
    </Show><span>{props.name}</span></h2>
    <small>{details().filter(Boolean).join(' · ')}</small>
  </div>;
}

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
    const r = rating();
    if (!r) return [];
    const view = ratingForMode(r, ctx.rateMode());
    const scores = ctx.scoreModel() === 'fantasy' ? r.fantasy?.[ctx.rateMode()]?.scoped_ranks
      : ctx.type() === 'team' ? view.scoped_ranks : view.scoped_scores;
    return Object.keys(scopeLabels).filter(scope => scores?.[scope] != null);
  });
  const keys = (): ProductKey[] => ctx.vs() ? ['stats', 'comparisonStats', 'comparisonMeta'] : ['stats'];
  const failed = () => keys().filter(key => products.resources[key].state().status === 'error');
  const arrival = createArrival();
  const loading = () => arrival() !== 'done' || keys().some(key => products.resources[key].state().status === 'pending');
  const measure = (r?: StatsRating | null) => breakdownMeasures(r, ctx.rateMode());
  const left = createMemo(() => rating()?.season === season() ? measure(rating()) : []);
  const other = () => reads.comparisonStats()?.rating;
  const right = createMemo(() => ctx.vs() && other()?.season === season() ? measure(other()) : []);
  const primary = () => reads.meta()!.name;
  const opponent = () => reads.comparisonMeta()?.name ?? `Comparison ${ctx.type()}`;
  const rows = createMemo(() => measurementRows(left(), right()));
  const score = (r: StatsRating | null | undefined) => {
    if (!r || (ctx.rateMode() !== 'default' && !r.rating_modes?.[ctx.rateMode()])) return '—';
    if (ctx.scoreModel() === 'fantasy') {
      const fantasy = r.fantasy?.[ctx.rateMode()];
      return (ctx.scope() === 'all' ? fantasy?.points : fantasy?.scoped_ranks?.[ctx.scope()]) ?? '—';
    }
    const view = ratingForMode(r, ctx.rateMode());
    if (ctx.type() === 'team') return (ctx.scope() === 'all' ? view.composite_rank : view.scoped_ranks?.[ctx.scope()]) ?? '—';
    return (ctx.scope() === 'all' ? view.composite_score : view.scoped_scores?.[ctx.scope()])?.toFixed(1) ?? '—';
  };
  const scoreLabel = () => ctx.scoreModel() === 'fantasy' ? ctx.scope() === 'all' ? 'Fantasy points' : 'Fantasy percentile' : ctx.type() === 'team' ? 'Rating percentile' : 'Rating score';
  return <>
    <section id="stat-scopes" class="measure-rail" aria-label="Statistics scopes">
      <NavWellFrame conditionsAriaLabel="Chart conditions" conditions={<>
        <Show when={seasons().length}>
          <Select ariaLabel="Season" value={String(season())} options={seasons().map(year => ({ value: String(year), label: String(year) }))} onChange={year => ctx.setSeason(Number(year))}/>
        </Show>
        <Show when={ctx.type() === 'player' && fantasySupported(ctx.sport()) && rating()?.fantasy}>
          <Select ariaLabel="Model" value={ctx.scoreModel()} options={[{ value: 'regular', label: 'Regular' }, { value: 'fantasy', label: 'Fantasy' }]} onChange={model => ctx.setScoreModel(model === 'fantasy' ? 'fantasy' : 'regular')}/>
        </Show>
        <Show when={rates().length}>
          <Select ariaLabel="Rate" value={ctx.rateMode()} options={[{ value: 'default', label: ctx.sport() === 'nba' ? 'Per game' : 'Per season' }, ...rates().map(value => ({ value, label: rateLabels[value] }))]} onChange={rate => ctx.setRateMode(rate as RateMode)}/>
        </Show>
        <Show when={scopes().length}>
          <Select ariaLabel="Peer group" value={ctx.scope()} options={[{ value: 'all', label: 'All peers' }, ...scopes().map(value => ({ value, label: scopeLabels[value] }))]} onChange={scope => ctx.setScope(scope as RatingScope)}/>
        </Show>
        <CompareControl />
        <button type="button" class="select-trigger" aria-label="Reset" onClick={ctx.resetConditions}
          disabled={!ctx.vs() && !ctx.season() && ctx.scope() === 'all' && ctx.rateMode() === 'default' && ctx.scoreModel() === 'regular'}>Reset</button>
      </>}/>
    </section>
    <Board title="Breakdown" titleAsHeading scope={primary()} ariaLabel="Statistics" loading={!failed().length && loading()}>
      <section id="statistics" class="entity-measures" aria-label="Explore measurements">
        <Show when={!failed().length} fallback={<p role="alert">Measurements are unavailable. <button onClick={() => failed().forEach(key => void products.load(key))}>Try again</button></p>}>
          <Show when={!loading()} fallback={<BoardLoading label="Loading measurements" />}>
            <Show when={left().length && (!ctx.vs() || right().length)} fallback={<p>No measurements for {ctx.vs() ? 'this comparison' : 'this entity'} under these conditions.</p>}>
              <div class="measure-grid">
                <p>{season()} season · Core z-scores</p>
                <ButterflyChart rows={rows()} comparing={!!ctx.vs()}>
                  <ChartIdentity meta={reads.meta()} name={primary()} rating={rating()}/>
                  <Show when={ctx.vs()}><ChartIdentity meta={reads.comparisonMeta()} name={opponent()} rating={other()}/></Show>
                </ButterflyChart>
                <StatsTable rows={rows()} primary={primary()} opponent={ctx.vs() ? opponent() : undefined} />
                <p>Summary · {scopeLabels[ctx.scope()] ?? 'All peers'} · {scoreLabel()}: {score(rating())}{ctx.vs() && ` vs ${score(other())}`}</p>
              </div>
            </Show>
          </Show>
        </Show>
      </section>
    </Board>
  </>;
}
