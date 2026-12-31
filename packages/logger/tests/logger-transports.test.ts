import {
  mkdtemp,
  readFile,
  readdir,
  rm
} from 'node:fs/promises';

import {
  tmpdir
} from 'node:os';

import {
  join
} from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import {
  LoggerConsoleTransport,
  LoggerFileTransport
} from '../src/index.js';

import type {
  LoggerEntry,
  LoggerLevel
} from '../src/index.js';

function createEntry(level: LoggerLevel, message = 'Hola.'): LoggerEntry {
  return {
    level,
    message,
    timestamp: new Date('2026-01-01T05:30:00Z'),
    timeZone: 'America/Mexico_City',
    appName: 'Test-App',
    package: 'paquete',
    module: 'modulo',
    verboseError: false
  };
}

describe('LoggerConsoleTransport', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<[LoggerLevel, 'log' | 'warn' | 'error']>([
    ['debug', 'log'],
    ['info', 'log'],
    ['warn', 'warn'],
    ['error', 'error'],
    ['fatal', 'error']
  ])('envía %s a console.%s', (level, method) => {
    const spies = {
      log: vi.spyOn(console, 'log').mockImplementation(() => undefined),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
      error: vi.spyOn(console, 'error').mockImplementation(() => undefined)
    };

    new LoggerConsoleTransport().write(createEntry(level));

    for (const [name, spy] of Object.entries(spies)) {
      expect(spy).toHaveBeenCalledTimes(name === method ? 1 : 0);
    }
  });
});

describe('LoggerFileTransport', () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'jarvis-logger-'));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('guarda por fecha local, en all y en el archivo de cada nivel', async () => {
    const transport = new LoggerFileTransport({ path: directory });

    await transport.write(createEntry('info', 'Primero.'));
    await transport.write(createEntry('error', 'Segundo.'));

    const day = join(directory, '2025', '12', '31');
    const all = await readFile(join(day, 'all.log'), 'utf-8');

    expect((await readdir(day)).sort()).toEqual(['all.log', 'error.log', 'info.log']);
    expect(all.trimEnd().split('\n')).toEqual([
      expect.stringContaining('Primero.'),
      expect.stringContaining('Segundo.')
    ]);
    expect(await readFile(join(day, 'error.log'), 'utf-8')).not.toContain('Primero.');
  });

  it.each([
    [{ writeAll: true, splitByLevel: false }, ['all.log']],
    [{ writeAll: false, splitByLevel: true }, ['info.log']]
  ])('respeta %j', async (options, files) => {
    await new LoggerFileTransport({ path: directory, ...options }).write(createEntry('info'));

    expect(await readdir(join(directory, '2025', '12', '31'))).toEqual(files);
  });
});
