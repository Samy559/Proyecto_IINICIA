import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional({
    example: 'Alejandro',
    description: 'Nuevo nombre del usuario autenticado',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  firstName?: string;

  @ApiPropertyOptional({
    example: 'Mendoza',
    description: 'Nuevos apellidos del usuario autenticado',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El apellido no puede estar vacío' })
  lastName?: string;

  @ApiPropertyOptional({
    example: '+52 55 1234 5678',
    description: 'Número de teléfono celular registrado para recibir códigos 2FA por SMS',
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    example: 'NuevaClaveSegura2026!',
    description: 'Nueva contraseña (será hasheada con bcrypt, mínimo 6 caracteres)',
  })
  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'La nueva contraseña debe tener al menos 6 caracteres' })
  password?: string;
}
