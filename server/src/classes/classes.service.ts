import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { PrismaService } from '../database/prisma.service.js';
import { normalizeSubjectName } from '../subjects/subject-name.js';
import { AssignClassSubjectDto } from './dto/assign-class-subject.dto.js';
import { CreateSchoolClassDto } from './dto/create-school-class.dto.js';

const publicClassSelect = {
  id: true,
  name: true,
  sortOrder: true,
  subjects: {
    where: { subject: { isActive: true } },
    select: {
      subject: {
        select: { id: true, name: true, sortOrder: true },
      },
    },
  },
} satisfies Prisma.SchoolClassSelect;

@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const classes = await this.prisma.schoolClass.findMany({
      where: { isActive: true },
      select: publicClassSelect,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    return classes.map(({ subjects, ...schoolClass }) => ({
      ...schoolClass,
      subjects: subjects
        .map(({ subject }) => subject)
        .sort(
          (left, right) =>
            left.sortOrder - right.sortOrder ||
            left.name.localeCompare(right.name),
        ),
    }));
  }

  async create(dto: CreateSchoolClassDto, admin: AuthenticatedUser) {
    const name = dto.name.trim().replace(/\s+/g, ' ');
    const normalizedName = normalizeSubjectName(name);
    if (!normalizedName) {
      throw new BadRequestException('Class name is required');
    }

    const lastClass = await this.prisma.schoolClass.findFirst({
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });

    try {
      return await this.prisma.schoolClass.create({
        data: {
          name,
          normalizedName,
          sortOrder: (lastClass?.sortOrder ?? 0) + 10,
          createdById: admin.id,
        },
        select: { id: true, name: true, sortOrder: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Lớp học này đã tồn tại');
      }
      throw error;
    }
  }

  async delete(classId: string) {
    const schoolClass = await this.prisma.schoolClass.findUnique({
      where: { id: classId },
      select: { id: true, name: true },
    });
    if (!schoolClass) {
      throw new NotFoundException('Class was not found');
    }

    const materialCount = await this.prisma.practiceMaterial.count({
      where: { classId },
    });
    if (materialCount > 0) {
      throw new ConflictException(
        `Không thể xóa "${schoolClass.name}" vì còn ${materialCount} đề đang được gán lớp này.`,
      );
    }

    await this.prisma.schoolClass.delete({ where: { id: classId } });
    return { deleted: true };
  }

  async assignSubject(classId: string, dto: AssignClassSubjectDto) {
    const [schoolClass, subject] = await Promise.all([
      this.prisma.schoolClass.findUnique({
        where: { id: classId },
        select: { id: true },
      }),
      this.prisma.subject.findUnique({
        where: { id: dto.subjectId },
        select: { id: true, name: true, sortOrder: true, isActive: true },
      }),
    ]);

    if (!schoolClass) {
      throw new NotFoundException('Class was not found');
    }
    if (!subject || !subject.isActive) {
      throw new NotFoundException('Active subject was not found');
    }

    const assignment = await this.prisma.classSubject.upsert({
      where: {
        classId_subjectId: { classId, subjectId: subject.id },
      },
      create: { classId, subjectId: subject.id },
      update: {},
      select: { classId: true, subjectId: true },
    });

    return { ...assignment, subject };
  }

  async unassignSubject(classId: string, subjectId: string) {
    const assignment = await this.prisma.classSubject.findUnique({
      where: { classId_subjectId: { classId, subjectId } },
      include: { subject: { select: { name: true } } },
    });
    if (!assignment) {
      throw new NotFoundException('Class subject assignment was not found');
    }

    const materialCount = await this.prisma.practiceMaterial.count({
      where: { classId, subject: assignment.subject.name },
    });
    if (materialCount > 0) {
      throw new ConflictException(
        'Không thể gỡ môn này vì lớp đang có đề sử dụng môn học.',
      );
    }

    await this.prisma.classSubject.delete({
      where: { classId_subjectId: { classId, subjectId } },
    });
    return { removed: true };
  }
}
