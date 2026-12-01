import { expect, test } from '@playwright/test';

test('Breakdown opens team and player stats directly from search', async ({ page }) => {
  await page.clock.install();
  await page.route('**/api/autofill?*', route => route.fulfill({ json: { results: [
    { id: 1, sport: 'football', type: 'team', name: 'Harbour Lights' },
    { id: 2, sport: 'football', type: 'player', name: 'Lena Lights' },
  ] } }));
  const response = await page.goto('/breakdown');
  expect(response?.status()).toBe(200);
  expect(await response!.text()).toContain('class="board-loading-art"');
  await expect(page.getByRole('main')).not.toContainText(/published|scout|reading/i);
  const search = page.getByRole('combobox', { name: 'Search players and teams' });
  const orbit = page.locator('.lookup .celestial-orbit');
  await search.fill('l');
  await page.clock.fastForward(3000);
  await expect(orbit).toBeVisible();
  await search.fill('lights');
  await expect(orbit).toHaveCount(0);
  await expect(page.getByRole('option', { name: /Harbour/ })).toHaveAttribute('href', '/breakdown/football/team/1-harbour-lights');
  await expect(page.getByRole('option', { name: /Lena/ })).toHaveAttribute('href', '/breakdown/football/player/2-lena-lights');
  await search.fill('');
  await expect(orbit).toHaveCount(0);
});
