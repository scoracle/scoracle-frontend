export interface MomentumVibeSnapshot {
    sentiment: number;
    generated_at: string;
    trigger_type: string;
    /** The felt-read blurb (vibe_scores.prompt — the same text the vibes
     *  leaderboard serves as `blurb`). Null on legacy rows. */
    blurb: string | null;
    /** The Influencer's card title for this read (vibe_scores.hook, backend
     *  migration 180). Null on pre-v13 rows and no-corpus markers. */
    hook: string | null;
}
export interface MomentumSentimentSeriesDay {
    /** UTC day, ISO date string (YYYY-MM-DD). */
    date: string;
    /** Mean of that day's snapshot sentiments, integer 0-100. */
    sentiment_avg: number;
    /** Number of snapshots that fed the average — surfaced for a
     *  future hover-tooltip ("4 snapshots that day"). */
    snapshot_count: number;
}
export interface MomentumEventScore {
    fixture_id: number;
    z: number;
    start_time: string;
}
export interface MomentumResponse {
    page: "momentum";
    sport: string;
    entity_type: string;
    entity_id: number;
    window: {
        games_used: number;
        fixture_ids: number[];
        spans_prior_season: boolean;
    };
    entity_event_scores: MomentumEventScore[];
    measure_momentum: { label: string; measure: string; sign: number; prior_season: number; prior_z: number; z: number; delta_z: number }[];
    vibes: {
        window_days: number;
        snapshots: MomentumVibeSnapshot[];
    };
    /** Daily-averaged sentiment series for the Trends sentiment sparkline. One
     *  row per UTC day with at least one snapshot — days with zero
     *  snapshots are omitted server-side so the sparkline renders
     *  quiet stretches as honest gaps. Anchored at the first kickoff
     *  of the most-recently-started season in the sport+league scope;
     *  during the offseason it stays pinned at the previous season's
     *  anchor so off-day sentiment activity carries through. Two entities
     *  in the same scope share the same date axis, so future side-by-
     *  side compare surfaces align naturally. */
    entity_season_sentiment_series: MomentumSentimentSeriesDay[];
    meta: {
        season: number;
        league_id: number | null;
        position: string | null;
    };
}
