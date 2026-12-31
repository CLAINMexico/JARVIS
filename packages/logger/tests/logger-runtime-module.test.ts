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
  createLoggerModule
} from '../src/index.js';

let directory: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'jarvis-logger-'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(directory, { recursive: true, force: true });
});

describe('createLoggerModule', () => {
  it('escribe solo en consola por defecto', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    createLoggerModule().service.info('Hola.');

    await vi.waitFor(() => expect(log).toHaveBeenCalledOnce());

    expect(log.mock.calls[0]![0]).toContain('Hola.');
  });

  it('escribe en archivo cuando está activo', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const { service } = createLoggerModule({
      transports: {
        console: {
          enabled: false
        },
        file: {
          enabled: true,
          path: directory
        }
      }
    });

    service.info('Hola.');

    await vi.waitFor(async () => {
      const files = await readdir(directory, { recursive: true });
      const file = files.find((name) => name.endsWith('all.log'));

      expect(file).toBeDefined();
      expect(await readFile(join(directory, file!), 'utf-8')).toContain('Hola.');
    });

    expect(log).not.toHaveBeenCalled();
  });

  it('no escribe nada cuando está desactivado', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const { service } = createLoggerModule({
      enabled: false,
      transports: {
        file: {
          enabled: true,
          path: directory
        }
      }
    });

    service.info('Hola.');

    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(log).not.toHaveBeenCalled();
    expect(await readdir(directory)).toEqual([]);
  });
});
