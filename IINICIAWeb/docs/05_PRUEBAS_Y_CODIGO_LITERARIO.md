# 🧪 Manual Literario 05: Guía del Código Fuente Literario y Pruebas Unitarias

> **Propósito de este documento:** Guiar a cualquier lector a través de las pruebas unitarias escritas en estilo de **Programación Literaria** (`apps/api/src/literate-system.spec.ts`) y mostrar cómo cada regla de negocio y cada control de seguridad se comprueban automáticamente.

---

## 1. ¿Qué es una Prueba Unitaria en Programación Literaria?

En la ingeniería de software tradicional, las pruebas unitarias suelen ser bloques crípticos de código llenos de funciones `mock` difíciles de leer.  
En **Programación Literaria**, el archivo de pruebas (`apps/api/src/literate-system.spec.ts`) está redactado como **una historia ejecutable por capítulos**:

- **Capítulo 1**: *La Bóveda Criptográfica (`SecurityStateStore`)* — Demuestra cómo los códigos 2FA se guardan cifrados en disco con `AES-256-GCM`, cómo se comparan en tiempo constante (`HMAC-SHA256`) y cómo se revoca un token JWT al cerrar sesión.
- **Capítulo 2**: *El Mensajero Móvil (`SmsService`)* — Demuestra cómo se normalizan los teléfonos a formato internacional (`+52...`) y cómo se enmascaran (`+52 •••••• 5678`) para proteger la privacidad del alumno.
- **Capítulo 3**: *El Flujo de Identidad y 2FA (`AuthService`)* — Demuestra paso a paso el registro por matrícula (`{matricula}@iinicia.org`), el Paso 1 del login (verificando que **no** filtre el código 2FA ni el token final), el bloqueo automático al 3er intento fallido de 2FA y la emisión del token definitivo en el Paso 2.
- **Capítulo 4**: *Los Guardias de Frontera (`JwtAuthGuard`, `RolesGuard`, `AuthRateLimitGuard`)* — Demuestra cómo se extrae el JWT de la Cookie `HttpOnly`, cómo se distingue entre un `ESTUDIANTE`, un `DOCENTE` y un `ADMIN`, y cómo se bloquea una ráfaga de fuerza bruta al superar 8 intentos por minuto (`HTTP 429`).
- **Capítulo 5**: *La Integración con Moodle LMS (`MoodleService`)* — Demuestra el mapeo de cursos (`1 -> 3 [BD-101]`, `2 -> 4 [IC-102]`) y cómo el proxy de archivos PDF transforma cualquier enlace de Moodle ocultando el `MOODLE_TOKEN`.

---

## 2. Cómo Ejecutar las Pruebas Unitarias Literarias

Desde la raíz del proyecto (`iinicia-platform`) o dentro de `apps/api`:

```powershell
cd apps/api
npm test
```

O invocando directamente el motor **Vitest**:

```powershell
./apps/api/node_modules/.bin/vitest.cmd run
```
