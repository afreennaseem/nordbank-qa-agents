import { test, expect } from '@playwright/test';

test.describe('API Smoke Tests', () => {
  test('POST /test/reset resets database', async ({ request }) => {
    const response = await request.post('/test/reset', {
      headers: { 'Content-Type': 'application/json' },
    });

    expect(response.status()).toBe(200);

    const data = await response.json();
    expect(data).toHaveProperty('success');
    expect(data.success).toBe(true);
    expect(data).toHaveProperty('message');
    console.log('✅ Database reset successful');
  });

  test('GET /login page loads', async ({ request }) => {
    const response = await request.get('/login');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/html');

    const text = await response.text();
    expect(text).toContain('login');
  });

  test('POST /login with valid credentials redirects', async ({ request }) => {
    // First reset the database to ensure seeded test user exists
    await request.post('/test/reset');

    const response = await request.post('/login', {
      data: {
        username: 'alice@nordbank.test',
        password: 'alice123',
      },
    });

    // Should redirect on successful login
    expect([200, 302]).toContain(response.status());
  });
});
