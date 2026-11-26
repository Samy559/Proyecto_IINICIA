# 🔐 Manual Literario 02: Lógica del Backend, Seguridad Criptográfica, RBAC y 2FA por SMS

> **Propósito de este documento:** Explicar de forma clara y pedagógica cómo funciona cada archivo dentro de `apps/api/src/`, por qué se tomaron las decisiones de seguridad y cómo se protegen las cuentas institucionales.

---

## 1. Mapa de Archivos del Backend (`apps/api/src/`)

Cada archivo del backend tiene una única responsabilidad clara:

| Archivo | Rol Literario dentro del Sistema |
| :--- | :--- |
| [`main.ts`](../apps/api/src/main.ts) | **El Portero Principal**: Arranca el servidor en `127.0.0.1:4000`, coloca los escudos HTTP (`CSP`, `HSTS`, `X-Frame-Options`), configura la lista blanca de CORS y activa el filtro global `ValidationPipe`. |
| [`prisma.service.ts`](../apps/api/src/prisma.service.ts) | **El Bibliotecario de PostgreSQL**: Abre la conexión con la base de datos PostgreSQL. Si el contenedor de PostgreSQL llegara a estar apagado, activa un modo resiliente (`isConnected = false`) para que el sistema nunca colapse. |
| [`auth/auth.controller.ts`](../apps/api/src/auth/auth.controller.ts) | **La Ventanilla de Identidad**: Recibe las peticiones web de registro (`/api/auth/register`), login (`/api/auth/login`), verificación 2FA (`/api/auth/verify-2fa`), cierre de sesión (`/api/auth/logout`) y gestión de cursos. |
| [`auth/auth.service.ts`](../apps/api/src/auth/auth.service.ts) | **El Cerebro de Autenticación**: Contiene la lógica de encriptación de contraseñas (`bcrypt`), generación de códigos de 6 dígitos (`crypto.randomInt`) y creación de cuentas institucionales `{matricula}@iinicia.org`. |
| [`auth/sms.service.ts`](../apps/api/src/auth/sms.service.ts) | **El Mensajero Móvil (ADB / SMS)**: Formatea números telefónicos (`+52...`), los enmascara (`+52 •••••• 1234`) y se comunica por cable USB con el teléfono Android mediante `adb.exe` para mostrar la notificación física con el código 2FA. |
| [`auth/security-state.store.ts`](../apps/api/src/auth/security-state.store.ts) | **La Bóveda Cifrada (`AES-256-GCM`)**: Guarda en un archivo encriptado (`.security-state.enc.json`) los desafíos 2FA hasheados con `HMAC-SHA256`, los contadores contra fuerza bruta y la lista negra de tokens cerrados. |
| [`auth/guards/jwt-auth.guard.ts`](../apps/api/src/auth/guards/jwt-auth.guard.ts) | **El Inspector de Credenciales**: Extrae el token JWT desde la Cookie `HttpOnly` (`iinicia_access_token`), verifica su firma digital y comprueba que no haya sido revocado. |
| [`auth/guards/roles.guard.ts`](../apps/api/src/auth/guards/roles.guard.ts) | **El Guardia de Jerarquías (RBAC)**: Lee el decorador `@Roles(...)` de cada ruta y verifica si el usuario es `ESTUDIANTE`, `DOCENTE` o `ADMIN`. |
| [`auth/guards/rate-limit.guard.ts`](../apps/api/src/auth/guards/rate-limit.guard.ts) | **El Freno Anti-Fuerza Bruta**: Cuenta cuántas veces una misma IP y correo intentan autenticarse en un minuto. Si superan 8 intentos, bloquea temporalmente con error `429 Too Many Requests`. |
| [`users/users.controller.ts`](../apps/api/src/users/users.controller.ts) y [`users/users.service.ts`](../apps/api/src/users/users.service.ts) | **El Departamento de Recursos Humanos**: Permite al `ADMIN` listar todos los usuarios, cambiar su rol o eliminarlos (tanto de PostgreSQL como de Moodle), y permite a cualquier usuario actualizar su propio perfil y contraseña. |

---

## 2. Explicación Lógica de los Mecanismos de Seguridad

### 2.1 ¿Cómo se protegen las contraseñas? (`bcrypt`)
Cuando un usuario crea una contraseña (por ejemplo, `MiClave2026!`), el sistema **jamás guarda esa palabra en la base de datos**.  
En su lugar, ejecuta:
```typescript
const passwordHash = await bcrypt.hash(data.password, 10);
```
- **¿Qué hace esto?** Aplica 10 rondas ($2^{10} = 1,024$ iteraciones) del algoritmo criptográfico *Blowfish* con una "sal" aleatoria única. El resultado es una cadena irreversible como `$2b$10$X9k...`.
- Cuando el usuario intenta iniciar sesión, `bcrypt.compare(passwordIngresada, passwordHash)` vuelve a calcular la función matemática para comprobar si coinciden sin necesidad de desencriptar nada.

