import {
  mkdtemp,
  rm,
  writeFile
} from 'node:fs/promises';

import {
  tmpdir
} from 'node:os';

import {
  join
} from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import {
  createJarvisBootstrap
} from '../src/index.js';

import type {
  BootstrapResult
} from '../src/index.js';

const EnvName = 'SETTINGS_TEST_BOOTSTRAP_VALUE';

let directory: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'jarvis-bootstrap-'));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

async function bootstrap(settings: unknown, envFile?: string): Promise<BootstrapResult> {
  const settingsFile = join(directory, 'settings.json');

  await writeFile(settingsFile, JSON.stringify(settings), 'utf-8');

  return createJarvisBootstrap({
    settingsFile,
    ...(envFile !== undefined ? { envFile } : {})
  });
}

describe('createJarvisBootstrap', () => {
  it('usa valores por defecto con un settings vacío', async () => {
    const result = await bootstrap({});

    expect(result.app).toEqual({
      name: 'J.A.R.V.I.S. | App',
      description: 'J.A.R.V.I.S. | Application',
      version: '0.0.0',
      environment: 'local',
      timeZone: 'UTC'
    });
    expect(result.server).toEqual({
      host: '0.0.0.0',
      port: 3000,
      protocol: 'http',
      https: {
        enabled: false
      }
    });
    expect(result.logger).toMatchObject({
      enabled: true,
      level: 'info',
      error: {
        verbose: false
      },
      transports: {
        console: {
          enabled: true
        },
        file: {
          enabled: false,
          path: './logs'
        }
      }
    });
  });

  it('conserva la configuración de la aplicación', async () => {
    const result = await bootstrap({
      app: {
        name: 'Test-App',
        environment: 'production',
        timeZone: 'America/Mexico_City'
      },
      server: {
        port: 8080
      },
      packages: {
        logger: {
          level: 'error',
          transports: {
            console: {
              enabled: false
            },
            file: {
              enabled: true,
              path: './bitacoras'
            }
          }
        }
      },
      custom: {
        value: 1
      }
    });

    expect(result.app).toMatchObject({ name: 'Test-App', environment: 'production' });
    expect(result.server.port).toBe(8080);
    expect(result.config.get('custom.value')).toBe(1);
    expect(result.logger).toMatchObject({
      appName: 'J.A.R.V.I.S. | Test-App',
      level: 'error',
      timeZone: 'America/Mexico_City',
      transports: {
        console: {
          enabled: false
        },
        file: {
          enabled: true,
          path: './bitacoras'
        }
      }
    });
  });

  it('acepta una configuración HTTPS completa', async () => {
    const server = {
      host: '0.0.0.0',
      port: 3000,
      protocol: 'https',
      https: {
        enabled: true,
        keyFile: './certs/local.key',
        certFile: './certs/local.crt'
      }
    };

    expect((await bootstrap({ server })).server).toEqual(server);
  });

  it.each([
    ['https sin activar', { protocol: 'https' }, 'server.https.enabled no está activo'],
    ['http con HTTPS activo', { protocol: 'http', https: { enabled: true } }, 'server.protocol no está configurado como https'],
    ['HTTPS sin llave', { protocol: 'https', https: { enabled: true, certFile: 'a.crt' } }, 'server.https.keyFile'],
    ['HTTPS sin certificado', { protocol: 'https', https: { enabled: true, keyFile: 'a.key' } }, 'server.https.certFile']
  ])('rechaza %s', async (_name, server, message) => {
    await expect(bootstrap({ server })).rejects.toThrow(message);
  });

  it('carga el archivo .env indicado', async () => {
    vi.stubEnv(EnvName, undefined);

    const envFile = join(directory, '.env');

    await writeFile(envFile, `${EnvName}=desde-archivo\n`, 'utf-8');
    await bootstrap({}, envFile);

    expect(process.env[EnvName]).toBe('desde-archivo');
  });

  it('continúa si el archivo .env no existe', async () => {
    await expect(bootstrap({}, join(directory, '.env'))).resolves.toBeDefined();
  });

  it('falla si settings.json no existe', async () => {
    await expect(createJarvisBootstrap({
      settingsFile: join(directory, 'no-existe.json')
    })).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
