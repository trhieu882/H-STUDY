import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  AdminPracticeMaterialsController,
  PracticeMaterialsController,
} from './practice-materials.controller.js';
import { PracticeMaterialsService } from './practice-materials.service.js';

@Module({
  imports: [AuthModule],
  controllers: [PracticeMaterialsController, AdminPracticeMaterialsController],
  providers: [PracticeMaterialsService],
  exports: [PracticeMaterialsService],
})
export class PracticeMaterialsModule {}
