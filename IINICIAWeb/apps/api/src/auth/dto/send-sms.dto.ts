import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendSms2faDto {
  @ApiProperty({
    example: '20260001@iinicia.org',
    description: 'Correo institucional o matrícula del usuario',
  })
  @IsString()
  @IsNotEmpty({ message: 'El correo o identificador del usuario es obligatorio' })
  email: string;

  @ApiProperty({
    example: '+52 55 1234 5678',
    description: 'Número de teléfono celular donde se recibirá el código 2FA por SMS',
  })
  @IsString()
  @IsNotEmpty({ message: 'El número de teléfono celular es obligatorio' })
  phone: string;
}
