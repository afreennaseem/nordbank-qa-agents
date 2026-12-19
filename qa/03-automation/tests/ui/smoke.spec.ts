import { test, expect } from '@playwright/test';

test.describe('UI Smoke Tests', () => {
  test('Home page loads successfully', async ({ page }) => {
    await page.goto('/login');

   // Check for form inputs
    const emailInput = page.getByTestId('login-email-input');
    const passwordInput = page.getByTestId('login-password-input');
    const submitButton = page.getByTestId('login-submit-btn');

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitButton).toBeVisible();
  });

  test('Navigation to dashboard works', async ({ page,request }) => {

      // Reset database to ensure seeded user exists
      await request.post('/test/reset');

      await page.goto('/login');

         await page.getByTestId('login-email-input').fill("alice@nordbank.test");
         await page.getByTestId("login-password-input").fill("alice123");
         await page.getByTestId("login-submit-btn").click();


// Wait for navigation and check URL
  await page.waitForNavigation({ timeout: 5000 }).catch(() => console.log('No navigation occurred'));

  const currentUrl = page.url();
  console.log('📍 Current URL after login:', currentUrl);

  // Verify we're on dashboard
  expect(currentUrl).toContain('/dashboard');

    
  });

  test('Login page loads without critical console errors', async ({ page }) => {
    const errors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/login');

    // Allow a short wait for any delayed errors
    await page.waitForTimeout(500);

    // Should have minimal console errors (some frameworks log minor warnings)
    expect(errors.length).toBeLessThan(3);
  });
});
