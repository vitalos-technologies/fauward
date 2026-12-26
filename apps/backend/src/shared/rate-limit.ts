import type { RateLimitPluginOptions } from '@fastify/rate-limit';
import { clientIp } from './client-ip.js';

/**
 * The limits on signing in, registering and public tracking count per caller. Behind the Cloudflare tunnel the
 * connection's own address is the tunnel's, the same for every visitor, so the key is `clientIp`, like the login
 * records and the IP blocks.
 */
export const rateLimitOptions = {
  global: false,
  keyGenerator: clientIp,
  errorResponseBuilder: (_request, context) => ({
    statusCode: context.ban ? 403 : 429,
    error: 'Rate limit exceeded',
    code: 'RATE_LIMITED',
    retryAfter: Math.ceil(context.ttl / 1000), // seconds; `context.after` is a text such as "1 minute"
    upgradeUrl: 'https://fauward.com/upgrade'
  })
} satisfies RateLimitPluginOptions;
