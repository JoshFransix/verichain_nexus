import { test, expect } from '@playwright/test';

test('home page introduces the registry', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('VeriChain Nexus');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verifiable AI agents, registered on-chain');
});

test('browse agents link opens the registry', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Browse agents' }).click();
  await expect(page).toHaveURL('/agents');
  await expect(page.getByRole('heading', { level: 1, name: 'Agents', exact: true })).toBeVisible();
});

test('my agents asks for a wallet when disconnected', async ({ page }) => {
  await page.goto('/agents/mine');
  await expect(page.getByText('Connect your wallet to view your registered agents.')).toBeVisible();
});

test('non-numeric agent id shows not found instead of crashing', async ({ page }) => {
  await page.goto('/agents/not-a-number');
  await expect(page.getByRole('heading', { name: 'Agent not found' })).toBeVisible();
});

test('theme toggle switches and persists the color scheme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(html).not.toHaveClass(/dark/);

  await page.reload();
  await expect(html).not.toHaveClass(/dark/);
});
