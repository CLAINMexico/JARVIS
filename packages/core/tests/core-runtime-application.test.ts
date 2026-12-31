import {
  describe,
  expect,
  it
} from 'vitest';

import {
  Jarvis
} from '../src/index.js';

import type {
  JarvisOptions,
  JarvisRuntimeModule
} from '../src/index.js';

const app: JarvisOptions['app'] = {
  name: 'Test-App',
  description: 'Aplicación para tests.',
  version: '1.2.3'
};

/**
 * Crea un módulo que registra cuándo arranca y cuándo se apaga.
 */
function createTrackedModule(name: string, events: string[]): JarvisRuntimeModule {
  return {
    name,
    async boot() {
      await Promise.resolve();
      events.push(`${name}:boot`);
    },
    async shutdown() {
      await Promise.resolve();
      events.push(`${name}:shutdown`);
    }
  };
}

describe('JarvisApplication', () => {
  it('usa valores por defecto cuando solo recibe app', async () => {
    const info = (await Jarvis.boot({ app })).info();

    expect(info.app).toEqual({
      ...app,
      environment: 'local',
      timeZone: 'UTC'
    });
    expect(info.server).toEqual({
      host: '0.0.0.0',
      port: 3000,
      protocol: 'http',
      https: {
        enabled: false
      }
    });
    expect(info.modules).toEqual([]);
  });

  it('conserva la configuración recibida', async () => {
    const server: JarvisOptions['server'] = {
      host: '127.0.0.1',
      port: 8443,
      protocol: 'https',
      https: {
        enabled: true,
        keyFile: 'local.key',
        certFile: 'local.crt'
      }
    };

    const info = (await Jarvis.boot({
      app: {
        ...app,
        environment: 'production',
        timeZone: 'America/Mexico_City'
      },
      server
    })).info();

    expect(info.app).toMatchObject({
      environment: 'production',
      timeZone: 'America/Mexico_City'
    });
    expect(info.server).toEqual(server);
  });

  it('usa UTC cuando la zona horaria está en blanco', async () => {
    const core = await Jarvis.boot({ app: { ...app, timeZone: '  ' } });

    expect(core.info().app.timeZone).toBe('UTC');
  });

  it('reporta los módulos declarados y los módulos vivos', async () => {
    const core = await Jarvis.boot({
      app,
      modules: [
        { name: 'reports' },
        { name: 'legacy', status: 'disabled' }
      ],
      runtimeModules: [
        { name: 'config' }
      ]
    });

    expect(core.modules()).toEqual([
      { name: 'reports', status: 'registered' },
      { name: 'legacy', status: 'disabled' },
      { name: 'config', status: 'registered' }
    ]);
  });

  it('no permite alterar la lista interna de módulos', async () => {
    const core = await Jarvis.boot({ app });

    core.modules().push({ name: 'intruso', status: 'registered' });

    expect(core.modules()).toEqual([]);
  });

  it('entrega los servicios registrados por nombre', async () => {
    const service = { ready: true };
    const core = await Jarvis.boot({
      app,
      runtimeModules: [
        { name: 'config', service },
        { name: 'sin-servicio' }
      ]
    });

    expect(core.service('config')).toBe(service);
    expect(core.service('sin-servicio')).toBeUndefined();
    expect(core.service('desconocido')).toBeUndefined();
  });

  it('arranca los módulos en orden y los apaga en orden inverso', async () => {
    const events: string[] = [];
    const core = await Jarvis.boot({
      app,
      runtimeModules: [
        createTrackedModule('config', events),
        { name: 'sin-ciclo-de-vida' },
        createTrackedModule('logger', events)
      ]
    });

    expect(events).toEqual([]);

    await core.bootModules();
    await core.shutdown();

    expect(events).toEqual([
      'config:boot',
      'logger:boot',
      'logger:shutdown',
      'config:shutdown'
    ]);
  });

  it('apaga los demás módulos aunque uno falle', async () => {
    const events: string[] = [];
    const failure = new Error('No se pudo cerrar.');
    const core = await Jarvis.boot({
      app,
      runtimeModules: [
        createTrackedModule('database', events),
        {
          name: 'mail',
          shutdown() {
            throw failure;
          }
        },
        createTrackedModule('logger', events)
      ]
    });

    await expect(core.shutdown()).rejects.toBe(failure);
    expect(events).toEqual(['logger:shutdown', 'database:shutdown']);
  });

  it('reporta todos los errores si fallan varios módulos al apagarse', async () => {
    const createFailingModule = (name: string): JarvisRuntimeModule => ({
      name,
      async shutdown() {
        throw new Error(name);
      }
    });

    const core = await Jarvis.boot({
      app,
      runtimeModules: [
        createFailingModule('database'),
        createFailingModule('mail')
      ]
    });

    await expect(core.shutdown()).rejects.toMatchObject({
      errors: [
        { message: 'mail' },
        { message: 'database' }
      ]
    });
  });

  it('detiene el arranque si un módulo falla', async () => {
    const events: string[] = [];
    const core = await Jarvis.boot({
      app,
      runtimeModules: [
        {
          name: 'database',
          boot() {
            throw new Error('Sin conexión.');
          }
        },
        createTrackedModule('logger', events)
      ]
    });

    await expect(core.bootModules()).rejects.toThrow('Sin conexión.');
    expect(events).toEqual([]);
  });
});

describe('Jarvis', () => {
  it('describe el paquete', () => {
    expect(Jarvis.about().name).toBe('@jarvis/core');
  });
});
