import {
  describe,
  expect,
  it
} from 'vitest';

import {
  buildBootstrapLoggerAppName,
  buildBootstrapLoggerDefaultModule
} from '../src/utils/bootstrap-util-logger.js';

import {
  getBootstrapBoolean,
  getBootstrapEnvironment,
  getBootstrapLoggerLevel,
  getBootstrapNumber,
  getBootstrapString
} from '../src/utils/bootstrap-util-value.js';

describe('getBootstrapString', () => {
  it.each([
    ['  texto  ', 'texto'],
    ['   ', 'defecto'],
    [10, 'defecto'],
    [undefined, 'defecto']
  ])('normaliza %j como "%s"', (value, expected) => {
    expect(getBootstrapString(value, 'defecto')).toBe(expected);
  });
});

describe('getBootstrapNumber', () => {
  it.each([
    [8080, 8080],
    ['8080', 8080],
    [0, 0],
    ['0', 0],
    ['', 3000],
    ['   ', 3000],
    ['abc', 3000],
    [Number.NaN, 3000],
    [Number.POSITIVE_INFINITY, 3000],
    [null, 3000],
    [undefined, 3000]
  ])('normaliza %j como %d', (value, expected) => {
    expect(getBootstrapNumber(value, 3000)).toBe(expected);
  });
});

describe('getBootstrapBoolean', () => {
  it.each([true, 'true', '1', 'yes', 'y', 'on', ' TRUE '])('interpreta %j como true', (value) => {
    expect(getBootstrapBoolean(value, false)).toBe(true);
  });

  it.each([false, 'false', '0', 'no', 'n', 'off', ' FALSE '])('interpreta %j como false', (value) => {
    expect(getBootstrapBoolean(value, true)).toBe(false);
  });

  it.each(['quizá', '', 1, null, undefined])('usa el valor por defecto con %j', (value) => {
    expect(getBootstrapBoolean(value, true)).toBe(true);
    expect(getBootstrapBoolean(value, false)).toBe(false);
  });
});

describe('getBootstrapEnvironment', () => {
  it.each(['local', 'development', 'testing', 'staging', 'production'])('acepta %s', (value) => {
    expect(getBootstrapEnvironment(value)).toBe(value);
  });

  it.each(['otro', '', undefined])('usa local con %j', (value) => {
    expect(getBootstrapEnvironment(value)).toBe('local');
  });
});

describe('getBootstrapLoggerLevel', () => {
  it.each(['debug', 'info', 'warn', 'error', 'fatal'])('acepta %s', (value) => {
    expect(getBootstrapLoggerLevel(value)).toBe(value);
  });

  it.each(['otro', '', undefined])('usa info con %j', (value) => {
    expect(getBootstrapLoggerLevel(value)).toBe('info');
  });
});

describe('Nombres del logger', () => {
  it.each([
    ['Test-App', 'J.A.R.V.I.S. | Test-App'],
    ['J.A.R.V.I.S. | Test-App', 'J.A.R.V.I.S. | Test-App'],
    ['  ', 'J.A.R.V.I.S. | App']
  ])('construye el nombre de "%s"', (name, expected) => {
    expect(buildBootstrapLoggerAppName(name)).toBe(expected);
  });

  it.each([
    [' Test-App ', 'Test-App'],
    ['  ', 'App']
  ])('construye el módulo por defecto de "%s"', (name, expected) => {
    expect(buildBootstrapLoggerDefaultModule(name)).toBe(expected);
  });
});
