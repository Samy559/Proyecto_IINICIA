# 📘 Manual Literario 01: Arquitectura General y Visión del Sistema

> **Propósito de este documento:** Explicar desde cero, sin asumir ningún conocimiento previo, cómo está diseñada la plataforma **Universidad I²NICIA**, qué hace cada una de sus piezas y cómo viaja la información cuando un usuario hace clic en la pantalla.

---

## 1. Analogía del Mundo Real para Entender la Arquitectura

Si nunca has visto este proyecto, imagina que la **Universidad I²NICIA** es un campus universitario físico dividido en **4 edificios conectados por pasillos de alta seguridad**:

1. **Edificio 1 — La Recepción y las Aulas Interactivas (`apps/web` en `http://localhost:3000`)**:  
   Construido con **Next.js y React**. Es todo lo que el alumno, el profesor o el administrador ven en su pantalla: las páginas de Inicio, el catálogo de Cursos, el Simulador interactivo, los formularios de Login y los paneles de control.
2. **Edificio 2 — La Dirección de Seguridad y Control Escolar (`apps/api` en `http://localhost:4000`)**:  
   Construido con **NestJS (Node.js + TypeScript)**. Ningún visitante puede entrar directamente a los archivos confidenciales de la universidad; primero debe pasar por este edificio. Aquí los guardias (`Guards`) verifican quién eres, te envían un código secreto de 6 dígitos a tu celular (**2FA**), revisan tu gafete de rol (**RBAC**: Alumno, Maestro o Admin) y procesan tu solicitud.
3. **Edificio 3 — La Bóveda de Identidades (`PostgreSQL` en el puerto `5432` + `.security-state.enc.json`)**:  
   Aquí se guardan las cuentas institucionales, los correos `@iinicia.org`, las contraseñas encriptadas con `bcrypt` (imposibles de leer en texto plano) y una caja fuerte digital cifrada con `AES-256-GCM` que guarda los códigos 2FA temporales.
4. **Edificio 4 — El Motor Académico Internacional (`Moodle LMS` en `http://localhost:8080` + `MariaDB`)**:  
   Es un servidor **Moodle 4.4** completo que funciona en conjunto con la plataforma. Cada vez que el Administrador crea un curso o un alumno nuevo se registra en el Edificio 1, el Edificio 2 se comunica por teléfono privado (**API REST**) con Moodle para crear ese mismo curso o matricular a ese mismo alumno automáticamente en el puerto `8080`.

---

## 2. Diagrama del Flujo de Datos Completo

```mermaid
flowchart LR
    subgraph Navegador["🖥️ Navegador del Usuario"]
        UI["Interfaz Next.js\n(http://localhost:3000)"]
        MoodleUI["Interfaz Moodle Homologada\n(http://localhost:8080)"]
    end

    subgraph ServidorLocal["⚙️ Servidor Backend (apps/api - Puerto 4000)"]
        Pipe["1. ValidationPipe\n(Limpia y valida datos)"]
        Rate["2. AuthRateLimitGuard\n(Frena ataques de fuerza bruta)"]
        JWT["3. JwtAuthGuard\n(Lee Cookie HttpOnly)"]
        RBAC["4. RolesGuard\n(Verifica Alumno/Docente/Admin)"]
        Services["5. Servicios de Negocio\n(AuthService, UsersService, MoodleService)"]
    end

    subgraph Persistencia["🗄️ Bases de Datos y Dispositivos"]
        ADB["📱 Celular Android por USB\n(Notificación 2FA de 6 dígitos)"]
        PG[("PostgreSQL 15\nTabla User")]
        AES[("Archivo .security-state.enc.json\nCifrado AES-256-GCM")]
        MoodleREST["Moodle REST Server\n(/webservice/rest/server.php)"]
    end

    UI -->|"Petición HTTP + Cookie HttpOnly"| Pipe
    Pipe --> Rate --> JWT --> RBAC --> Services
    Services -->|"Envía PIN 2FA"| ADB
    Services <-->|"Lee/Escribe Usuarios"| PG
    Services <-->|"Guarda Reto 2FA y Revocaciones"| AES
    Services <-->|"21 Funciones REST con Token"| MoodleREST
    MoodleREST <--> MoodleUI
```

