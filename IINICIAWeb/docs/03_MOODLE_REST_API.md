# 🌐 Manual Literario 03: Integración Bidireccional con Moodle LMS vía API REST

> **Propósito de este documento:** Explicar cómo la plataforma **Universidad I²NICIA** se conecta con el servidor **Moodle 4.4 (`http://localhost:8080/`)**, cómo funcionan sus servicios web REST, cómo evitamos que se filtre el token maestro de Moodle y cómo logramos que Moodle luzca idéntico al portal principal.

---

## 1. ¿Cómo Funciona Moodle como Motor de API REST?

Moodle no es solo una página web; en su interior posee un motor de **Servicios Web REST** ubicado en la dirección:
```text
http://localhost:8080/webservice/rest/server.php
```

Para que nuestro backend NestJS (`apps/api/src/moodle/moodle.service.ts`) pueda darle órdenes a Moodle, toda petición envía tres parámetros fundamentales mediante `POST` (`application/x-www-form-urlencoded`):
1. **`wstoken`**: La llave maestra del servicio (`b0de239b10541dc921a09f42cd4c88af`), configurada únicamente en el archivo privado `apps/api/.env`.
2. **`wsfunction`**: El nombre exacto de la función interna de Moodle que queremos ejecutar (por ejemplo, `core_course_get_courses`).
3. **`moodlewsrestformat=json`**: Le indica a Moodle que nos responda en formato JSON moderno en lugar de XML.

---

## 2. Las 21 Funciones REST Habilitadas en el Servicio `iinicia_api`

Dentro de la base de datos de Moodle (`mdl_external_services` con `id = 2`, llamado `iinicia_api`), desbloqueamos y registramos **21 funciones oficiales** agrupadas en 5 categorías:

```mermaid
flowchart TD
    MoodleAPI["Moodle REST Server\n(iinicia_api - 21 Funciones)"]
    
    MoodleAPI --> Cat1["1. Diagnóstico del Sitio\n• core_webservice_get_site_info"]
    MoodleAPI --> Cat2["2. Gestión de Cursos y Temarios\n• core_course_get_courses\n• core_course_get_categories\n• core_course_create_courses\n• core_course_update_courses\n• core_course_delete_courses\n• core_course_get_contents"]
    MoodleAPI --> Cat3["3. Gestión de Usuarios\n• core_user_create_users\n• core_user_get_users\n• core_user_get_users_by_field\n• core_user_update_users\n• core_user_delete_users"]
    MoodleAPI --> Cat4["4. Matriculación (Inscripciones)\n• enrol_manual_enrol_users\n• enrol_manual_unenrol_users\n• core_enrol_get_users_courses\n• core_enrol_get_enrolled_users"]
    MoodleAPI --> Cat5["5. Calificaciones y Avance\n• gradereport_user_get_grade_items\n• gradereport_overview_get_course_grades\n• core_grades_update_grades\n• core_completion_get_activities_completion_status\n• core_completion_update_activity_completion_status_manually"]
```

---

## 3. Explicación Paso a Paso de `MoodleService` (`apps/api/src/moodle/moodle.service.ts`)

### 3.1 El Traductor de IDs de Cursos (`resolveMoodleCourseId`)
En Moodle, el curso con `ID = 1` está reservado internamente para la portada raíz del sitio y el `ID = 2` es el curso de Inducción. Por ello:
- Nuestro curso oficial **Base de Datos (`BD-101`)** vive en Moodle con el **`ID = 3`**.
- Nuestro curso oficial **Inter Comunicaciones (`IC-102`)** vive en Moodle con el **`ID = 4`**.
- El método `resolveMoodleCourseId(courseId)` traduce automáticamente cualquier solicitud del curso `1` al `3` y del curso `2` al `4`, permitiendo que el frontend y Moodle hablen el mismo idioma sin errores.

### 3.2 Sincronización Automática de Acciones entre la Plataforma y Moodle

