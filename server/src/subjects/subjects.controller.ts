import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { Roles } from '../auth/roles.decorator.js';
import { CreateSubjectDto } from './dto/create-subject.dto.js';
import { SubjectsService } from './subjects.service.js';

@Controller('subjects')
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Get()
  list() {
    return this.subjectsService.list();
  }
}

@Controller('admin/subjects')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminSubjectsController {
  constructor(private readonly subjectsService: SubjectsService) {}

  @Post()
  create(
    @Body() dto: CreateSubjectDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.subjectsService.create(dto, admin);
  }

  @Delete(':id')
  delete(@Param('id', new ParseUUIDPipe()) subjectId: string) {
    return this.subjectsService.delete(subjectId);
  }
}
