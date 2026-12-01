import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ContentStatus,
  MaterialPriceType,
  Prisma,
  StoredFileStatus,
  UserRole,
} from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, extname, isAbsolute, join, resolve, sep } from 'node:path';
import { AuthenticatedUser } from '../auth/auth.types.js';
import { PrismaService } from '../database/prisma.service.js';
import { normalizeSubjectName } from '../subjects/subject-name.js';
import { CreatePracticeMaterialDto } from './dto/create-practice-material.dto.js';
import { AssignMaterialClassDto } from './dto/assign-material-class.dto.js';
import { GrantFileAccessDto } from './dto/grant-file-access.dto.js';

const PDF_MIME = 'application/pdf';
const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const publicMaterialSelect = {
  id: true,
  title: true,
  description: true,
  subject: true,
  classId: true,
  schoolClass: { select: { name: true } },
  priceType: true,
  priceVnd: true,
  createdAt: true,
  storedFile: {
    select: {
      originalName: true,
      mimeType: true,
    },
  },
} satisfies Prisma.PracticeMaterialSelect;

export interface UploadedDocument {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

@Injectable()
export class PracticeMaterialsService {
  private readonly logger = new Logger(PracticeMaterialsService.name);
  private readonly storageDirectory = resolve(
    process.env.PRIVATE_STORAGE_DIR || join(process.cwd(), 'private-storage'),
  );

  constructor(private readonly prisma: PrismaService) {}

