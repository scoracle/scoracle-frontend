import type { JSX } from 'solid-js';
import { createMemo, onMount } from 'solid-js';
import { createProduct } from '../lib/product';
import { createArrival } from '../lib/arrival';
import type { CrystalBallReading } from '../lib/data/crystal-ball';
import CrystalBall from '../components/CrystalBall';
import SearchBar from '../components/SearchBar';
import './home.css';

export default function HomeExplorer(props: { artwork?: JSX.Element }) {
  const product = createProduct<CrystalBallReading>();
  const arrival = createArrival();
  const entities = createMemo(() => {
    const state = product.state();
    return state.status === 'success' ? state.data.entities : [];
  });
  onMount(() => { void product.load('/api/crystal-ball'); });
  return <>
    <div class="central-card" classList={{ 'home-movers-ready': arrival() === 'done' && entities().length > 0 }}>
      <CrystalBall artwork={props.artwork} entities={arrival() === 'done' ? entities() : []} />
    </div>
    <div class="home-search"><SearchBar storyNames={entities().flatMap(entity => entity.name ? [entity.name] : [])} /></div>
  </>;
}
