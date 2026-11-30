import { generateEnvironment, type EnvironmentOptions } from '../lib/env-generator';

const form = document.querySelector<HTMLFormElement>('#env-form')!;
const button = document.querySelector<HTMLButtonElement>('#env-generate')!;
const result = document.querySelector<HTMLElement>('#env-result')!;
const output = document.querySelector<HTMLTextAreaElement>('#env-output')!;
const status = document.querySelector<HTMLElement>('#env-status')!;
const error = document.querySelector<HTMLElement>('#env-error')!;
const field = (id: string) => document.getElementById(id) as HTMLInputElement;
let generation = 0;
form.addEventListener('input', () => {
  generation++;
  output.value = '';
  result.hidden = true;
});
function toggle(panelId: string, enabled: boolean) {
  const panel = document.getElementById(panelId)!;
  panel.hidden = !enabled;
  panel.querySelector('fieldset')!.disabled = !enabled;
}
field('env-smtp').addEventListener('change', event => toggle('smtp-panel', (event.target as HTMLInputElement).checked));
field('env-stripe').addEventListener('change', event => toggle('stripe-panel', (event.target as HTMLInputElement).checked));
document.getElementById('env-storage')!.addEventListener('change', event => toggle('s3-panel', (event.target as HTMLSelectElement).value === 's3'));
button.disabled = false;
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  button.disabled = true;
  error.hidden = true;
  const request = ++generation;
  try {
    const options: EnvironmentOptions = { domain: field('env-domain').value, appName: field('env-name').value };
    if (field('env-smtp').checked) options.smtp = { host: field('smtp-host').value, port: field('smtp-port').value, user: field('smtp-user').value, password: field('smtp-password').value, from: field('smtp-from').value };
    if ((document.getElementById('env-storage') as HTMLSelectElement).value === 's3') options.s3 = { accessKey: field('s3-key').value, secretKey: field('s3-secret').value, bucket: field('s3-bucket').value, region: field('s3-region').value };
    if (field('env-stripe').checked) options.stripe = { secretKey: field('stripe-key').value, webhookSecret: field('stripe-webhook').value, priceId: field('stripe-price').value };
    const generated = await generateEnvironment(options);
    if (request !== generation) return;
    output.value = generated;
    result.hidden = false;
    status.textContent = 'Your private configuration is ready. Save a copy before leaving this page.';
    result.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
  } catch (cause) {
    error.textContent = cause instanceof Error ? cause.message : 'Generation failed. Use an up-to-date browser on HTTPS.';
    error.hidden = false;
  } finally { button.disabled = false; }
});
document.getElementById('env-copy')!.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    status.textContent = 'Configuration copied. Keep it private.';
  } catch {
    output.closest('details')!.open = true;
    output.focus();
    output.select();
    status.textContent = 'Clipboard access is unavailable. Your configuration is selected; copy it with your keyboard or selection menu.';
  }
});
document.getElementById('env-download')!.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([output.value], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'roost.env';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Downloaded roost.env. Keep it private; rename it to .env on your server, or use Docker Compose with --env-file roost.env.';
});
