import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  ParseUUIDPipe,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserRole } from '@prisma/client';
import type { Response } from 'express';
import { createReadStream } from 'node:fs';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { OptionalAuthGuard } from '../auth/guards/optional-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CreatePracticeMaterialDto } from './dto/create-practice-material.dto.js';
import { AssignMaterialClassDto } from './dto/assign-material-class.dto.js';
import { GrantFileAccessDto } from './dto/grant-file-access.dto.js';
import {
  PracticeMaterialsService,
  UploadedDocument,
} from './practice-materials.service.js';

@Controller('practice-materials')
export class PracticeMaterialsController {
  constructor(
    private readonly practiceMaterialsService: PracticeMaterialsService,
  ) {}

  @Get()
  list() {
    return this.practiceMaterialsService.listPublished();
  }

  @Get('purchased')
  @Header('Cache-Control', 'private, no-store')
  @UseGuards(AuthGuard)
  listPurchased(@CurrentUser() user: AuthenticatedUser) {
    return this.practiceMaterialsService.listPurchased(user.id);
  }

  @Get(':id')
  get(@Param('id', new ParseUUIDPipe()) materialId: string) {
    return this.practiceMaterialsService.getPublished(materialId);
  }

  @Get(':id/file')
  @UseGuards(OptionalAuthGuard)
  async download(
    @Param('id', new ParseUUIDPipe()) materialId: string,
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const file = await this.practiceMaterialsService.getDownload(
      materialId,
      user,
    );
    response.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
    );
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Cache-Control', 'private, no-store');

    return new StreamableFile(createReadStream(file.filePath));
  }

  @Get(':id/access')
  @UseGuards(AuthGuard)
  downloadAccess(
    @Param('id', new ParseUUIDPipe()) materialId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.practiceMaterialsService.canDownload(materialId, user);
  }

  @Get(':id/preview')
  async preview(
    @Param('id', new ParseUUIDPipe()) materialId: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const file = await this.practiceMaterialsService.getPreview(materialId);
    response.setHeader('Content-Disposition', 'inline');
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');

    return new StreamableFile(createReadStream(file.filePath));
  }
}

@Controller('admin/practice-materials')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminPracticeMaterialsController {
  constructor(
    private readonly practiceMaterialsService: PracticeMaterialsService,
  ) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 25 * 1024 * 1024, files: 1 },
    }),
  )
  upload(
    @UploadedFile() file: UploadedDocument | undefined,
    @Body() dto: CreatePracticeMaterialDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.practiceMaterialsService.create(dto, file, admin);
  }

  @Patch(':id/class')
  assignClass(
    @Param('id', new ParseUUIDPipe()) materialId: string,
    @Body() dto: AssignMaterialClassDto,
  ) {
    return this.practiceMaterialsService.assignClass(materialId, dto);
  }

  @Delete(':id')
  delete(@Param('id', new ParseUUIDPipe()) materialId: string) {
    return this.practiceMaterialsService.delete(materialId);
  }

  @Get(':id/grants')
  listGrants(@Param('id', new ParseUUIDPipe()) materialId: string) {
    return this.practiceMaterialsService.listGrants(materialId);
  }

  @Post(':id/grants')
  grantAccess(
    @Param('id', new ParseUUIDPipe()) materialId: string,
    @Body() dto: GrantFileAccessDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.practiceMaterialsService.grantAccess(materialId, dto, admin);
  }

  @Delete(':id/grants/:userId')
  revokeAccess(
    @Param('id', new ParseUUIDPipe()) materialId: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    return this.practiceMaterialsService.revokeAccess(materialId, userId);
  }
}
