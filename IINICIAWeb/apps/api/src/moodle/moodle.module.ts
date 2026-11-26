import { Module, forwardRef } from '@nestjs/common';
import { MoodleService } from './moodle.service';
import { MoodleController } from './moodle.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [MoodleController],
  providers: [MoodleService],
  exports: [MoodleService],
})
export class MoodleModule {}
