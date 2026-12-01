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
import { AssignClassSubjectDto } from './dto/assign-class-subject.dto.js';
import { CreateSchoolClassDto } from './dto/create-school-class.dto.js';
import { ClassesService } from './classes.service.js';

@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  list() {
    return this.classesService.list();
  }
}

@Controller('admin/classes')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  create(
    @Body() dto: CreateSchoolClassDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.classesService.create(dto, admin);
  }

  @Delete(':id')
  delete(@Param('id', new ParseUUIDPipe()) classId: string) {
    return this.classesService.delete(classId);
  }

  @Post(':id/subjects')
  assignSubject(
    @Param('id', new ParseUUIDPipe()) classId: string,
    @Body() dto: AssignClassSubjectDto,
  ) {
    return this.classesService.assignSubject(classId, dto);
  }

  @Delete(':id/subjects/:subjectId')
  unassignSubject(
    @Param('id', new ParseUUIDPipe()) classId: string,
    @Param('subjectId', new ParseUUIDPipe()) subjectId: string,
  ) {
    return this.classesService.unassignSubject(classId, subjectId);
  }
}
