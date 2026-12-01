import { For, Show } from 'solid-js';
import { formatZ, type measurementRows } from '../../lib/data/breakdown-z-scores';

export default function StatsTable(props: { rows: ReturnType<typeof measurementRows>; primary: string; opponent?: string }) {
  return <table>
    <caption>Core measure z-scores</caption>
    <thead><tr><th>Measure</th><th>{props.primary}</th><Show when={props.opponent}><th>{props.opponent}</th></Show></tr></thead>
    <tbody><For each={props.rows}>{row => <tr><th scope="row">{row.label}</th>
      <td>{formatZ(row.left)}</td>
      <Show when={props.opponent}><td>{formatZ(row.right)}</td></Show>
    </tr>}</For></tbody>
  </table>;
}
