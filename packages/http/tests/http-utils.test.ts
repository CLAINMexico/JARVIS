import {
  describe,
  expect,
  it
} from 'vitest';

import {
  createErrorResponse,
  createSuccessResponse,
  HTTP_STATUS,
  internalServerError,
  isClientErrorStatus,
  isErrorStatus,
  isHttpStatus,
  isInformationalStatus,
  isJarvisHttpError,
  isRedirectStatus,
  isServerErrorStatus,
  isSuccessStatus,
  isSupportedHttpStatus,
  notFound
} from '../src/index.js';

describe('createSuccessResponse', () => {
  it('usa valores por defecto y omite lo que no recibe', () => {
    expect(createSuccessResponse()).toEqual({
      success: true,
      statusCode: 200,
      message: 'Operación exitosa.'
    });
  });

  it('conserva los datos recibidos, aunque estén vacíos', () => {
    expect(createSuccessResponse({
      statusCode: HTTP_STATUS.CREATED,
      message: 'Creado.',
      data: null,
      meta: {}
    })).toEqual({
      success: true,
      statusCode: 201,
      message: 'Creado.',
      data: null,
      meta: {}
    });
  });
});

describe('Errores', () => {
  it('permite personalizar la respuesta de un error desconocido', () => {
    expect(createErrorResponse(new Error('interno'), {
      message: 'Intenta más tarde.',
      details: { retry: true }
    }).error).toMatchObject({
      message: 'Intenta más tarde.',
      details: { retry: true }
    });
  });

  it('conserva la causa sin incluirla en la respuesta', () => {
    const cause = new Error('Conexión rechazada.');
    const error = internalServerError('Falló.', undefined, cause);

    expect(error.cause).toBe(cause);
    expect(JSON.stringify(error)).not.toContain('Conexión rechazada.');
  });

  it('reconoce solo los errores de J.A.R.V.I.S.', () => {
    expect(isJarvisHttpError(notFound())).toBe(true);
    expect(isJarvisHttpError(new Error('otro'))).toBe(false);
    expect(isJarvisHttpError({ statusCode: 404 })).toBe(false);
  });
});

describe('Clasificación de códigos de estado', () => {
  it.each([
    ['isInformationalStatus', isInformationalStatus, 100, 199],
    ['isSuccessStatus', isSuccessStatus, 200, 299],
    ['isRedirectStatus', isRedirectStatus, 300, 399],
    ['isClientErrorStatus', isClientErrorStatus, 400, 499],
    ['isServerErrorStatus', isServerErrorStatus, 500, 599],
    ['isErrorStatus', isErrorStatus, 400, 599],
    ['isHttpStatus', isHttpStatus, 100, 599]
  ])('%s respeta sus límites', (_name, validate, first, last) => {
    expect(validate(first - 1)).toBe(false);
    expect(validate(first)).toBe(true);
    expect(validate(last)).toBe(true);
    expect(validate(last + 1)).toBe(false);
  });

  it('isSupportedHttpStatus solo acepta los códigos indicados', () => {
    expect(isSupportedHttpStatus(404, [HTTP_STATUS.NOT_FOUND])).toBe(true);
    expect(isSupportedHttpStatus(500, [HTTP_STATUS.NOT_FOUND])).toBe(false);
  });
});
