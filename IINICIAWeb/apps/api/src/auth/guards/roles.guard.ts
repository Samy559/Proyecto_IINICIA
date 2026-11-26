import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, Roles } from './roles.decorator';

export { ROLES_KEY, Roles };

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.role) {
      throw new ForbiddenException('No se pudo determinar el rol del usuario autenticado');
    }

    const userRole = String(user.role).toUpperCase();

    // Equivalencias para compatibilidad con cuentas existentes
    const effectiveRoles = new Set<string>([userRole]);
    if (['ADMIN', 'ADMIN_ACADEMICO', 'SUPERADMIN'].includes(userRole)) {
      effectiveRoles.add('ADMIN');
      effectiveRoles.add('ADMIN_ACADEMICO');
      effectiveRoles.add('SUPERADMIN');
    }
    if (['DOCENTE', 'PROFESOR'].includes(userRole)) {
      effectiveRoles.add('DOCENTE');
      effectiveRoles.add('PROFESOR');
    }

    const hasPermission = requiredRoles.some((role) =>
      effectiveRoles.has(role.toUpperCase()),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Acceso denegado: Se requiere rol [${requiredRoles.join(', ')}] y tu rol actual es ${userRole}`,
      );
    }

    return true;
  }
}
