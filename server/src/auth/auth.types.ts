import { UserRole } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthenticatedRequest {
  cookies?: Record<string, string>;
  user?: AuthenticatedUser;
}
