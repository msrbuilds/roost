import { test, expect } from './fixtures';
import { createHmac } from 'node:crypto';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';

const generatorPolicy = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8')
  .split('/env-generator/*')[1].split('\n').find(line => line.trim().startsWith('Content-Security-Policy:'))!
  .trim().slice('Content-Security-Policy:'.length).trim();

function parseFile(text: string): Record<string, string> {
  return Object.fromEntries(text.split('\n').filter(line => line && !line.startsWith('#')).map(line => {
    const index = line.indexOf('=');
    return [line.slice(0, index), JSON.parse(line.slice(index + 1))];
  }));
}

test('generator creates signed keys and required Compose values without external traffic or persistence', async ({ page, baseURL }) => {
  const external: string[] = [];
  const origin = new URL(baseURL!).origin;
  page.on('request', request => {
    if (new URL(request.url()).origin !== origin && request.url().startsWith('https:')) external.push(request.url());
  });
  // Astro preview does not apply Cloudflare headers; exercise the real page policy.
  await page.route('**/env-generator/', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': generatorPolicy } });
  });
  await page.goto('/env-generator/');
  await expect(page.locator('script[src="/analytics.js"]')).toHaveCount(0);
  await page.getByLabel('Community domain').fill('https://Community.Example.com/');
  await page.getByLabel('Community name').fill('My "Roost" community');
  await page.getByRole('button', { name: 'Generate .env file' }).click();
  await expect(page.locator('#env-status')).toContainText('ready');
  const first = parseFile(await page.locator('#env-output').inputValue());
  expect(first.ROOST_DOMAIN).toBe('community.example.com');
  expect(first.APP_NAME).toBe('My "Roost" community');
  for (const key of ['POSTGRES_PASSWORD', 'JWT_SECRET', 'MINIO_ROOT_PASSWORD', 'BACKUP_SECRET_TOKEN']) expect(first[key]).toMatch(/^[a-f0-9]{64}$/);
  expect(first.SECRET_KEY_BASE).toMatch(/^[a-f0-9]{96}$/);
  expect(first.STRIPE_ENABLED).toBe('false');
  expect(first.GOTRUE_AUTOCONFIRM).toBe('true');
  for (const [name, role] of [['ANON_KEY', 'anon'], ['SERVICE_ROLE_KEY', 'service_role']]) {
    const [header, body, signature] = first[name].split('.');
    expect(JSON.parse(Buffer.from(header, 'base64url').toString()).alg).toBe('HS256');
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    expect(payload.role).toBe(role);
    expect(payload.exp).toBeGreaterThan(Math.floor(Date.now() / 1000) + 86400);
    expect(signature).toBe(createHmac('sha256', first.JWT_SECRET).update(`${header}.${body}`).digest('base64url'));
  }
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .env', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('roost.env');
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  expect(parseFile(Buffer.concat(chunks).toString())).toEqual(first);
  await page.getByLabel('Community name').fill('Changed community');
  await expect(page.locator('#env-result')).toBeHidden();
  await expect(page.locator('#env-output')).toHaveValue('');
  await page.getByRole('button', { name: 'Generate .env file' }).click();
  await expect(page.locator('#env-status')).toContainText('ready');
  expect(parseFile(await page.locator('#env-output').inputValue()).JWT_SECRET).not.toBe(first.JWT_SECRET);
  expect(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length }))).toEqual({ local: 0, session: 0 });
  expect(external).toEqual([]);
});

test('optional services validate, preserve literal values, and keep bundled storage credentials', async ({ page }) => {
  await page.goto('/env-generator/');
  await page.getByLabel('Community domain').fill('localhost');
  await page.getByRole('button', { name: 'Generate .env file' }).click();
  await expect(page.getByRole('alert')).toContainText('public hostname');
  await expect(page.locator('#env-result')).toBeHidden();
  await page.getByLabel('Community domain').fill('community.example.com');
  await page.getByLabel('File storage', { exact: true }).selectOption('s3');
  await page.getByLabel('AWS access key ID').fill('EXAMPLEACCESS');
  await page.getByLabel('AWS secret access key').fill('example-secret');
  await page.getByLabel('Upload bucket name').fill('roost-example-uploads');
  await page.getByLabel('Connect email / SMTP').check();
  await page.getByLabel('SMTP host').fill('smtp.example.com');
  await page.getByLabel('SMTP username').fill('mailer@example.com');
  await page.getByLabel('SMTP password').fill('Example$VALUE#with"quote\\');
  await page.getByLabel('Verified sender email').fill('hello@example.com');
  await page.getByLabel('Enable paid memberships / Stripe').check();
  await page.getByLabel('Stripe secret key').fill('sk_test_example');
  await page.getByLabel('Webhook signing secret').fill('whsec_example');
  await page.getByLabel('Membership price ID').fill('price_example');
  await page.getByRole('button', { name: 'Generate .env file' }).click();
  await expect(page.locator('#env-status')).toContainText('ready');
  const values = parseFile(await page.locator('#env-output').inputValue());
  expect(values.SMTP_PASS).toBe('Example$$VALUE#with"quote\\');
  expect(values.GOTRUE_AUTOCONFIRM).toBe('false');
  expect(values.STRIPE_ENABLED).toBe('true');
  expect(values.S3_ENDPOINT).toBe('https://s3.us-east-1.amazonaws.com');
  expect(values.MINIO_ROOT_PASSWORD).toMatch(/^[a-f0-9]{64}$/);
});

test('generator fits desktop and mobile, and copying has a keyboard fallback', async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/env-generator/');
    await page.getByLabel('Community domain').fill('community.example.com');
    if (process.env.ROOST_SCREENSHOT_DIR && [390, 1440].includes(width)) await page.screenshot({ path: join(process.env.ROOST_SCREENSHOT_DIR, `env-generator-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Generate .env file' }).click();
    await expect(page.locator('#env-status')).toContainText('ready');
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('Denied')) } }));
    await page.getByRole('button', { name: 'Copy .env', exact: true }).click();
    await expect(page.locator('#env-status')).toContainText('selected');
    await expect(page.locator('#env-output')).toBeFocused();
    expect(await page.locator('#env-output').evaluate((el: HTMLTextAreaElement) => el.selectionEnd - el.selectionStart)).toBeGreaterThan(1000);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
