import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { MoodleService } from '../moodle/moodle.service';
import { SmsService } from './sms.service';
import { SecurityStateStore } from './security-state.store';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

export type SupportedRole =
  | 'ESTUDIANTE'
  | 'DOCENTE'
  | 'ADMIN'
  | 'SUPERADMIN'
  | 'ADMIN_ACADEMICO'
  | 'PROFESOR';

export interface LocalUserRecord {
  id: string;
  matricula?: string;
  email: string;
  passwordHash: string;
  plainPassword?: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: SupportedRole;
  moodleUserId: number | null;
  twoFactorEnabled: boolean;
  twoFactorSecret: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private fallbackUsers = new Map<string, LocalUserRecord>();

  private customCourses: any[] = [
    {
      id: 3,
      moodleCourseId: 3,
      shortname: 'BD-101',
      fullname: 'Base de Datos',
      title: 'Base de Datos',
      slug: 'base-de-datos',
      image: '/course-base-de-datos.png',
      badge: 'Free',
      moodleUrl: 'http://localhost:8080/course/view.php?id=3',
    },
    {
      id: 4,
      moodleCourseId: 4,
      shortname: 'IC-102',
      fullname: 'Inter Comunicaciones',
      title: 'Inter Comunicaciones',
      slug: 'inter-comunicaciones',
      image: '/course-inter-comunicaciones.png',
      badge: 'Free',
      moodleUrl: 'http://localhost:8080/course/view.php?id=4',
    },
  ];

  constructor(
    private prisma: PrismaService,
    private moodle: MoodleService,
    private jwtService: JwtService,
    private smsService: SmsService,
    private securityStore: SecurityStateStore,
  ) {}

  async onModuleInit() {
    const profHash = await bcrypt.hash('Profesor2026!', 10);
    const adminHash = await bcrypt.hash('Admin2026!', 10);
    const stuHash = await bcrypt.hash('Alumno2026!', 10);

    const defaults: LocalUserRecord[] = [
      {
        id: 'prof-01',
        matricula: 'PROF2026',
        email: 'profesor@iinicia.org',
        passwordHash: profHash,
        plainPassword: 'Profesor2026!',
        firstName: 'Dr. Alejandro',
        lastName: 'Mendoza',
        phone: '+525544332211',
        role: 'DOCENTE',
        moodleUserId: 7,
        twoFactorEnabled: true,
        twoFactorSecret: 'IINICIA-PROF-2FA-9842',
        createdAt: new Date('2026-11-01'),
        updatedAt: new Date('2026-11-01'),
      },
      {
        id: 'admin-01',
        matricula: 'ADMIN2026',
        email: 'admin@iinicia.org',
        passwordHash: adminHash,
        plainPassword: 'Admin2026!',
        firstName: 'Dirección',
        lastName: 'Académica IINICIA',
        phone: '+525511223344',
        role: 'ADMIN',
        moodleUserId: 2,
        twoFactorEnabled: true,
        twoFactorSecret: 'IINICIA-ADMN-2FA-7731',
        createdAt: new Date('2026-11-01'),
        updatedAt: new Date('2026-11-01'),
      },
      {
        id: 'stu-20260001',
        matricula: '20260001',
        email: '20260001@iinicia.org',
        passwordHash: stuHash,
        plainPassword: 'Alumno2026!',
        firstName: 'Emma',
        lastName: 'Hart',
        phone: '+525598765432',
        role: 'ESTUDIANTE',
        moodleUserId: 8,
        twoFactorEnabled: true,
        twoFactorSecret: 'IINICIA-ESTU-2FA-2026',
        createdAt: new Date('2026-11-05'),
        updatedAt: new Date('2026-11-05'),
      },
    ];

    for (const u of defaults) {
      this.fallbackUsers.set(u.email.toLowerCase(), u);
      if (this.prisma.isConnected) {
        try {
          await this.prisma.user.upsert({
            where: { email: u.email.toLowerCase() },
            update: {
              firstName: u.firstName,
              lastName: u.lastName,
            },
            create: {
              email: u.email.toLowerCase(),
              passwordHash: u.passwordHash,
              firstName: u.firstName,
              lastName: u.lastName,
              role: u.role as any,
              moodleUserId: null,
            },
          });
        } catch {
          // Ignore if enum migration has not been applied to DB yet
        }
      }
    }
  }

