import { For, Show } from "solid-js";

import type { ArticleSource } from "../lib/data/news";

export default function ArticleSources(props: { sources?: ArticleSource[] | null }) {
    const sources = () => (props.sources ?? []).filter(source =>
        typeof source?.url === "string" && URL.canParse(source.url) && /^https?:\/\//i.test(source.url));
    return <Show when={sources().length}>
        <ul aria-label="Source articles" class="card-article-sources">
            <For each={sources()}>{source =>
                <li><a href={source.url!} target="_blank" rel="noopener noreferrer">
                    {source.title || source.publisher || source.url}
                </a></li>
            }</For>
        </ul>
    </Show>;
}
