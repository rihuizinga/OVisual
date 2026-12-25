import { existsSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { app } from './app.ts';

// Niet via --env-file-if-exists: samen met --watch crasht Node als .env ontbreekt.
if (existsSync('.env')) process.loadEnvFile('.env');

const port = Number(process.env.PORT ?? 3001);

serve({ fetch: app.fetch, port }, () => {
  console.log(`Server draait op http://localhost:${port}`);
});