  public getAllFallbackUsers() {
    return Array.from(this.fallbackUsers.values()).map((u) => ({
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      moodleUserId: u.moodleUserId,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    }));
  }

  public syncFallbackUserRole(email: string, role: SupportedRole) {
    const rec = this.fallbackUsers.get(email.toLowerCase());
    if (rec) {
      rec.role = role;
      rec.updatedAt = new Date();
    }
  }

  public updateFallbackUserRoleById(idOrEmail: string, role: SupportedRole) {
    for (const rec of this.fallbackUsers.values()) {
      if (rec.id === idOrEmail || rec.email.toLowerCase() === idOrEmail.toLowerCase()) {
        rec.role = role;
        rec.updatedAt = new Date();
        return {
          id: rec.id,
          email: rec.email,
          firstName: rec.firstName,
          lastName: rec.lastName,
          role: rec.role,
          moodleUserId: rec.moodleUserId,
          updatedAt: rec.updatedAt,
        };
      }
    }
    return null;
  }

  public deleteFallbackUserById(idOrEmail: string): boolean {
    for (const [key, rec] of this.fallbackUsers.entries()) {
      if (rec.id === idOrEmail || rec.email.toLowerCase() === idOrEmail.toLowerCase()) {
        this.fallbackUsers.delete(key);
        return true;
      }
    }
    return false;
  }

  public async createCustomCourseRecord(dto: any) {
    let moodleCourseId: number | null = null;
    const shortname =
      dto.shortname ||
      `IIN-${Date.now().toString().slice(-4)}`;

    // 1. Crear el curso físicamente en Moodle (http://localhost:8080) vía core_course_create_courses
    try {
      const createdInMoodle = await this.moodle.createMoodleCourse({
        fullname: dto.fullTitle || dto.title,
        shortname,
        summary:
          dto.description ||
          `Curso oficial de ${dto.title} impartido en Universidad IINICIA.`,
      });
      if (createdInMoodle?.id) {
        moodleCourseId = Number(createdInMoodle.id);
      }
    } catch (e: any) {
      console.warn('No se pudo crear curso en Moodle:', e?.message);
    }

    const nextId =
      moodleCourseId ||
      (this.customCourses.length > 0
        ? Math.max(...this.customCourses.map((c) => Number(c.id) || 0)) + 1
        : 5);

    const slug = (dto.title || `curso-${nextId}`)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const newCourse = {
      id: nextId,
      moodleCourseId: nextId,
      slug,
      title: dto.title,
      fullname: dto.fullTitle || dto.title,
      shortname,
      duration: dto.duration || '20 Horas',
      level: dto.level || 'Principiante a Intermedio',
      instructor:
        dto.instructor ||
        'Facultad de Ingeniería y Ciencias Aplicadas IINICIA',
      description:
        dto.description ||
        `Curso oficial de ${dto.title} impartido en el campus virtual de Universidad IINICIA.`,
      image: dto.image || '/course-base-de-datos.png',
      badge: dto.badge || 'Free',
      moodleUrl: `http://localhost:8080/course/view.php?id=${nextId}`,
    };

    this.customCourses.push(newCourse);
    return newCourse;
  }

  public async deleteCustomCourseRecord(courseIdOrSlug: string | number) {
    const numericId = Number(courseIdOrSlug);
    if (!isNaN(numericId) && numericId > 1) {
      await this.moodle.deleteMoodleCourse(numericId).catch(() => {});
    }

    const before = this.customCourses.length;
    this.customCourses = this.customCourses.filter(
      (c) =>
        String(c.id) !== String(courseIdOrSlug) &&
        String(c.slug) !== String(courseIdOrSlug),
    );
    return this.customCourses.length < before;
  }

