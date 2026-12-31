import {
  spawn
} from 'node:child_process';

import type {
  ChildProcess
} from 'node:child_process';

import {
  once
} from 'node:events';

import {
  mkdtemp,
  readFile,
  rm,
  writeFile
} from 'node:fs/promises';

import {
  createServer
} from 'node:net';

import type {
  AddressInfo
} from 'node:net';

import {
  tmpdir
} from 'node:os';

import {
  join
} from 'node:path';

import {
  fileURLToPath
} from 'node:url';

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
} from '@jarvis/bootstrap';

const MainFile = fileURLToPath(new URL('../src/main.ts', import.meta.url));
const ExampleFile = fileURLToPath(new URL('../settings.example.json', import.meta.url));
const TsxLoader = import.meta.resolve('tsx');

const EnvName = 'SETTINGS_TEST_MAIN_SECRET';
const Secret = 'secreto-solo-para-tests';

interface SandboxProcess {
  child: ChildProcess;
  output: () => string;
}

let directory: string;
let running: ChildProcess | undefined;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'jarvis-sandbox-'));
});

afterEach(async () => {
  if (running && running.exitCode === null && running.signalCode === null) {
    running.kill('SIGKILL');
    await once(running, 'exit');
  }

  running = undefined;
  await rm(directory, { recursive: true, force: true });
});

/**
 * Obtiene un puerto libre para no chocar con otro servidor.
 */
async function getFreePort(): Promise<number> {
  const server = createServer().listen(0, '127.0.0.1');

  await once(server, 'listening');

  const { port } = server.address() as AddressInfo;

  server.close();
  await once(server, 'close');

  return port;
}

/**
 * Arranca Sandbox-API como proceso real, con su propio settings.json y .env
 * dentro de una carpeta temporal.
 */
async function startSandbox(port: number, env: string): Promise<SandboxProcess> {
  await writeFile(join(directory, 'settings.json'), JSON.stringify({
    app: {
      name: 'Test-App'
    },
    server: {
      host: '127.0.0.1',
      port
    },
    api: {
      jwt: {
        secret: EnvName
      }
    }
  }), 'utf-8');

  await writeFile(join(directory, '.env'), env, 'utf-8');

  const child = spawn(process.execPath, ['--import', TsxLoader, MainFile], {
    cwd: directory,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';

  child.stdout.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });

  running = child;

  return {
    child,
    output: () => output
  };
}

describe('Arranque de Sandbox-API', () => {
  it('arranca, responde y se apaga de forma segura', async () => {
    const port = await getFreePort();
    const { child, output } = await startSandbox(port, `${EnvName}=${Secret}\n`);

    await vi.waitFor(async () => {
      const response = await fetch(`http://127.0.0.1:${port}/health`);

      expect(response.status).toBe(200);
    }, { timeout: 15_000, interval: 100 });

    expect((await fetch(`http://127.0.0.1:${port}/security/protected`)).status).toBe(401);

    const exit = once(child, 'close');

    child.kill('SIGTERM');

    expect((await exit)[0]).toBe(0);
    expect(output()).toContain('Runtime de J.A.R.V.I.S. apagado correctamente.');
    expect(output()).not.toContain(Secret);
  }, 20_000);

  it('termina con código 1 si falta el secreto JWT', async () => {
    const { child, output } = await startSandbox(await getFreePort(), `${EnvName}=\n`);

    expect((await once(child, 'close'))[0]).toBe(1);
    expect(output()).toContain(`Define ${EnvName}`);
  }, 20_000);
});

describe('settings.example.json', () => {
  it('es una configuración válida', async () => {
    const example = JSON.parse(await readFile(ExampleFile, 'utf-8')) as { app: { name: string } };
    const result = await createJarvisBootstrap({ settingsFile: ExampleFile });

    expect(result.app.name).toBe(example.app.name);
    expect(result.server.protocol).toBe('https');
  });
});
