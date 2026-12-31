import {
  describe,
  expect,
  it
} from 'vitest';

import {
  badRequest,
  conflict,
  createErrorResponse,
  forbidden,
  internalServerError,
  notFound,
  serviceUnavailable,
  tooManyRequests,
  unauthorized,
  validationError
} from '../src/index.js';

const details = {
  event: 'test.event'
};

describe('JarvisHttpError', () => {
  it.each([
    [401, unauthorized],
    [403, forbidden]
  ])('nunca expone details en un error %i', (statusCode, createError) => {
    const error = createError('Mensaje.', details);

    expect(error.toResponse().statusCode).toBe(statusCode);
    expect(error.toResponse().error).not.toHaveProperty('details');
    expect(JSON.stringify(error)).not.toContain('test.event');
  });

  it('conserva details dentro del error para diagnóstico', () => {
    expect(forbidden('Mensaje.', details).details).toEqual(details);
  });

  it.each([
    [400, badRequest],
    [404, notFound],
    [409, conflict],
    [422, validationError],
    [429, tooManyRequests],
    [500, internalServerError],
    [503, serviceUnavailable]
  ])('expone details en un error %i', (statusCode, createError) => {
    const response = createError('Mensaje.', details).toResponse();

    expect(response.statusCode).toBe(statusCode);
    expect(response.error.details).toEqual(details);
  });
});

describe('createErrorResponse', () => {
  it('convierte un error controlado en su respuesta', () => {
    expect(createErrorResponse(notFound('No existe.'))).toMatchObject({
      success: false,
      statusCode: 404,
      error: {
        message: 'No existe.'
      }
    });
  });

  it.each([
    new Error('contraseña=123'),
    'contraseña=123',
    undefined
  ])('oculta un error desconocido con un 500 genérico', (error) => {
    const response = createErrorResponse(error);

    expect(response.statusCode).toBe(500);
    expect(JSON.stringify(response)).not.toContain('contraseña');
  });
});
