import type { FastifyServerOptions } from 'fastify';

// Coordinates in a query string are the viewer's exact position (Day 140
// D140-V01); the default req serializer would write them to every request log.
const LOCATION_PARAMS = new Set(['lat', 'lng', 'lon', 'latitude', 'longitude']);
const REDACTED = 'REDACTED';

export const redactUrl = (url: string): string => {
  const queryStart = url.indexOf('?');
  if (queryStart === -1) return url;
  const params = new URLSearchParams(url.slice(queryStart + 1));
  const redacted = [...params.entries()].map(([key, value]) =>
    LOCATION_PARAMS.has(key.toLowerCase()) ? [key, REDACTED] : [key, value],
  );
  return `${url.slice(0, queryStart)}?${new URLSearchParams(redacted).toString()}`;
};

type LoggedRequest = {
  method: string;
  url: string;
  host?: string;
  ip?: string;
};

export const createLoggerOptions = (
  level: string,
  stream?: NodeJS.WritableStream,
): FastifyServerOptions => ({
  logger: {
    level,
    ...(stream ? { stream } : {}),
    serializers: {
      req: (request: LoggedRequest) => ({
        method: request.method,
        url: redactUrl(request.url),
        host: request.host,
        remoteAddress: request.ip,
      }),
    },
  },
});
