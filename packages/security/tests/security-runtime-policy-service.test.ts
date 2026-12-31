import {
  describe,
  expect,
  it
} from 'vitest';

import {
  SecurityPolicyService
} from '../src/index.js';

import type {
  SecurityJwtPayload,
  SecurityPolicy
} from '../src/index.js';

const payload: SecurityJwtPayload = {
  subject: 'user-001',
  tokenType: 'access',
  roles: [
    'admin'
  ],
  permissions: [
    'users.read'
  ]
};

const forbiddenError = expect.objectContaining({ statusCode: 403 });

describe('SecurityPolicyService', () => {
  const policy = new SecurityPolicyService();

  it('autoriza cuando el payload cumple la policy', () => {
    expect(policy.evaluate({
      payload,
      policy: {
        name: 'users.read',
        description: 'Consulta de usuarios.',
        requiredRoles: ['admin'],
        requiredPermissions: ['users.read']
      }
    })).toMatchObject({
      authorized: true,
      policyName: 'users.read',
      policyDescription: 'Consulta de usuarios.'
    });
  });

  it('rechaza cuando el payload no cumple la policy', () => {
    expect(() => policy.evaluate({
      payload,
      policy: {
        name: 'users.delete',
        requiredPermissions: ['users.delete']
      }
    })).toThrow(forbiddenError);
  });

  it('respeta mode any', () => {
    expect(policy.evaluate({
      payload,
      policy: {
        name: 'users.manage',
        requiredRoles: ['admin', 'owner'],
        mode: 'any'
      }
    }).authorized).toBe(true);
  });

  it.each<[string, Partial<SecurityPolicy>]>([
    ['sin roles ni permisos', {}],
    ['con listas vacías', { requiredRoles: [], requiredPermissions: [] }],
    ['con valores en blanco', { requiredRoles: [' '], requiredPermissions: [''] }]
  ])('rechaza una policy %s', (_name, requirements) => {
    expect(() => policy.evaluate({
      payload,
      policy: {
        name: 'policy.incompleta',
        ...requirements
      }
    })).toThrow(forbiddenError);
  });
});
