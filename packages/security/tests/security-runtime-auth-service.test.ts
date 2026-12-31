import {
  describe,
  expect,
  it
} from 'vitest';

import {
  SecurityAuthService,
  SecurityJwtService
} from '../src/index.js';

import type {
  SecurityJwtTokenType
} from '../src/index.js';

describe('SecurityAuthService', () => {
  const jwt = new SecurityJwtService({ secret: 'secreto-solo-para-tests' });
  const auth = new SecurityAuthService({ jwt });

  async function createHeader(tokenType: SecurityJwtTokenType): Promise<string> {
    return `Bearer ${await jwt.sign({ subject: 'user-001', tokenType })}`;
  }

  it('autentica un access token', async () => {
    const result = await auth.authenticateBearer({
      authorizationHeader: await createHeader('access')
    });

    expect(result.payload.subject).toBe('user-001');
  });

  it.each<SecurityJwtTokenType>([
    'refresh',
    'service'
  ])('rechaza por defecto un token %s', async (tokenType) => {
    await expect(auth.authenticateBearer({
      authorizationHeader: await createHeader(tokenType)
    })).rejects.toMatchObject({ statusCode: 403 });
  });

  it('solo acepta los tipos de token permitidos', async () => {
    const allowedTokenTypes: SecurityJwtTokenType[] = ['refresh'];

    await expect(auth.authenticateBearer({
      authorizationHeader: await createHeader('refresh'),
      allowedTokenTypes
    })).resolves.toMatchObject({ payload: { tokenType: 'refresh' } });

    await expect(auth.authenticateBearer({
      authorizationHeader: await createHeader('access'),
      allowedTokenTypes
    })).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rechaza una solicitud sin header', async () => {
    await expect(auth.authenticateBearer({
      authorizationHeader: undefined
    })).rejects.toMatchObject({ statusCode: 401 });
  });
});
