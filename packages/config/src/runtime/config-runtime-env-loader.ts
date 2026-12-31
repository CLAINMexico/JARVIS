import {
  existsSync
} from 'node:fs';

import {
  resolve
} from 'node:path';

import {
  loadEnvFile
} from 'node:process';

/**
 * Carga un archivo .env dentro de process.env.
 *
 * Reglas:
 * - Las variables que ya existen en el proceso tienen prioridad y no se
 *   sobrescriben con el valor del archivo.
 * - Si el archivo no existe, no se considera un error, porque un ambiente
 *   puede definir sus variables directamente en el proceso o contenedor.
 *
 * Nota:
 * Esta función no valida qué variables son obligatorias. Esa responsabilidad
 * pertenece a la aplicación o al paquete que consume cada valor.
 *
 * @param file Ruta del archivo .env.
 *
 * @returns true si el archivo existe y se cargó, false si no existe.
 */
export function loadConfigEnvFile(file: string): boolean {
  const filePath = resolve(file);

  if (!existsSync(filePath)) {
    return false;
  }

  loadEnvFile(filePath);

  return true;
}
