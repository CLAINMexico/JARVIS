import {
  describe,
  expect,
  it
} from 'vitest';

import {
  extractSecurityBearerToken
} from '../src/index.js';

describe('extractSecurityBearerToken', () => {
  it.each([
    'Bearer abc.def.ghi',
    'bearer abc.def.ghi',
    '  Bearer   abc.def.ghi  '
  ])('extrae el token de "%s"', (header) => {
    expect(extractSecurityBearerToken(header)).toBe('abc.def.ghi');
  });

  it.each([
    undefined,
    null,
    '',
    '   ',
    'Bearer',
    'abc.def.ghi',
    'Basic abc.def.ghi',
    'Bearer abc def'
  ])('rechaza el header "%s"', (header) => {
    expect(() => extractSecurityBearerToken(header)).toThrow(
      expect.objectContaining({ statusCode: 401 })
    );
  });
});
