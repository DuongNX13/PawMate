import { Writable } from 'node:stream';

import { buildApp } from '../src/app';
import { createLoggerOptions } from '../src/infrastructure/logger-options';

// Fastify logs every request URL, so the viewer's exact position in
// /vets/nearby, /rescue/cases and /adoption/listings query strings reached
// the production log (Day 140 D140-V01).
const capture = () => {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _encoding, done) {
      lines.push(chunk.toString());
      done();
    },
  });
  return { lines, stream };
};

describe('Day 140 request log redaction', () => {
  it('does not write query-string coordinates to the request log', async () => {
    const { lines, stream } = capture();
    const app = buildApp(createLoggerOptions('info', stream));
    await app.ready();

    await app.inject({
      method: 'GET',
      url: '/health?lat=10.776912&lng=106.700981&latitude=10.776913&longitude=106.700982&limit=5',
    });
    await app.close();

    const log = lines.join('');
    expect(log).toContain('/health');
    expect(log).toContain('limit=5');
    ['10.776912', '106.700981', '10.776913', '106.700982'].forEach((value) =>
      expect(log).not.toContain(value),
    );
  });
});
