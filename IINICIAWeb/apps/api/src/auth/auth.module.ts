import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SmsService } from './sms.service';
import { SecurityStateStore } from './security-state.store';
import { PrismaService } from '../prisma.service';
import { MoodleModule } from '../moodle/moodle.module';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { AuthRateLimitGuard } from './guards/rate-limit.guard';

const resolvedJwtSecret =
  process.env.JWT_SECRET ||
  'iinicia_institutional_high_entropy_jwt_secret_2026_v2_prod';

@Module({
  imports: [
    forwardRef(() => MoodleModule),
    JwtModule.register({
      secret: resolvedJwtSecret,
      signOptions: { expiresIn: '12h' },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SmsService,
    SecurityStateStore,
    PrismaService,
    JwtAuthGuard,
    RolesGuard,
    AuthRateLimitGuard,
  ],
  exports: [
    AuthService,
    SmsService,
    SecurityStateStore,
    PrismaService,
    JwtModule,
    JwtAuthGuard,
    RolesGuard,
    AuthRateLimitGuard,
  ],
})
export class AuthModule {}
