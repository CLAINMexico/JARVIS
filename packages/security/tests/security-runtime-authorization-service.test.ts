import {
  describe,
  expect,
  it
} from 'vitest';

import {
  SecurityAuthorizationService
} from '../src/index.js';

import type {
  SecurityJwtPayload
} from '../src/index.js';

const payload: SecurityJwtPayload = {
  subject: 'user-001',
  tokenType: 'access',
  roles: [
    'admin',
    ' editor '
  ],
  permissions: [
    'users.read'
  ]
};

const forbiddenError = expect.objectContaining({ statusCode: 403 });

describe('SecurityAuthorizationService', () => {
  const authorization = new SecurityAuthorizationService();

  it('autoriza cuando se cumplen roles y permisos', () => {
    const result = authorization.authorize({
      payload,
      requiredRoles: ['admin'],
      requiredPermissions: ['users.read']
    });

    expect(result).toMatchObject({ authorized: true, mode: 'all' });
  });

  it('exige roles y permisos, no solo uno de los dos', () => {
    expect(() => authorization.authorize({
      payload,
      requiredRoles: ['admin'],
      requiredPermissions: ['users.delete']
    })).toThrow(forbiddenError);

    expect(() => authorization.authorize({
      payload,
      requiredRoles: ['owner'],
      requiredPermissions: ['users.read']
    })).toThrow(forbiddenError);
  });

  it('con mode all exige todos los valores', () => {
    expect(() => authorization.requireRoles({
      payload,
      requiredRoles: ['admin', 'owner'],
      mode: 'all'
    })).toThrow(forbiddenError);
  });

  it('con mode any basta un valor', () => {
    expect(authorization.requireRoles({
      payload,
      requiredRoles: ['admin', 'owner'],
      mode: 'any'
    }).authorized).toBe(true);

    expect(() => authorization.requirePermissions({
      payload,
      requiredPermissions: ['users.delete', 'users.create'],
      mode: 'any'
    })).toThrow(forbiddenError);
  });

  it.each([
    ['sin requisitos', {}],
    ['con listas vacías', { requiredRoles: [], requiredPermissions: [] }],
    ['con valores en blanco', { requiredRoles: [' '], requiredPermissions: [''] }]
  ])('rechaza una autorización %s', (_name, requirements) => {
    const missingError = expect.objectContaining({
      statusCode: 403,
      details: expect.objectContaining({
        event: 'security.authorization.requirements.missing'
      })
    });

    expect(() => authorization.authorize({ payload, ...requirements })).toThrow(missingError);
    expect(() => authorization.requireRoles({ payload, ...requirements })).toThrow(missingError);
    expect(() => authorization.requirePermissions({ payload, ...requirements })).toThrow(missingError);
  });

  it('ignora los espacios alrededor de un rol', () => {
    expect(authorization.requireRoles({
      payload,
      requiredRoles: ['editor']
    }).authorized).toBe(true);
  });

  it('distingue mayúsculas y minúsculas', () => {
    expect(() => authorization.requireRoles({
      payload,
      requiredRoles: ['Admin']
    })).toThrow(forbiddenError);
  });

  it('rechaza un payload sin roles ni permisos', () => {
    const emptyPayload: SecurityJwtPayload = { subject: 'user-001', tokenType: 'access' };

    expect(() => authorization.requireRoles({
      payload: emptyPayload,
      requiredRoles: ['admin']
    })).toThrow(forbiddenError);
  });

  it.each([
    [[1, null, { name: 'admin' }]],
    ['admin'],
    [{ admin: true }]
  ])('rechaza con 403 un payload con roles mal formados: %j', (roles) => {
    const malformedPayload = { ...payload, roles } as unknown as SecurityJwtPayload;

    expect(() => authorization.requireRoles({
      payload: malformedPayload,
      requiredRoles: ['admin']
    })).toThrow(forbiddenError);
  });

  it('conserva los roles válidos cuando otro está mal formado', () => {
    const mixedPayload = { ...payload, roles: [1, 'admin'] } as unknown as SecurityJwtPayload;

    expect(authorization.requireRoles({
      payload: mixedPayload,
      requiredRoles: ['admin']
    }).payloadRoles).toEqual(['admin']);
  });
});
