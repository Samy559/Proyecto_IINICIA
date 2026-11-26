import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Delete,
  Param,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Verify2faDto } from './dto/verify-2fa.dto';
import { EnrollStudentDto } from './dto/enroll-student.dto';
import { SendSms2faDto } from './dto/send-sms.dto';
import { CreateCourseDto } from '../moodle/dto/create-course.dto';
import { SmsService, SmsGatewayConfigDto } from './sms.service';
import { AUTH_COOKIE_NAME, JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './guards/roles.decorator';
import { AuthRateLimitGuard } from './guards/rate-limit.guard';

@ApiTags('Auth & Courses')
@Controller('api')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly smsService: SmsService,
  ) {}

  @Post('auth/register')
  @UseGuards(AuthRateLimitGuard)
  @ApiOperation({
    summary: 'Registrar un nuevo estudiante (Auto-registro público siempre con rol ESTUDIANTE)',
    description:
      'Crea un estudiante en PostgreSQL, lo sincroniza con Moodle LMS y envía código 2FA por SMS. Por seguridad (Anti-Role Injection), el registro público asigna siempre el rol ESTUDIANTE.',
  })
  @ApiResponse({ status: 201, description: 'Usuario registrado exitosamente.' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o correo ya registrado.' })
  register(@Body() body: RegisterDto) {
    return this.authService.register({
      ...body,
      role: 'ESTUDIANTE',
    });
  }

  @Post('auth/login')
  @UseGuards(AuthRateLimitGuard)
  @ApiOperation({
    summary: 'Iniciar sesión con correo o matrícula (Paso 1: Credenciales)',
    description:
      'Autentica credenciales con bcrypt, envía código 2FA por SMS al celular y devuelve tempToken sin exponer el accessToken final ni el código 2FA.',
  })
  @ApiResponse({ status: 200, description: 'Credenciales válidas; desafío 2FA enviado al celular.' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas.' })
  login(@Body() body: LoginDto) {
    return this.authService.login(body);
  }

  @Post('auth/verify-2fa')
  @UseGuards(AuthRateLimitGuard)
  @ApiOperation({
    summary: 'Verificar código de autenticación de dos factores (Paso 2: 2FA por SMS + Cookie HttpOnly)',
    description:
      'Valida el código 2FA de 6 dígitos enviado por SMS (máximo 3 intentos) y establece la cookie HttpOnly SameSite=Strict con el JWT.',
  })
  @ApiResponse({ status: 200, description: '2FA verificado correctamente y cookie HttpOnly establecida.' })
  @ApiResponse({ status: 401, description: 'Código 2FA inválido, bloqueado o expirado.' })
  async verifyTwoFactor(
    @Body() body: Verify2faDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.verifyTwoFactor(body);
    const isSecure =
      process.env.NODE_ENV === 'production' ||
      process.env.FORCE_HTTPS === 'true';

    // Remediación R-01: Emitir el JWT en una Cookie HttpOnly + SameSite=Strict inaccesible desde JavaScript (document.cookie)
    const cookieParts = [
      `${AUTH_COOKIE_NAME}=${encodeURIComponent(result.accessToken)}`,
      'HttpOnly',
      'Path=/',
      'SameSite=Strict',
      `Max-Age=${12 * 3600}`,
    ];
    if (isSecure) {
      cookieParts.push('Secure');
    }
    res.setHeader('Set-Cookie', cookieParts.join('; '));

    return {
      authenticated: true,
      cookieMode: 'HttpOnly; SameSite=Strict',
      user: result.user,
    };
  }

  @Post('auth/logout')
  @ApiOperation({
    summary: 'Cerrar sesión institucional, revocar JWT y limpiar Cookie HttpOnly (Remediación R-01 & R-02)',
  })
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const rawCookie = req.headers.cookie || '';
    let tokenToRevoke = '';
    for (const pair of rawCookie.split(';')) {
      const [name, ...rest] = pair.trim().split('=');
      if (name === AUTH_COOKIE_NAME) {
        tokenToRevoke = decodeURIComponent(rest.join('=').trim());
      }
    }
    if (!tokenToRevoke && req.headers.authorization?.startsWith('Bearer ')) {
      tokenToRevoke = req.headers.authorization.split(' ')[1];
    }

    res.setHeader(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0`,
    );
    return this.authService.revokeActiveToken(tokenToRevoke);
  }

  @Post('auth/send-sms-2fa')
  @UseGuards(AuthRateLimitGuard)
  @ApiOperation({
    summary: 'Registrar/actualizar número celular y enviar código 2FA por SMS real',
    description:
      'Registra el número de teléfono celular del usuario y envía un nuevo código de verificación 2FA de 6 dígitos vía SMS.',
  })
  @ApiResponse({ status: 201, description: 'Código 2FA enviado por SMS exitosamente.' })
  sendSmsTwoFactor(@Body() body: SendSms2faDto) {
    return this.authService.registerPhoneAndSendSms(body.email, body.phone);
  }

  @Get('auth/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Verificar sesión JWT activa (vía Cookie HttpOnly o Bearer) y obtener perfil firmado por el servidor',
  })
  getMe(@Req() req: any) {
    return this.authService.getAuthenticatedProfile(req.user);
  }

  @Get('auth/sms-config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Consultar estado de la pasarela de envío de SMS reales (Solo ADMIN)',
  })
  getSmsConfig() {
    return this.smsService.getGatewayStatus();
  }

  @Post('auth/sms-config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Configurar credenciales de Twilio, TextBee o Textbelt (Solo ADMIN)',
  })
  saveSmsConfig(@Body() body: SmsGatewayConfigDto) {
    return this.smsService.saveGatewayConfig(body);
  }

  @Post('students/enroll')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'DOCENTE')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Dar de alta alumno con matrícula (Solo DOCENTE / ADMIN autenticado)',
    description:
      'Crea un estudiante cuyo correo institucional se asigna automáticamente como matricula@iinicia.org.',
  })
  @ApiResponse({ status: 201, description: 'Alumno matriculado exitosamente.' })
  enrollStudentByStaff(@Body() body: EnrollStudentDto, @Req() req: any) {
    return this.authService.enrollStudentWithMatricula(body, req.user?.role);
  }

  @Get('students')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'DOCENTE')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar padrón de alumnos matriculados (Solo DOCENTE / ADMIN)',
  })
  @ApiResponse({ status: 200, description: 'Padrón de estudiantes.' })
  listStudents() {
    return this.authService.listStudents();
  }

  @Get('courses')
  @ApiOperation({
    summary: 'Obtener cursos autorizados del usuario en Moodle / IINICIA',
  })
  @ApiQuery({
    name: 'moodleUserId',
    required: false,
    description: 'ID numérico del usuario en Moodle',
    example: '2',
  })
  @ApiResponse({ status: 200, description: 'Lista de cursos del estudiante.' })
  getCourses(@Query('moodleUserId') moodleUserId?: string) {
    return this.authService.getCourses(moodleUserId ? parseInt(moodleUserId, 10) : 0);
  }

  @Post('courses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear un nuevo curso en la plataforma y en Moodle (Solo ADMIN)',
    description: 'Registra un nuevo curso en el catálogo institucional de IINICIA y lo crea en Moodle.',
  })
  @ApiResponse({ status: 201, description: 'Curso creado exitosamente.' })
  createCourse(@Body() dto: CreateCourseDto) {
    return this.authService.createCustomCourseRecord(dto);
  }

  @Delete('courses/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Eliminar un curso del catálogo y de Moodle (Solo ADMIN)',
  })
  @ApiParam({ name: 'id', description: 'ID o slug del curso a eliminar' })
  @ApiResponse({ status: 200, description: 'Curso eliminado exitosamente.' })
  async deleteCourse(@Param('id') id: string) {
    return {
      deleted: await this.authService.deleteCustomCourseRecord(id),
      id,
    };
  }
}
