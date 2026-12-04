import { createSignal } from "solid-js";
import { expect, it, vi } from "vitest";
import { render } from "../../tests/render";
import type { MomentumResponse } from "../lib/data/momentum";
import { hasDeckContent } from "../lib/cards/deck-presence";
import MomentumCard from "./MomentumCard";

const [trends, setTrends] = createSignal<Partial<MomentumResponse>>({});
vi.mock("../lib/profile-context", () => ({
  useProfile: () => ({ sport: () => "nba", type: () => "team", id: () => "1" }),
}));
vi.mock("../lib/profile-products", () => ({
  useProfileReads: () => ({ summary: () => null }),
  useProfileRead: (key: string) => key === "momentum" ? trends : () => null,
}));

it("keeps both tracks visible as independent, sparse histories arrive", () => {
  expect(hasDeckContent({ momentum: trends() as MomentumResponse }, "default", "momentum")).toBe(true);
  const { container } = render(() => <MomentumCard />);
  const [scouting, vibe] = container.querySelectorAll(".trends-spark");
  expect(scouting.textContent).toContain("No readings yet");
  expect(vibe.textContent).toContain("No readings yet");

  setTrends({ entity_season_sentiment_series: [{ date: "2026-11-09", sentiment_avg: 0, snapshot_count: 1 }] });
  expect(vibe.querySelectorAll("circle")).toHaveLength(1);
  expect(vibe.querySelector("polyline")).toBeNull();
  expect(scouting.textContent).toContain("No readings yet");

  setTrends(previous => ({ ...previous, entity_event_scores: [
    { start_time: "2026-11-14", fixture_id: 2, z: 2 },
    { start_time: "2026-11-01", fixture_id: 1, z: -1 },
  ] }));
  expect(scouting.querySelectorAll("circle")).toHaveLength(2);
  expect(scouting.querySelector("polyline")).not.toBeNull();
  expect(scouting.querySelector(".trends-axis")?.textContent).toBe("Nov 1Nov 14");
  expect(vibe.querySelectorAll("circle")).toHaveLength(1);
});
