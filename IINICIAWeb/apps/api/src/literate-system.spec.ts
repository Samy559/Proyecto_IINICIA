/**
 * ============================================================================
 * 📚 SUITE DE PRUEBAS UNITARIAS EN PROGRAMACIÓN LITERARIA — UNIVERSIDAD I²NICIA
 * ============================================================================
 *
 * BIENVENIDO LECTOR:
 * Este archivo no es únicamente un conjunto de pruebas automatizadas para la máquina;
 * está escrito siguiendo el paradigma de **Programación Literaria (Literate Programming)**
 * de Donald Knuth para que **cualquier persona —sin importar si es su primer día viendo
 * este proyecto— pueda entender exactamente cómo funciona toda la plataforma Universidad
 * I²NICIA leyendo este archivo de arriba hacia abajo como si fuera un libro.**
 *
 * ESTRUCTURA DE ESTA OBRA LITERARIA EJECUTABLE:
 * - Capítulo 1: La Bóveda Criptográfica (`SecurityStateStore` — AES-256-GCM y HMAC-SHA256).
 * - Capítulo 2: El Mensajero Móvil (`SmsService` — Formato y Privacidad de Teléfonos 2FA).
 * - Capítulo 3: El Guardián de Identidad (`AuthService` — Registro, Login en 2 Pasos y Bloqueo 2FA).
 * - Capítulo 4: Las Aduanas de Acceso (`JwtAuthGuard`, `RolesGuard` y `AuthRateLimitGuard`).
 * - Capítulo 5: El Departamento de Control de Usuarios (`UsersService` — RBAC y Protección Raíz).
 * - Capítulo 6: El Puente con el Motor Académico Moodle LMS (`MoodleService` — REST API y Proxy PDF).
 * ============================================================================
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { SecurityStateStore } from './auth/security-state.store';
import { SmsService } from './auth/sms.service';
import { AuthService } from './auth/auth.service';
import { JwtAuthGuard, AUTH_COOKIE_NAME } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { AuthRateLimitGuard } from './auth/guards/rate-limit.guard';
import { UsersService } from './users/users.service';
import { AllowedUserRole } from './users/dto/update-role.dto';
import { MoodleService } from './moodle/moodle.service';

describe('🏛️ LIBRO EJECUTABLE DE LA PLATAFORMA UNIVERSIDAD I²NICIA (Programación Literaria)', () => {
  /**
   * ==========================================================================
   * CAPÍTULO 1: LA BÓVEDA CRIPTOGRÁFICA (SecurityStateStore)
   * ==========================================================================
   * En este primer capítulo comprobamos cómo la plataforma protege sus secretos
   * temporales más delicados:
   * 1. Los códigos de 6 dígitos que se envían por SMS al celular del alumno.
   * 2. El contador de intentos fallidos para evitar que un atacante adivine el código.
   * 3. La lista negra de sesiones cerradas (tokens JWT revocados).
   */
  describe('Capítulo 1: La Bóveda Criptográfica (SecurityStateStore)', () => {
    let store: SecurityStateStore;

    beforeEach(() => {
      store = new SecurityStateStore();
    });

    it('1.1 Debe guardar el código 2FA como una huella HMAC-SHA256 (nunca en texto plano) y validarlo en tiempo constante', () => {
      // Contexto Literario: Cuando el alumno '20260001@iinicia.org' inicia sesión,
      // el sistema genera un código de 6 dígitos, por ejemplo '482910'.
      const emailAlumno = '20260001@iinicia.org';
      const codigoSecreto6Digitos = '482910';

      store.set2FAChallenge(emailAlumno, codigoSecreto6Digitos, {
        secret: 'SECRETO-INSTITUCIONAL',
        phone: '+525598765432',
        expiresAt: Date.now() + 60000,
        failedAttempts: 0,
        userPayload: { id: 'stu-1', email: emailAlumno, role: 'ESTUDIANTE' },
      });

      // Verificación 1: Si inspeccionamos lo que se guardó en la bóveda,
      // el código '482910' NO existe en texto plano; solo existe su hash SHA-256 de 64 caracteres hexadecimales.
      const registroEnBoveda = store.get2FAChallenge(emailAlumno);
      expect(registroEnBoveda).toBeDefined();
      expect(registroEnBoveda?.codeHash).not.toBe(codigoSecreto6Digitos);
      expect(registroEnBoveda?.codeHash.length).toBe(64);

      // Verificación 2: Si el alumno escribe un código equivocado ('000000'), la bóveda responde false.
      expect(store.verify2FACode(emailAlumno, '000000')).toBe(false);

      // Verificación 3: Si el alumno escribe el código correcto ('482910') que llegó a su celular, responde true.
      expect(store.verify2FACode(emailAlumno, '482910')).toBe(true);
    });

    it('1.2 Debe revocar permanentemente un token JWT cuando el usuario presiona "Cerrar Sesión"', () => {
      // Contexto Literario: Si un usuario cierra sesión, su cookie o token JWT queda
      // inscrito en la lista de revocación para que nadie pueda reutilizarlo jamás.
      const tokenEjemplo = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ejemplo.firma';

      expect(store.isJwtTokenRevoked(tokenEjemplo)).toBe(false);
      store.revokeJwtToken(tokenEjemplo);
      expect(store.isJwtTokenRevoked(tokenEjemplo)).toBe(true);
    });
  });

  /**
   * ==========================================================================
   * CAPÍTULO 2: EL MENSAJERO MÓVIL (SmsService)
   * ==========================================================================
   * Aquí explicamos y probamos cómo el sistema toma el número celular que escribe
   * un usuario (por ejemplo, '55 1234 5678'), lo convierte al estándar internacional
   * mexicano ('+525512345678') y lo enmascara ('+52 •••••• 5678') para mostrarlo en
   * pantalla sin exponer el número completo a miradas indiscretas.
   */
  describe('Capítulo 2: El Mensajero Móvil (SmsService)', () => {
    let smsService: SmsService;

    beforeEach(() => {
      smsService = new SmsService();
    });

    it('2.1 Debe normalizar números de 10 dígitos al formato internacional +52 y enmascarar los dígitos centrales', () => {
      const telefonoCrudo = '55 1234 5678';
      const telefonoFormateado = smsService.formatPhone(telefonoCrudo);

      expect(telefonoFormateado).toBe('+525512345678');

      const telefonoEnmascarado = smsService.maskPhone(telefonoFormateado);
      expect(telefonoEnmascarado).toBe('+52 •••••• 5678');
    });
  });

  /**
   * ==========================================================================
   * CAPÍTULO 3: EL GUARDIÁN DE IDENTIDAD Y FLUJO 2FA (AuthService)
   * ==========================================================================
   * Este es el corazón de la seguridad de Universidad I²NICIA.
   * Probamos paso a paso:
   * 1. Que cuando un alumno se registra con su matrícula (ej. '20260099'), su correo
   *    institucional se genera automáticamente como '20260099@iinicia.org'.
   * 2. Que en el Paso 1 del Login (usuario y contraseña), el servidor NUNCA revela
   *    el código 2FA ni entrega todavía el `accessToken` final.
   * 3. Que si alguien intenta adivinar el código 2FA y falla 3 veces seguidas,
   *    el sistema destruye el código y bloquea el intento.
   * 4. Que al introducir el código correcto de 6 dígitos en el Paso 2, se emite
   *    el JWT firmado con `twoFactorVerified: true`.
   */
  describe('Capítulo 3: El Guardián de Identidad y Flujo 2FA en 2 Pasos (AuthService)', () => {
    let authService: AuthService;
    let securityStore: SecurityStateStore;
    let jwtService: JwtService;
    let ultimoCodigoEnviadoAlCelular = '';

    beforeEach(async () => {
      securityStore = new SecurityStateStore();
      jwtService = new JwtService({
        secret: 'iinicia_institutional_high_entropy_jwt_secret_2026_v2_prod',
      });

      const prismaMock = { isConnected: false } as any;
      const moodleMock = {
        findOrCreateMoodleUser: vi.fn().mockResolvedValue({ id: 99 }),
        enrolUser: vi.fn().mockResolvedValue(true),
        createMoodleCourse: vi.fn().mockResolvedValue({ id: 10, shortname: 'IA-101' }),
        deleteMoodleCourse: vi.fn().mockResolvedValue({ deleted: true }),
      } as any;

      const smsMock = {
        formatPhone: (p: string) => `+52${p.replace(/\D/g, '').slice(-10)}`,
        maskPhone: () => '+52 •••••• 5678',
        sendTwoFactorSms: vi.fn().mockImplementation(async (_phone: string, code: string) => {
          // Capturamos el código que el servidor envió al celular para poder usarlo en la prueba del Paso 2
          ultimoCodigoEnviadoAlCelular = code;
          return {
            delivered: true,
            realNetworkDelivery: true,
            provider: 'ADB_ANDROID_USB',
            maskedPhone: '+52 •••••• 5678',
          };
        }),
      } as any;

      authService = new AuthService(
        prismaMock,
        moodleMock,
        jwtService,
        smsMock,
        securityStore,
      );
      await authService.onModuleInit();
    });

    it('3.1 Paso 1 de Login: Debe validar la contraseña con bcrypt pero OCULTAR el accessToken y el código 2FA en la respuesta HTTP', async () => {
      const respuestaPaso1: any = await authService.login({
        email: '20260001@iinicia.org',
        password: 'Alumno2026!',
      });

      // Comprobación Literaria de la Remediación C-01:
      // La respuesta indica que requiere 2FA (`requires2FA: true`) y entrega un `tempToken`,
      // pero NO contiene `accessToken` ni `twoFactorDemoCode`.
      expect(respuestaPaso1.requires2FA).toBe(true);
      expect(respuestaPaso1.tempToken).toBeDefined();
      expect(respuestaPaso1.accessToken).toBeUndefined();
      expect(respuestaPaso1.twoFactorDemoCode).toBeUndefined();
      expect(ultimoCodigoEnviadoAlCelular).toMatch(/^\d{6}$/);
    });

    it('3.2 Paso 2 de Login (Éxito): Al ingresar el código de 6 dígitos que llegó al celular, debe emitir el JWT final con twoFactorVerified=true', async () => {
      await authService.login({
        email: '20260001@iinicia.org',
        password: 'Alumno2026!',
      });

      const respuestaPaso2 = await authService.verifyTwoFactor({
        email: '20260001@iinicia.org',
        code: ultimoCodigoEnviadoAlCelular,
      });

      expect(respuestaPaso2.accessToken).toBeDefined();
      expect(respuestaPaso2.user.email).toBe('20260001@iinicia.org');
      expect(respuestaPaso2.user.twoFactorVerified).toBe(true);
    });

    it('3.3 Protección contra Fuerza Bruta en 2FA: Debe destruir y bloquear el código al 3er intento fallido consecutivo', async () => {
      await authService.login({
        email: 'profesor@iinicia.org',
        password: 'Profesor2026!',
      });

      // Intento fallido 1 de 3
      await expect(
        authService.verifyTwoFactor({
          email: 'profesor@iinicia.org',
          code: '000001',
        }),
      ).rejects.toThrow(/intento 1 de 3/);

      // Intento fallido 2 de 3
      await expect(
        authService.verifyTwoFactor({
          email: 'profesor@iinicia.org',
          code: '000002',
        }),
      ).rejects.toThrow(/intento 2 de 3/);

      // Intento fallido 3 de 3 -> Bloqueo inmediato y destrucción del código
      await expect(
        authService.verifyTwoFactor({
          email: 'profesor@iinicia.org',
          code: '000003',
        }),
      ).rejects.toThrow(/bloqueado tras 3 intentos fallidos/);

      // Incluso si después intenta poner el código real que había llegado al celular, ya fue destruido
      await expect(
        authService.verifyTwoFactor({
          email: 'profesor@iinicia.org',
          code: ultimoCodigoEnviadoAlCelular,
        }),
      ).rejects.toThrow(/ha expirado/);
    });
  });

  /**
   * ==========================================================================
   * CAPÍTULO 4: LAS ADUANAS DE ACCESO (JwtAuthGuard, RolesGuard, AuthRateLimitGuard)
   * ==========================================================================
   * Aquí probamos a los 3 guardias que protegen los controladores del servidor:
   * 1. `JwtAuthGuard`: Lee la Cookie `HttpOnly` y rechaza tokens temporales del Paso 1
   *    que aún no hayan verificado su segundo factor (`step: '2fa_pending'`).
   * 2. `RolesGuard`: Verifica la jerarquía RBAC (`ESTUDIANTE`, `DOCENTE`, `ADMIN`).
   * 3. `AuthRateLimitGuard`: Bloquea con `HTTP 429` cuando una misma IP envía más de
   *    8 intentos seguidos en menos de un minuto.
   */
  describe('Capítulo 4: Las Aduanas de Acceso (JwtAuthGuard, RolesGuard y AuthRateLimitGuard)', () => {
    const secret = 'iinicia_institutional_high_entropy_jwt_secret_2026_v2_prod';
    let jwtService: JwtService;
    let securityStore: SecurityStateStore;
    let jwtGuard: JwtAuthGuard;

    beforeEach(() => {
      process.env.JWT_SECRET = secret;
      jwtService = new JwtService({ secret });
      securityStore = new SecurityStateStore();
      jwtGuard = new JwtAuthGuard(jwtService, securityStore);
    });

    it('4.1 JwtAuthGuard: Debe aceptar un token válido enviado en la Cookie HttpOnly y rechazar un tempToken que no completó el 2FA', async () => {
      // Caso A: Un usuario intenta hacer trampa usando el tempToken del Paso 1 (sin 2FA)
      const tempTokenPaso1 = jwtService.sign({
        sub: 'stu-20260001',
        email: '20260001@iinicia.org',
        step: '2fa_pending',
      });

      const contextoTramposo = {
        switchToHttp: () => ({
          getRequest: () => ({
            headers: {
              cookie: `${AUTH_COOKIE_NAME}=${tempTokenPaso1}`,
            },
          }),
        }),
      } as any;

      await expect(jwtGuard.canActivate(contextoTramposo)).rejects.toThrow(
        UnauthorizedException,
      );

      // Caso B: Un usuario legítimo que sí verificó su código 2FA en el celular
      const tokenVerificado2FA = jwtService.sign({
        sub: 'admin-01',
        email: 'admin@iinicia.org',
        role: 'ADMIN',
        twoFactorVerified: true,
      });

      const reqLegitimo: any = {
        headers: {
          cookie: `${AUTH_COOKIE_NAME}=${tokenVerificado2FA}`,
        },
      };
      const contextoLegitimo = {
        switchToHttp: () => ({
          getRequest: () => reqLegitimo,
        }),
      } as any;

      const accesoPermitido = await jwtGuard.canActivate(contextoLegitimo);
      expect(accesoPermitido).toBe(true);
      expect(reqLegitimo.user.email).toBe('admin@iinicia.org');
      expect(reqLegitimo.user.role).toBe('ADMIN');
    });

    it('4.2 RolesGuard (RBAC): Debe impedir que un ESTUDIANTE acceda a rutas exclusivas de ADMIN o DOCENTE', () => {
      const reflector = new Reflector();
      vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ADMIN']);
      const rolesGuard = new RolesGuard(reflector);

      const contextoEstudiante = {
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({
            user: { email: '20260001@iinicia.org', role: 'ESTUDIANTE' },
          }),
        }),
      } as any;

      expect(() => rolesGuard.canActivate(contextoEstudiante)).toThrow(
        ForbiddenException,
      );

      const contextoAdmin = {
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({
            user: { email: 'admin@iinicia.org', role: 'ADMIN' },
          }),
        }),
      } as any;

      expect(rolesGuard.canActivate(contextoAdmin)).toBe(true);
    });

    it('4.3 AuthRateLimitGuard: Debe bloquear con HTTP 429 (Too Many Requests) al noveno intento consecutivo desde la misma IP', () => {
      const rateGuard = new AuthRateLimitGuard(securityStore);
      const emailObjetivo = `test-ratelimit-${Date.now()}@iinicia.org`;

      const crearContexto = () =>
        ({
          switchToHttp: () => ({
            getRequest: () => ({
              ip: '127.0.0.1',
              path: '/api/auth/login',
              headers: {},
              body: { email: emailObjetivo },
            }),
          }),
        }) as any;

      // Los primeros 8 intentos dentro del minuto son permitidos
      for (let i = 1; i <= 8; i++) {
        expect(rateGuard.canActivate(crearContexto())).toBe(true);
      }

      // El intento #9 dispara la protección contra fuerza bruta (HTTP 429)
      expect(() => rateGuard.canActivate(crearContexto())).toThrow(
        HttpException,
      );
    });
  });

  /**
   * ==========================================================================
   * CAPÍTULO 5: EL DEPARTAMENTO DE CONTROL DE USUARIOS (UsersService)
   * ==========================================================================
   * Comprobamos que el Administrador pueda cambiar roles y eliminar cuentas,
   * pero que el sistema proteja siempre a la cuenta raíz institucional
   * (`admin@iinicia.org`) contra eliminaciones accidentales o maliciosas.
   */
  describe('Capítulo 5: Gestión de Usuarios y Protección de la Cuenta Raíz (UsersService)', () => {
    let usersService: UsersService;

    beforeEach(async () => {
      const prismaMock = { isConnected: false } as any;
      const moodleMock = {
        deleteMoodleUser: vi.fn().mockResolvedValue({ deleted: true }),
        updateMoodleUserPassword: vi.fn().mockResolvedValue({ updated: true }),
      } as any;
      const authService = new AuthService(
        prismaMock,
        moodleMock,
        new JwtService({ secret: 'test' }),
        new SmsService(),
        new SecurityStateStore(),
      );
      await authService.onModuleInit();
      usersService = new UsersService(prismaMock, authService, moodleMock);
    });

    it('5.1 Debe permitir al ADMIN cambiar el rol de un usuario y bloquear cualquier intento de eliminar la cuenta raíz admin@iinicia.org', async () => {
      // Cambio de rol legítimo
      const cambio = await usersService.updateRole('stu-20260001', {
        role: AllowedUserRole.DOCENTE,
      });
      expect(cambio.user.role).toBe('DOCENTE');

      // Intento prohibido de eliminar la cuenta raíz del Administrador Principal
      await expect(usersService.deleteUser('admin-01')).rejects.toThrow(
        BadRequestException,
      );
      await expect(
        usersService.deleteUser('admin@iinicia.org'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  /**
   * ==========================================================================
   * CAPÍTULO 6: EL PUENTE CON EL MOTOR ACADÉMICO MOODLE LMS (MoodleService)
   * ==========================================================================
   * Finalmente probamos la integración con Moodle (`http://localhost:8080/`):
   * 1. El traductor de IDs de cursos (`1 -> 3 [Base de Datos]`, `2 -> 4 [Inter Comunicaciones]`).
   * 2. El blindaje Anti-SSRF en el Proxy de descarga de archivos PDF, asegurando que
   *    nunca permita usar el proxy para invocar `/webservice/rest/server.php` con el
   *    token administrativo de Moodle.
   */
  describe('Capítulo 6: Integración con Moodle LMS y Blindaje Anti-SSRF del Proxy PDF (MoodleService)', () => {
    let moodleService: MoodleService;

    beforeEach(() => {
      moodleService = new MoodleService();
    });

    it('6.1 Debe traducir correctamente los IDs del catálogo frontend a los IDs reales de Moodle (1 -> 3 BD-101, 2 -> 4 IC-102)', () => {
      expect(moodleService.resolveMoodleCourseId(1)).toBe(3);
      expect(moodleService.resolveMoodleCourseId(2)).toBe(4);
      expect(moodleService.resolveMoodleCourseId(5)).toBe(5);
    });

    it('6.2 Debe bloquear en el proxy de descarga PDF cualquier URL que intente apuntar a /webservice/rest/server.php o a un servidor externo', async () => {
      // Intento 1: Un atacante intenta usar el proxy de PDFs para llamar a la API REST interna de Moodle
      const urlTrampaRestApi = Buffer.from(
        'http://localhost:8080/webservice/rest/server.php?wsfunction=core_user_get_users',
        'utf8',
      ).toString('base64url');

      await expect(
        moodleService.proxyDownloadMoodleFile(urlTrampaRestApi),
      ).rejects.toThrow(BadRequestException);

      // Intento 2: Un atacante intenta apuntar a un servidor externo
      const urlTrampaExterna = Buffer.from(
        'https://evil.example.com/pluginfile.php/1/archivo.pdf',
        'utf8',
      ).toString('base64url');

      await expect(
        moodleService.proxyDownloadMoodleFile(urlTrampaExterna),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
