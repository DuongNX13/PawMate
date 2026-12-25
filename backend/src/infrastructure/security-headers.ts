import { type FastifyInstance, type FastifyRequest } from 'fastify';

const ONE_YEAR_SECONDS = 31_536_000;

const CSP_HEADER = 'content-security-policy';

// JSON routes get the strictest policy. The auth landing page sets its own
// hash-based policy, because a blanket default-src 'none' blocks its inline
// style and the script that finishes email verification.
export const DEFAULT_CONTENT_SECURITY_POLICY = "default-src 'none'; frame-ancestors 'none'";

export const SECURITY_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  'strict-transport-security': `max-age=${ONE_YEAR_SECONDS}; includeSubDomains`,
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  [CSP_HEADER]: DEFAULT_CONTENT_SECURITY_POLICY,
  'referrer-policy': 'no-referrer',
});

// Signed-in answers and tokens must not stay in a cache.
const isPersonal = (request: FastifyRequest) =>
  request.headers.authorization !== undefined ||
  request.url.startsWith('/auth/');

export const registerSecurityHeaders = (app: FastifyInstance): void => {
  app.addHook('onSend', async (request, reply, payload) => {
    const routePolicy = reply.getHeader(CSP_HEADER);
    reply.headers(SECURITY_HEADERS);
    if (typeof routePolicy === 'string' && routePolicy.length > 0) {
      reply.header(CSP_HEADER, routePolicy);
    }
    if (isPersonal(request) && !reply.hasHeader('cache-control')) {
      reply.header('cache-control', 'no-store');
    }
    reply.removeHeader('x-powered-by');
    return payload;
  });
};
