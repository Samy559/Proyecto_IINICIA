import {
  Injectable,
  HttpException,
  HttpStatus,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class MoodleService {
  private readonly logger = new Logger(MoodleService.name);

  private get moodleUrl(): string {
    return (
      process.env.MOODLE_URL ||
      'http://localhost:8080/webservice/rest/server.php'
    );
  }

  private get token(): string {
    return process.env.MOODLE_TOKEN || 'b0de239b10541dc921a09f42cd4c88af';
  }

  /**
   * Resuelve el ID real del curso en Moodle:
   * En el catálogo frontend: 1 = Base de Datos (Moodle ID 3), 2 = Inter Comunicaciones (Moodle ID 4).
   * Si se pasa 3 o superior, se usa directamente el ID de Moodle.
   */
  public resolveMoodleCourseId(courseId: number): number {
    if (courseId === 1) return 3; // Base de Datos (BD-101) en Moodle
    if (courseId === 2) return 4; // Inter Comunicaciones (IC-102) en Moodle
    return courseId;
  }

  private async callMoodleRest<T = any>(
    wsfunction: string,
    extraParams: Record<string, string> = {},
  ): Promise<T> {
    if (!this.moodleUrl || !this.token) {
      throw new HttpException(
        'Configuración de Moodle incompleta: Verifica MOODLE_URL y MOODLE_TOKEN en las variables de entorno.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const params = new URLSearchParams({
      wstoken: this.token,
      wsfunction,
      moodlewsrestformat: 'json',
      ...extraParams,
    });

    try {
      const response = await axios.post(this.moodleUrl, params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 10000,
      });

      if (
        response.data &&
        (response.data.exception || response.data.errorcode)
      ) {
        // Si Moodle lanza "Message was not sent" durante matriculación porque no hay SMTP en Docker, la matriculación sí se realizó
        if (
          wsfunction === 'enrol_manual_enrol_users' &&
          String(response.data.errorcode).includes('Message was not sent')
        ) {
          return null as unknown as T;
        }

        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            error: 'Moodle REST API Exception',
            wsfunction,
            exception: response.data.exception,
            errorcode: response.data.errorcode,
            message:
              response.data.message ||
              `Error en Moodle al ejecutar la función ${wsfunction}`,
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      return response.data as T;
    } catch (error: any) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          error: 'Moodle Connection Error',
          wsfunction,
          message: `No fue posible comunicarse con el servidor Moodle en http://localhost:8080 (${
            error?.message || 'Error desconocido'
          })`,
        },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /**
   * Remediación M-03: Nunca exponer MOODLE_TOKEN en las URLs de archivos devueltas al cliente.
   * En su lugar, generamos una URL hacia el proxy del backend (/api/courses/files/download?file=...)
   * y el servidor adjunta el token internamente al descargar desde Moodle.
   */
  private buildSafeProxyFileUrl(fileUrl?: string): string | undefined {
    if (!fileUrl) return undefined;
    const cleanUrl = fileUrl.replace(/([?&])token=[^&]+(&|$)/, '$1').replace(/[?&]$/, '');
    const encoded = Buffer.from(cleanUrl, 'utf8').toString('base64url');
    return `http://localhost:4000/api/courses/files/download?file=${encoded}`;
  }

  async proxyDownloadMoodleFile(encodedFileUrl: string): Promise<{
    buffer: Buffer;
    contentType: string;
    filename: string;
  }> {
    if (!encodedFileUrl) {
      throw new BadRequestException('Parámetro file requerido');
    }

    let decodedUrl = '';
    try {
      decodedUrl = Buffer.from(encodedFileUrl, 'base64url').toString('utf8');
    } catch {
      throw new BadRequestException('Identificador de archivo inválido');
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(decodedUrl);
    } catch {
      throw new BadRequestException('URL de archivo Moodle malformada');
    }

    // Validación estricta Anti-SSRF (V-04): Solo permitir el origen Moodle local y rutas de descarga de archivos (/pluginfile.php/)
    const isAllowedOrigin = parsedUrl.origin === 'http://localhost:8080';
    const isAllowedFilePath =
      parsedUrl.pathname.startsWith('/webservice/pluginfile.php/') ||
      parsedUrl.pathname.startsWith('/pluginfile.php/');

    if (!isAllowedOrigin || !isAllowedFilePath) {
      throw new BadRequestException(
        'Acceso bloqueado por seguridad: Solo se permiten descargas de recursos (/pluginfile.php/) del servidor Moodle institucional',
      );
    }

    const separator = decodedUrl.includes('?') ? '&' : '?';
    const authenticatedMoodleUrl = `${decodedUrl}${separator}token=${this.token}`;

    const response = await axios.get(authenticatedMoodleUrl, {
      responseType: 'arraybuffer',
      timeout: 15000,
    });

    const filenameMatch = decodedUrl.split('/').pop()?.split('?')[0] || 'Recurso_IINICIA.pdf';
    return {
      buffer: Buffer.from(response.data),
      contentType: (response.headers['content-type'] as string) || 'application/pdf',
      filename: decodeURIComponent(filenameMatch),
    };
  }

  /**
   * Consulta el estado en vivo de Moodle REST API (core_webservice_get_site_info + core_course_get_courses).
   */
  async getMoodleLiveStatus() {
    const siteInfo = await this.callMoodleRest<any>(
      'core_webservice_get_site_info',
    );
    const allCourses = await this.getAllMoodleCourses();

    return {
      connected: true,
      moodleBaseUrl: 'http://localhost:8080',
      restEndpoint: this.moodleUrl,
      sitename: siteInfo?.sitename || 'IINICIA Campus Digital',
      username: siteInfo?.username || 'admin',
      fullname: siteInfo?.fullname || 'Admin IINICIA',
      release: siteInfo?.release || '4.4.12+',
      version: siteInfo?.version || '',
      totalCourses: allCourses.length,
      courses: allCourses,
    };
  }

  /**
   * Obtiene todos los cursos reales registrados en Moodle (core_course_get_courses).
   */
  async getAllMoodleCourses() {
    const rawCourses = await this.callMoodleRest<any[]>(
      'core_course_get_courses',
    );
    if (!Array.isArray(rawCourses)) return [];

    return rawCourses
      .filter((c) => c.id !== 1) // Excluir curso raíz del sitio (id=1)
      .map((c) => ({
        id: c.id,
        moodleCourseId: c.id,
        shortname: c.shortname,
        fullname: c.fullname,
        title: c.fullname,
        summary: c.summary || '',
        categoryid: c.categoryid || 1,
        visible: c.visible,
        moodleUrl: `http://localhost:8080/course/view.php?id=${c.id}`,
        slug:
          c.shortname === 'BD-101' || c.id === 3
            ? 'base-de-datos'
            : c.shortname === 'IC-102' || c.id === 4
            ? 'inter-comunicaciones'
            : String(c.shortname || `curso-${c.id}`)
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-'),
        image:
          c.shortname === 'IC-102' || c.id === 4
            ? '/course-inter-comunicaciones.png'
            : '/course-base-de-datos.png',
        badge: 'Moodle LMS',
      }));
  }

  /**
   * Crea un curso real dentro de Moodle llamando a `core_course_create_courses`.
   */
  async createMoodleCourse(course: {
    fullname: string;
    shortname: string;
    summary?: string;
    categoryid?: number;
  }) {
    const cleanShortname =
      course.shortname.trim() || `IIN-${Date.now().toString().slice(-4)}`;

    const created = await this.callMoodleRest<any[]>(
      'core_course_create_courses',
      {
        'courses[0][fullname]': course.fullname.trim(),
        'courses[0][shortname]': cleanShortname,
        'courses[0][categoryid]': String(course.categoryid || 1),
        'courses[0][summary]':
          course.summary ||
          `Curso oficial ${course.fullname} en Universidad IINICIA.`,
        'courses[0][format]': 'topics',
        'courses[0][numsections]': '3',
      },
    );

    const newCourse = Array.isArray(created) ? created[0] : created;

    // Matricular automáticamente al profesor (id=7) como editingteacher (roleid=3) y a Emma Hart (id=8) como estudiante (roleid=5)
    if (newCourse?.id) {
      await this.enrolUser(7, newCourse.id, 3).catch(() => {});
      await this.enrolUser(8, newCourse.id, 5).catch(() => {});
    }

    return {
      id: newCourse?.id,
      shortname: newCourse?.shortname || cleanShortname,
      fullname: course.fullname,
      moodleUrl: `http://localhost:8080/course/view.php?id=${newCourse?.id}`,
    };
  }

  /**
   * Elimina un curso real en Moodle llamando a `core_course_delete_courses`.
   */
  async deleteMoodleCourse(courseId: number) {
    const realId = this.resolveMoodleCourseId(courseId);
    if (realId <= 1) return { deleted: false };
    await this.callMoodleRest('core_course_delete_courses', {
      'courseids[0]': realId.toString(),
    });
    return { deleted: true, moodleCourseId: realId };
  }

  /**
   * Busca un usuario por correo en Moodle (`core_user_get_users_by_field`) y si no existe lo crea (`core_user_create_users`).
   */
  async findOrCreateMoodleUser(user: {
    email: string;
    firstName: string;
    lastName: string;
    username: string;
    password?: string;
  }) {
    const cleanEmail = user.email.trim().toLowerCase();

    try {
      const existing = await this.callMoodleRest<any[]>(
        'core_user_get_users_by_field',
        {
          field: 'email',
          'values[0]': cleanEmail,
        },
      );
      if (Array.isArray(existing) && existing.length > 0 && existing[0]?.id) {
        return existing[0];
      }
    } catch {
      // Proceed to create
    }

    return this.createMoodleUser(user);
  }

  async createMoodleUser(user: {
    email: string;
    firstName: string;
    lastName: string;
    username: string;
    password?: string;
  }) {
    const cleanUsername = user.username
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '');

    // Ensure password meets Moodle complexity policy (1 upper, 1 lower, 1 digit, 1 special, >= 8 chars)
    const rawPass = user.password || 'Iinicia2026!';
    const safeMoodlePassword =
      rawPass.length >= 8 && /[A-Z]/.test(rawPass) && /[!@#$%^&*]/.test(rawPass)
        ? rawPass
        : `Iinicia_${rawPass}_2026!`;

    const data = await this.callMoodleRest<any[]>('core_user_create_users', {
      'users[0][username]': cleanUsername,
      'users[0][email]': user.email.toLowerCase(),
      'users[0][firstname]': user.firstName || 'Estudiante',
      'users[0][lastname]': user.lastName || 'IINICIA',
      'users[0][password]': safeMoodlePassword,
    });

    return Array.isArray(data) ? data[0] : data;
  }

  async deleteMoodleUser(moodleUserId: number) {
    if (!moodleUserId || moodleUserId <= 2) return { deleted: false };
    await this.callMoodleRest('core_user_delete_users', {
      'userids[0]': moodleUserId.toString(),
    });
    return { deleted: true, moodleUserId };
  }

  async enrolUser(
    moodleUserId: number,
    courseId: number,
    roleId: number = 5,
  ) {
    const realCourseId = this.resolveMoodleCourseId(courseId);
    return this.callMoodleRest('enrol_manual_enrol_users', {
      'enrolments[0][roleid]': roleId.toString(),
      'enrolments[0][userid]': moodleUserId.toString(),
      'enrolments[0][courseid]': realCourseId.toString(),
    });
  }

  async getUserCourses(moodleUserId: number) {
    const courses = await this.callMoodleRest<any[]>(
      'core_enrol_get_users_courses',
      {
        userid: moodleUserId.toString(),
      },
    );
    if (!Array.isArray(courses)) return [];
    return courses.map((c) => ({
      ...c,
      moodleUrl: `http://localhost:8080/course/view.php?id=${c.id}`,
      slug:
        c.shortname === 'BD-101' || c.id === 3
          ? 'base-de-datos'
          : c.shortname === 'IC-102' || c.id === 4
          ? 'inter-comunicaciones'
          : String(c.shortname || `curso-${c.id}`)
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-'),
    }));
  }

  /**
   * Obtiene los alumnos reales inscritos en un curso de Moodle (`core_enrol_get_enrolled_users`).
   */
  async getEnrolledUsersInCourse(courseId: number) {
    const realCourseId = this.resolveMoodleCourseId(courseId);
    const enrolled = await this.callMoodleRest<any[]>(
      'core_enrol_get_enrolled_users',
      {
        courseid: realCourseId.toString(),
      },
    );

    if (!Array.isArray(enrolled)) return [];

    return enrolled.map((u) => ({
      moodleUserId: u.id,
      username: u.username,
      fullname: u.fullname,
      firstName: u.firstname || u.fullname?.split(' ')[0] || '',
      lastName: u.lastname || u.fullname?.split(' ').slice(1).join(' ') || '',
      email: u.email,
      roles: Array.isArray(u.roles) ? u.roles.map((r: any) => r.shortname) : [],
      profileurl: `http://localhost:8080/user/view.php?id=${u.id}&course=${realCourseId}`,
    }));
  }

  /**
   * 1. Obtiene los temas, módulos, archivos PDF y enlaces de una materia en Moodle
   * llamando a `core_course_get_contents`.
   */
  async getCourseContents(courseId: number) {
    if (!courseId || isNaN(courseId)) {
      throw new BadRequestException(
        'El parámetro courseId debe ser un número válido',
      );
    }

    const realCourseId = this.resolveMoodleCourseId(courseId);

    const sections = await this.callMoodleRest<any[]>(
      'core_course_get_contents',
      {
        courseid: realCourseId.toString(),
      },
    );

    if (!Array.isArray(sections)) {
      return [];
    }

    return sections.map((section) => {
      const modules = Array.isArray(section.modules) ? section.modules : [];

      const formattedModules = modules.map((mod: any) => {
        const rawContents = Array.isArray(mod.contents) ? mod.contents : [];

        const pdfFiles = rawContents
          .filter(
            (c: any) =>
              c.mimetype === 'application/pdf' ||
              (typeof c.filename === 'string' &&
                c.filename.toLowerCase().endsWith('.pdf')),
          )
          .map((c: any) => ({
            filename: c.filename,
            filesize: c.filesize,
            mimetype: c.mimetype || 'application/pdf',
            fileurl: this.buildSafeProxyFileUrl(c.fileurl),
            timemodified: c.timemodified,
          }));

        const links = rawContents
          .filter((c: any) => c.type === 'url' || mod.modname === 'url')
          .map((c: any) => ({
            title: c.filename || mod.name,
            url: c.fileurl || mod.url,
          }));

        if (mod.url && links.length === 0) {
          links.push({
            title: `Abrir ${mod.name} en Moodle`,
            url: mod.url,
          });
        }

        const contents = rawContents.map((c: any) => ({
          type: c.type,
          filename: c.filename,
          filesize: c.filesize,
          mimetype: c.mimetype,
          fileurl:
            c.type === 'file' ? this.buildSafeProxyFileUrl(c.fileurl) : c.fileurl,
        }));

        return {
          id: mod.id,
          name: mod.name,
          modname: mod.modname,
          modplural: mod.modplural,
          instance: mod.instance,
          description: mod.description || null,
          url: mod.url || `http://localhost:8080/course/view.php?id=${realCourseId}`,
          visible: mod.visible,
          pdfFiles,
          links,
          contents,
        };
      });

      return {
        id: section.id,
        moodleCourseId: realCourseId,
        section: section.section,
        name: section.name || `Sección ${section.section}`,
        summary: section.summary || '',
        visible: section.visible,
        moodleSectionUrl: `http://localhost:8080/course/view.php?id=${realCourseId}#section-${section.section}`,
        modules: formattedModules,
      };
    });
  }

  /**
   * 2. Obtiene las calificaciones y el porcentaje de avance del alumno en un curso
   * llamando a `gradereport_user_get_grade_items`.
   */
  async getUserGrades(courseId: number, moodleUserId: number) {
    if (!courseId || isNaN(courseId)) {
      throw new BadRequestException(
        'El parámetro courseId debe ser un número válido',
      );
    }
    const realCourseId = this.resolveMoodleCourseId(courseId);
    const effectiveUserId = moodleUserId && !isNaN(moodleUserId) ? moodleUserId : 8;

    const data = await this.callMoodleRest<any>(
      'gradereport_user_get_grade_items',
      {
        courseid: realCourseId.toString(),
        userid: effectiveUserId.toString(),
      },
    );

    const userGradeReport = Array.isArray(data?.usergrades)
      ? data.usergrades[0]
      : null;
    const rawItems: any[] = Array.isArray(userGradeReport?.gradeitems)
      ? userGradeReport.gradeitems
      : [];

    const activities = rawItems.filter((item) => item.itemtype !== 'course');
    const completedActivities = activities.filter(
      (item) => item.graderaw !== null && item.graderaw !== undefined,
    );

    const progressPercentage =
      activities.length > 0
        ? Math.round((completedActivities.length / activities.length) * 100)
        : 0;

    const courseTotalItem = rawItems.find((item) => item.itemtype === 'course');

    return {
      courseId: realCourseId,
      moodleUserId: effectiveUserId,
      moodleGradebookUrl: `http://localhost:8080/grade/report/user/index.php?id=${realCourseId}&userid=${effectiveUserId}`,
      userFullname: userGradeReport?.userfullname || null,
      progressPercentage,
      completedActivities: completedActivities.length,
      totalActivities: activities.length,
      courseTotal: courseTotalItem
        ? {
            graderaw: courseTotalItem.graderaw ?? null,
            gradeformatted: courseTotalItem.gradeformatted ?? '-',
            grademin: courseTotalItem.grademin ?? 0,
            grademax: courseTotalItem.grademax ?? 100,
            percentageformatted: courseTotalItem.percentageformatted ?? null,
          }
        : null,
      gradeItems: rawItems.map((item) => ({
        id: item.id,
        itemname:
          item.itemname ||
          (item.itemtype === 'course'
            ? 'Calificación Total en Moodle'
            : 'Actividad Moodle'),
        itemtype: item.itemtype,
        itemmodule: item.itemmodule || null,
        iteminstance: item.iteminstance || null,
        graderaw: item.graderaw ?? null,
        gradeformatted: item.gradeformatted ?? '-',
        grademin: item.grademin ?? 0,
        grademax: item.grademax ?? 100,
        percentageformatted: item.percentageformatted ?? null,
        feedback: item.feedback || null,
        status:
          item.graderaw !== null && item.graderaw !== undefined
            ? 'CALIFICADO'
            : 'PENDIENTE',
      })),
    };
  }

  /**
   * 3. Actualiza la contraseña del usuario en Moodle llamando a `core_user_update_users`.
   */
  async updateMoodleUserPassword(moodleUserId: number, newPassword: string) {
    if (!moodleUserId || isNaN(moodleUserId)) {
      throw new BadRequestException(
        'moodleUserId inválido para actualizar contraseña en Moodle',
      );
    }

    const safeMoodlePassword =
      newPassword.length >= 8 &&
      /[A-Z]/.test(newPassword) &&
      /[!@#$%^&*]/.test(newPassword)
        ? newPassword
        : `Iinicia_${newPassword}_2026!`;

    await this.callMoodleRest('core_user_update_users', {
      'users[0][id]': moodleUserId.toString(),
      'users[0][password]': safeMoodlePassword,
    });

    return {
      updated: true,
      moodleUserId,
      message: 'Contraseña actualizada correctamente en Moodle LMS',
    };
  }
}
