# 🖥️ Manual Literario 04: Lógica del Frontend, Aula Virtual Interactiva y Sincronización de Progreso

> **Propósito de este documento:** Explicar cómo funciona internamente la aplicación web en `apps/web/src/`, cómo están separadas sus pestañas públicas y privadas, cómo opera el Aula Virtual Interactiva y cómo se sincroniza en tiempo real el progreso de un estudiante con el panel de su profesor.

---

## 1. Mapa de Navegación y Pestañas del Portal (`apps/web/src/app/`)

Siguiendo fielmente el diseño institucional original de **I²NICIA**, cada sección del menú superior tiene su propia ruta independiente:

| Ruta URL | Archivo en `apps/web/src/app/` | ¿Quién puede verla? | ¿Qué contiene exactamente? |
| :--- | :--- | :--- | :--- |
| **`/` (Inicio)** | `page.tsx` | Público | Portada hero curva `UNIVERSIDAD I²NICIA`, bloque de llamada a la acción *«Todos nuestros cursos»* (sin tarjetas de cursos aquí), sección oscura *«Experiencia / Certificación / Evaluación»*, sección *«¿Por qué elegirnos?»*, reseñas `4.8 ★` de Emma Hart y Footer. |
| **`/cursos`** | `cursos/page.tsx` | Público | **Única pestaña pública donde se muestran las tarjetas de cursos** (`Base de Datos`, `Inter Comunicaciones` y cualquier curso nuevo creado por el Admin en `/admin`). |
| **`/cursos/[slug]`** | `cursos/[slug]/page.tsx` | Alumnos / Público | **El Aula Virtual Interactiva**: reproductor de lecciones por módulos, **Laboratorio/Simulador en vivo** (SQL y Redes), bloc de notas persistente, **Examen Final calificable** y **Certificado Digital imprimible**. |
| **`/certificaciones`** | `certificaciones/page.tsx` | Público | Información sobre estándares de certificación digital con validación QR de IINICIA. |
| **`/diplomados`** | `diplomados/page.tsx` | Público | Programas ejecutivos de especialización tecnológica. |
| **`/universidad-iinicia`** | `universidad-iinicia/page.tsx` | Público | Misión, visión, modelo pedagógico y valores del Instituto de Innovación y Ciencias Aplicadas. |
| **`/registro`** | `registro/page.tsx` | Solo sin sesión activa | Formulario de alta con matrícula (`{matricula}@iinicia.org`), teléfono celular y verificación obligatoria de código 2FA por SMS. |
| **`/login`** | `login/page.tsx` | Solo sin sesión activa | Inicio de sesión en 2 pasos (Credenciales + Código 2FA de 6 dígitos enviado al celular). Si ya hay una sesión abierta, bloquea el acceso hasta cerrar la sesión actual. |
| **`/dashboard`** | `dashboard/page.tsx` | Protegido (`ProtectedRoute`) | **Vista Polimórfica según el Rol**:<br>• Si eres **Alumno**: Muestra tus cursos con tu barra de progreso (`0% - 100%`) e insignia `✓ 100% APROBADO`.<br>• Si eres **Maestro**: Muestra el formulario de alta de alumnos por matrícula, el padrón editable y el acceso a calificar cada materia.<br>• Además incluye el monitor en vivo de Moodle (`MoodleLivePanel`). |
| **`/dashboard/curso/[id]`** | `dashboard/curso/[id]/page.tsx` | Protegido (`ProtectedRoute`) | • Para el **Maestro**: Tabla y editor completo de los alumnos inscritos en esa materia (permite editar nombre, matrícula, avance `0-100%`, calificación, estado `APROBADO/REPROBADO` y observaciones).<br>• Para el **Alumno**: Temario sincronizado con Moodle (sanitizado contra XSS) y boleta de calificaciones de la materia. |
| **`/perfil`** | `perfil/page.tsx` | Protegido (`ProtectedRoute`) | Permite actualizar nombre, número de teléfono celular para 2FA, cambiar contraseña (sincronizada con Moodle) y cerrar sesión. |
| **`/admin`** | `admin/page.tsx` | Solo `ADMIN` (`requireAdmin`) | Consola exclusiva del Administrador para cambiar roles de usuarios, eliminar cuentas y crear o borrar cursos del catálogo y de Moodle. |