  listPublished() {
    return this.prisma.practiceMaterial.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        storedFile: { status: StoredFileStatus.READY },
      },
      select: publicMaterialSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  listPurchased(userId: string) {
    return this.prisma.practiceMaterial.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        priceType: MaterialPriceType.PAID,
        storedFile: { status: StoredFileStatus.READY },
        accessGrants: {
          some: {
            userId,
            revokedAt: null,
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
        },
      },
      select: publicMaterialSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPublished(materialId: string) {
    const material = await this.prisma.practiceMaterial.findFirst({
      where: {
        id: materialId,
        status: ContentStatus.PUBLISHED,
        storedFile: { status: StoredFileStatus.READY },
      },
      select: publicMaterialSelect,
    });

    if (!material) {
      throw new NotFoundException('Practice material was not found');
    }

    return material;
  }

  async assignClass(
    materialId: string,
    dto: AssignMaterialClassDto,
  ) {
    const material = await this.prisma.practiceMaterial.findUnique({
      where: { id: materialId },
      select: { id: true, subject: true },
    });
    if (!material) {
      throw new NotFoundException('Practice material was not found');
    }

    if (dto.classId === null) {
      return this.prisma.practiceMaterial.update({
        where: { id: materialId },
        data: { classId: null },
        select: publicMaterialSelect,
      });
    }

    const schoolClass = await this.prisma.schoolClass.findUnique({
      where: { id: dto.classId },
      select: { id: true },
    });
    if (!schoolClass) {
      throw new NotFoundException('Class was not found');
    }

    const subject = await this.prisma.subject.findFirst({
      where: {
        normalizedName: normalizeSubjectName(material.subject),
        isActive: true,
      },
      select: { id: true },
    });
    if (!subject) {
      throw new BadRequestException(
        'The material subject is not available in the active catalog',
      );
    }

    const classSubject = await this.prisma.classSubject.findUnique({
      where: {
        classId_subjectId: {
          classId: dto.classId,
          subjectId: subject.id,
        },
      },
      select: { classId: true },
    });
    if (!classSubject) {
      throw new BadRequestException(
        'Assign the material subject to this class before moving the material',
      );
    }

    return this.prisma.practiceMaterial.update({
      where: { id: materialId },
      data: { classId: dto.classId },
      select: publicMaterialSelect,
    });
  }

  async create(
    dto: CreatePracticeMaterialDto,
    file: UploadedDocument | undefined,
    admin: AuthenticatedUser,
  ) {
    if (!file) {
      throw new BadRequestException('A PDF or DOCX file is required');
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('File exceeds the 25 MB upload limit');
    }

    const extension = extname(file.originalname).toLowerCase();
    const mimeType =
      extension === '.pdf'
        ? PDF_MIME
        : extension === '.docx'
          ? DOCX_MIME
          : null;

    if (!mimeType || file.mimetype !== mimeType) {
      throw new BadRequestException(
        'Only valid PDF and DOCX files are accepted',
      );
    }
    this.validateFileSignature(extension, file.buffer);

    if (
      dto.priceType === MaterialPriceType.PAID &&
      (!Number.isInteger(dto.priceVnd) || !dto.priceVnd || dto.priceVnd < 1)
    ) {
      throw new BadRequestException(
        'Paid materials require a positive VND price',
      );
    }
    if (
      dto.priceType === MaterialPriceType.FREE &&
      dto.priceVnd !== undefined
    ) {
      throw new BadRequestException('Free materials cannot have a price');
    }

    const subject = await this.prisma.subject.findFirst({
      where: {
        normalizedName: normalizeSubjectName(dto.subject),
        isActive: true,
      },
      select: { id: true, name: true },
    });
    if (!subject) {
      throw new BadRequestException('Choose an active subject from the catalog');
    }
    const classSubject = await this.prisma.classSubject.findUnique({
      where: {
        classId_subjectId: {
          classId: dto.classId,
          subjectId: subject.id,
        },
      },
      select: { classId: true },
    });
    if (!classSubject) {
      throw new BadRequestException(
        'Choose a class where this subject is available',
      );
    }

    const objectKey = `${randomUUID()}${extension}`;
    const storedPath = this.resolveObjectPath(objectKey);
    await mkdir(this.storageDirectory, { recursive: true });
    await writeFile(storedPath, file.buffer, { flag: 'wx', mode: 0o600 });

    try {
      const checksumSha256 = createHash('sha256')
        .update(file.buffer)
        .digest('hex');
      const material = await this.prisma.$transaction(async (transaction) => {
        const storedFile = await transaction.storedFile.create({
          data: {
            objectKey,
            originalName: basename(file.originalname),
            mimeType,
            sizeBytes: BigInt(file.size),
            checksumSha256,
            status: StoredFileStatus.READY,
            uploadedById: admin.id,
          },
        });

        return transaction.practiceMaterial.create({
          data: {
            title: dto.title.trim(),
            description: dto.description?.trim() || null,
            subject: subject.name,
            classId: dto.classId,
            priceType: dto.priceType,
            priceVnd:
              dto.priceType === MaterialPriceType.PAID ? dto.priceVnd : null,
            status: ContentStatus.PUBLISHED,
            storedFileId: storedFile.id,
            createdById: admin.id,
          },
          select: publicMaterialSelect,
        });
      });

      return material;
    } catch (error) {
      try {
        await unlink(storedPath);
      } catch (cleanupError) {
        this.logger.error(
          `Could not remove orphaned upload ${objectKey}`,
          cleanupError instanceof Error ? cleanupError.message : undefined,
        );
      }
      throw error;
    }
  }

  async getDownload(
    materialId: string,
    user?: AuthenticatedUser,
  ): Promise<{ filePath: string; fileName: string; mimeType: string }> {
    const material = await this.prisma.practiceMaterial.findFirst({
      where: {
        id: materialId,
        status: ContentStatus.PUBLISHED,
        storedFile: { status: StoredFileStatus.READY },
      },
      include: { storedFile: true },
    });

    if (!material) {
      throw new NotFoundException('Practice material was not found');
    }

    if (material.priceType === MaterialPriceType.PAID) {
      if (!user) {
        throw new UnauthorizedException(
          'Sign in and obtain access before downloading this material',
        );
      }

      if (user.role !== UserRole.ADMIN) {
        const grant = await this.prisma.fileAccessGrant.findFirst({
          where: {
            userId: user.id,
            practiceMaterialId: materialId,
            revokedAt: null,
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          select: { id: true },
        });

        if (!grant) {
          throw new ForbiddenException(
            'Access must be granted before downloading this material',
          );
        }
      }
    }

    return {
      filePath: this.resolveObjectPath(material.storedFile.objectKey),
      fileName: basename(material.storedFile.originalName),
      mimeType: material.storedFile.mimeType,
    };
  }

  async canDownload(materialId: string, user: AuthenticatedUser) {
    const material = await this.prisma.practiceMaterial.findFirst({
      where: {
        id: materialId,
        status: ContentStatus.PUBLISHED,
        storedFile: { status: StoredFileStatus.READY },
      },
      select: { id: true, priceType: true },
    });

    if (!material) {
      throw new NotFoundException('Practice material was not found');
    }

    if (
      material.priceType === MaterialPriceType.FREE ||
      user.role === UserRole.ADMIN
    ) {
      return { canDownload: true };
    }

    const grant = await this.prisma.fileAccessGrant.findFirst({
      where: {
        userId: user.id,
        practiceMaterialId: materialId,
        revokedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: { id: true },
    });

    return { canDownload: Boolean(grant) };
  }

  async listGrants(materialId: string) {
    const material = await this.prisma.practiceMaterial.findUnique({
      where: { id: materialId },
      select: { id: true },
    });
    if (!material) {
      throw new NotFoundException('Practice material was not found');
    }

    return this.prisma.fileAccessGrant.findMany({
      where: {
        practiceMaterialId: materialId,
        revokedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: {
        userId: true,
        reason: true,
        expiresAt: true,
        createdAt: true,
        user: { select: { name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async grantAccess(
    materialId: string,
    dto: GrantFileAccessDto,
    admin: AuthenticatedUser,
  ) {
    const material = await this.prisma.practiceMaterial.findFirst({
      where: {
        id: materialId,
        status: ContentStatus.PUBLISHED,
        priceType: MaterialPriceType.PAID,
      },
      select: { id: true },
    });
    if (!material) {
      throw new NotFoundException('Paid practice material was not found');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, isActive: true },
    });
    if (!user || !user.isActive) {
      throw new NotFoundException('Active user was not found');
    }

    return this.prisma.fileAccessGrant.upsert({
      where: {
        userId_practiceMaterialId: {
          userId: dto.userId,
          practiceMaterialId: materialId,
        },
      },
      update: {
        grantedById: admin.id,
        reason: dto.reason?.trim() || null,
        expiresAt: null,
        revokedAt: null,
      },
      create: {
        userId: dto.userId,
        practiceMaterialId: materialId,
        grantedById: admin.id,
        reason: dto.reason?.trim() || null,
      },
      select: {
        userId: true,
        reason: true,
        expiresAt: true,
        createdAt: true,
      },
    });
  }

  async revokeAccess(materialId: string, userId: string) {
    const result = await this.prisma.fileAccessGrant.updateMany({
      where: {
        practiceMaterialId: materialId,
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    if (result.count === 0) {
      throw new NotFoundException('Active file access grant was not found');
    }

    return { revoked: true };
  }

  async getPreview(
    materialId: string,
  ): Promise<{ filePath: string; mimeType: string }> {
    const material = await this.prisma.practiceMaterial.findFirst({
      where: {
        id: materialId,
        status: ContentStatus.PUBLISHED,
        storedFile: { status: StoredFileStatus.READY },
      },
      select: {
        storedFile: { select: { objectKey: true, mimeType: true } },
      },
    });

    if (!material) {
      throw new NotFoundException('Practice material was not found');
    }

    return {
      filePath: this.resolveObjectPath(material.storedFile.objectKey),
      mimeType: material.storedFile.mimeType,
    };
  }

  async delete(
    materialId: string,
  ): Promise<{ deleted: true; storedFileDeleted: boolean }> {
    const material = await this.prisma.practiceMaterial.findUnique({
      where: { id: materialId },
      select: {
        id: true,
        storedFileId: true,
        storedFile: {
          select: {
            objectKey: true,
            _count: { select: { documentJobs: true, onlineExams: true } },
          },
        },
      },
    });

    if (!material) {
      throw new NotFoundException('Practice material was not found');
    }

    const canDeleteStoredFile =
      material.storedFile._count.documentJobs === 0 &&
      material.storedFile._count.onlineExams === 0;
    const storedPath = this.resolveObjectPath(material.storedFile.objectKey);

    await this.prisma.$transaction(async (transaction) => {
      await transaction.practiceMaterial.delete({ where: { id: materialId } });
      if (canDeleteStoredFile) {
        await transaction.storedFile.delete({
          where: { id: material.storedFileId },
        });
      }
    });

    if (canDeleteStoredFile) {
      try {
        await unlink(storedPath);
      } catch (error) {
        const code =
          error instanceof Error && 'code' in error ? error.code : undefined;
        if (code !== 'ENOENT') {
          this.logger.error(
            `Practice material ${materialId} was deleted but its private file could not be removed`,
            error instanceof Error ? error.message : undefined,
          );
          throw new InternalServerErrorException(
            'The material was removed, but its stored file could not be cleaned up',
          );
        }
      }
    }

    return { deleted: true, storedFileDeleted: canDeleteStoredFile };
  }

  private validateFileSignature(extension: string, buffer: Buffer): void {
    if (
      extension === '.pdf' &&
      buffer.subarray(0, 5).toString('ascii') !== '%PDF-'
    ) {
      throw new BadRequestException('The uploaded file is not a valid PDF');
    }

    if (
      extension === '.docx' &&
      !buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))
    ) {
      throw new BadRequestException('The uploaded file is not a valid DOCX');
    }
  }

  private resolveObjectPath(objectKey: string): string {
    const filePath = resolve(this.storageDirectory, objectKey);
    const storageRoot = this.storageDirectory.endsWith(sep)
      ? this.storageDirectory
      : `${this.storageDirectory}${sep}`;
    if (
      isAbsolute(objectKey) ||
      !filePath.startsWith(storageRoot) ||
      basename(objectKey) !== objectKey
    ) {
      throw new BadRequestException('Invalid stored file key');
    }
    return filePath;
  }
}
