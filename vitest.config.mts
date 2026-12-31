import {
  defineConfig
} from 'vitest/config';

/**
 * Configuración de tests de J.A.R.V.I.S.
 *
 * Cada carpeta de packages y apps se ejecuta como un proyecto independiente,
 * con sus tests en tests/.
 */
export default defineConfig({
  test: {
    projects: [
      'packages/*',
      'apps/*'
    ],
    coverage: {
      provider: 'v8',
      include: [
        'packages/*/src/**/*.ts',
        'apps/*/src/**/*.ts'
      ]
    }
  }
});
