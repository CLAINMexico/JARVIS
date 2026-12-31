import {
  mkdtemp,
  rm,
  writeFile
} from 'node:fs/promises';

import {
  tmpdir
} from 'node:os';

import {
  join
} from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import {
  ConfigService,
  createConfigModule,
  loadConfigEnvFile,
  loadConfigFile
} from '../src/index.js';

const EnvName = 'SETTINGS_TEST_CONFIG_VALUE';

let directory: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'jarvis-config-'));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

async function createFile(name: string, content: string): Promise<string> {
  const file = join(directory, name);

  await writeFile(file, content, 'utf-8');

  return file;
}

describe('loadConfigFile', () => {
  it('carga un objeto JSON', async () => {
    const file = await createFile('settings.json', '{ "app": { "name": "Test-App" } }');

    await expect(loadConfigFile(file)).resolves.toEqual({ app: { name: 'Test-App' } });
  });

  it('indica el archivo cuando el JSON es inválido', async () => {
    const file = await createFile('settings.json', '{ "app": ');

    await expect(loadConfigFile(file)).rejects.toThrow(`No se pudo parsear el archivo de configuración: ${file}`);
  });

  it.each(['[]', 'null', '"texto"', '10'])('rechaza un JSON que no es un objeto: %s', async (content) => {
    const file = await createFile('settings.json', content);

    await expect(loadConfigFile(file)).rejects.toThrow('debe contener un objeto JSON válido');
  });

  it('falla si el archivo no existe', async () => {
    await expect(loadConfigFile(join(directory, 'no-existe.json'))).rejects.toMatchObject({ code: 'ENOENT' });
  });
});

describe('loadConfigEnvFile', () => {
  it('carga las variables del archivo', async () => {
    vi.stubEnv(EnvName, undefined);

    const file = await createFile('.env', `# Comentario\n${EnvName}=desde-archivo\n`);

    expect(loadConfigEnvFile(file)).toBe(true);
    expect(process.env[EnvName]).toBe('desde-archivo');
  });

  it('da prioridad a las variables que ya existen en el proceso', async () => {
    vi.stubEnv(EnvName, 'desde-proceso');

    loadConfigEnvFile(await createFile('.env', `${EnvName}=desde-archivo\n`));

    expect(process.env[EnvName]).toBe('desde-proceso');
  });

  it('no falla si el archivo no existe', () => {
    expect(loadConfigEnvFile(join(directory, '.env'))).toBe(false);
  });
});

describe('createConfigModule', () => {
  it('expone los valores recibidos como servicio config', async () => {
    const module = createConfigModule({ values: { ready: true } });

    await module.boot?.();

    expect(module.name).toBe('config');
    expect(module.service).toBeInstanceOf(ConfigService);
    expect(module.service.get('ready')).toBe(true);
  });

  it('carga el archivo configurado al arrancar', async () => {
    const file = await createFile('settings.json', '{ "source": "archivo" }');
    const module = createConfigModule({ file, values: { source: 'values' } });

    expect(module.service.get('source')).toBe('values');

    await module.boot?.();

    expect(module.service.get('source')).toBe('archivo');
  });
});
