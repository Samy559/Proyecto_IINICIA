import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/guards/roles.guard';
import { UpdateRoleDto } from './dto/update-role.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@ApiTags('Users & RBAC')
@ApiBearerAuth()
@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Listar todos los usuarios registrados (Solo ADMIN)',
    description:
      'Devuelve la lista completa de usuarios registrados con su rol y moodleUserId. Requiere token JWT con rol ADMIN.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de usuarios obtenida exitosamente.',
  })
  @ApiResponse({ status: 401, description: 'No autenticado (Token JWT faltante o inválido).' })
  @ApiResponse({ status: 403, description: 'Acceso denegado (Se requiere rol ADMIN).' })
  findAll() {
    return this.usersService.findAll();
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Actualizar perfil del usuario autenticado',
    description:
      'Permite a cualquier usuario autenticado actualizar su nombre (firstName, lastName) y contraseña (hasheada con bcrypt).',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil actualizado exitosamente.',
  })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    const userId = req.user?.sub || req.user?.id;
    const userEmail = req.user?.email;
    const moodleUserId = req.user?.moodleUserId;
    return this.usersService.updateProfile(userId, userEmail, dto, moodleUserId);
  }

  @Patch(':id/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Cambiar el rol de un usuario (Solo ADMIN)',
    description:
      'Permite a un administrador cambiar el rol de un usuario a ESTUDIANTE, DOCENTE o ADMIN.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID o identificador único del usuario',
    example: 'stu-20260001',
  })
  @ApiResponse({
    status: 200,
    description: 'Rol del usuario actualizado exitosamente.',
  })
  @ApiResponse({ status: 400, description: 'Rol inválido (Validación DTO).' })
  @ApiResponse({ status: 403, description: 'Acceso denegado (Se requiere rol ADMIN).' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.usersService.updateRole(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Eliminar un usuario registrado (Solo ADMIN)',
    description: 'Elimina permanentemente a un usuario de la base de datos por su ID.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID o identificador único del usuario a eliminar',
  })
  @ApiResponse({ status: 200, description: 'Usuario eliminado exitosamente.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado (Se requiere rol ADMIN).' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  deleteUser(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }
}
