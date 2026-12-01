import { For, Show, createMemo, type JSX } from 'solid-js';
import { formatZ, type measurementRows } from '../lib/data/breakdown-z-scores';
import './ButterflyChart.css';

function Wing(props: { z: number | null; limit: number }) {
  return <span class="butterfly-wing">
    <span class="wing-value">{formatZ(props.z)}</span>
    <span class="wing-track"><Show when={props.z != null}>
      <span class="wing-bar" classList={{ negative: props.z! < 0, average: props.z === 0 }}
        style={{ width: `${100 * Math.abs(props.z!) / props.limit}%` }} />
    </Show></span>
  </span>;
}

export default function ButterflyChart(props: { rows: ReturnType<typeof measurementRows>; comparing: boolean; children?: JSX.Element }) {
  const limit = createMemo(() => Math.max(1, ...props.rows.map(row => Math.max(Math.abs(row.left ?? 0), Math.abs(row.right ?? 0)))));
  return <figure class="z-chart" classList={{ 'butterfly-chart': props.comparing }}>
    <header class="chart-identities">{props.children}</header>
    <div class="z-plot" aria-hidden="true">
      <For each={props.rows}>{row => <div class="z-row">
        <Show when={props.comparing}><Wing z={row.left} limit={limit()} /></Show>
        <span class="z-label">{row.label}</span>
        <Wing z={props.comparing ? row.right : row.left} limit={limit()} />
      </div>}</For>
    </div>
    <figcaption>Bar length is distance from average (0), in standard deviations. Solid is above average; striped is below. A dash means unavailable.</figcaption>
  </figure>;
}
