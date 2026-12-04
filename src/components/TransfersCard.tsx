import { useProfileReads, useProfileRead } from "../lib/profile-products";
import { For, Show } from "solid-js";
import { useProfile } from "../lib/profile-context";
import { transferNoun } from "../lib/cards/card-meta";
import { createDeckScoreReader } from "../lib/deck-scores";
import { profilePath } from "../lib/utils/profile-url";
import ArticleSources from "./ArticleSources";
import Card from "./Card";
import EmptyCard from "./EmptyCard";
import GemmaSummary from "./GemmaSummary";
import "./content-cards.css";
import "./TransfersCard.css";
export default function TransfersCard() {
    const ctx = useProfile();
    const { sport } = ctx;
    const transfers = useProfileRead("transfers");
    const entities = () => transfers()?.linked_entities ?? [];
    // The Insider's card score — his latest wire wrap. Centralized in
    // deck-scores.ts (createDeckScoreReader), read by the meta-card ring too.
    const cardScore = createDeckScoreReader(ctx, useProfileReads(), "transfers");
    const scopeIdentifier = () => `Latest ${transferNoun(sport())}`;
    return (<Show when={transfers()?.headline || transfers()?.wire_read || entities().length} fallback={<EmptyCard message="No rumors yet."/>}>
      <Card id="transfers" as="article" aria-label={transferNoun(sport())} class="transfers-card" score={cardScore}>
        <p class="card-identifier">{scopeIdentifier()}</p>

        <Show when={transfers()?.headline}>
          <h2 class="card-hook">{transfers()!.headline}</h2>
        </Show>
        <Show when={transfers()?.wire_read}>
          {(body) => <GemmaSummary text={body()} />}
        </Show>

        <Show when={entities().length}>
          <ul class="transfers-rows" aria-label="Entities in this reading">
            <For each={entities()}>
              {entity => <li>
                <a class="transfers-name" href={profilePath(sport(), entity.type, entity.id, {name:entity.name})}>{entity.name}</a>
                <ArticleSources sources={entity.sources}/>
              </li>}
            </For>
          </ul>
        </Show>
        <ArticleSources sources={transfers()?.sources?.filter(source => !source.entities?.length)}/>
      </Card>
    </Show>);
}
