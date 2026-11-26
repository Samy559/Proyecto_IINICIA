import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    example: 'admin@iinicia.org',
    description: 'Correo institucional (@iinicia.org) o número de matrícula',
  })
  @IsString()
  @IsNotEmpty({ message: 'El correo o matrícula es obligatorio' })
  email: string;

  @ApiProperty({
    example: 'Admin2026!',
    description: 'Contraseña del usuario',
  })
  @IsString()
  @IsNotEmpty({ message: 'La contraseña es requerida' })
  password: string;
}
