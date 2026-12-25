import { readFileSync } from 'node:fs';
import path from 'node:path';

import { buildApp } from '../src/app';

const document = readFileSync(
  path.resolve(__dirname, '../../docs/architecture/openapi.phase1.yaml'),
  'utf8',
);

const documentedOperations = () => {
  const paths = document.slice(
    document.indexOf('\npaths:'),
    document.indexOf('\ncomponents:'),
  );
  let current = '';
  return paths.split(/\r?\n/).flatMap((line) => {
    current = /^ {2}(\/\S*):$/.exec(line)?.[1] ?? current;
    const method = /^ {4}(get|post|put|patch|delete):$/.exec(line)?.[1];
    return method ? [`${method.toUpperCase()} ${current}`] : [];
  });
};

/** printRoutes draws a tree: four characters of indent for each parent. */
const servedOperations = async () => {
  const app = buildApp({});
  await app.ready();
  const parents: string[] = [];
  const operations = app
    .printRoutes({ commonPrefix: false })
    .split('\n')
    .flatMap((line) => {
      const match = /^([│ ]*)[├└]── (\S+) \(([^)]+)\)/.exec(line);
      if (!match) return [];
      const depth = match[1].length / 4;
      const parent = depth === 0 ? '' : parents[depth - 1];
      const url = parent === '/' ? `/${match[2]}` : `${parent}${match[2]}`;
      parents[depth] = url;
      const documented = url.replace(/:(\w+)/g, '{$1}');
      return match[3]
        .split(', ')
        .filter((method) => method !== 'HEAD')
        .map((method) => `${method} ${documented}`);
    });
  await app.close();
  return operations;
};

describe('The API document', () => {
  it('lists exactly the operations the server has', async () => {
    const served = await servedOperations();

    expect(served.length).toBeGreaterThan(50);
    expect(documentedOperations().sort()).toEqual(served.sort());
  });
});
