import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service.js';
import { DEFAULT_SESSION_COOKIE_NAME } from '../auth.constants.js';
import { AuthenticatedRequest } from '../auth.types.js';
import { hashSessionToken } from '../auth.utils.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookieName = this.config.get<string>(
      'SESSION_COOKIE_NAME',
      DEFAULT_SESSION_COOKIE_NAME,
    );
    const token = request.cookies?.[cookieName];

    if (!token) {
      throw new UnauthorizedException('Authentication is required');
    }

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

    if (!session) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

    request.user = {
      ...session.user,
    };
    return true;
  }
}
