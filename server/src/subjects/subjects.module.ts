import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  AdminSubjectsController,
  SubjectsController,
} from './subjects.controller.js';
import { SubjectsService } from './subjects.service.js';

@Module({
  imports: [AuthModule],
  controllers: [SubjectsController, AdminSubjectsController],
  providers: [SubjectsService],
  exports: [SubjectsService],
})
export class SubjectsModule {}
