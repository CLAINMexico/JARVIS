import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import {
  ConfigService
} from '@jarvis/config';

import {
  resolveSandboxSecurityJwtOptions
} from '../src/security/sandbox-security-jwt-options.js';

const EnvName = 'SETTINGS_TEST_JWT_SECRET';

function createConfig(secret?: string): ConfigService {
  return new ConfigService({
    api: {
      jwt: secret === undefined ? {} : { secret }
    }
  });
}

describe('resolveSandboxSecurityJwtOptions', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('lee el secreto desde la variable de entorno', () => {
    vi.stubEnv(EnvName, 'secreto-solo-para-tests');

    expect(resolveSandboxSecurityJwtOptions(createConfig(EnvName), 'Test-App')).toEqual({
      secret: 'secreto-solo-para-tests',
      issuer: 'J.A.R.V.I.S.',
      audience: 'Test-App',
      accessTokenExpiresIn: '15m',
      refreshTokenExpiresIn: '7d',
      serviceTokenExpiresIn: '1h'
    });
  });

  it.each([undefined, '', '   '])('se detiene si la variable vale "%s"', (value) => {
    vi.stubEnv(EnvName, value);

    expect(() => resolveSandboxSecurityJwtOptions(createConfig(EnvName), 'Test-App'))
      .toThrow(`Define ${EnvName}`);
  });

  it('se detiene si api.jwt.secret no está configurado', () => {
    expect(() => resolveSandboxSecurityJwtOptions(createConfig(), 'Test-App'))
      .toThrow('api.jwt.secret no está configurado');
  });

  it('rechaza un secreto escrito en settings.json sin mostrarlo', () => {
    const resolve = () => resolveSandboxSecurityJwtOptions(createConfig('mi-secreto-real'), 'Test-App');

    expect(resolve).toThrow('prefijo SETTINGS_');
    expect(resolve).not.toThrow('mi-secreto-real');
  });
});
