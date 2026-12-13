import { test, expect } from '@playwright/test';

test('registering an agent requires a connected wallet', async ({ page }) => {
  await page.goto('/agents/new');
  await expect(page.getByText('You need to connect your wallet to register an agent.')).toBeVisible();
  await expect(page.getByRole('main').getByRole('button', { name: 'Connect wallet' })).toBeVisible();
});
