import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service.js';
import { DEFAULT_SESSION_COOKIE_NAME } from '../auth.constants.js';
import { AuthenticatedRequest } from '../auth.types.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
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

    const user = await this.authService.findUserForSessionToken(token);

    if (!user) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

    request.user = user;
    return true;
  }
}
