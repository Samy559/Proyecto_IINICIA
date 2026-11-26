import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';
import { SecurityStateStore } from '../security-state.store';

/**
 * Guardia contra ataques de fuerza bruta (Rate Limiting - H-03 & R-02):
 * Utiliza SecurityStateStore persistente y cifrado en disco para que los contadores
 * de intentos fallidos sobrevivan a reinicios del servidor.
 */
@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly maxAttempts = 8;
  private readonly windowMs = 60 * 1000;

  constructor(private readonly securityStore: SecurityStateStore) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      '127.0.0.1';
    const route = req.route?.path || req.path || 'auth';
    const emailIdentifier =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const key = `${ip}:${route}:${emailIdentifier}`;

    const { allowed, retryAfterSec } =
      this.securityStore.consumeRateLimitToken(
        key,
        this.maxAttempts,
        this.windowMs,
      );

    if (!allowed) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'Too Many Requests',
          message: `Demasiados intentos de autenticación seguidos. Por seguridad, espera ${retryAfterSec} segundos antes de intentarlo nuevamente.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
