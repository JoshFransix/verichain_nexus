import { test, expect } from '@playwright/test';

test('home page introduces the registry', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('VeriChain Nexus');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('VeriChain Nexus');
});

test('browse agents link opens the registry', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Browse Agents' }).click();
  await expect(page).toHaveURL('/agents');
  await expect(page.getByRole('heading', { name: 'AI Agent Registry' })).toBeVisible();
});

test('my agents asks for a wallet when disconnected', async ({ page }) => {
  await page.goto('/agents/mine');
  await expect(page.getByText('Connect your wallet to view your registered agents.')).toBeVisible();
});

test('non-numeric agent id shows not found instead of crashing', async ({ page }) => {
  await page.goto('/agents/not-a-number');
  await expect(page.getByRole('heading', { name: 'Agent Not Found' })).toBeVisible();
});
