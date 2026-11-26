import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Request, Response, NextFunction } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Remediación M-02 & R-03: Cabeceras HTTP de Seguridad y Enforzamiento de Transporte Seguro (TLS/HTTPS en Producción)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const forceHttps = process.env.FORCE_HTTPS === 'true';
    const proto = req.headers['x-forwarded-proto'];
    if (forceHttps && proto && proto !== 'https') {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '0');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload',
    );
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data: http://localhost:8080; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' http://localhost:3000 http://localhost:4000 http://localhost:8080; frame-ancestors 'self';",
    );
    res.removeHeader('X-Powered-By');
    next();
  });

  // Remediación M-02: Restricción estricta de orígenes permitidos en CORS
  const allowedOrigins = (
    process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:8080'
  )
    .split(',')
    .map((o) => o.trim());

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origen bloqueado por política CORS: ${origin}`));
      }
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // 1. ValidationPipe global (whitelist y forbidNonWhitelisted)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 2. Remediación L-01: Exponer Swagger UI (/api/docs) únicamente cuando NODE_ENV !== 'production'
  if (process.env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Universidad IINICIA — API Institucional & RBAC (Hardened)')
      .setDescription(
        'Documentación interactiva de los endpoints de Autenticación, 2FA CSPRNG, Cursos Moodle y Control de Acceso Basado en Roles (ESTUDIANTE, DOCENTE, ADMIN).',
      )
      .setVersion('2.0.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = process.env.PORT || 4000;
  const bindHost = process.env.BIND_HOST || '127.0.0.1';
  await app.listen(port, bindHost);
  console.log(`Backend endurecido de IINICIA corriendo en http://${bindHost}:${port}`);
}
bootstrap();
