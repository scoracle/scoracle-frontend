import { createSignal, Show } from 'solid-js';
import { CelestialOrbit } from '../LoadingCard';
import SearchBar from '../SearchBar';

export default function BreakdownSearch(props: { hasQuery: boolean }) {
  const [searched, setSearched] = createSignal(props.hasQuery);
  return <>
    <SearchBar section="breakdown" placeholder="Search players and teams" onSearchStart={() => setSearched(true)} />
    <Show when={!searched()}><div class="board-loading-art"><CelestialOrbit /></div></Show>
  </>;
}
