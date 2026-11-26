import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum RbacRole {
  ESTUDIANTE = 'ESTUDIANTE',
  DOCENTE = 'DOCENTE',
  ADMIN = 'ADMIN',
  PROFESOR = 'PROFESOR',
  ADMIN_ACADEMICO = 'ADMIN_ACADEMICO',
  SUPERADMIN = 'SUPERADMIN',
}

export class RegisterDto {
  @ApiPropertyOptional({
    example: '20260001@iinicia.org',
    description: 'Correo electrónico institucional o personal (opcional si se envía matrícula)',
  })
  @IsOptional()
  @IsEmail({}, { message: 'El formato del correo electrónico no es válido' })
  email?: string;

  @ApiPropertyOptional({
    example: '20260005',
    description: 'Matrícula del alumno (genera automáticamente matricula@iinicia.org)',
  })
  @IsOptional()
  @IsString()
  matricula?: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'Contraseña del usuario (mínimo 6 caracteres)',
  })
  @IsString()
  @IsNotEmpty({ message: 'La contraseña es requerida' })
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @ApiProperty({
    example: 'Juan',
    description: 'Nombre(s) del usuario',
  })
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  firstName: string;

  @ApiProperty({
    example: 'Pérez',
    description: 'Apellidos del usuario',
  })
  @IsString()
  @IsNotEmpty({ message: 'El apellido es obligatorio' })
  lastName: string;

  @ApiPropertyOptional({
    example: '+52 55 1234 5678',
    description: 'Número de teléfono celular para recibir códigos 2FA por SMS',
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    enum: RbacRole,
    default: RbacRole.ESTUDIANTE,
    description: 'Rol asignado al usuario (ESTUDIANTE, DOCENTE, ADMIN)',
  })
  @IsOptional()
  @IsEnum(RbacRole, {
    message: 'El rol debe ser ESTUDIANTE, DOCENTE o ADMIN',
  })
  role?: RbacRole;
}
