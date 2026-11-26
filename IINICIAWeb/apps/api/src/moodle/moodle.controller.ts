import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Req,
  Res,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { MoodleService } from './moodle.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/guards/roles.decorator';

@ApiTags('Moodle Academic Data')
@Controller('api')
export class MoodleController {
  constructor(private readonly moodleService: MoodleService) {}

  @Get('moodle/status')
  @ApiOperation({
    summary: 'Verificar conexión en tiempo real con la API REST de Moodle (http://localhost:8080)',
    description:
      'Consulta `core_webservice_get_site_info` y `core_course_get_courses` devolviendo la versión de Moodle y los cursos activos.',
  })
  getMoodleStatus() {
    return this.moodleService.getMoodleLiveStatus();
  }

  @Get('moodle/courses')
  @ApiOperation({
    summary: 'Listar todos los cursos reales creados en Moodle LMS',
  })
  getAllMoodleCourses() {
    return this.moodleService.getAllMoodleCourses();
  }

  @Get('courses/files/download')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Descargar archivo PDF de Moodle vía Proxy sin exponer MOODLE_TOKEN (Remediación M-03)',
  })
  async downloadMoodleFile(
    @Query('file') encodedFileUrl: string,
    @Res() res: Response,
  ) {
    const { buffer, contentType, filename } =
      await this.moodleService.proxyDownloadMoodleFile(encodedFileUrl);
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(filename)}"`,
    );
    res.send(buffer);
  }

  @Get('courses/:courseId/students')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'DOCENTE')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar alumnos inscritos en un curso dentro de Moodle (Solo DOCENTE / ADMIN)',
  })
  @ApiParam({ name: 'courseId', type: Number, example: 3 })
  getEnrolledUsers(@Param('courseId', ParseIntPipe) courseId: number) {
    return this.moodleService.getEnrolledUsersInCourse(courseId);
  }

  @Get('courses/:courseId/contents')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener temas, módulos, archivos PDF y enlaces de una materia en Moodle (Requiere JWT)',
    description:
      'Consume `core_course_get_contents` desde la API REST de Moodle devolviendo secciones, módulos, PDFs descargables vía proxy y enlaces.',
  })
  @ApiParam({
    name: 'courseId',
    type: Number,
    example: 3,
    description: 'ID numérico del curso en Moodle (1/3 = Base de Datos, 2/4 = Inter Comunicaciones)',
  })
  @ApiResponse({
    status: 200,
    description: 'Contenido académico del curso obtenido desde Moodle.',
  })
  getCourseContents(@Param('courseId', ParseIntPipe) courseId: number) {
    return this.moodleService.getCourseContents(courseId);
  }

  @Get('courses/:courseId/grades')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener calificaciones y porcentaje de avance del alumno en un curso de Moodle (Protegido contra IDOR)',
    description:
      'Consume `gradereport_user_get_grade_items` verificando que un estudiante solo pueda consultar sus propias calificaciones.',
  })
  @ApiParam({
    name: 'courseId',
    type: Number,
    example: 3,
    description: 'ID numérico del curso en Moodle',
  })
  @ApiQuery({
    name: 'moodleUserId',
    type: Number,
    required: false,
    example: 8,
    description: 'ID numérico del alumno en Moodle',
  })
  getUserGrades(
    @Param('courseId', ParseIntPipe) courseId: number,
    @Query('moodleUserId') moodleUserId?: string,
    @Req() req?: any,
  ) {
    const jwtUser = req?.user;
    const role = String(jwtUser?.role || '').toUpperCase();
    const isStaff = [
      'ADMIN',
      'ADMIN_ACADEMICO',
      'SUPERADMIN',
      'DOCENTE',
      'PROFESOR',
    ].includes(role);

    const requestedMoodleId = moodleUserId
      ? parseInt(moodleUserId, 10)
      : jwtUser?.moodleUserId || 8;

    // Remediación H-01 (Anti-IDOR): Un estudiante solo puede consultar su propio moodleUserId
    if (
      !isStaff &&
      jwtUser?.moodleUserId &&
      requestedMoodleId !== Number(jwtUser.moodleUserId)
    ) {
      throw new ForbiddenException(
        'Acceso denegado (Anti-IDOR): No tienes permiso para consultar las calificaciones de otro estudiante.',
      );
    }

    return this.moodleService.getUserGrades(courseId, requestedMoodleId);
  }
}
