import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole, UserStatus } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const createContext = (role?: UserRole): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: role
            ? {
                id: 1,
                email: 'sv1@gmail.com',
                fullName: 'Test',
                studentCode: null,
                avatarUrl: null,
                role,
                status: UserStatus.active,
              }
            : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  it('allows access when user role matches required roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([UserRole.teacher]),
    } as unknown as Reflector;

    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createContext(UserRole.teacher))).toBe(true);
  });

  it('blocks student accessing teacher-only route with 403 ForbiddenException', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([UserRole.teacher]),
    } as unknown as Reflector;

    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(createContext(UserRole.student))).toThrow(
      ForbiddenException,
    );
  });
});
