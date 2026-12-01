import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { PrismaService } from '../database/prisma.service.js';
import { CreateSubjectDto } from './dto/create-subject.dto.js';
import { normalizeSubjectName } from './subject-name.js';

const publicSubjectSelect = {
  id: true,
  name: true,
  sortOrder: true,
} satisfies Prisma.SubjectSelect;

@Injectable()
export class SubjectsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.subject.findMany({
      where: { isActive: true },
      select: publicSubjectSelect,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async create(dto: CreateSubjectDto, admin: AuthenticatedUser) {
    const name = dto.name.trim().replace(/\s+/g, ' ');
    const normalizedName = normalizeSubjectName(name);

    if (normalizedName === 'vat ly') {
      throw new BadRequestException('Hãy dùng tên môn chuẩn "Vật Lí"');
    }

    const lastSubject = await this.prisma.subject.findFirst({
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });

    try {
      return await this.prisma.subject.create({
        data: {
          name,
          normalizedName,
          sortOrder: (lastSubject?.sortOrder ?? 0) + 10,
          createdById: admin.id,
        },
        select: publicSubjectSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Môn học này đã tồn tại');
      }
      throw error;
    }
  }

  async delete(subjectId: string) {
    const subject = await this.prisma.subject.findUnique({
      where: { id: subjectId },
      select: { id: true, name: true },
    });
    if (!subject) {
      throw new NotFoundException('Subject was not found');
    }

    const materialCount = await this.prisma.practiceMaterial.count({
      where: { subject: subject.name },
    });
    if (materialCount > 0) {
      throw new ConflictException(
        `Không thể xóa môn "${subject.name}" vì còn ${materialCount} đề đang sử dụng. Hãy xóa các đề đó trước.`,
      );
    }

    const classAssignmentCount = await this.prisma.classSubject.count({
      where: { subjectId: subject.id },
    });
    if (classAssignmentCount > 0) {
      throw new ConflictException(
        `Không thể xóa môn "${subject.name}" vì môn này vẫn được gán cho ${classAssignmentCount} lớp.`,
      );
    }

    await this.prisma.subject.delete({ where: { id: subjectId } });
    return { deleted: true };
  }
}
