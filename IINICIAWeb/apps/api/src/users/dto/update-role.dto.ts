import { IsEnum, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum AllowedUserRole {
  ESTUDIANTE = 'ESTUDIANTE',
  DOCENTE = 'DOCENTE',
  ADMIN = 'ADMIN',
}

export class UpdateRoleDto {
  @ApiProperty({
    enum: AllowedUserRole,
    example: AllowedUserRole.DOCENTE,
    description: 'Nuevo rol a asignar al usuario (ESTUDIANTE, DOCENTE, ADMIN)',
  })
  @IsNotEmpty({ message: 'El rol es obligatorio' })
  @IsEnum(AllowedUserRole, {
    message: 'El rol debe ser uno de los siguientes valores: ESTUDIANTE, DOCENTE, ADMIN',
  })
  role: AllowedUserRole;
}
