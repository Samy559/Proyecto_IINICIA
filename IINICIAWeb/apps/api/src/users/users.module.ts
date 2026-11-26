import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AuthModule } from '../auth/auth.module';
import { MoodleModule } from '../moodle/moodle.module';

@Module({
  imports: [AuthModule, MoodleModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
