export interface EnvironmentOptions {
  domain: string;
  appName: string;
  smtp?: { host: string; port: string; user: string; password: string; from: string };
  s3?: { accessKey: string; secretKey: string; bucket: string; region: string };
  stripe?: { secretKey: string; webhookSecret: string; priceId: string };
}

export function normalizeDomain(input: string): string {
  try {
    const url = new URL(input.includes('://') ? input : `https://${input}`);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || url.search || url.hash || url.pathname !== '/') throw new Error();
    const host = url.hostname.toLowerCase();
    if (host.length > 253 || host.endsWith('.localhost') || !/^(?![\d.]+$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$/.test(host)) throw new Error();
    return host;
  } catch { throw new Error('Enter a public hostname such as community.example.com, without a port or path.'); }
}

// Docker Compose parses double-quoted dotenv values and requires literal dollars
// to be doubled. JSON quoting preserves spaces, quotes, hashes, and backslashes.
export function envValue(value: string): string {
  if (/[\u0000-\u001f\u007f]/.test(value)) throw new Error('Values must not contain line breaks or control characters.');
  return JSON.stringify(value.replaceAll('$', () => '$$'));
}

function randomHex(bytes: number): string {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map(n => n.toString(16).padStart(2, '0')).join('');
}
function base64url(input: Uint8Array): string {
  return btoa(String.fromCharCode(...input)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
async function signedKey(role: string, secret: string, now: number): Promise<string> {
  const encode = (data: object) => base64url(new TextEncoder().encode(JSON.stringify(data)));
  const content = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ role, iss: 'supabase', iat: now, exp: now + 315360000 })}`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return `${content}.${base64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(content))))}`;
}

export async function generateEnvironment(options: EnvironmentOptions): Promise<string> {
  const domain = normalizeDomain(options.domain.trim());
  const values: Record<string, string> = {
    ROOST_DOMAIN: domain, APP_NAME: options.appName.trim() || 'Roost',
    POSTGRES_PASSWORD: randomHex(32), JWT_SECRET: randomHex(32), SECRET_KEY_BASE: randomHex(48),
    BACKUP_SECRET_TOKEN: randomHex(32), MINIO_ROOT_USER: 'roostadmin', MINIO_ROOT_PASSWORD: randomHex(32),
    MINIO_BUCKET: 'roost-uploads', AWS_S3_BUCKET: 'roost-uploads', AWS_BACKUP_BUCKET: 'roost-backups', AWS_REGION: 'us-east-1',
    GOTRUE_AUTOCONFIRM: options.smtp ? 'false' : 'true', GOTRUE_DISABLE_SIGNUP: 'false',
    VITE_ENABLE_SIGNUP: 'true', VITE_DEMO_MODE: 'false', STRIPE_ENABLED: 'false',
  };
  if (options.smtp) {
    const smtp = options.smtp;
    if (!smtp.host.trim() || !smtp.user.trim() || !smtp.password || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(smtp.from.trim()) || !/^\d+$/.test(smtp.port) || Number(smtp.port) < 1 || Number(smtp.port) > 65535) throw new Error('Complete the SMTP host, valid port, username, password, and sender email.');
    Object.assign(values, { SMTP_HOST: smtp.host.trim(), SMTP_PORT: smtp.port, SMTP_USER: smtp.user.trim(), SMTP_PASS: smtp.password, SMTP_FROM_EMAIL: smtp.from.trim() });
  }
  if (options.s3) {
    const s3 = options.s3;
    if (!s3.accessKey.trim() || !s3.secretKey || !/^(?!.*\.\.)(?!\d+\.\d+\.\d+\.\d+$)[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(s3.bucket) || !/^[a-z]{2}(?:-[a-z]+)+-\d$/.test(s3.region)) throw new Error('Complete the AWS keys, valid S3 bucket name, and region.');
    Object.assign(values, { AWS_ACCESS_KEY_ID: s3.accessKey.trim(), AWS_SECRET_ACCESS_KEY: s3.secretKey, AWS_S3_BUCKET: s3.bucket, AWS_REGION: s3.region, S3_ENDPOINT: `https://s3.${s3.region}.amazonaws.com`, S3_FORCE_PATH_STYLE: 'false' });
  }
  if (options.stripe) {
    const stripe = options.stripe;
    if (!/^sk_(test|live)_\w+$/.test(stripe.secretKey) || !/^whsec_\w+$/.test(stripe.webhookSecret) || !/^price_\w+$/.test(stripe.priceId)) throw new Error('Enter a Stripe secret key, webhook signing secret, and price ID.');
    Object.assign(values, { STRIPE_ENABLED: 'true', STRIPE_SECRET_KEY: stripe.secretKey, STRIPE_WEBHOOK_SECRET: stripe.webhookSecret, STRIPE_PRICE_ID: stripe.priceId });
  }
  // Validate all supplied text before signing keys. No input or generated secret
  // is persisted, logged, included in a URL, or transmitted by this module.
  Object.values(values).forEach(envValue);
  const now = Math.floor(Date.now() / 1000);
  values.ANON_KEY = await signedKey('anon', values.JWT_SECRET, now);
  values.SERVICE_ROLE_KEY = await signedKey('service_role', values.JWT_SECRET, now);
  return '# Roost · full-stack Dokploy configuration\n# Private: keep this file out of version control.\n# Generated locally in your browser.\n\n' + Object.entries(values).map(([key, value]) => `${key}=${envValue(value)}`).join('\n') + '\n';
}
