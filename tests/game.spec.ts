import { test, expect } from '@playwright/test';

test.describe('Adaptive Pac-Man Game E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Open localhost dev server
    await page.goto('http://localhost:5173/');
  });

  test('Start Screen loads with correct title and components', async ({ page }) => {
    // Check main title
    const title = page.locator('h1');
    await expect(title).toContainText('ADAPTIVE PAC-MAN');

    // Check player profile input
    const input = page.locator('input[type="text"]');
    await expect(input).toBeVisible();
    await expect(input).toHaveValue('PAC-MAN');
    
    // Check default map is selected
    const mapSelect = page.locator('text=Classic Neon');
    await expect(mapSelect).toBeVisible();
  });

  test('Player can change profile name and select a map', async ({ page }) => {
    // Change profile name
    const input = page.locator('input[type="text"]');
    await input.fill('TEST-RUN');
    await expect(input).toHaveValue('TEST-RUN');

    // Select "Cyber Spiral" map
    const spiralMap = page.locator('text=Cyber Spiral');
    await spiralMap.click();
    
    // Check that active indicator displays on Cyber Spiral
    const activeLabel = page.locator('text=Cyber Spiral').locator('xpath=..').locator('text=ACTIVE');
    await expect(activeLabel).toBeVisible();
  });

  test('Starting the game renders canvas and controls', async ({ page }) => {
    // Click start button
    const startBtn = page.locator('text=START TACTICAL RUN');
    await startBtn.click();

    // Gameboard should display canvas
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();

    // Check Score, Level and Lives HUD
    await expect(page.locator('text=Score')).toBeVisible();
    await expect(page.locator('text=Level')).toBeVisible();
    await expect(page.locator('text=Lives:')).toBeVisible();
  });

  test('Pausing the game overlays the pause screen', async ({ page }) => {
    // Start game
    await page.locator('text=START TACTICAL RUN').click();

    // Click pause button
    const pauseBtn = page.locator('button:has-text("Pause")');
    await pauseBtn.click();

    // Verify Pause Screen overlay
    await expect(page.locator('text=GAME PAUSED')).toBeVisible();

    // Press resume button (same button turns to resume)
    const resumeBtn = page.locator('button:has-text("Resume")');
    await expect(resumeBtn).toBeVisible();
    await resumeBtn.click();

    // Overlay should disappear
    await expect(page.locator('text=GAME PAUSED')).not.toBeVisible();
  });
});
