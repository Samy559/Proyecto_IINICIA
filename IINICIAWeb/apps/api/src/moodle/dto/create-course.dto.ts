import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCourseDto {
  @ApiProperty({
    example: 'Inteligencia Artificial Aplicada',
    description: 'Título corto del curso que se mostrará en la tarjeta',
  })
  @IsString()
  @IsNotEmpty({ message: 'El título del curso es obligatorio' })
  title: string;

  @ApiPropertyOptional({
    example: 'Fundamentos de Inteligencia Artificial y Machine Learning',
    description: 'Nombre académico completo del curso',
  })
  @IsOptional()
  @IsString()
  fullTitle?: string;

  @ApiPropertyOptional({
    example: 'IA-103',
    description: 'Código corto de la materia (shortname en Moodle)',
  })
  @IsOptional()
  @IsString()
  shortname?: string;

  @ApiPropertyOptional({
    example: '25 Horas',
    description: 'Duración curricular del curso',
  })
  @IsOptional()
  @IsString()
  duration?: string;

  @ApiPropertyOptional({
    example: 'Intermedio',
    description: 'Nivel académico del curso',
  })
  @IsOptional()
  @IsString()
  level?: string;

  @ApiPropertyOptional({
    example: 'Dr. Roberto Sánchez · Facultad de Ingeniería IINICIA',
    description: 'Nombre del docente titular',
  })
  @IsOptional()
  @IsString()
  instructor?: string;

  @ApiPropertyOptional({
    example: 'Domina los algoritmos de aprendizaje automático, redes neuronales y procesamiento de datos.',
    description: 'Descripción general del curso',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: '/course-base-de-datos.png',
    description: 'Ruta o URL de la imagen de portada',
  })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({
    example: 'Free',
    description: 'Etiqueta de la esquina superior (ej. Free, Nuevo)',
  })
  @IsOptional()
  @IsString()
  badge?: string;
}
