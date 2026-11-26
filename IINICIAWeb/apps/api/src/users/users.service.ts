import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuthService } from '../auth/auth.service';
import { MoodleService } from '../moodle/moodle.service';
import { UpdateRoleDto } from './dto/update-role.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly moodleService: MoodleService,
  ) {}

  async findAll() {
    if (this.prisma.isConnected) {
      try {
        const users = await this.prisma.user.findMany({
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            moodleUserId: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { createdAt: 'desc' },
        });
        return users;
      } catch {
        // Fallback below if DB query fails
      }
    }

    return this.authService.getAllFallbackUsers();
  }

  async updateRole(userId: string, dto: UpdateRoleDto) {
    if (this.prisma.isConnected) {
      try {
        const existing = await this.prisma.user.findUnique({
          where: { id: userId },
        });
        if (!existing) {
          throw new NotFoundException(`Usuario con ID ${userId} no encontrado`);
        }

        const updated = await this.prisma.user.update({
          where: { id: userId },
          data: { role: dto.role as any },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            moodleUserId: true,
            updatedAt: true,
          },
        });

        this.authService.syncFallbackUserRole(existing.email, dto.role);
        return {
          message: `Rol actualizado exitosamente a ${dto.role}`,
          user: updated,
        };
      } catch (err) {
        if (err instanceof NotFoundException) {
          const fallbackUpdated = this.authService.updateFallbackUserRoleById(
            userId,
            dto.role,
          );
          if (fallbackUpdated) {
            return {
              message: `Rol actualizado exitosamente a ${dto.role}`,
              user: fallbackUpdated,
            };
          }
          throw err;
        }
      }
    }

    const fallbackUpdated = this.authService.updateFallbackUserRoleById(
      userId,
      dto.role,
    );
    if (!fallbackUpdated) {
      throw new NotFoundException(`Usuario con ID ${userId} no encontrado`);
    }

    return {
      message: `Rol actualizado exitosamente a ${dto.role}`,
      user: fallbackUpdated,
    };
  }

  async deleteUser(userId: string) {
    // Protección de Cuenta Raíz Institucional (V-06): Impedir eliminar al Administrador Principal
    if (
      userId === 'admin-01' ||
      userId.trim().toLowerCase() === 'admin@iinicia.org'
    ) {
      throw new BadRequestException(
        'Por seguridad institucional, la cuenta raíz de Administrador (admin@iinicia.org) no puede ser eliminada.',
      );
    }

    let deletedFromDb = false;
    let moodleIdToDelete: number | null = null;

    if (this.prisma.isConnected) {
      try {
        const existing = await this.prisma.user.findUnique({
          where: { id: userId },
        });
        if (existing) {
          if (existing.email.toLowerCase() === 'admin@iinicia.org') {
            throw new BadRequestException(
              'Por seguridad institucional, la cuenta raíz de Administrador (admin@iinicia.org) no puede ser eliminada.',
            );
          }
          moodleIdToDelete = existing.moodleUserId ?? null;
          await this.prisma.user.delete({ where: { id: userId } });
          this.authService.deleteFallbackUserById(existing.email);
          deletedFromDb = true;
        }
      } catch (err) {
        if (err instanceof BadRequestException) throw err;
        // Fallback below
      }
    }

    if (!moodleIdToDelete) {
      const fbUsers = this.authService.getAllFallbackUsers();
      const fbTarget = fbUsers.find((u) => u.id === userId || u.email === userId);
      if (fbTarget?.moodleUserId) {
        moodleIdToDelete = fbTarget.moodleUserId;
      }
    }

    const deletedFromFallback = this.authService.deleteFallbackUserById(userId);

    if (!deletedFromDb && !deletedFromFallback) {
      throw new NotFoundException(`Usuario con ID ${userId} no encontrado`);
    }

    // Sincronizar baja en Moodle (core_user_delete_users) si no es la cuenta admin de Moodle (id=2)
    let moodleDeleted = false;
    if (moodleIdToDelete && moodleIdToDelete > 2) {
      const res = await this.moodleService.deleteMoodleUser(moodleIdToDelete);
      moodleDeleted = Boolean(res?.deleted);
    }

    return {
      deleted: true,
      moodleDeleted,
      userId,
      message: 'Usuario eliminado exitosamente del sistema y sincronizado con Moodle LMS',
    };
  }

  async updateProfile(
    userId: string,
    userEmail: string,
    dto: UpdateProfileDto,
    jwtMoodleUserId?: number | null,
  ) {
    if (!dto.firstName && !dto.lastName && !dto.password && !dto.phone) {
      throw new BadRequestException(
        'Debes enviar al menos un campo para actualizar (firstName, lastName, phone o password)',
      );
    }

    const updateData: Record<string, any> = {};
    if (dto.firstName) updateData.firstName = dto.firstName.trim();
    if (dto.lastName) updateData.lastName = dto.lastName.trim();
    if (dto.password) {
      updateData.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    let resolvedMoodleUserId: number | null | undefined = jwtMoodleUserId;
    let updatedUserRecord: any = null;

    if (this.prisma.isConnected) {
      try {
        const existing =
          (await this.prisma.user.findUnique({ where: { id: userId } })) ||
          (userEmail
            ? await this.prisma.user.findUnique({
                where: { email: userEmail.toLowerCase() },
              })
            : null);

        if (existing) {
          resolvedMoodleUserId = existing.moodleUserId ?? resolvedMoodleUserId;
          updatedUserRecord = await this.prisma.user.update({
            where: { id: existing.id },
            data: updateData,
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              role: true,
              moodleUserId: true,
              updatedAt: true,
            },
          });

          this.authService.updateFallbackUserProfile(
            existing.email,
            { ...updateData, phone: dto.phone },
            dto.password,
          );
        }
      } catch {
        // Fallback below
      }
    }

    if (!updatedUserRecord) {
      const fallbackUpdated = this.authService.updateFallbackUserProfile(
        userEmail || userId,
        { ...updateData, phone: dto.phone },
        dto.password,
      );
      if (!fallbackUpdated) {
        throw new NotFoundException('Usuario autenticado no encontrado');
      }
      resolvedMoodleUserId =
        fallbackUpdated.moodleUserId ?? resolvedMoodleUserId;
      updatedUserRecord = fallbackUpdated;
    }

    // 3. Si el usuario cambió su contraseña y cuenta con moodleUserId, sincronizar con Moodle (core_user_update_users)
    let moodlePasswordSynced = false;
    if (dto.password && resolvedMoodleUserId) {
      try {
        await this.moodleService.updateMoodleUserPassword(
          resolvedMoodleUserId,
          dto.password,
        );
        moodlePasswordSynced = true;
      } catch (moodleErr: any) {
        this.logger.warn(
          `No se pudo sincronizar la nueva contraseña con Moodle para moodleUserId=${resolvedMoodleUserId}: ${
            moodleErr?.message || 'Error Moodle'
          }`,
        );
        throw moodleErr;
      }
    }

    return {
      message: 'Perfil actualizado exitosamente',
      moodlePasswordSynced,
      user: updatedUserRecord,
    };
  }
}
