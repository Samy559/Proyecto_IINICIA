/**
 * ============================================================================
 * 📖 PROGRAMACIÓN LITERARIA: GUARDIA DE AUTENTICACIÓN JWT (JwtAuthGuard)
 * ============================================================================
 *
 * ¿QUÉ HACE ESTE ARCHIVO?
 * Actúa como el inspector de seguridad en la puerta de cada ruta protegida del Backend.
 *
 * ¿CÓMO FUNCIONA PASO A PASO?
 * 1. Busca el carnet digital del usuario (Token JWT) primero dentro de la Cookie
 *    segura `HttpOnly` (`iinicia_access_token`) enviada automáticamente por el navegador.
 *    Si la petición proviene de una herramienta de pruebas como Swagger, acepta también
 *    el encabezado estándar `Authorization: Bearer <token>`.
 * 2. Consulta la Bóveda Cifrada (`SecurityStateStore`) para asegurarse de que el usuario
 *    no haya cerrado sesión (`isJwtTokenRevoked`).
 * 3. Verifica matemáticamente la firma criptográfica del token con `JWT_SECRET`.
 * 4. Comprueba que el usuario haya completado los DOS pasos del inicio de sesión
 *    (`payload.twoFactorVerified === true`), impidiendo que un token temporal del Paso 1
 *    (`step === '2fa_pending'`) pueda usarse para acceder a datos protegidos.
 * ============================================================================
 */
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { SecurityStateStore } from '../security-state.store';

export const AUTH_COOKIE_NAME = 'iinicia_access_token';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly securityStore: SecurityStateStore,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token =
      this.extractTokenFromCookie(request) ||
      this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException(
        'Sesión no autenticada. Inicia sesión con verificación 2FA (Cookie HttpOnly o Bearer Token requeridos).',
      );
    }

    if (this.securityStore.isJwtTokenRevoked(token)) {
      throw new UnauthorizedException(
        'Esta sesión fue cerrada y el token JWT ha sido revocado.',
      );
    }

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret:
          process.env.JWT_SECRET ||
          'iinicia_institutional_high_entropy_jwt_secret_2026_v2_prod',
      });
    } catch {
      throw new UnauthorizedException('Token JWT inválido o expirado');
    }

    // Bloquear tokens temporales del Paso 1 que aún no han verificado el código SMS 2FA (V-03)
    if (
      payload?.step === '2fa_pending' ||
      payload?.twoFactorVerified === false
    ) {
      throw new UnauthorizedException(
        'Verificación 2FA incompleta: Debes confirmar el código de 6 dígitos enviado a tu celular antes de acceder.',
      );
    }

    (request as any).user = {
      ...payload,
      id: payload.sub,
    };
    (request as any).rawJwtToken = token;

    return true;
  }

  /**
   * Remediación R-01: Extrae el JWT directamente de la Cookie HttpOnly enviada por el navegador.
   */
  private extractTokenFromCookie(request: Request): string | undefined {
    const rawCookieHeader = request.headers.cookie;
    if (!rawCookieHeader) return undefined;

    const pairs = rawCookieHeader.split(';');
    for (const pair of pairs) {
      const [name, ...rest] = pair.trim().split('=');
      if (name === AUTH_COOKIE_NAME) {
        const val = rest.join('=').trim();
        if (val) return decodeURIComponent(val);
      }
    }
    return undefined;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) return undefined;
    // Ignorar marcadores de sesión que no sean un JWT real (3 segmentos separados por punto)
    if (token.split('.').length !== 3) return undefined;
    return token;
  }
}
