import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, UserRole } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service.js';
import { hashSessionToken } from './auth.utils.js';
import { AuthenticatedUser } from './auth.types.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async login(
    email: string,
    password: string,
  ): Promise<{ token: string; user: AuthenticatedUser; maxAgeMs: number }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (
      !user ||
      !user.isActive ||
      !(await argon2.verify(user.passwordHash, password))
    ) {
      throw new UnauthorizedException('Email or password is incorrect');
    }

    return this.createSession(user);
  }

  async register(
    dto: RegisterDto,
  ): Promise<{ token: string; user: AuthenticatedUser; maxAgeMs: number }> {
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    let user: {
      id: string;
      email: string;
      name: string;
      role: UserRole;
      passwordHash: string;
    };
    try {
      user = await this.prisma.user.create({
        data: {
          email,
          name: dto.name.trim(),
          passwordHash,
          role: UserRole.STUDENT,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }

    return this.createSession(user);
  }

  async logout(token?: string): Promise<void> {
    if (!token) {
      return;
    }

    await this.prisma.userSession.deleteMany({
      where: { tokenHash: hashSessionToken(token) },
    });
  }

  async getCurrentUser(userId: string): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId, isActive: true },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!user) {
      throw new UnauthorizedException('Account is unavailable');
    }

    return user;
  }

  async findUserForSessionToken(
    token: string,
  ): Promise<AuthenticatedUser | null> {
    const session = await this.prisma.userSession.findFirst({
      where: {
        tokenHash: hashSessionToken(token),
        expiresAt: { gt: new Date() },
        user: { isActive: true },
      },
      select: {
        user: {
          select: { id: true, email: true, name: true, role: true },
        },
      },
    });

    return session?.user ?? null;
  }

  private async createSession(user: {
    id: string;
    email: string;
    name: string;
    role: AuthenticatedUser['role'];
  }): Promise<{ token: string; user: AuthenticatedUser; maxAgeMs: number }> {
    const ttlHours = Number(this.config.get('SESSION_TTL_HOURS', '8'));
    if (!Number.isFinite(ttlHours) || ttlHours <= 0 || ttlHours > 24 * 30) {
      throw new Error(
        'SESSION_TTL_HOURS must be a positive value no greater than 720',
      );
    }

    const token = randomBytes(32).toString('base64url');
    const maxAgeMs = ttlHours * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + maxAgeMs);

    await this.prisma.userSession.create({
      data: {
        tokenHash: hashSessionToken(token),
        userId: user.id,
        expiresAt,
      },
    });

    return {
      token,
      maxAgeMs,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }
}
