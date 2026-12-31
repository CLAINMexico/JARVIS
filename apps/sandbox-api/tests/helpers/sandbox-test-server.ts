import Fastify from 'fastify';

import type {
  FastifyInstance
} from 'fastify';

import {
  Jarvis
} from '@jarvis/core';

import {
  createLoggerModule
} from '@jarvis/logger';

import {
  SecurityAuthService,
  SecurityJwtService
} from '@jarvis/security';

import {
  registerSandboxHttpRoutes
} from '../../src/http/sandbox-http-routes.js';

export interface SandboxTestServer {
  server: FastifyInstance;
  jwt: SecurityJwtService;
}

/**
 * Crea Sandbox-API con todas sus rutas, sin abrir puertos, leer settings.json
 * ni escribir logs.
 */
export async function createSandboxTestServer(): Promise<SandboxTestServer> {
  const core = await Jarvis.boot({
    app: {
      name: 'Test-App',
      description: 'Aplicación para tests.',
      version: '0.0.0',
      environment: 'testing'
    },
    runtimeModules: [
      createLoggerModule({
        enabled: false
      })
    ]
  });

  const jwt = new SecurityJwtService({
    secret: 'secreto-solo-para-tests',
    issuer: 'J.A.R.V.I.S.',
    audience: 'Test-App'
  });

  const server = Fastify({
    logger: false
  });

  registerSandboxHttpRoutes(
    server,
    core,
    jwt,
    new SecurityAuthService({
      jwt
    })
  );

  return {
    server,
    jwt
  };
}
