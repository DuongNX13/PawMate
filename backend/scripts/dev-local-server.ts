// Runs the backend for the mobile app on this machine only: data lives in memory, sign-up is
// confirmed at once, and nothing reaches the database, Supabase, Redis or any other outside host.
// Run: npm run dev:local   (Android emulator reaches it at http://10.0.2.2:3000)
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const LOCAL_HOST = '127.0.0.1';
const DEFAULT_PORT = '3000';
const SECRET_BYTES = 48;
const LOCAL_NAMES = new Set(['localhost', LOCAL_HOST, '::1']);
const BACKEND_ROOT = path.resolve(__dirname, '..');
const ENV_FILES = ['.env.local', '.env', '.env.example'];
const OUTSIDE_SERVICE =
  /^(DATABASE|DIRECT|REDIS|UPSTASH|SUPABASE|AUTH|OAUTH|GOOGLE|APPLE|PUBLIC)_/;

// Only the names are read; the values never leave the files.
const readEnvFileNames = () =>
  ENV_FILES.map((file) => path.join(BACKEND_ROOT, file))
    .filter((file) => fs.existsSync(file))
    .flatMap((file) => fs.readFileSync(file, 'utf8').split(/\r?\n/))
    .flatMap(
      (line) => /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=/.exec(line)?.[1] ?? [],
    );

const randomSecret = () => crypto.randomBytes(SECRET_BYTES).toString('hex');

// dotenv never overrides a name that is already set, so an empty value keeps the real one out.
export const prepareLocalEnv = (
  env: NodeJS.ProcessEnv,
  fileNames: string[] = readEnvFileNames(),
) => {
  if (env.NODE_ENV === 'production') {
    throw new Error('dev:local refuses to run with NODE_ENV=production.');
  }
  const port = env.PORT || DEFAULT_PORT;
  const names = [
    ...fileNames,
    ...Object.keys(env).filter((name) => OUTSIDE_SERVICE.test(name)),
    'DATABASE_URL',
    'REDIS_URL',
    'SUPABASE_URL',
  ];
  Object.assign(env, Object.fromEntries(names.map((name) => [name, ''])), {
    NODE_ENV: 'development',
    HOST: LOCAL_HOST,
    PORT: port,
    AUTH_ACCESS_TOKEN_SECRET: randomSecret(),
    AUTH_REFRESH_TOKEN_SECRET: randomSecret(),
  });
};

type ConnectOptions = net.TcpNetConnectOpts & { path?: string };

// net.connect and tls pass one normalized [options, callback] array; direct calls pass (port, host).
const readTarget = (args: unknown[]) => {
  const [first, second] = args;
  const options = Array.isArray(first) ? first[0] : first;
  const callback = [first, args]
    .flat()
    .find((arg) => typeof arg === 'function');
  if (options && typeof options === 'object') {
    return { options: options as ConnectOptions, callback };
  }
  const host = typeof second === 'string' ? second : undefined;
  return { options: { port: Number(options), host }, callback };
};

// The connection fails at the name lookup, so callers see an ordinary network error.
export const blockOutboundConnections = () => {
  const original = net.Socket.prototype.connect;
  const blocked: string[] = [];
  net.Socket.prototype.connect = function connect(
    this: net.Socket,
    ...args: unknown[]
  ) {
    const { options, callback } = readTarget(args);
    const { host } = options;
    if (!host || LOCAL_NAMES.has(host)) {
      return Reflect.apply(original, this, args);
    }
    blocked.push(host);
    const refused = {
      ...options,
      host: 'blocked.invalid',
      lookup: (_host: string, _options: unknown, done: (e: Error) => void) =>
        done(new Error(`dev:local blocked a connection to ${host}`)),
    };
    return Reflect.apply(original, this, [refused, callback]);
  } as typeof original;
  return {
    blockedHosts: () => [...blocked],
    restore: () => {
      net.Socket.prototype.connect = original;
    },
  };
};

// Imported late: loading the config module reads the env files, so the names must be blank by then.
export const createLocalApp = async () => {
  const { loadEnv } = await import('../src/config/env');
  const { buildApp } = await import('../src/app');
  const { createLoggerOptions } =
    await import('../src/infrastructure/logger-options');
  const { createPreferenceService } =
    await import('../src/services/preferences/preference-service');
  const { createLocalPreferenceRepository } =
    await import('./local-preference-repository');
  const config = loadEnv();
  if (config.databaseUrl || config.redisUrl || config.supabaseUrl) {
    throw new Error('dev:local found a real service address and stopped.');
  }
  return buildApp(createLoggerOptions(config.logLevel), {
    config,
    preferenceService: createPreferenceService({
      repository: createLocalPreferenceRepository(),
    }),
    emailVerificationGateway: {
      sendEmailVerification: async () => ({ status: 'auto-verified' }),
      verifyEmailToken: async (input) => ({
        email: 'email' in input ? input.email : '',
      }),
      resendEmailVerification: async () => undefined,
    },
  });
};

const main = async () => {
  prepareLocalEnv(process.env);
  const guard = blockOutboundConnections();
  const app = await createLocalApp();
  const stop = async () => {
    process.stdout.write(
      `dev:local stopped, blocked outside connections: ${guard.blockedHosts().length}\n`,
    );
    await app.close();
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  await app.listen({ host: LOCAL_HOST, port: Number(process.env.PORT) });
};

if (require.main === module) {
  main().catch((error: Error) => {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  });
}
