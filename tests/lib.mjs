// shared bits for the petal tests: base URL (PETAL_URL) and the screenshot folder (tests/out, gitignored)
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
// PETAL_URL is the site root (landing page); the app lives at app/
export const ROOT = (process.env.PETAL_URL || 'http://127.0.0.1:8791/').replace(/\/?$/, '/');
export const U = ROOT + 'app/';
export const OUT = fileURLToPath(new URL('./out/', import.meta.url));
mkdirSync(OUT, { recursive: true });
