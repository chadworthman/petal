// shared bits for the petal tests: base URL (PETAL_URL) and the screenshot folder (tests/out, gitignored)
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
export const U = (process.env.PETAL_URL || 'http://127.0.0.1:8791/').replace(/\/?$/, '/');
export const OUT = fileURLToPath(new URL('./out/', import.meta.url));
mkdirSync(OUT, { recursive: true });
