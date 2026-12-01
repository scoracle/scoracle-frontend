import { createMemo, Show } from 'solid-js';
import { useProfile } from '../lib/profile-context';
import { useProfileReads } from '../lib/profile-products';
import { createDeckScoreReader } from '../lib/deck-scores';
import { scoutMeasures } from '../lib/charts/scout-measures';
import PizzaChart from './PizzaChart';
import Card from './Card';
import EmptyCard from './EmptyCard';
import GemmaSummary from './GemmaSummary';
import './content-cards.css';
import './ScoutingCard.css';

export default function ScoutingCard() {
  const ctx = useProfile();
  const reads = useProfileReads();
  const stats = createMemo(() => scoutMeasures(reads.stats()?.rating, ctx.sport(), ctx.type()));
  const report = () => reads.report()?.commentary;
  const score = createDeckScoreReader(ctx, reads, 'scouting');
  return <Show when={stats().length || report()?.body} fallback={<EmptyCard message="No scouting report yet."/>}>
    <Card id="scouting" as="article" class="scouting-card" aria-label="Scouting" score={score}>
      <p class="card-identifier">The Scout's report</p>
      <Show when={report()?.headline}>{headline => <h2 class="card-hook">{headline()}</h2>}</Show>
      <Show when={stats().length}><div class="stats-pizza-chart">
        <PizzaChart stats={stats()} options={{ width: 360, height: 280 }}/>
      </div></Show>
      <Show when={report()?.body} fallback={<p class="card-text-pending">Scouting report pending.</p>}>
        {body => <GemmaSummary text={body()} class="scouting-report"/>}
      </Show>
    </Card>
  </Show>;
}