---

### 2.2 ¿Cómo se genera y verifica el Código 2FA de 6 Dígitos sin que nadie pueda adivinarlo?

1. **Generación Verdaderamente Aleatoria (`CSPRNG`)**:
   En lugar de usar `Math.random()` (que es predecible si un atacante conoce el reloj del sistema), en `AuthService.generate2FACode()` usamos el generador criptográfico del sistema operativo:
   ```typescript
   const code = crypto.randomInt(100000, 1000000).toString();
   ```
2. **Almacenamiento por Hash (`HMAC-SHA256`) y Comparación en Tiempo Constante**:
   Una vez generado el código (por ejemplo, `482910`), se envía al celular del usuario y en `SecurityStateStore` **solo se guarda su huella digital (`HMAC-SHA256`)**:
   ```typescript
   public verify2FACode(email: string, candidateCode: string): boolean {
     const rec = this.get2FAChallenge(email);
     if (!rec) return false;
     const candidateHash = this.hashValue(candidateCode);
     return crypto.timingSafeEqual(
       Buffer.from(rec.codeHash, 'hex'),
       Buffer.from(candidateHash, 'hex'),
     );
   }
   ```
   - **¿Por qué usamos `crypto.timingSafeEqual`?** Una comparación normal (`a === b`) se detiene en el primer carácter diferente, tardando nanosegundos menos si el primer dígito es incorrecto que si los primeros cinco son correctos. `timingSafeEqual` tarda exactamente el mismo tiempo sin importar cuántos dígitos coincidan.
3. **Regla de los 3 Intentos (Protección contra Fuerza Bruta)**:
   Cada vez que el usuario introduce un código equivocado en `/api/auth/verify-2fa`, `increment2FAFailedAttempt(email)` suma `1`. Al llegar a **3 errores**, el código se borra de la bóveda (`delete2FAChallenge`), obligando a iniciar el proceso de nuevo.

---

### 2.3 ¿Cómo llega el Código 2FA físicamente al Teléfono Celular? (`sms.service.ts`)

Para que la experiencia 2FA sea 100 % real y verificable en tu propio teléfono sin depender de saldo en pasarelas externas de pago, `SmsService.sendTwoFactorSms()` utiliza el puente **ADB (`Android Debug Bridge`)** de Android SDK:

1. Busca el ejecutable `adb.exe` en `AppData\Local\Android\Sdk\platform-tools\adb.exe`.
2. Ejecuta `adb.exe devices` de forma segura con `execFileAsync` (que no permite inyección de comandos de consola).
3. Si detecta tu teléfono conectado por USB (`\tdevice`), envía una notificación nativa del sistema Android directamente a la pantalla de tu celular:
   ```text
   Título: CODIGO 2FA: 482910
   Mensaje: Codigo de verificacion Universidad IINICIA (+525512345678): 482910
   ```
   *(Nota técnica literaria: toda la orden a `adb shell` se envuelve en comillas simples `'...'` para que el intérprete `/system/bin/sh` interno de Android reciba la frase completa y no la corte en el primer espacio).*

---

### 2.4 ¿Por qué usamos Cookies `HttpOnly` en lugar de guardar el Token JWT en `localStorage`?

En muchas aplicaciones web básicas, cuando el usuario inicia sesión, el servidor devuelve `{ accessToken: "eyJhbG..." }` y el frontend lo guarda en `localStorage.setItem('accessToken', ...)`.  
- **El peligro:** Si algún día existiera una vulnerabilidad de JavaScript (XSS), un script malicioso podría leer `localStorage.getItem('accessToken')` y robar la sesión.
- **Nuestra solución (`R-01`)**:
  En `AuthController.verifyTwoFactor()`, el servidor envía el encabezado HTTP:
  ```http
  Set-Cookie: iinicia_access_token=<JWT>; HttpOnly; Path=/; SameSite=Strict; Max-Age=43200
  ```
  - **`HttpOnly`**: Le ordena al navegador web que **ningún código JavaScript** pueda ver ni tocar esa cookie.
  - **`SameSite=Strict`**: Le ordena al navegador que solo adjunte esa cookie cuando el usuario esté navegando dentro de la plataforma IINICIA, bloqueando ataques desde sitios externos (CSRF).
