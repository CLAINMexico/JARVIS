import {
  describe,
  expect,
  it
} from 'vitest';

import {
  formatLoggerConsoleEntry,
  formatLoggerContext,
  formatLoggerDate,
  formatLoggerFileEntry,
  shouldLog
} from '../src/index.js';

import type {
  LoggerEntry
} from '../src/index.js';

const entry: LoggerEntry = {
  level: 'info',
  message: 'Hola.',
  timestamp: new Date('2026-01-01T05:30:00Z'),
  timeZone: 'America/Mexico_City',
  appName: 'Test-App',
  package: 'paquete',
  module: 'modulo',
  statusCode: 200,
  verboseError: false
};

const line = '[2025-12-31 23:30:00] [INFO] [paquete] [Test-App] | [200] - Hola.';

describe('formatLoggerDate', () => {
  it.each([
    ['UTC', '2026-01-01 05:30:00'],
    ['America/Mexico_City', '2025-12-31 23:30:00']
  ])('usa la zona horaria %s', (timeZone, expected) => {
    expect(formatLoggerDate(entry.timestamp, timeZone)).toBe(expected);
  });

  it('escribe la medianoche como 00', () => {
    expect(formatLoggerDate(new Date('2026-01-01T00:00:00Z'), 'UTC')).toBe('2026-01-01 00:00:00');
  });
});

describe('Formato de una entrada', () => {
  it('tiene el mismo texto en archivo y en consola sin colores', () => {
    expect(formatLoggerFileEntry(entry)).toBe(line);
    expect(formatLoggerConsoleEntry(entry, false)).toBe(line);
  });

  it('agrega colores solo en consola', () => {
    expect(formatLoggerConsoleEntry(entry, true)).toBe(`\x1b[36m${line}\x1b[0m`);
  });

  it('omite el código de estado cuando no existe', () => {
    const { statusCode: _statusCode, ...withoutStatus } = entry;

    expect(formatLoggerFileEntry(withoutStatus)).toContain('[Test-App] - Hola.');
    expect(formatLoggerConsoleEntry(withoutStatus, false)).toContain('[Test-App] - Hola.');
  });

  it('agrega el contexto debajo del mensaje', () => {
    const withContext = { ...entry, context: { route: '/health' } };
    const expected = `${line}\n{\n  "route": "/health"\n}`;

    expect(formatLoggerFileEntry(withContext)).toBe(expected);
    expect(formatLoggerConsoleEntry(withContext, false)).toBe(expected);
  });
});

describe('formatLoggerContext', () => {
  it('omite los datos que ya aparecen en la línea principal', () => {
    expect(formatLoggerContext({ package: 'a', module: 'b', event: 'c', statusCode: 200 })).toBeUndefined();
    expect(formatLoggerContext(undefined)).toBeUndefined();
  });

  it('muestra stack solo en modo verbose', () => {
    const error = Object.assign(new Error('Falló.'), { code: 'E_TEST' });

    const summary = JSON.parse(formatLoggerContext({ error })!);
    const verbose = JSON.parse(formatLoggerContext({ error }, true)!);

    expect(summary).toEqual({ error: { name: 'Error', message: 'Falló.', code: 'E_TEST' } });
    expect(verbose.error.stack).toContain('Falló.');
  });

  it('conserva un error que no es instancia de Error', () => {
    expect(JSON.parse(formatLoggerContext({ error: 'texto' })!)).toEqual({ error: 'texto' });
  });

  it('no falla con un contexto que no se puede convertir a JSON', () => {
    const circular: Record<string, unknown> = {};

    circular.self = circular;

    expect(formatLoggerContext({ circular })).toContain('no se pudo convertir a JSON');
    expect(formatLoggerContext({ total: 10n })).toContain('no se pudo convertir a JSON');
  });
});

describe('shouldLog', () => {
  it.each([
    ['debug', 'info', false],
    ['info', 'info', true],
    ['fatal', 'error', true],
    ['error', 'fatal', false]
  ] as const)('con nivel %s y mínimo %s devuelve %s', (level, minimum, expected) => {
    expect(shouldLog(level, minimum)).toBe(expected);
  });
});
