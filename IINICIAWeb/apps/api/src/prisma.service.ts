import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);
  public isConnected = false;

  async onModuleInit() {
    try {
      await this.$connect();
      this.isConnected = true;
      this.logger.log('Conectado exitosamente a PostgreSQL.');
    } catch (err: any) {
      this.isConnected = false;
      this.logger.warn(
        `PostgreSQL no disponible en localhost:5432 (${err?.message || 'sin conexión'}). El servidor en puerto 4000 continuará funcionando con almacenamiento institucional integrado.`,
      );
    }
  }
}
