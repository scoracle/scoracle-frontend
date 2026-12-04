import { isEntityType, isProfileEntityType, isStatEntityType, type AutocompleteEntity } from "../types";
import { getPositionGroup } from "../utils/position-groups";
export function parseEntities(
// eslint-disable-next-line @typescript-eslint/no-explicit-any
entities: readonly any[], fallbackSport?: string, statsOnly = false): AutocompleteEntity[] {
    const items: AutocompleteEntity[] = [];
    for (const entity of entities) {
        const itemSport = String(entity.sport ?? fallbackSport ?? "").toLowerCase();
        const type = entity.type;
        const id = String(entity.entity_id ?? entity.id ?? "");
        const numeric = /^[1-9]\d*$/.test(id);
        const profile = numeric && isProfileEntityType(type);
        const wikidata = /^Q[1-9]\d*$/.test(id) ? id : entity.wikidata;
        const catalog = /^Q[1-9]\d*$/.test(wikidata) && (numeric || id === wikidata);
        if (!isEntityType(type) || !entity.name?.trim()) continue;
        if (statsOnly ? !numeric || !isStatEntityType(type) : !profile && !catalog) continue;
        const rawPosition = entity.position || entity.meta?.position;
        const positionGroup = type === "player" && itemSport
            ? getPositionGroup(itemSport, rawPosition)
            : undefined;
        const item: AutocompleteEntity = {
            id,
            name: entity.name,
            type,
            wikidata: catalog ? wikidata : undefined,
            team: entity.team ?? entity.meta?.team ?? entity.meta?.abbreviation,
            position: rawPosition,
            positionGroup,
            sport: itemSport || fallbackSport,
        };
        if (entity.conference) item.conference = entity.conference;
        if (entity.league) item.league = entity.league;
        items.push(item);
    }
    return items;
}