| Acción en la Plataforma IINICIA (`localhost:3000`) | ¿Qué ejecuta automáticamente `MoodleService` en `localhost:8080`? |
| :--- | :--- |
| **Un alumno se registra en `/registro` o el Maestro lo da de alta en `/dashboard`** | 1. Busca si ya existe en Moodle (`core_user_get_users_by_field`).<br>2. Si no existe, lo crea (`core_user_create_users`) cumpliendo la política de contraseñas de Moodle.<br>3. Lo matricula como estudiante (`roleid = 5`) en Base de Datos (`3`), Inter Comunicaciones (`4`) e Inducción (`2`) con `enrol_manual_enrol_users`. |
| **El Administrador crea un curso nuevo en `/admin`** | 1. Llama a `core_course_create_courses` con el título, código corto y descripción.<br>2. Matricula automáticamente al profesor titular (`userid = 7`) como `editingteacher` (`roleid = 3`) y a los alumnos base. |
| **El Administrador elimina un curso en `/admin`** | Llama a `core_course_delete_courses` eliminando el curso también en Moodle. |
| **El Administrador elimina un usuario en `/admin`** | Llama a `core_user_delete_users` dando de baja su cuenta en Moodle. |
| **Un usuario cambia su contraseña en `/perfil`** | Además de actualizar el hash `bcrypt` en PostgreSQL, llama a `core_user_update_users` para que su contraseña en Moodle sea la misma. |

---

## 4. El Proxy Protector de Archivos PDF (¿Cómo Ocultamos el `MOODLE_TOKEN`?)

Cuando Moodle devuelve la lista de archivos PDF de un curso mediante `core_course_get_contents`, entrega enlaces como:
```text
http://localhost:8080/webservice/pluginfile.php/24/mod_resource/content/1/Guia_SQL.pdf
```
Para descargar ese archivo, Moodle exige que se le agregue `?token=b0de239b10541dc921a09f42cd4c88af`.  
- **El Problema de Seguridad (`M-03`)**: Si le enviáramos ese enlace con `?token=...` al navegador del alumno, cualquier alumno podría copiar el token maestro de Moodle y usarlo para alterar calificaciones.
- **Nuestra Solución Literaria (`buildSafeProxyFileUrl` y `proxyDownloadMoodleFile`)**:
  1. `MoodleService` **nunca** adjunta el token en los enlaces que van al navegador. En su lugar, codifica la ruta del PDF en `base64url` y le entrega al navegador un enlace hacia nuestro propio backend:
     ```text
     http://localhost:4000/api/courses/files/download?file=aHR0cDovL2xvY2FsaG9zdDo4MDgwL...
     ```
  2. Cuando el alumno hace clic en el PDF, nuestro backend verifica su Cookie `HttpOnly`, decodifica la dirección, valida que pertenezca exclusivamente a `http://localhost:8080/`, descarga el PDF internamente adjuntando el token en secreto, y le transmite los bytes del PDF al navegador del alumno. **El token maestro jamás sale del servidor.**

---

## 5. Homologación Visual del Servidor Moodle (`http://localhost:8080/`)

Para que el usuario no sienta que cambia a un sistema ajeno al abrir `http://localhost:8080/`, personalizamos las plantillas nativas Mustache del tema **Boost** dentro del contenedor `iinicia_moodle`:
- `/var/www/html/theme/boost/templates/head.mustache`: Incrusta directamente las tipografías `Plus Jakarta Sans` y todo el sistema de diseño CSS de IINICIA para evitar problemas de caché del navegador.
- `/var/www/html/theme/boost/templates/navbar.mustache`: Incluye el logotipo vectorial oficial `²INICIA` con dimensiones fijas y los enlaces de navegación del portal.
- `/var/www/html/theme/boost/templates/drawers.mustache`: Renderiza en la portada de Moodle exactamente la misma cabecera curva (`UNIVERSIDAD I²NICIA`), las tarjetas de cursos con sus portadas oficiales (`/pix/course-base-de-datos.png` y `/pix/course-inter-comunicaciones.png`), la sección *«Experiencia, Certificación y Evaluación»*, la ilustración vectorial de *«¿Por qué elegirnos?»*, las valoraciones `4.8 ★ Google Reviews` con el testimonio de Emma Hart y el pie de página *«Únete a nuestra comunidad»*.
