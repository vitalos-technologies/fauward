import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { vendorErrorHandler } from '../services/vendors/vendor-error.js';
import { rateLimitOptions } from './rate-limit.js';

async function harness() {
  const app = Fastify();
  app.setErrorHandler(vendorErrorHandler);
  await app.register(rateLimit, rateLimitOptions);
  app.post('/login', { config: { rateLimit: { max: 2, timeWindow: '1 minute' } } }, async () => ({ ok: true }));
  return (headers: Record<string, string>) => app.inject({ method: 'POST', url: '/login', headers });
}

describe('rate limits', () => {
  it('count per caller behind the tunnel, not all callers together', async () => {
    const login = await harness();
    const a = { 'cf-connecting-ip': '203.0.113.1' };
    for (const expected of [200, 200, 429]) expect((await login(a)).statusCode).toBe(expected);
    expect((await login({ 'cf-connecting-ip': '203.0.113.2' })).statusCode).toBe(200);
    // the same caller, written as an IPv4-mapped address
    expect((await login({ 'cf-connecting-ip': '::ffff:203.0.113.1' })).statusCode).toBe(429);
  });

  it('answer 429 with the reason and when to try again', async () => {
    const login = await harness();
    await login({});
    await login({});
    const refused = await login({});
    expect(refused.statusCode).toBe(429);
    expect(refused.json()).toMatchObject({ statusCode: 429, code: 'RATE_LIMITED' });
    expect(refused.json().retryAfter).toBeGreaterThan(0);
    expect(refused.json().retryAfter).toBeLessThanOrEqual(60);
    expect(refused.headers['retry-after']).toBeDefined();
  });
});
