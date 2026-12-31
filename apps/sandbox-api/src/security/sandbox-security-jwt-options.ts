import type {
  ConfigService
} from '@jarvis/config';

import type {
  SecurityJwtOptions
} from '@jarvis/security';

/**
 * Convierte un valor desconocido de configuración en string.
 *
 * Si el valor no es string o viene vacío, devuelve el fallback recibido.
 */
function getSandboxSecurityString(
  value: unknown,
  fallback: string
): string {
  if (typeof value !== 'string') {
    return fallback;
  }

  const normalizedValue = value.trim();

  if (normalizedValue.length === 0) {
    return fallback;
  }

  return normalizedValue;
}

/**
 * Prefijo oficial de las variables de entorno referenciadas en settings.json.
 */
const SandboxSecurityEnvPrefix = 'SETTINGS_';

/**
 * Resuelve el secreto JWT desde la variable de entorno indicada en
 * settings.json.
 *
 * Ejemplo:
 * SETTINGS_SECURITY_JWT_SECRET
 *
 * El nombre de la variable nunca se usa como secreto. Si la variable no existe
 * o está vacía, se detiene el arranque para evitar firmar tokens con un valor
 * público.
 *
 * El mensaje de error no incluye el valor configurado cuando no parece una
 * referencia, porque podría ser un secreto escrito por error en settings.json.
 */
function resolveSandboxSecuritySecret(reference: string): string {
  if (reference.length === 0) {
    throw new Error('Sandbox-API | api.jwt.secret no está configurado en settings.json.');
  }

  if (!reference.startsWith(SandboxSecurityEnvPrefix)) {
    throw new Error(`Sandbox-API | api.jwt.secret debe ser el nombre de una variable de entorno con prefijo ${SandboxSecurityEnvPrefix}, no el secreto. El valor real debe vivir en .env.`);
  }

  const secret = process.env[reference];

  if (typeof secret !== 'string' || secret.trim().length === 0) {
    throw new Error(`Sandbox-API | Falta el secreto JWT. Define ${reference} con un valor en apps/sandbox-api/.env o como variable de entorno.`);
  }

  return secret;
}

/**
 * Resuelve las opciones JWT para @jarvis/security desde settings.json.
 *
 * Reglas oficiales:
 * - issuer queda fijo como J.A.R.V.I.S.
 * - audience se resuelve desde app.name.
 * - secret debe ser el nombre de una variable de entorno con valor.
 */
export function resolveSandboxSecurityJwtOptions(
  config: ConfigService,
  appName: string
): SecurityJwtOptions {
  const secret = resolveSandboxSecuritySecret(
    getSandboxSecurityString(
      config.get('api.jwt.secret'),
      ''
    )
  );

  const accessTokenExpiresIn = getSandboxSecurityString(
    config.get('api.jwt.accessTokenExpiresIn'),
    '15m'
  );

  const refreshTokenExpiresIn = getSandboxSecurityString(
    config.get('api.jwt.refreshTokenExpiresIn'),
    '7d'
  );

  const serviceTokenExpiresIn = getSandboxSecurityString(
    config.get('api.jwt.serviceTokenExpiresIn'),
    '1h'
  );

  return {
    secret,
    issuer: 'J.A.R.V.I.S.',
    audience: appName,
    accessTokenExpiresIn,
    refreshTokenExpiresIn,
    serviceTokenExpiresIn
  };
}
