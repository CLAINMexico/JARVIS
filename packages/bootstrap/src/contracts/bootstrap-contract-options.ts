/**
 * Opciones necesarias para crear el bootstrap inicial de una app J.A.R.V.I.S.
 */
export interface BootstrapOptions {
  /**
   * Ruta del archivo settings.json que se debe cargar.
   *
   * Ejemplo:
   * ./settings.json
   */
  settingsFile: string;

  /**
   * Ruta del archivo .env que se debe cargar antes de leer settings.json.
   *
   * Si no se define, no se carga ningún archivo. Si se define y el archivo no
   * existe, se usan solo las variables que ya existen en el proceso.
   *
   * Ejemplo:
   * ./.env
   */
  envFile?: string;
}
