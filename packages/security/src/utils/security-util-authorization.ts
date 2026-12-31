import type {
  SecurityAuthorizationMode
} from '../contracts/security-contract-authorization-mode.js';

/**
 * Normaliza una lista de valores de autorización.
 */
export function normalizeSecurityAuthorizationValues(
  values: string[] | undefined
): string[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return values
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
}

/**
 * Normaliza los roles o permisos recibidos en un payload.
 *
 * El contenido de un token no está garantizado por TypeScript. Los valores que
 * no son texto se descartan, porque nunca pueden cumplir un requisito.
 */
export function normalizeSecurityPayloadValues(
  values: unknown
): string[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return normalizeSecurityAuthorizationValues(
    values.filter((value): value is string => typeof value === 'string')
  );
}

/**
 * Evalúa si una lista origen cumple con los valores requeridos.
 */
export function matchSecurityAuthorizationValues(
  sourceValues: string[],
  requiredValues: string[],
  mode: SecurityAuthorizationMode
): boolean {
  if (requiredValues.length === 0) {
    return true;
  }

  const source = new Set(sourceValues);

  if (mode === 'any') {
    return requiredValues.some((value) => source.has(value));
  }

  return requiredValues.every((value) => source.has(value));
}
