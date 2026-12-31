import {
  describe,
  expect,
  it
} from 'vitest';

import {
  ConfigService
} from '../src/index.js';

describe('ConfigService', () => {
  const values = {
    app: {
      name: 'Test-App',
      debug: false,
      license: null
    },
    server: {
      port: 0
    },
    origins: [
      'http://localhost'
    ]
  };

  const config = new ConfigService(values);

  it.each([
    ['app.name', 'Test-App'],
    ['app', values.app],
    ['origins', values.origins]
  ])('lee %s', (path, expected) => {
    expect(config.get(path)).toEqual(expected);
  });

  it.each([
    ['app.debug', false],
    ['app.license', null],
    ['server.port', 0]
  ])('distingue un valor vacío de uno ausente en %s', (path, expected) => {
    expect(config.get(path)).toBe(expected);
  });

  it.each([
    'app.desconocido',
    'desconocido.name',
    'app.name.first',
    'app.license.key',
    'origins.0',
    ''
  ])('devuelve undefined para la ruta "%s"', (path) => {
    expect(config.get(path)).toBeUndefined();
  });

  it('reemplaza todos los valores con load', () => {
    const service = new ConfigService({ before: true });

    service.load({ after: true });

    expect(service.all()).toEqual({ after: true });
  });

  it('empieza vacío si no recibe valores', () => {
    expect(new ConfigService().all()).toEqual({});
  });

  it('no permite agregar valores desde la copia de all', () => {
    config.all().intruso = true;

    expect(config.get('intruso')).toBeUndefined();
  });
});
