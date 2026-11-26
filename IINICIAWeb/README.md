# 🏛️ Plataforma Educativa & Campus Virtual — Universidad I²NICIA
### *(Instituto de Innovación y Ciencias Aplicadas)*

> **Guía Maestra de Programación Literaria (Literate Programming)**  
> Este repositorio está documentado bajo el paradigma de **Programación Literaria** ideado por Donald Knuth: el sistema está escrito y explicado como una obra literaria y pedagógica para que **cualquier persona —incluso sin conocimientos previos de esta aplicación ni de su contexto— pueda leer, comprender, mantener y ejecutar cada línea de código de principio a fin**.

---

## 📚 Índice de Manuales de Explicación Lógica General (`/docs`)

Para facilitar la lectura progresiva desde el concepto más general hasta el detalle de cada algoritmo, hemos estructurado la documentación en **5 manuales literarios interconectados**:

1. 📘 **[01 — Arquitectura General y Visión del Sistema](./docs/01_ARQUITECTURA_GENERAL.md)**  
   *¿Qué es Universidad I²NICIA? ¿Cómo se comunican el Portal Web (puerto 3000), el Backend API (puerto 4000), la base de datos PostgreSQL (puerto 5432) y el servidor Moodle LMS (puerto 8080)?*
2. 🔐 **[02 — Lógica del Backend, Seguridad Criptográfica, RBAC y 2FA por SMS](./docs/02_BACKEND_SEGURIDAD_Y_2FA.md)**  
   *Explicación paso a paso de cómo funcionan las contraseñas con `bcrypt`, los códigos de 6 dígitos enviados al teléfono celular por USB/ADB, el cifrado `AES-256-GCM`, las cookies `HttpOnly` y los 3 roles (`ESTUDIANTE`, `DOCENTE`, `ADMIN`).*
3. 🌐 **[03 — Integración Bidireccional con Moodle LMS vía API REST](./docs/03_MOODLE_REST_API.md)**  
   *Cómo la plataforma controla a Moodle (`http://localhost:8080/`) como un motor académico vía Web Services (`server.php`), cómo funcionan las 21 funciones habilitadas, el proxy protector de archivos PDF y la homologación visual de plantillas Mustache.*
4. 🖥️ **[04 — Lógica del Frontend, Aula Virtual Interactiva y Sincronización de Progreso](./docs/04_FRONTEND_Y_AULA_VIRTUAL.md)**  
   *Cómo está construido el portal en Next.js/React, el Simulador Interactivo de SQL y Redes, el motor de Examen Final, el generador de Certificados Digitales y cómo el progreso del alumno (`0%` a `100%`) se refleja instantáneamente en el panel del Profesor.*
5. 🧪 **[05 — Programación Literaria en el Código Fuente y Pruebas Unitarias](./docs/05_PRUEBAS_Y_CODIGO_LITERARIO.md)**  
   *Mapa de lectura de los archivos `.ts` y `.tsx` comentados literariamente y guía de las pruebas unitarias automatizadas.*

---

## 🧭 ¿Qué Problema Resuelve Este Sistema? (Contexto para Nuevos Lectores)

Imagina una universidad moderna (**Universidad I²NICIA**) que necesita dos mundos trabajando como uno solo:
1. **Una experiencia web moderna, rápida e interactiva** (como Platzi, Coursera o edX) donde el alumno pueda registrarse con su número de matrícula (`20260001@iinicia.org`), practicar código SQL o comandos de redes en un simulador en vivo, presentar su examen y obtener su certificado digital.
2. **Un motor LMS institucional robusto (Moodle)** corriendo en segundo plano (`http://localhost:8080/`), donde los cursos, usuarios y matrículas queden registrados formalmente mediante una **API REST** estandarizada.

Además, la universidad exige **seguridad de grado bancario**:
- Ningún usuario puede entrar solo con contraseña: al iniciar sesión, el sistema genera un **código de 6 dígitos (2FA)** y lo envía **físicamente a su teléfono celular** conectado.
- Si una sesión está abierta en el navegador, **nadie más puede iniciar otra sesión** hasta que se cierre la actual.
- Existen **3 roles estrictamente separados**:
  - 🎓 **Alumno (`ESTUDIANTE`)**: Toma cursos, usa el simulador, presenta exámenes y ve sus calificaciones.
  - 👨‍🏫 **Maestro (`DOCENTE`)**: No toma cursos como alumno; tiene una consola docente para dar de alta alumnos por matrícula, ver quién ya terminó al `100%`, editar datos de sus alumnos y asignar calificaciones y retroalimentación.
  - 🛡️ **Administrador (`ADMIN`)**: Gobierna toda la plataforma desde `/admin`; puede cambiar roles, eliminar usuarios y crear o borrar cursos que aparecen automáticamente tanto en la web como en Moodle.

---

## 🚀 Cómo Encender Todo el Sistema en 3 Pasos

### Paso 1: Encender las Bases de Datos y Moodle (Docker)
Desde la carpeta raíz `iinicia-platform`:
```powershell
docker compose -f infrastructure/docker-compose.yml up -d
```
*Esto levanta 3 contenedores:*
- `iinicia_postgres` (PostgreSQL 15 en `127.0.0.1:5432`)
- `iinicia_mariadb` (MariaDB 10.11 en red interna segura)
- `iinicia_moodle` (Moodle LMS 4.4 en `http://localhost:8080`)

### Paso 2: Encender el Cerebro (Backend API en el Puerto 4000)
```powershell
cd apps/api
npm run start:dev
```
*El servidor NestJS arrancará en `http://127.0.0.1:4000` y su documentación interactiva Swagger estará en `http://localhost:4000/api/docs`.*

### Paso 3: Encender la Interfaz Visual (Frontend Web en el Puerto 3000)
En otra terminal:
```powershell
cd apps/web
npm run dev
```
*Abre tu navegador en **`http://localhost:3000`** para usar la plataforma principal, o en **`http://localhost:8080`** para ver el campus Moodle con el mismo diseño visual.*
