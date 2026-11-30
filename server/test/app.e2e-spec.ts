import { INestApplication } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import request from 'supertest';
import { App } from 'supertest/types.js';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';

describe('Backend foundation (e2e)', () => {
  let app: INestApplication<App>;
  const sessions = new Map<
    string,
    { tokenHash: string; userId: string; expiresAt: Date }
  >();
  const student = {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'student@example.test',
    name: 'Test Student',
    role: UserRole.STUDENT,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    passwordHash: '',
  };
  const prismaMock = {
    user: {
      findUnique: vi.fn(
        async ({ where }: { where: { email?: string; id?: string } }) => {
          if (where.email === student.email || where.id === student.id) {
            return student;
          }
          return null;
        },
      ),
    },
    userSession: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: { tokenHash: string; userId: string; expiresAt: Date };
        }) => {
          sessions.set(data.tokenHash, data);
          return data;
        },
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: { tokenHash: string; expiresAt: { gt: Date } };
        }) => {
          const session = sessions.get(where.tokenHash);
          if (!session || session.expiresAt <= where.expiresAt.gt) {
            return null;
          }
          return {
            user: {
              id: student.id,
              email: student.email,
              name: student.name,
              role: student.role,
            },
          };
        },
      ),
      deleteMany: vi.fn(async ({ where }: { where: { tokenHash: string } }) => {
        const deleted = sessions.delete(where.tokenHash);
        return { count: deleted ? 1 : 0 };
      }),
    },
  };

  beforeAll(async () => {
    student.passwordHash = await argon2.hash('correct-test-password');
    const moduleBuilder = Test.createTestingModule({
      imports: [AppModule],
    });

    moduleBuilder.overrideProvider(PrismaService).useValue(prismaMock);
    const configuredModule: TestingModule = await moduleBuilder.compile();
    app = configuredModule.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    await app.init();
  });

  beforeEach(() => {
    sessions.clear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('starts the API without requiring a database connection at boot', async () => {
    await request(app.getHttpServer()).get('/api/users').expect(401);
  });

  it('requires an authenticated session for the current-user endpoint', async () => {
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
  });

  it('does not expose admin account management to unauthenticated callers', async () => {
    await request(app.getHttpServer())
      .post('/api/users')
      .send({
        email: 'student@example.test',
        password: 'a-long-test-password',
        name: 'Student',
        role: 'ADMIN',
      })
      .expect(401);
  });

  it('logs a student in, exposes the current user, and logs out', async () => {
    const agent = request.agent(app.getHttpServer());

    await agent
      .post('/api/auth/login')
      .send({
        email: student.email,
        password: 'correct-test-password',
      })
      .expect(200)
      .expect('set-cookie', /HttpOnly/i);

    await agent
      .get('/api/auth/me')
      .expect(200)
      .expect(({ body }) => {
        expect(body.user.email).toBe(student.email);
        expect(body.user.role).toBe(UserRole.STUDENT);
        expect(body.user.passwordHash).toBeUndefined();
      });

    await agent.get('/api/users').expect(403);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('rejects invalid credentials', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: student.email,
        password: 'incorrect-password',
      })
      .expect(401);
  });
});
