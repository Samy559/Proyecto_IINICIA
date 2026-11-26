import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EnrollStudentDto {
  @ApiProperty({
    example: '20260010',
    description: 'Número de matrícula (el correo será matricula@iinicia.org)',
  })
  @IsString()
  @IsNotEmpty({ message: 'La matrícula es obligatoria' })
  matricula: string;

  @ApiProperty({ example: 'Carlos', description: 'Nombre(s) del alumno' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Ramírez', description: 'Apellidos del alumno' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'Alumno2026!', description: 'Contraseña inicial' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({
    example: '+52 55 8765 4321',
    description: 'Número de teléfono celular del alumno para 2FA por SMS',
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    example: ['base-de-datos', 'inter-comunicaciones'],
    description: 'Lista de cursos asignados',
  })
  @IsOptional()
  @IsArray()
  courses?: string[];

  @ApiPropertyOptional({
    example: 'DOCENTE',
    description: 'Rol del usuario que da de alta al alumno',
  })
  @IsOptional()
  @IsString()
  createdByRole?: string;
}
