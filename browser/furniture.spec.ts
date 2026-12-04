import { expect, test } from '@playwright/test';

test('Astro identity details survive hydration while team and image behavior stay live', async ({ page }) => {
  await page.route('**/api/*', route => {
    const key = new URL(route.request().url()).pathname;
    return route.fulfill({ json: key === '/api/scouting' ? {
      rating: { team: { id: 8, name: 'Season team' } }, available_seasons: [], events: [],
    } : null });
  });
  await page.goto('/profile/nba/player/177-aaron-gordon');
  await expect(page.locator('.pw-subtitle-link')).toHaveText('Season team');
  await expect(page.locator('.pw-subtitle-link')).toBeVisible();
  expect(await page.locator('.meta-widget').evaluate(el => getComputedStyle(el).translate)).toBe('-2px 2px');
  const details = page.locator('astro-slot[name=details]');
  await expect(details.locator('.pw-detail-item').first()).toBeVisible();
  expect(await details.evaluate(el => getComputedStyle(el).display)).toBe('contents');
  expect(await page.locator('.profile-deck').evaluate(el => el.closest('astro-island'))).toBeNull();
  await expect(details.locator('[data-hk]')).toHaveCount(0);
  const image = page.locator('.pw-ring-crest img');
  if (await image.count()) await image.dispatchEvent('error');
  await expect(page.locator('.pw-crest-mono')).toHaveText('A');
});

test('Astro Home artwork shares the discovery layout with a Crystal Ball reading and independent search', async ({ page }) => {
  await page.route('**/api/crystal-ball', route => route.fulfill({ json: { reporting_date: '2026-12-02', entities: [
    { entity_id: 12, name: 'Xabi Alonso', sport: 'football', entity_type: 'person', extreme: 'low', score: 0, vibe_score: 0, scout_score: null },
  ] } }));
  await page.goto('/');
  await expect(page.locator('.mover-name')).toHaveText('Xabi Alonso');
  await expect(page.locator('.mover-delta')).toHaveText(/^0\s*Vibe$/);
  await expect(page.locator('.mover-card')).toHaveAttribute('href', '/profile/football/person/12-xabi-alonso');
  await expect(page.locator('.home-search input')).toBeEnabled();
  const art = page.locator('astro-slot[name=artwork]');
  expect(await art.evaluate(el => getComputedStyle(el).display)).toBe('contents');
  await expect(art.locator('.crystal-mist')).toHaveCount(3);
  await expect(art.locator('.crystal-logo')).toHaveAttribute('fetchpriority', 'high');
  await expect(art.locator('[data-hk]')).toHaveCount(0);
});

test('search routes every backend entity type to its profile or catalog entry', async ({ page }) => {
  const entries = [
    { type: 'player', id: '12', name: 'A player', href: '/profile/football/player/12-a-player' },
    { type: 'team', id: '12', name: 'A team', href: '/profile/football/team/12-a-team' },
    { type: 'person', id: '12', name: 'Xabi Alonso', href: '/profile/football/person/12-xabi-alonso' },
    { type: 'league', id: 'Q9448', name: 'Premier League', href: 'https://www.wikidata.org/wiki/Q9448' },
    { type: 'competition', id: '3', wikidata: 'Q18756', name: 'Champions League', href: 'https://www.wikidata.org/wiki/Q18756' },
    { type: 'venue', id: 'Q183263', name: 'Wembley Stadium', href: 'https://www.wikidata.org/wiki/Q183263' },
  ];
  await page.route('**/api/autofill?*', route => route.fulfill({
    json: { results: entries.map(({ href: _href, ...entity }) => ({ ...entity, sport: 'football' })) },
  }));
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Search sports entities' }).fill('football');
  for (const { name, href } of entries) {
    await expect(page.getByRole('option', { name: new RegExp(name) })).toHaveAttribute('href', href);
  }
});

test('person profiles render Vibe and Transfers without requesting player or team stats', async ({ page }) => {
  const calls: string[] = [];
  await page.route('**/api/*', route => {
    const url = new URL(route.request().url());
    calls.push(url.pathname);
    expect(url.searchParams.get('type')).toBe('person');
    const data = {
      '/api/vibe': { current: { headline: 'A person Vibe reading', body: 'A grounded reading.', heat: 0, generated_at: '2026-12-02T12:00:00Z' } },
      '/api/transfers': { headline: 'A person transfer reading', transfers: [] },
    };
    return route.fulfill({ json: data[url.pathname as keyof typeof data] ?? null });
  });
  await page.goto('/profile/football/person/12');
  await expect(page).toHaveTitle('Xabi Alonso - Scoracle');
  await expect(page.locator('.pw-subtitle')).toContainText('coach');
  await expect(page.getByRole('heading', { name: 'A person Vibe reading' })).toBeVisible();
  await page.getByRole('tab', { name: 'Transfers', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A person transfer reading' })).toBeVisible();
  expect(calls.sort()).toEqual(['/api/transfers', '/api/vibe']);
});
