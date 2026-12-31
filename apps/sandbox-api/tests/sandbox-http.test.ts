import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it
} from 'vitest';

import type {
  JarvisServerInfo
} from '@jarvis/core';

import {
  resolveSandboxHttpOptions
} from '../src/http/sandbox-http-options.js';

import {
  createSandboxHttpServer
} from '../src/http/sandbox-http-server.js';

import {
  createSandboxTestServer
} from './helpers/sandbox-test-server.js';

import type {
  SandboxTestServer
} from './helpers/sandbox-test-server.js';

const httpServer: JarvisServerInfo = {
  host: '0.0.0.0',
  port: 3000,
  protocol: 'http',
  https: {
    enabled: false
  }
};

const httpsServer: JarvisServerInfo = {
  host: '127.0.0.1',
  port: 8443,
  protocol: 'https',
  https: {
    enabled: true,
    keyFile: './no-existe.key',
    certFile: './no-existe.crt'
  }
};

describe('resolveSandboxHttpOptions', () => {
  it('muestra localhost cuando escucha en 0.0.0.0', () => {
    expect(resolveSandboxHttpOptions(httpServer)).toMatchObject({
      host: '0.0.0.0',
      url: 'http://localhost:3000'
    });
  });

  it('conserva el host y protocolo configurados', () => {
    expect(resolveSandboxHttpOptions(httpsServer).url).toBe('https://127.0.0.1:8443');
  });

  it.each<[string, JarvisServerInfo, string]>([
    ['https sin activar', { ...httpsServer, https: { enabled: false } }, 'server.https.enabled no está activo'],
    ['http con HTTPS activo', { ...httpServer, https: { enabled: true } }, 'server.protocol no está configurado como https'],
    ['HTTPS sin llave', { ...httpsServer, https: { enabled: true, certFile: 'a.crt' } }, 'server.https.keyFile'],
    ['HTTPS sin certificado', { ...httpsServer, https: { enabled: true, keyFile: 'a.key' } }, 'server.https.certFile']
  ])('rechaza %s', (_name, server, message) => {
    expect(() => resolveSandboxHttpOptions(server)).toThrow(message);
  });
});

describe('createSandboxHttpServer', () => {
  it('crea un servidor HTTP', async () => {
    const server = await createSandboxHttpServer(resolveSandboxHttpOptions(httpServer));

    expect((await server.inject('/')).statusCode).toBe(404);

    await server.close();
  });

  it('falla si no existen los certificados HTTPS', async () => {
    await expect(createSandboxHttpServer(
      resolveSandboxHttpOptions(httpsServer)
    )).rejects.toMatchObject({ code: 'ENOENT' });
  });
});

describe('Rutas base de Sandbox-API', () => {
  let sandbox: SandboxTestServer;

  beforeAll(async () => {
    sandbox = await createSandboxTestServer();
  });

  afterAll(async () => {
    await sandbox.server.close();
  });

  it.each([
    ['/', { status: 'running', app: 'Test-App' }],
    ['/health', { status: 'ok', app: 'Test-App' }],
    ['/info', { name: 'J.A.R.V.I.S.', app: { name: 'Test-App' } }],
    ['/modules', { modules: [{ name: 'logger', status: 'registered' }] }],
    ['/http/success', { package: '@jarvis/http' }]
  ])('%s responde 200', async (url, data) => {
    const response = await sandbox.server.inject(url);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ success: true, statusCode: 200, data });
  });

  it('/ solo anuncia rutas que existen', async () => {
    const { routes } = (await sandbox.server.inject('/')).json().data as { routes: string[] };

    for (const url of routes) {
      const exists = sandbox.server.hasRoute({ method: 'GET', url })
        || sandbox.server.hasRoute({ method: 'POST', url });

      expect(exists, url).toBe(true);
    }
  });

  it('/http/error responde un 401 sin details', async () => {
    const response = await sandbox.server.inject('/http/error');

    expect(response.statusCode).toBe(401);
    expect(response.json().error).not.toHaveProperty('details');
  });
});
