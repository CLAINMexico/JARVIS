import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import {
  LoggerService
} from '../src/index.js';

import type {
  LoggerEntry,
  LoggerServiceOptions,
  LoggerTransport
} from '../src/index.js';

function createLogger(options: Partial<LoggerServiceOptions> = {}) {
  const entries: LoggerEntry[] = [];

  const transport: LoggerTransport = {
    write(entry) {
      entries.push(entry);
    }
  };

  const logger = new LoggerService({
    appName: 'Test-App',
    level: 'debug',
    defaultPackage: 'paquete',
    defaultModule: 'modulo',
    timeZone: 'UTC',
    verboseError: false,
    transports: [
      transport
    ],
    ...options
  });

  return { logger, entries };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('LoggerService', () => {
  it('registra cada nivel en orden', async () => {
    const { logger, entries } = createLogger();

    logger.debug('1');
    logger.info('2');
    logger.warn('3');
    logger.error('4');
    logger.fatal('5');

    await vi.waitFor(() => expect(entries).toHaveLength(5));

    expect(entries.map(({ level, message }) => [level, message])).toEqual([
      ['debug', '1'],
      ['info', '2'],
      ['warn', '3'],
      ['error', '4'],
      ['fatal', '5']
    ]);
  });

  it('conserva el orden aunque un transport tarde más con el primero', async () => {
    const messages: string[] = [];
    const { logger } = createLogger({
      transports: [
        {
          async write(entry) {
            await new Promise((resolve) => setTimeout(resolve, entry.message === 'lento' ? 20 : 0));
            messages.push(entry.message);
          }
        }
      ]
    });

    logger.info('lento');
    logger.info('rápido');

    await vi.waitFor(() => expect(messages).toEqual(['lento', 'rápido']));
  });

  it('descarta los niveles menores al configurado', async () => {
    const { logger, entries } = createLogger({ level: 'warn' });

    logger.info('no se registra');
    logger.warn('sí se registra');

    await vi.waitFor(() => expect(entries).toHaveLength(1));

    expect(entries[0]!.message).toBe('sí se registra');
  });

  it('usa el paquete y módulo por defecto', async () => {
    const { logger, entries } = createLogger();

    logger.info('defecto');
    logger.info('contexto', { package: 'otro', module: 'auth', event: 'test.event', statusCode: 200 });

    await vi.waitFor(() => expect(entries).toHaveLength(2));

    expect(entries[0]).toMatchObject({ package: 'paquete', module: 'modulo' });
    expect(entries[0]).not.toHaveProperty('event');
    expect(entries[1]).toMatchObject({ package: 'otro', module: 'auth', event: 'test.event', statusCode: 200 });
  });

  it('crea loggers derivados sin alterar el original', async () => {
    const { logger, entries } = createLogger();

    logger.child('auth').info('hijo');
    logger.package('@jarvis/http').info('paquete');
    logger.info('original');

    await vi.waitFor(() => expect(entries).toHaveLength(3));

    const byMessage = Object.fromEntries(entries.map((entry) => [entry.message, entry]));

    expect(byMessage.hijo).toMatchObject({ package: 'paquete', module: 'auth' });
    expect(byMessage.paquete).toMatchObject({ package: '@jarvis/http', module: 'modulo' });
    expect(byMessage.original).toMatchObject({ package: 'paquete', module: 'modulo' });
  });

  it('sigue registrando después de que un transport falla', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const messages: string[] = [];
    const { logger } = createLogger({
      transports: [
        {
          write(entry) {
            if (entry.message === 'falla') {
              throw new Error('Disco lleno.');
            }

            messages.push(entry.message);
          }
        }
      ]
    });

    logger.info('falla');
    logger.info('continúa');

    await vi.waitFor(() => expect(messages).toEqual(['continúa']));

    expect(consoleError).toHaveBeenCalledOnce();
  });
});
