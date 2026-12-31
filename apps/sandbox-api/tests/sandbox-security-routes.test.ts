import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it
} from 'vitest';

import type {
  SecurityJwtPayload
} from '@jarvis/security';

import {
  createSandboxTestServer
} from './helpers/sandbox-test-server.js';

import type {
  SandboxTestServer
} from './helpers/sandbox-test-server.js';

const Role = 'admin';
const Permission = 'security.auth.test';

const AuthRoutes = [
  '/security/protected',
  '/security/me'
];

const RoleRoutes = [
  '/security/authorization/role',
  '/security/policies/role'
];

const PermissionRoutes = [
  '/security/authorization/permission',
  '/security/policies/permission'
];

const AdminRoutes = [
  '/security/authorization/admin',
  '/security/policies/admin'
];

const RestrictedRoutes = [
  ...RoleRoutes,
  ...PermissionRoutes,
  ...AdminRoutes
];

const ProtectedRoutes = [
  ...AuthRoutes,
  ...RestrictedRoutes
];

describe('Rutas protegidas de Sandbox-API', () => {
  let sandbox: SandboxTestServer;

  beforeAll(async () => {
    sandbox = await createSandboxTestServer();
  });

  afterAll(async () => {
    await sandbox.server.close();
  });

  async function request(url: string, payload?: Partial<SecurityJwtPayload>) {
    const headers: Record<string, string> = {};

    if (payload) {
      const token = await sandbox.jwt.sign({
        subject: 'user-001',
        tokenType: 'access',
        ...payload
      });

      headers.authorization = `Bearer ${token}`;
    }

    return sandbox.server.inject({ method: 'GET', url, headers });
  }

  it.each(ProtectedRoutes)('%s responde 401 sin token', async (url) => {
    const response = await request(url);

    expect(response.statusCode).toBe(401);
    expect(response.json().error).not.toHaveProperty('details');
  });

  it.each(ProtectedRoutes)('%s responde 403 con un refresh token', async (url) => {
    const response = await request(url, {
      tokenType: 'refresh',
      roles: [Role],
      permissions: [Permission]
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error).not.toHaveProperty('details');
  });

  it.each(AuthRoutes)('%s responde 200 con un access token', async (url) => {
    expect((await request(url, {})).statusCode).toBe(200);
  });

  it.each(RestrictedRoutes)('%s responde 403 sin los roles o permisos requeridos', async (url) => {
    const response = await request(url, {
      roles: ['invitado'],
      permissions: ['otro.permiso']
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error).not.toHaveProperty('details');
    expect(response.body).not.toContain(Permission);
  });

  it.each(RoleRoutes)('%s responde 200 con el rol', async (url) => {
    expect((await request(url, { roles: [Role] })).statusCode).toBe(200);
  });

  it.each(PermissionRoutes)('%s responde 200 con el permiso', async (url) => {
    expect((await request(url, { permissions: [Permission] })).statusCode).toBe(200);
  });

  it.each(AdminRoutes)('%s exige el rol y el permiso juntos', async (url) => {
    expect((await request(url, { roles: [Role] })).statusCode).toBe(403);
    expect((await request(url, { permissions: [Permission] })).statusCode).toBe(403);
    expect((await request(url, { roles: [Role], permissions: [Permission] })).statusCode).toBe(200);
  });
});

describe('Rutas JWT de Sandbox-API', () => {
  let sandbox: SandboxTestServer;

  beforeAll(async () => {
    sandbox = await createSandboxTestServer();
  });

  afterAll(async () => {
    await sandbox.server.close();
  });

  it('firma un token que después se puede verificar', async () => {
    const signed = await sandbox.server.inject({
      method: 'POST',
      url: '/security/jwt/sign',
      payload: {
        subject: 'user-001',
        tokenType: 'access'
      }
    });

    expect(signed.statusCode).toBe(200);

    const verified = await sandbox.server.inject({
      method: 'POST',
      url: '/security/jwt/verify',
      payload: {
        token: signed.json().data.token
      }
    });

    expect(verified.statusCode).toBe(200);
    expect(verified.json().data.payload.subject).toBe('user-001');
  });

  it.each([
    '/security/jwt/sign',
    '/security/jwt/verify'
  ])('%s responde 400 sin un objeto en el body', async (url) => {
    expect((await sandbox.server.inject({ method: 'POST', url })).statusCode).toBe(400);
    expect((await sandbox.server.inject({ method: 'POST', url, payload: [] })).statusCode).toBe(400);
  });

  it('no firma un token sin subject', async () => {
    const response = await sandbox.server.inject({
      method: 'POST',
      url: '/security/jwt/sign',
      payload: {
        tokenType: 'access'
      }
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).not.toHaveProperty('data');
  });

  it('responde 401 al verificar un token inválido', async () => {
    const response = await sandbox.server.inject({
      method: 'POST',
      url: '/security/jwt/verify',
      payload: {
        token: 'esto-no-es-un-token'
      }
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error).not.toHaveProperty('details');
  });
});
