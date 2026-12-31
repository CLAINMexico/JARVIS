<p align="center">
  <img src="./assets/images/branding/jarvis-logo.png" alt="J.A.R.V.I.S. Logo" width="360" />
</p>

---

## Introducción

**`J.A.R.V.I.S. | JavaScript Architecture Runtime for Versatile Intelligent Services`** (Entorno de ejecución de arquitectura JavaScript para servicios inteligentes versátiles) es un proyecto modular, escalable y orientado a servicios, creado como núcleo tecnológico para aplicaciones empresariales modernas de **CLAIN México, S.A. de C.V.**

---

## Objetivo

El objetivo de **`J.A.R.V.I.S.`** es proporcionar un núcleo capaz de centralizar y estandarizar funcionalidades comunes para distintos proyectos, aplicaciones y servicios internos.

---

## Instalación

**`J.A.R.V.I.S.`** se desarrolla sobre **[StackHub](https://github.com/CLAINMexico/StackHub)**, el ambiente de desarrollo en Docker de **CLAIN México**. **StackHub** proporciona Node.js, PNPM, las bases de datos y los servicios de apoyo.

Para realizar la instalación de **`J.A.R.V.I.S.`**, se deben seguir los siguientes pasos:

### 1. Levantar StackHub

Instala y levanta **StackHub** como indica su **README.md**.

### 2. Clonar el repositorio

Clona **`J.A.R.V.I.S.`** dentro de la carpeta definida en **`PROJECTS_PATH`** de **StackHub**:

```bash
git clone https://github.com/CLAINMexico/JARVIS.git
```

### 3. Entrar al contenedor de Node

```bash
docker exec -it node bash
cd /var/www/html/JARVIS
```

Si usas **`CONTAINER_PREFIX`** en **StackHub**, agrega el prefijo al nombre del contenedor.

Todos los comandos **`pnpm`** de esta documentación se ejecutan desde ahí.

### 4. Instalar las dependencias del monorepo

```bash
pnpm install
```

Si cambias el código de un paquete **`@jarvis/*`**, ejecuta **`pnpm build`** o **`pnpm dev`** para que las aplicaciones usen la nueva versión.

### 5. Preparar la configuración de Sandbox-API

```bash
cp apps/sandbox-api/settings.example.json apps/sandbox-api/settings.json
cp apps/sandbox-api/.env.example apps/sandbox-api/.env
```

Define **`SETTINGS_SECURITY_JWT_SECRET`** en **`apps/sandbox-api/.env`**. Sin ese valor, la aplicación no arranca. Para generar uno seguro:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Ajusta los valores como se indica en [apps/sandbox-api/README.md](apps/sandbox-api/README.md).

### 6. Verificar la instalación

```bash
pnpm verify
```

Si el comando finaliza correctamente, el ambiente base de **`J.A.R.V.I.S.`** estará listo para desarrollo.

---

## Paquetes

Los paquetes de **`J.A.R.V.I.S.`** representan capacidades internas del ecosistema, diseñados para separar responsabilidades y mantener una arquitectura limpia, escalable y reutilizable.

Cada paquete cumple una función específica dentro del runtime o dentro del flujo de una aplicación, permitiendo que el proyecto crezca de forma ordenada sin concentrar toda la lógica en un solo lugar.

Con esta estructura, **`J.A.R.V.I.S.`** puede integrar nuevos paquetes de forma progresiva, como seguridad, base de datos, almacenamiento, notificaciones y cliente frontend, manteniendo siempre una separación clara entre cada capacidad del sistema.

Dentro del proyecto se mantiene una diferencia importante:

```txt
packages       = paquetes físicos y configurables del monorepo
runtimeModules = módulos vivos registrados dentro de @jarvis/core
modules        = módulos reportados por el runtime
```

### @jarvis/core

Paquete principal encargado de gestionar el núcleo del runtime. Arranca una instancia de **`J.A.R.V.I.S.`**, registra módulos, ejecuta el ciclo de vida y expone servicios internos del runtime.

### @jarvis/config

Paquete principal para cargar, normalizar y exponer configuración para aplicaciones que usen el runtime de **`J.A.R.V.I.S.`**.

### @jarvis/bootstrap

Paquete principal encargado de preparar la configuración inicial de una app antes de arrancar el runtime de **`J.A.R.V.I.S.`**.

### @jarvis/logger

Paquete principal para gestionar el registro de eventos, bitácoras, errores y mensajes de diagnóstico generados durante la ejecución del runtime de **`J.A.R.V.I.S.`**.

### @jarvis/http

Paquete base para construir respuestas HTTP exitosas, errores controlados, códigos de estado y códigos internos de error con una estructura estándar.

### @jarvis/security

Paquete base de seguridad para firmar, verificar y validar peticiones HTTP dentro del ecosistema **`J.A.R.V.I.S.`**.

---

## Scripts

```bash
pnpm clean
pnpm build
pnpm typecheck
pnpm dev
pnpm test
pnpm test:watch
pnpm test:coverage
pnpm verify
```

El comando **`pnpm verify`** ejecuta:

```txt
clean
build
typecheck
test
```

Para levantar **`Sandbox-API`** después de verificar, ejecuta **`pnpm dev`**.

---

## Tests

Los tests usan **`Vitest`**, instalado solo como dependencia de desarrollo en la raíz del monorepo. Ningún paquete **`@jarvis/*`** depende de él.

```txt
pnpm test          = compila los paquetes y ejecuta todos los tests
pnpm test:watch    = repite los tests afectados al guardar un archivo
pnpm test:coverage = ejecuta los tests y muestra qué código no tiene tests
```

Cada paquete o app guarda sus tests en **`tests/`**, junto a **`src/`**, con el nombre del archivo que validan y la terminación **`.test.ts`**.

Los tests usan la versión compilada de los demás paquetes. Si **`pnpm test:watch`** está activo y cambias un paquete que otro utiliza, ejecuta **`pnpm build:packages`** para que el cambio se refleje.

Los tests no requieren **`settings.json`**, **`.env`** ni certificados. Los del arranque levantan **`Sandbox-API`** en un proceso aparte, con un puerto libre y una carpeta temporal, por lo que **`main.ts`** aparece en **`0 %`** en la cobertura aunque sí se valida.

---

## Licencia

Este proyecto es privado y propietario.

Copyright (c) CLAIN México, S.A. de C.V.

Todos los derechos reservados.