---

## 2. ¿Cómo Funciona el Aula Virtual Interactiva? (`cursos/[slug]/page.tsx`)

El Aula Virtual no es una página estática; es una aplicación educativa completa dividida en **3 pestañas internas**:

### 2.1 Pestaña 1: Lecciones y Simulador de Laboratorio (`activeTab === 'lesson'`)
- Cada curso en `coursesData.ts` está compuesto por **Módulos** y cada módulo por **Lecciones** (de tipo `video`, `reading` o `lab`).
- Cuando una lección incluye un `interactivePrompt`, se activa el **Simulador de Terminal en Vivo**:
  - En **Base de Datos**, el alumno escribe consultas SQL reales (como `SELECT nombre, promedio FROM Estudiantes WHERE promedio >= 9.0;`).
  - En **Inter Comunicaciones**, el alumno ejecuta diagnósticos de red y direccionamiento TCP/IP.
  - Al presionar **«Ejecutar en Simulador»**, la función `handleRunLab()` analiza sintácticamente el código buscando las palabras clave requeridas (`expectedKeywords`). Si es correcto, muestra la salida simulada de la consola en verde; si falta algo, guía al alumno indicando qué instrucción debe incluir.

### 2.2 Pestaña 2: Evaluación Final Automatizada (`activeTab === 'quiz'`)
- Contiene el banco de preguntas de opción múltiple (`course.finalQuiz`).
- Al enviar el examen (`handleSubmitQuiz()`):
  1. Calcula el porcentaje de aciertos (`score = Math.round((correct / total) * 100)`).
  2. Si la calificación es **mayor o igual a 70% (`passed = score >= 70`)**:
     - Marca automáticamente **todas las lecciones del curso como completadas** para que el progreso del alumno alcance el **`100%`**.
     - Registra la fecha oficial de acreditación (`completedAt`).
     - Llama inmediatamente a `syncStudentProgressFromClassroom()` para que el **Panel del Profesor** y el **Dashboard** se enteren al instante de que el alumno aprobó al `100%`.

### 2.3 Pestaña 3: Certificado Digital Oficial (`activeTab === 'certificate'`)
- Se desbloquea únicamente cuando `quizPassed === true`.
- Genera en pantalla un certificado con el logotipo oficial `²INICIA`, el nombre completo del alumno autenticado, la calificación obtenida, la fecha y un folio único verificable, listo para imprimirse o guardarse en PDF (`window.print()`).

---

## 3. El Motor de Sincronización de Progreso entre Alumno y Profesor (`accountsStore.ts`)

Uno de los retos más importantes en plataformas educativas es asegurar que cuando un alumno (por ejemplo, matrícula `20260002`) termina un curso al `100%`, ese `100%` se vea reflejado **en todas partes**: en su propio Dashboard, en su boleta de calificaciones y en la tabla del Profesor.

### ¿Cómo lo resuelve `resolveLiveStudentCourseRecord(student, courseSlug)`?

Cada vez que cualquier pantalla pregunta *"¿Cuál es el avance del alumno X en el curso Y?"*, esta función ejecuta un algoritmo de **reconciliación en 3 niveles**:

```mermaid
flowchart TD
    Ask["¿Cuál es el progreso del alumno en el curso?"]
    Step1["1. Buscar llave individual por correo o matrícula\niinicia_progress_{email}_{slug}\niinicia_progress_{matricula}@iinicia.org_{slug}"]
    Step2["2. Buscar coincidencia por subcadena de matrícula\nen todas las llaves iinicia_progress_*"]
    Step3["3. Reconciliar con la calificación guardada por el Maestro\n(student.courseGrades[slug])"]
    Result["Tomar el mayor avance real:\n• Si aprobó examen o Maestro puso >=70 -> 100% APROBADO\n• Devolver progreso unificado a Dashboard, Boleta y Panel Docente"]

    Ask --> Step1 --> Step2 --> Step3 --> Result
```

De igual manera, cuando el **Maestro** entra a `/dashboard/curso/[id]`, selecciona a un alumno y modifica su calificación o su porcentaje de avance (`updateStudentAccountByTeacher`), el sistema escribe ese cambio de vuelta en la llave individual del alumno (`iinicia_progress_{email}_{slug}`), logrando una **sincronización bidireccional perfecta**.