---

## 3. ¿Por Qué Está Organizado como un «Monorepo»?

Al abrir la carpeta raíz `iinicia-platform`, notarás tres directorios principales:

| Carpeta | ¿Qué contiene? | ¿Por qué está separada? |
| :--- | :--- | :--- |
| **`apps/api/`** | El servidor Backend en NestJS. | Para que la lógica de seguridad, contraseñas, tokens de Moodle y conexión a base de datos esté 100 % aislada del navegador del usuario. |
| **`apps/web/`** | La aplicación Frontend en Next.js. | Para ofrecer una interfaz visual ultrarrápida con navegación instantánea entre pestañas (`Inicio`, `Cursos`, `Certificaciones`, `Diplomados`, `Universidad IINICIA`). |
| **`infrastructure/`** | El archivo `docker-compose.yml`. | Para que cualquier desarrollador pueda levantar PostgreSQL, MariaDB y Moodle con un solo comando sin tener que instalarlos manualmente en Windows. |

---

## 4. Recorrido de la Vida de una Petición (Ejemplo Práctico)

Supongamos que el **Administrador** entra a `http://localhost:3000/admin` y crea un nuevo curso llamado **"Inteligencia Artificial"**. ¿Qué ocurre exactamente tras bambalinas en menos de un segundo?

1. **En el Frontend (`apps/web/src/app/admin/page.tsx`)**:
   - El formulario recoge el título, duración, instructor y temario del nuevo curso.
   - Lo guarda en el catálogo interactivo (`coursesData.ts`) para que tenga de inmediato un **Aula Virtual, un Simulador y un Examen Final**.
   - Envía una petición `POST http://localhost:4000/api/courses` adjuntando automáticamente la **Cookie `HttpOnly`** del administrador (`withCredentials: true`).
2. **En la Aduana del Backend (`apps/api/src/auth/auth.controller.ts`)**:
   - **`ValidationPipe`** revisa el objeto usando `CreateCourseDto` (`apps/api/src/moodle/dto/create-course.dto.ts`). Si alguien intentó inyectar campos extraños, los rechaza.
   - **`JwtAuthGuard`** (`apps/api/src/auth/guards/jwt-auth.guard.ts`) abre la cookie `iinicia_access_token`, verifica su firma criptográfica y comprueba que la sesión no haya sido cerrada.
   - **`RolesGuard`** (`apps/api/src/auth/guards/roles.guard.ts`) comprueba la regla `@Roles('ADMIN')`. Si quien hizo la petición fuera un `ESTUDIANTE`, le devuelve `403 Forbidden`.
3. **En el Servicio de Moodle (`apps/api/src/moodle/moodle.service.ts`)**:
   - `AuthService.createCustomCourseRecord()` llama a `MoodleService.createMoodleCourse()`.
   - `MoodleService` realiza una llamada HTTP POST al motor de Moodle (`http://localhost:8080/webservice/rest/server.php`) invocando la función oficial `core_course_create_courses`.
   - Moodle crea el curso en su base de datos MariaDB, devuelve el nuevo ID del curso (por ejemplo, `id = 5`), y acto seguido `MoodleService` inscribe automáticamente al profesor (`Dr. Alejandro Mendoza`, `userid = 7`) como maestro titular (`roleid = 3`) mediante `enrol_manual_enrol_users`.
4. **Resultado Final**:
   - El curso ya existe tanto en la pestaña **`/cursos`** del portal principal (`localhost:3000`) como en el servidor **Moodle (`localhost:8080/course/view.php?id=5`)**.
