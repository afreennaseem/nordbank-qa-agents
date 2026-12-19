import { chromium, FullConfig } from '@playwright/test';

async function globalSetup(config: FullConfig) {
  console.log('🔄 Global Setup: Calling POST /test/reset...');

  const baseURL = 'http://localhost:3000';

  try {
    const response = await fetch(`${baseURL}/test/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      console.warn(`⚠️  Reset returned ${response.status}: ${response.statusText}`);
    } else {
      console.log('✅ Database reset successful');
    }
  } catch (error) {
    console.error('❌ Failed to reset database:', error);
    throw error;
  }
}

export default globalSetup;
