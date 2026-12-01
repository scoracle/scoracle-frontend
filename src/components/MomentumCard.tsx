import { useProfileReads, useProfileRead } from "../lib/profile-products";
import { createMemo, Show, For } from "solid-js";
import { useProfile } from "../lib/profile-context";
import { tierColor } from "../lib/utils/tier-color";
import { createDeckScoreReader } from "../lib/deck-scores";
import GemmaSummary from "./GemmaSummary";
import Card from "./Card";
import EmptyCard from "./EmptyCard";
import "./content-cards.css";
import "./MomentumCard.css";
/** Compact month+day for the sparkline's date axis. UTC keeps SSR + client
 *  in agreement on which day a timestamp falls on. */
const AXIS_DATE_FMT = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
});
function formatAxisDate(iso: string): string {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime()))
        return "";
    return AXIS_DATE_FMT.format(d);
}
interface Pt {
    cx: number;
    cy: number;
}
interface Spark {
    W: number;
    H: number;
    midY: number;
    line: string;
    dots: Pt[];
    startLabel: string;
    endLabel: string;
}
/** Build one sparkline (polyline + dots + 50-midline + date labels) from a
 *  chronological {t, v} series, scaled 0-100 in its own W×H box. */
function buildSpark(rows: {
    t: number;
    v: number;
}[], W: number, H: number, centered = false): Spark | null {
    if (!rows.length)
        return null;
    const PAD_X = 8;
    const PAD_Y = 8;
    const plotW = W - PAD_X * 2;
    const plotH = H - PAD_Y * 2;
    const max = centered ? Math.max(1, ...rows.map(r => Math.abs(r.v))) : 100;
    const min = centered ? -max : 0;
    const yFor = (v: number) => PAD_Y + plotH * (1 - (v - min) / (max - min));
    const ts = rows.map((r) => r.t);
    const startMs = Math.min(...ts);
    const endMs = Math.max(...ts);
    const span = Math.max(endMs - startMs, 1);
    const xFor = (ms: number) => rows.length <= 1 ? W / 2 : PAD_X + ((ms - startMs) / span) * plotW;
    return {
        W,
        H,
        midY: yFor(centered ? 0 : 50),
        line: rows.map((r) => `${xFor(r.t)},${yFor(r.v)}`).join(" "),
        dots: rows.map((r) => ({ cx: xFor(r.t), cy: yFor(r.v) })),
        startLabel: formatAxisDate(new Date(startMs).toISOString()),
        endLabel: formatAxisDate(new Date(endMs).toISOString()),
    };
}
export default function MomentumCard() {
    const ctx = useProfile();
    const trends = useProfileRead("momentum");
    // The generated verdict (direction/score/blurb). Null summary = no fresh row
    // (72h live gate) — the headline hides and the sparklines carry the card.
    const momentumSummary = useProfileRead("summary");
    const verdict = createMemo(() => momentumSummary()?.summary ?? null);
    const trendsIdentifier = () => verdict()?.card_score_source === "estimated"
        ? "Momentum estimate from current readings"
        : "Season trajectory, rating and vibe";
    // The card and meta-card ring share the same score reader.
    const cardScore = createDeckScoreReader(ctx, useProfileReads(), "momentum");
    const ratingEvents = createMemo(() => (trends()?.entity_event_scores ?? [])
        .filter(e => Number.isFinite(e.z))
        .map(e => ({ t: Date.parse(e.start_time), v: e.z })).sort((a,b) => a.t-b.t));
    const measures = () => trends()?.measure_momentum ?? [];
    // Daily-averaged sentiment series (0-100), chronological.
    const sentimentSeries = createMemo(() => {
        const s = trends()?.entity_season_sentiment_series ?? [];
        return [...s].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    });
    const isEmpty = () => !ratingEvents().length && !sentimentSeries().length && !measures().length && !verdict();
    const sentimentScore = (): number | null => {
        const vs = sentimentSeries();
        return vs.length ? Math.round(vs[vs.length - 1].sentiment_avg) : null;
    };
    // Two independent sparklines, each scaled 0-100 in its own box.
    const SPARK_W = 420;
    // Tall enough to command the portrait card alongside the two scores —
    // more vertical room also gives the series' amplitude space to speak.
    const SPARK_H = 96;
    const generalSpark = createMemo(() => buildSpark(ratingEvents(), SPARK_W, SPARK_H, true));
    const sentimentSpark = createMemo(() => buildSpark(sentimentSeries().map((v) => ({ t: new Date(v.date).getTime(), v: v.sentiment_avg })), SPARK_W, SPARK_H));
    // One sparkline block: caps label + tier-colored line/dots + date range.
    const sparkBlock = (label: string, color: string, s: Spark) => (<div class="trends-spark">
      <span class="card-micro-eyebrow trends-spark-label">{label}</span>
      <svg class="trends-sparkline" viewBox={`0 0 ${s.W} ${s.H}`} width={s.W} height={s.H} aria-hidden="true">
        <line class="trends-midline" x1={0} x2={s.W} y1={s.midY} y2={s.midY}/>
        <polyline fill="none" stroke={color} stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" points={s.line}/>
        <For each={s.dots}>
          {(p) => <circle cx={p.cx} cy={p.cy} r={1.9} fill={color} stroke="var(--bg-card)" stroke-width="1"/>}
        </For>
      </svg>
      <div class="trends-axis">
        <span>{s.startLabel}</span>
        <span>{s.endLabel}</span>
      </div>
    </div>);
    return (<Show when={trends() ?? momentumSummary()} fallback={<EmptyCard />}>
      {(_d) => (<Show when={!isEmpty()} fallback={<EmptyCard />}>
          <Card id="momentum" as="article" aria-label="Trends" score={cardScore}>
            <p class="card-identifier">{trendsIdentifier()}</p>
            {/* One face (Scott, 2026-09-06): hook, then the sparklines, then
                the verdict — the prose is minimal by design, so the chart
                always fits between header and body and the View posture flip
                retired with its control. */}
            <Show when={verdict()?.headline}>
              <h2 class="card-hook">{verdict()!.headline}</h2>
            </Show>
            <div class="trends-card">
              {/* keyed: the spark memos return a fresh object per recompute, and
            sparkBlock reads it eagerly (plain props, not accessors). A non-keyed
            <Show> only re-runs its child on falsy→truthy flips, so season/entity
            changes left the SVG frozen on the first-rendered series. */}
              <Show when={generalSpark()} keyed>
                {(g) => sparkBlock("Game rating (z)", "currentColor", g)}
              </Show>
              <Show when={sentimentSpark()} keyed>
                {(v) => sparkBlock("Vibe", tierColor(sentimentScore() ?? 50), v)}
              </Show>
            </div>
            <Show when={measures().length}><details><summary>Measurement changes since {measures()[0].prior_season}</summary>
              <ul><For each={measures()}>{m => <li>{m.label} ({m.measure}): {m.prior_z} → {m.z} z</li>}</For></ul>
            </details></Show>
            <Show when={verdict()?.body} fallback={<p class="card-text-pending">Momentum reading pending.</p>}>
              {(b) => <GemmaSummary text={b()} class="trends-verdict-blurb"/>}
            </Show>
          </Card>
        </Show>)}
    </Show>);
}
