-- Only public profile URL fields; never ship a search directory to the browser.
SELECT row_to_json(profile) FROM (
    SELECT lower(sport) AS sport, 'player' AS type, id, name FROM public.players
    UNION ALL
    SELECT lower(sport), 'team', id, name FROM public.teams
) profile WHERE sport IN ('nba','nfl','football') AND name <> ''
ORDER BY type, sport, name, id;
