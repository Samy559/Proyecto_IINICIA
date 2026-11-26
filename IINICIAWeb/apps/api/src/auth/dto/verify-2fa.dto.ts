import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Verify2faDto {
  @ApiProperty({
    example: 'admin@iinicia.org',
    description: 'Correo institucional de la cuenta que verifica 2FA',
  })
  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    example: '123456',
    description: 'Código temporal 2FA de 6 dígitos',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({
    description: 'Token temporal emitido durante el primer paso del login',
  })
  @IsOptional()
  @IsString()
  tempToken?: string;
}
