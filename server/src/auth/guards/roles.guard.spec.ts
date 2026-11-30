import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../auth.constants.js';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  const handler = () => undefined;
  const controller = class TestController {};
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  beforeAll(() => {
    Reflect.defineMetadata(ROLES_KEY, [UserRole.ADMIN], handler);
  });

  function contextFor(role: UserRole): ExecutionContext {
    return {
      getHandler: () => handler,
      getClass: () => controller,
      switchToHttp: () => ({
        getRequest: () => ({ user: { role } }),
      }),
    } as ExecutionContext;
  }

  it('denies a student on an admin-only route', () => {
    expect(() => guard.canActivate(contextFor(UserRole.STUDENT))).toThrow(
      ForbiddenException,
    );
  });

  it('allows an admin on an admin-only route', () => {
    expect(guard.canActivate(contextFor(UserRole.ADMIN))).toBe(true);
  });
});
