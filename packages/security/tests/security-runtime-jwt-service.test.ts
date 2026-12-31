import {
  describe,
  expect,
  it
} from 'vitest';

import {
  SecurityJwtService
} from '../src/index.js';

import type {
  SecurityJwtOptions,
  SecurityJwtPayload,
  SecurityJwtTokenType
} from '../src/index.js';

const options: SecurityJwtOptions = {
  secret: 'secreto-solo-para-tests',
  issuer: 'J.A.R.V.I.S.',
  audience: 'Test-App'
};

const payload: SecurityJwtPayload = {
  subject: 'user-001',
  tokenType: 'access',
  roles: [
    'admin'
  ]
};

/**
 * Cambia el contenido de un token sin volver a firmarlo.
 */
function tamperToken(token: string, changes: Record<string, unknown>): string {
  const [header, body, signature] = token.split('.') as [string, string, string];
  const content = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as Record<string, unknown>;
  const tamperedBody = Buffer.from(JSON.stringify({ ...content, ...changes })).toString('base64url');

  return [header, tamperedBody, signature].join('.');
}

describe('SecurityJwtService', () => {
  const jwt = new SecurityJwtService(options);

  it.each(['', '   '])('no se crea con un secreto vacío: "%s"', (secret) => {
    expect(() => new SecurityJwtService({ secret })).toThrow('JWT secret no puede estar vacío');
  });

  it('firma un token y recupera su contenido', async () => {
    const result = await jwt.verify(await jwt.sign(payload));

    expect(result.payload).toMatchObject(payload);
    expect(result.issuer).toBe('J.A.R.V.I.S.');
    expect(result.audience).toBe('Test-App');
  });

  it.each<[SecurityJwtTokenType, number]>([
    ['access', 15 * 60],
    ['refresh', 7 * 24 * 60 * 60],
    ['service', 60 * 60]
  ])('usa la duración por defecto de un token %s', async (tokenType, seconds) => {
    const result = await jwt.verify(await jwt.sign({ ...payload, tokenType }));

    expect(result.expiresAt! - result.issuedAt!).toBe(seconds);
  });

  it('respeta la duración configurada', async () => {
    const custom = new SecurityJwtService({ ...options, accessTokenExpiresIn: '5m' });
    const result = await custom.verify(await custom.sign(payload));

    expect(result.expiresAt! - result.issuedAt!).toBe(5 * 60);
  });

  it('rechaza un token vencido', async () => {
    const token = await jwt.sign(payload, { expiresIn: '-1s' });

    await expect(jwt.verify(token)).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rechaza un token alterado', async () => {
    const token = tamperToken(await jwt.sign(payload), { roles: ['superadmin'] });

    await expect(jwt.verify(token)).rejects.toMatchObject({ statusCode: 401 });
  });

  it.each<[string, Partial<SecurityJwtOptions>]>([
    ['secreto', { secret: 'otro-secreto' }],
    ['emisor', { issuer: 'Otro emisor' }],
    ['audiencia', { audience: 'Otra-App' }]
  ])('rechaza un token firmado con otro %s', async (_name, changes) => {
    const other = new SecurityJwtService({ ...options, ...changes });
    const token = await other.sign(payload);

    await expect(jwt.verify(token)).rejects.toMatchObject({ statusCode: 401 });
  });

  it.each(['', '   ', 'esto-no-es-un-token'])('rechaza un token vacío o mal formado: "%s"', async (token) => {
    await expect(jwt.verify(token)).rejects.toMatchObject({ statusCode: 401 });
  });

  it('no firma un payload sin subject', async () => {
    await expect(jwt.sign({ ...payload, subject: ' ' })).rejects.toMatchObject({ statusCode: 401 });
  });

  it('no firma un payload con un tokenType desconocido', async () => {
    const tokenType = 'otro' as SecurityJwtTokenType;

    await expect(jwt.sign({ ...payload, tokenType })).rejects.toMatchObject({ statusCode: 401 });
  });
});
