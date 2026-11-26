import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Decorador personalizado @Roles(...) para especificar los roles permitidos
 * en un endpoint o controlador (ej. @Roles('ADMIN'), @Roles('ADMIN', 'DOCENTE')).
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
