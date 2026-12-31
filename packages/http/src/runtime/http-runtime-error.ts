import type {
  HttpErrorResponse
} from '../contracts/http-contract-error-response.js';

import type {
  HttpErrorDetails,
  HttpErrorOptions
} from '../contracts/http-contract-error-options.js';

import type {
  HttpErrorCode
} from '../contracts/http-contract-error-code.js';

import {
  HTTP_STATUS
} from '../contracts/http-contract-status-code.js';

import type {
  HttpStatusCode
} from '../contracts/http-contract-status-code.js';

/**
 * Códigos de estado que nunca exponen details en la respuesta HTTP.
 *
 * En autenticación y autorización, details describe reglas internas, como
 * roles requeridos, permisos o contenido del token, que el cliente no debe
 * conocer.
 */
const RestrictedDetailsStatusCodes: readonly HttpStatusCode[] = [
  HTTP_STATUS.UNAUTHORIZED,
  HTTP_STATUS.FORBIDDEN
];

/**
 * Error HTTP controlado del ecosistema J.A.R.V.I.S.
 *
 * Esta clase representa errores que pueden convertirse en respuestas HTTP
 * seguras y consistentes para el cliente.
 *
 * Importante:
 * La propiedad cause puede conservar el error original para diagnóstico,
 * pero no se expone dentro de toResponse() para evitar filtrar información
 * sensible del servidor.
 */
export class JarvisHttpError extends Error {
  /**
   * Código de estado HTTP asociado al error.
   */
  public readonly statusCode: HttpStatusCode;

  /**
   * Código interno estable del error.
   */
  public readonly code: HttpErrorCode;

  /**
   * Detalles adicionales del error.
   *
   * Se incluyen en la respuesta HTTP, excepto en errores 401 y 403, donde
   * solo quedan disponibles para diagnóstico interno.
   */
  public readonly details?: HttpErrorDetails;

  /**
   * Causa interna original del error.
   *
   * Este valor puede usarse para diagnóstico interno, pero no debe exponerse
   * directamente en respuestas HTTP.
   */
  public readonly cause?: unknown;

  /**
   * Crea una nueva instancia de JarvisHttpError.
   *
   * @param options Opciones normalizadas del error HTTP.
   */
  public constructor(options: HttpErrorOptions) {
    super(options.message);

    this.name = 'JarvisHttpError';
    this.statusCode = options.statusCode;
    this.code = options.code;

    if (options.details !== undefined) {
      this.details = options.details;
    }

    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }

  /**
   * Convierte el error en una respuesta HTTP segura.
   *
   * Esta respuesta puede enviarse al cliente sin exponer información interna
   * como stack traces, errores originales o detalles sensibles del servidor.
   *
   * En errores 401 y 403 se omite details.
   */
  public toResponse(): HttpErrorResponse {
    const exposeDetails = this.details !== undefined
      && !RestrictedDetailsStatusCodes.includes(this.statusCode);

    return {
      success: false,
      statusCode: this.statusCode,
      error: {
        code: this.code,
        message: this.message,
        ...(exposeDetails ? { details: this.details } : {})
      }
    };
  }

  /**
   * Convierte el error en JSON seguro.
   *
   * Se delega a toResponse() para mantener un único formato público.
   */
  public toJSON(): HttpErrorResponse {
    return this.toResponse();
  }
}

/**
 * Valida si un valor desconocido es una instancia de JarvisHttpError.
 *
 * Este type guard permite diferenciar errores HTTP controlados de errores
 * internos inesperados.
 */
export function isJarvisHttpError(error: unknown): error is JarvisHttpError {
  return error instanceof JarvisHttpError;
}
