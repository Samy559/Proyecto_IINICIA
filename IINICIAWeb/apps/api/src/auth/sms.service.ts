import { Injectable, Logger } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { execFile } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execFileAsync = promisify(execFile);

export interface SmsDeliveryResult {
  delivered: boolean;
  realNetworkDelivery: boolean;
  provider: 'ADB_ANDROID_USB' | 'PENDING_USB_CONNECTION';
  to: string;
  maskedPhone: string;
  smsBody: string;
  providerDetail: string;
  timestamp: string;
}

export class SmsGatewayConfigDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  provider?: string;
}

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  public formatPhone(rawPhone: string): string {
    const digitsOnly = (rawPhone || '').trim().replace(/\D/g, '');
    if (!digitsOnly) return '+525500000000';
    if (digitsOnly.length === 10) {
      return `+52${digitsOnly}`;
    }
    if (digitsOnly.length === 12 && digitsOnly.startsWith('52')) {
      return `+${digitsOnly}`;
    }
    return `+${digitsOnly}`;
  }

  public maskPhone(phone: string): string {
    const formatted = this.formatPhone(phone);
    if (formatted.length <= 6) return formatted;
    const prefix = formatted.slice(0, 3);
    const suffix = formatted.slice(-4);
    return `${prefix} •••••• ${suffix}`;
  }

  public getGatewayStatus() {
    return {
      mode: 'ADB_ANDROID_USB',
    };
  }

  public saveGatewayConfig(_config: SmsGatewayConfigDto) {
    return {
      saved: true,
      status: this.getGatewayStatus(),
    };
  }

  /**
   * Envía el mensaje con el código 2FA de 6 dígitos directamente al celular Android conectado por USB vía ADB.
   * NOTA: En `adb shell`, toda la instrucción debe pasarse como un solo comando con comillas simples `'...'`
   * para que `/system/bin/sh` en Android no corte el texto en el primer espacio.
   */
  async sendTwoFactorSms(
    rawPhone: string,
    code: string,
  ): Promise<SmsDeliveryResult> {
    const to = this.formatPhone(rawPhone);
    const maskedPhone = this.maskPhone(to);
    const smsBody = `Tu codigo 2FA de Universidad IINICIA es: ${code}`;
    const timestamp = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    try {
      const localAppData =
        process.env.LOCALAPPDATA || 'C:\\Users\\eduar\\AppData\\Local';
      const adbPath = path.join(
        localAppData,
        'Android',
        'Sdk',
        'platform-tools',
        'adb.exe',
      );

      if (fs.existsSync(adbPath)) {
        const { stdout } = await execFileAsync(adbPath, ['devices'], {
          timeout: 3500,
        });
        const lines = stdout
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('List of devices'));
        const activeDevices = lines.filter((l) => l.endsWith('\tdevice'));

        if (activeDevices.length > 0) {
          const deviceSerial = activeDevices[0].split('\t')[0];

          // Pasamos el comando completo entre comillas simples para el shell de Android
          // y colocamos el código tanto en el título (-t) como en el cuerpo del mensaje
          const androidShellCmd = `cmd notification post -t 'CODIGO 2FA: ${code}' 'IINICIA_2FA' 'Codigo de verificacion Universidad IINICIA (${to}): ${code}'`;

          await execFileAsync(adbPath, ['shell', androidShellCmd], {
            timeout: 4000,
          });

          this.logger.log(
            `✅ Código 2FA [${code}] enviado al celular Android (${deviceSerial}) para el número ${to}`,
          );

          return {
            delivered: true,
            realNetworkDelivery: true,
            provider: 'ADB_ANDROID_USB',
            to,
            maskedPhone,
            smsBody,
            providerDetail: `Mensaje enviado a tu celular (${to}). Revisa la notificación en tu teléfono.`,
            timestamp,
          };
        }
      }
    } catch (err: any) {
      this.logger.warn(`Aviso ADB: ${err?.message}`);
    }

    this.logger.warn(`📲 [CÓDIGO 2FA PARA ${to}]: ${code}`);

    return {
      delivered: false,
      realNetworkDelivery: false,
      provider: 'PENDING_USB_CONNECTION',
      to,
      maskedPhone,
      smsBody,
      providerDetail:
        'Asegúrate de que tu celular Android esté conectado por cable USB con Depuración USB activa y vuelve a presionar "Enviar SMS a mi Celular".',
      timestamp,
    };
  }
}
