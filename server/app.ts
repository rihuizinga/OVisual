import { Hono } from 'hono';

export const app = new Hono();

app.get('/api/status', (c) => c.json({ status: 'ok' }));