  public updateFallbackUserProfile(
    idOrEmail: string,
    updates: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      passwordHash?: string;
    },
    plainPassword?: string,
  ) {
    for (const rec of this.fallbackUsers.values()) {
      if (rec.id === idOrEmail || rec.email.toLowerCase() === idOrEmail.toLowerCase()) {
        if (updates.firstName) rec.firstName = updates.firstName;
        if (updates.lastName) rec.lastName = updates.lastName;
        if (updates.phone) rec.phone = this.smsService.formatPhone(updates.phone);
        if (updates.passwordHash) rec.passwordHash = updates.passwordHash;
        if (plainPassword) rec.plainPassword = plainPassword;
        rec.updatedAt = new Date();
        return {
          id: rec.id,
          email: rec.email,
          firstName: rec.firstName,
          lastName: rec.lastName,
          phone: rec.phone,
          role: rec.role,
          moodleUserId: rec.moodleUserId,
          updatedAt: rec.updatedAt,
        };
      }
    }
    return null;
  }

  private generate2FACode(): { code: string; secret: string } {
    // Remediación M-01: Uso de CSPRNG (crypto.randomInt) en lugar de Math.random()
    const code = crypto.randomInt(100000, 1000000).toString();
    const secret = crypto.randomBytes(12).toString('hex').toUpperCase();
    return { code, secret };
  }

  private async findUserByEmail(email: string): Promise<LocalUserRecord | null> {
    const cleanEmail = email.trim().toLowerCase();

    if (this.prisma.isConnected) {
      try {
        const dbUser = await this.prisma.user.findUnique({ where: { email: cleanEmail } });
        if (dbUser) {
          return {
            id: dbUser.id,
            matricula: dbUser.email.endsWith('@iinicia.org')
              ? dbUser.email.split('@')[0]
              : undefined,
            email: dbUser.email,
            passwordHash: dbUser.passwordHash,
            firstName: dbUser.firstName,
            lastName: dbUser.lastName,
            role: dbUser.role as SupportedRole,
            moodleUserId: dbUser.moodleUserId,
            twoFactorEnabled: true,
            twoFactorSecret: `IINICIA-2FA-${dbUser.id.slice(0, 6).toUpperCase()}`,
            createdAt: dbUser.createdAt,
            updatedAt: dbUser.updatedAt,
          };
        }
      } catch {
        // Fallback to memory store
      }
    }

    return this.fallbackUsers.get(cleanEmail) || null;
  }

  async register(data: {
    email?: string;
    matricula?: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: SupportedRole;
  }) {
    const cleanMatricula = data.matricula?.trim();
    const institutionalEmail = cleanMatricula
      ? `${cleanMatricula}@iinicia.org`.toLowerCase()
      : (data.email || '').trim().toLowerCase();

    if (!institutionalEmail) {
      throw new BadRequestException('El correo o matrícula es obligatorio');
    }

    const existing = await this.findUserByEmail(institutionalEmail);
    if (existing) {
      throw new BadRequestException(`La cuenta ${institutionalEmail} ya está registrada`);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const username = cleanMatricula || institutionalEmail.split('@')[0];
    const formattedPhone = data.phone
      ? this.smsService.formatPhone(data.phone)
      : undefined;

    let moodleUserId: number | null = null;
    try {
      const moodleUser = await this.moodle.findOrCreateMoodleUser({
        email: institutionalEmail,
        firstName: data.firstName,
        lastName: data.lastName,
        username,
        password: data.password,
      });
      moodleUserId = moodleUser?.id ?? null;

      if (moodleUserId) {
        const moodleRoleId =
          data.role === 'DOCENTE' || data.role === 'PROFESOR' ? 3 : 5;
        // Matricular en Base de Datos (3), Inter Comunicaciones (4) e Inducción (2) en Moodle
        await this.moodle.enrolUser(moodleUserId, 3, moodleRoleId).catch(() => {});
        await this.moodle.enrolUser(moodleUserId, 4, moodleRoleId).catch(() => {});
        await this.moodle.enrolUser(moodleUserId, 2, moodleRoleId).catch(() => {});
      }
    } catch {
      // Moodle opcional si está apagado
    }

    const secret = `IINICIA-2FA-${(cleanMatricula || username).toUpperCase()}-${crypto.randomInt(
      1000,
      10000,
    )}`;

    let userId = `usr-${Date.now()}`;
    if (this.prisma.isConnected) {
      try {
        const created = await this.prisma.user.create({
          data: {
            email: institutionalEmail,
            passwordHash,
            firstName: data.firstName,
            lastName: data.lastName,
            role: (data.role || 'ESTUDIANTE') as any,
            moodleUserId,
          },
        });
        userId = created.id;
      } catch {
        // Fallback below
      }
    }

    const now = new Date();
    const record: LocalUserRecord = {
      id: userId,
      matricula: cleanMatricula || institutionalEmail.split('@')[0],
      email: institutionalEmail,
      passwordHash,
      plainPassword: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: formattedPhone,
      role: data.role || 'ESTUDIANTE',
      moodleUserId,
      twoFactorEnabled: true,
      twoFactorSecret: secret,
      createdAt: now,
      updatedAt: now,
    };
    this.fallbackUsers.set(institutionalEmail, record);

    let smsDelivery = null;
    const { code } = this.generate2FACode();
    if (formattedPhone) {
      smsDelivery = await this.smsService.sendTwoFactorSms(formattedPhone, code);
    }

    const userPayload = {
      id: record.id,
      email: record.email,
      matricula: record.matricula,
      firstName: record.firstName,
      lastName: record.lastName,
      phone: record.phone,
      role: record.role,
      moodleUserId: record.moodleUserId,
      twoFactorEnabled: true,
    };

    this.securityStore.set2FAChallenge(institutionalEmail, code, {
      secret: record.twoFactorSecret,
      phone: formattedPhone,
      expiresAt: Date.now() + 10 * 60 * 1000,
      failedAttempts: 0,
      userPayload,
    });

    const tempToken = this.jwtService.sign(
      { sub: record.id, email: record.email, step: '2fa_pending' },
      { expiresIn: '10m' },
    );

    return {
      message: 'Usuario creado exitosamente con 2FA por SMS habilitado',
      userId: record.id,
      email: record.email,
      matricula: record.matricula,
      phone: record.phone || null,
      maskedPhone: record.phone ? this.smsService.maskPhone(record.phone) : null,
      role: record.role,
      twoFactorEnabled: true,
      tempToken,
      smsDelivery,
    };
  }

  async enrollStudentWithMatricula(
    data: {
      matricula: string;
      firstName: string;
      lastName: string;
      password: string;
      phone?: string;
      courses?: string[];
      createdByRole?: string;
    },
    authenticatedRole?: string,
  ) {
    const effectiveRole = (authenticatedRole || data.createdByRole || '').toUpperCase();
    if (
      !['DOCENTE', 'PROFESOR', 'ADMIN', 'ADMIN_ACADEMICO', 'SUPERADMIN'].includes(
        effectiveRole,
      )
    ) {
      throw new ForbiddenException(
        'Solo cuentas autenticadas de Docente/Profesor o Administrador pueden dar de alta alumnos con matrícula',
      );
    }

    const cleanMatricula = (data.matricula || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanMatricula) {
      throw new BadRequestException('Debes proporcionar un número de matrícula válido');
    }

    const email = `${cleanMatricula}@iinicia.org`.toLowerCase();

    return this.register({
      matricula: cleanMatricula,
      email,
      firstName: data.firstName,
      lastName: data.lastName,
      password: data.password,
      phone: data.phone,
      role: 'ESTUDIANTE',
    });
  }

  async listStudents() {
    const results: any[] = [];
    const seenEmails = new Set<string>();

    if (this.prisma.isConnected) {
      try {
        const users = await this.prisma.user.findMany({
          where: { role: 'ESTUDIANTE' },
          orderBy: { createdAt: 'desc' },
        });
        for (const u of users) {
          seenEmails.add(u.email.toLowerCase());
          results.push({
            id: u.id,
            matricula: u.email.endsWith('@iinicia.org') ? u.email.split('@')[0] : u.id.slice(0, 8),
            email: u.email,
            firstName: u.firstName,
            lastName: u.lastName,
            role: u.role,
            twoFactorEnabled: true,
            createdAt: u.createdAt,
          });
        }
      } catch {
        // Fallback below
      }
    }

    for (const u of this.fallbackUsers.values()) {
      if (u.role === 'ESTUDIANTE' && !seenEmails.has(u.email.toLowerCase())) {
        results.push({
          id: u.id,
          matricula: u.matricula || u.email.split('@')[0],
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          role: u.role,
          twoFactorEnabled: true,
          createdAt: u.createdAt,
        });
      }
    }

    return results;
  }

  async login(data: { email: string; password: string }) {
    const rawIdentifier = (data.email || '').trim().toLowerCase();
    const normalizedEmail =
      rawIdentifier === 'maestro@iinicia.org' ||
      rawIdentifier === 'maestro' ||
      rawIdentifier === 'docente@iinicia.org'
        ? 'profesor@iinicia.org'
        : rawIdentifier.includes('@')
        ? rawIdentifier
        : `${rawIdentifier}@iinicia.org`;

    const user = await this.findUserByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const { code, secret } = this.generate2FACode();
    const effectiveSecret = user.twoFactorSecret || secret;
    const fallbackRec = this.fallbackUsers.get(user.email.toLowerCase());
    const userPhone = user.phone || fallbackRec?.phone || '';

    const userPayload = {
      id: user.id,
      email: user.email,
      matricula:
        user.matricula ||
        (user.email.endsWith('@iinicia.org') ? user.email.split('@')[0] : undefined),
      firstName: user.firstName,
      lastName: user.lastName,
      phone: userPhone,
      role: user.role,
      moodleUserId: user.moodleUserId,
      twoFactorEnabled: true,
      twoFactorSecret: effectiveSecret,
    };

    this.securityStore.set2FAChallenge(user.email.toLowerCase(), code, {
      secret: effectiveSecret,
      phone: userPhone,
      expiresAt: Date.now() + 10 * 60 * 1000,
      failedAttempts: 0,
      userPayload,
    });

    const tempToken = this.jwtService.sign(
      { sub: user.id, email: user.email, step: '2fa_pending' },
      { expiresIn: '10m' },
    );

    // Si el usuario tiene un teléfono registrado, enviar el código 2FA por SMS automáticamente
    let smsDelivery = null;
    if (userPhone) {
      smsDelivery = await this.smsService.sendTwoFactorSms(userPhone, code);
    }

    // Remediación C-01: NO devolver accessToken ni twoFactorDemoCode en el Paso 1 de Login.
    // El accessToken final solo se emite tras superar verifyTwoFactor().
    return {
      requires2FA: true,
      email: user.email,
      phone: userPhone || null,
      maskedPhone: userPhone ? this.smsService.maskPhone(userPhone) : null,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        phone: userPhone || null,
      },
      smsDelivery,
      tempToken,
      message: userPhone
        ? `Código 2FA enviado por SMS al número ${this.smsService.maskPhone(userPhone)}.`
        : 'Registra tu número de celular para recibir el código 2FA por SMS.',
    };
  }

  /**
   * Permite a cualquier usuario registrar o actualizar su número de teléfono celular
   * y recibir de inmediato un código 2FA de 6 dígitos vía SMS.
   */
  async registerPhoneAndSendSms(rawIdentifier: string, rawPhone: string) {
    const cleanId = (rawIdentifier || '').trim().toLowerCase();
    const normalizedEmail =
      cleanId === 'maestro@iinicia.org' ||
      cleanId === 'maestro' ||
      cleanId === 'docente@iinicia.org'
        ? 'profesor@iinicia.org'
        : cleanId.includes('@')
        ? cleanId
        : `${cleanId}@iinicia.org`;

    const formattedPhone = this.smsService.formatPhone(rawPhone);
    const { code, secret } = this.generate2FACode();

    // Actualizar en fallbackUsers
    const existingFallback = this.fallbackUsers.get(normalizedEmail);
    if (existingFallback) {
      existingFallback.phone = formattedPhone;
      existingFallback.updatedAt = new Date();
    }

    const activeChallenge = this.securityStore.get2FAChallenge(normalizedEmail);
    const userPayload = activeChallenge?.userPayload || {
      id: existingFallback?.id || `usr-${Date.now()}`,
      email: normalizedEmail,
      firstName: existingFallback?.firstName || normalizedEmail.split('@')[0],
      lastName: existingFallback?.lastName || '',
      phone: formattedPhone,
      role: existingFallback?.role || 'ESTUDIANTE',
      moodleUserId: existingFallback?.moodleUserId ?? null,
      twoFactorEnabled: true,
    };
    userPayload.phone = formattedPhone;

    this.securityStore.set2FAChallenge(normalizedEmail, code, {
      secret: activeChallenge?.secret || secret,
      phone: formattedPhone,
      expiresAt: Date.now() + 10 * 60 * 1000,
      failedAttempts: 0,
      userPayload,
    });

    const smsDelivery = await this.smsService.sendTwoFactorSms(
      formattedPhone,
      code,
    );

    // Remediación C-01: No exponer twoFactorDemoCode en la respuesta HTTP; el código solo viaja al celular por ADB/SMS.
    return {
      sent: true,
      email: normalizedEmail,
      phone: formattedPhone,
      maskedPhone: smsDelivery.maskedPhone,
      smsDelivery,
      message: `Código 2FA enviado por SMS a ${smsDelivery.maskedPhone}`,
    };
  }

  async verifyTwoFactor(data: { email: string; code: string; tempToken?: string }) {
    const normalizedEmail = (data.email || '').trim().toLowerCase();
    const record = this.securityStore.get2FAChallenge(normalizedEmail);

    if (!record) {
      throw new UnauthorizedException('El código 2FA ha expirado. Inicia sesión nuevamente.');
    }

    const isCodeValid = this.securityStore.verify2FACode(
      normalizedEmail,
      (data.code || '').trim(),
    );

    if (!isCodeValid) {
      const attempts =
        this.securityStore.increment2FAFailedAttempt(normalizedEmail);
      // Remediación H-03 & R-02: Invalidar el código en almacén persistente tras 3 intentos fallidos consecutivos
      if (attempts >= 3) {
        this.securityStore.delete2FAChallenge(normalizedEmail);
        throw new UnauthorizedException(
          'Código 2FA bloqueado tras 3 intentos fallidos por seguridad. Solicita un nuevo código SMS.',
        );
      }
      throw new UnauthorizedException(
        `Código 2FA incorrecto (intento ${attempts} de 3). Verifica los 6 dígitos en tu celular.`,
      );
    }

    this.securityStore.delete2FAChallenge(normalizedEmail);

    const payload = {
      sub: record.userPayload.id,
      email: record.userPayload.email,
      role: record.userPayload.role,
      moodleUserId: record.userPayload.moodleUserId,
      twoFactorVerified: true,
      jti: crypto.randomUUID(),
    };

    const { twoFactorSecret: _omitSecret, ...safeUserPayload } = record.userPayload;

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        ...safeUserPayload,
        twoFactorVerified: true,
      },
    };
  }

  public revokeActiveToken(token?: string) {
    if (token) {
      this.securityStore.revokeJwtToken(token);
    }
    return {
      loggedOut: true,
      message: 'Sesión cerrada y Cookie HttpOnly invalidada exitosamente.',
    };
  }

  async getAuthenticatedProfile(jwtUser: any) {
    if (!jwtUser || !jwtUser.email) {
      throw new UnauthorizedException('Sesión no válida');
    }
    const dbUser = await this.findUserByEmail(jwtUser.email);
    if (!dbUser) {
      return {
        id: jwtUser.sub || jwtUser.id,
        email: jwtUser.email,
        role: jwtUser.role || 'ESTUDIANTE',
        moodleUserId: jwtUser.moodleUserId ?? null,
        twoFactorVerified: Boolean(jwtUser.twoFactorVerified),
      };
    }
    return {
      id: dbUser.id,
      matricula: dbUser.matricula,
      email: dbUser.email,
      firstName: dbUser.firstName,
      lastName: dbUser.lastName,
      phone: dbUser.phone || null,
      role: dbUser.role,
      moodleUserId: dbUser.moodleUserId,
      twoFactorEnabled: true,
      twoFactorVerified: true,
    };
  }

  async getCourses(moodleUserId: number) {
    try {
      // Consultar cursos directamente desde la API REST de Moodle (core_course_get_courses / core_enrol_get_users_courses)
      if (moodleUserId && moodleUserId > 0) {
        const userMoodleCourses = await this.moodle.getUserCourses(moodleUserId);
        if (Array.isArray(userMoodleCourses) && userMoodleCourses.length > 0) {
          return userMoodleCourses;
        }
      }
      const allMoodleCourses = await this.moodle.getAllMoodleCourses();
      if (Array.isArray(allMoodleCourses) && allMoodleCourses.length > 0) {
        return allMoodleCourses;
      }
      return this.customCourses;
    } catch {
      return this.customCourses;
    }
  }
}
