import { For } from 'solid-js';
import type { measurementRows } from '../../lib/data/breakdown-measures';

export default function StatsTable(props: { rows: ReturnType<typeof measurementRows>; primary: string; opponent?: string }) {
  return <table>
    <caption>{props.opponent ? 'Value / peer percentile' : 'Season statistics'}</caption>
    <thead><tr><th>Measure</th><th>{props.opponent ? props.primary : 'Value'}</th><th>{props.opponent ?? 'Peer percentile'}</th></tr></thead>
    <tbody><For each={props.rows}>{row => <tr><th scope="row">{row.fullLabel !== row.label && `${row.label} · `}{row.fullLabel}</th>
      <td>{row.leftValue ?? '—'}{props.opponent && ` / ${row.leftPercentile ?? '—'}`}</td>
      <td>{props.opponent ? `${row.rightValue ?? '—'} / ${row.rightPercentile ?? '—'}` : row.leftPercentile ?? '—'}</td>
    </tr>}</For></tbody>
  </table>;
}
