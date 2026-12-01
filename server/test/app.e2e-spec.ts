import { INestApplication, ValidationPipe } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import request from 'supertest';
import { App } from 'supertest/types.js';
import cookieParser from 'cookie-parser';
import { access, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
  const admin = {
    ...student,
    id: '00000000-0000-4000-8000-000000000004',
    email: 'admin@example.test',
    name: 'Test Admin',
    role: UserRole.ADMIN,
  };
  const registeredUsers = new Map<string, typeof student>();
  const paidMaterialId = '00000000-0000-4000-8000-000000000003';
  const schoolClassId = '55555555-5555-4555-8555-555555555555';
  const mathSubjectId = '11111111-1111-4111-8111-111111111111';
  let activeFileGrant = false;
  let subjectUsageCount = 0;
  let schoolClasses: Array<{
    id: string;
    name: string;
    sortOrder: number;
    normalizedName: string;
  }> = [];
  let classSubjectAssignments: Array<{ classId: string; subjectId: string }> =
    [];
  const originalStorageDirectory = process.env.PRIVATE_STORAGE_DIR;
  let testStorageDirectory: string;
  const prismaMock = {
    user: {
      findMany: vi.fn(async () => [student, admin]),
      findUnique: vi.fn(
        async ({ where }: { where: { email?: string; id?: string } }) => {
          const registered = where.email
            ? registeredUsers.get(where.email)
            : [...registeredUsers.values()].find(
                (user) => user.id === where.id,
              );
          if (registered) {
            return registered;
          }
          if (where.email === student.email || where.id === student.id) {
            return student;
          }
          if (where.email === admin.email || where.id === admin.id) {
            return admin;
          }
          return null;
        },
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            email: string;
            name: string;
            passwordHash: string;
            role: UserRole;
          };
        }) => {
          const user = {
            ...student,
            ...data,
            id: '00000000-0000-4000-8000-000000000002',
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          registeredUsers.set(user.email, user);
          return user;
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
          const user =
            [...registeredUsers.values()].find(
              (registered) => registered.id === session.userId,
            ) ?? (session.userId === admin.id ? admin : student);
          return {
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
            },
          };
        },
      ),
      deleteMany: vi.fn(async ({ where }: { where: { tokenHash: string } }) => {
        const deleted = sessions.delete(where.tokenHash);
        return { count: deleted ? 1 : 0 };
      }),
    },
    practiceMaterial: {
      findMany: vi.fn(
        async ({
          where,
        }: {
          where?: { accessGrants?: { some?: { userId?: string } } };
        } = {}) => {
          if (
            where?.accessGrants?.some?.userId === student.id &&
            activeFileGrant
          ) {
            return [
              {
                id: paidMaterialId,
                title: 'Paid Test Material',
                description: null,
                subject: 'Toán Học',
                priceType: 'PAID',
                priceVnd: 5000,
                createdAt: new Date(),
                storedFile: {
                  originalName: 'paid-test.pdf',
                  mimeType: 'application/pdf',
                },
              },
            ];
          }
          return [];
        },
      ),
      findFirst: vi.fn(async ({ where }: { where: { id?: string } }) =>
        where.id === paidMaterialId
          ? {
              id: paidMaterialId,
              priceType: 'PAID',
              storedFile: {
                status: 'READY',
                objectKey: 'private-test-file.pdf',
                originalName: 'paid-test.pdf',
                mimeType: 'application/pdf',
              },
            }
          : null,
      ),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
        where.id === paidMaterialId
          ? {
              id: paidMaterialId,
              storedFileId: '00000000-0000-4000-8000-000000000005',
              storedFile: {
                objectKey: 'private-test-file.pdf',
                _count: { documentJobs: 0, onlineExams: 0 },
              },
            }
          : null,
      ),
      delete: vi.fn(async () => ({ id: paidMaterialId })),
      count: vi.fn(async () => subjectUsageCount),
      update: vi.fn(
        async ({ data }: { data: { classId: string } }) => ({
          id: paidMaterialId,
          classId: data.classId,
        }),
      ),
    },
    storedFile: {
      delete: vi.fn(async () => ({
        id: '00000000-0000-4000-8000-000000000005',
      })),
    },
    $transaction: vi.fn(
      async (
        callback: (transaction: {
          practiceMaterial: {
            delete: (args: { where: { id: string } }) => Promise<unknown>;
          };
          storedFile: {
            delete: (args: { where: { id: string } }) => Promise<unknown>;
          };
        }) => Promise<unknown>,
      ) =>
        callback({
          practiceMaterial: { delete: vi.fn(async () => ({})) },
          storedFile: { delete: vi.fn(async () => ({})) },
        }),
    ),
    fileAccessGrant: {
      findFirst: vi.fn(async () =>
        activeFileGrant ? { id: '00000000-0000-4000-8000-000000000006' } : null,
      ),
      findMany: vi.fn(async () =>
        activeFileGrant
          ? [
              {
                userId: student.id,
                reason: 'Admin xác nhận giao dịch',
                expiresAt: null,
                createdAt: new Date(),
                user: {
                  name: student.name,
                  email: student.email,
                  role: student.role,
                },
              },
            ]
          : [],
      ),
      upsert: vi.fn(async () => {
        activeFileGrant = true;
        return {
          userId: student.id,
          reason: 'Admin xác nhận giao dịch',
          expiresAt: null,
          createdAt: new Date(),
        };
      }),
      updateMany: vi.fn(async () => {
        const count = activeFileGrant ? 1 : 0;
        activeFileGrant = false;
        return { count };
      }),
    },
    subject: {
      findMany: vi.fn(async () => [
        {
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Toán Học',
          sortOrder: 10,
        },
        {
          id: '22222222-2222-4222-8222-222222222222',
          name: 'Hóa Học',
          sortOrder: 20,
        },
        {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Tiếng Anh',
          sortOrder: 30,
        },
        {
          id: '44444444-4444-4444-8444-444444444444',
          name: 'Vật Lí',
          sortOrder: 40,
        },
      ]),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where?: { normalizedName?: string };
        } = {}) => {
          if (where?.normalizedName) {
            const subjects: Record<
              string,
              { id: string; name: string }
            > = {
              'toan hoc': {
                id: '11111111-1111-4111-8111-111111111111',
                name: 'Toán Học',
              },
              'hoa hoc': {
                id: '22222222-2222-4222-8222-222222222222',
                name: 'Hóa Học',
              },
              'tieng anh': {
                id: '33333333-3333-4333-8333-333333333333',
                name: 'Tiếng Anh',
              },
              'vat li': {
                id: '44444444-4444-4444-8444-444444444444',
                name: 'Vật Lí',
              },
            };
            return subjects[where.normalizedName] ?? null;
          }
          return { sortOrder: 30 };
        },
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: { name: string; sortOrder: number };
        }) => ({
          id: '55555555-5555-4555-8555-555555555555',
          name: data.name,
          sortOrder: data.sortOrder,
        }),
      ),
      findUnique: vi.fn(
        async ({ where }: { where: { id: string } }) => {
          const subject = [
            {
              id: '11111111-1111-4111-8111-111111111111',
              name: 'Toán Học',
              sortOrder: 10,
              isActive: true,
            },
            {
              id: '22222222-2222-4222-8222-222222222222',
              name: 'Hóa Học',
              sortOrder: 20,
              isActive: true,
            },
            {
              id: '33333333-3333-4333-8333-333333333333',
              name: 'Tiếng Anh',
              sortOrder: 30,
              isActive: true,
            },
            {
              id: '44444444-4444-4444-8444-444444444444',
              name: 'Vật Lí',
              sortOrder: 40,
              isActive: true,
            },
          ].find((item) => item.id === where.id);
          return subject ?? null;
        },
      ),
      delete: vi.fn(async () => ({
        id: '22222222-2222-4222-8222-222222222222',
      })),
    },
    schoolClass: {
      findMany: vi.fn(async () =>
        schoolClasses.map((schoolClass) => ({
          id: schoolClass.id,
          name: schoolClass.name,
          sortOrder: schoolClass.sortOrder,
          subjects: classSubjectAssignments
            .filter((assignment) => assignment.classId === schoolClass.id)
            .map((assignment) => ({
              subject: {
                id: assignment.subjectId,
                name: assignment.subjectId === mathSubjectId ? 'Toán Học' : 'Hóa Học',
                sortOrder: assignment.subjectId === mathSubjectId ? 10 : 20,
              },
            })),
        })),
      ),
      findFirst: vi.fn(async () => ({
        sortOrder: schoolClasses[schoolClasses.length - 1]?.sortOrder ?? 0,
      })),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const schoolClass = schoolClasses.find(
          (item) => item.id === where.id,
        );
        return schoolClass
          ? { id: schoolClass.id, name: schoolClass.name }
          : null;
      }),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            name: string;
            normalizedName: string;
            sortOrder: number;
          };
        }) => {
          const schoolClass = { id: schoolClassId, ...data };
          schoolClasses.push(schoolClass);
          return {
            id: schoolClass.id,
            name: schoolClass.name,
            sortOrder: schoolClass.sortOrder,
          };
        },
      ),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        schoolClasses = schoolClasses.filter(
          (schoolClass) => schoolClass.id !== where.id,
        );
        classSubjectAssignments = classSubjectAssignments.filter(
          (assignment) => assignment.classId !== where.id,
        );
        return { id: where.id };
      }),
    },
    classSubject: {
      count: vi.fn(
        async ({ where }: { where: { subjectId: string } }) =>
          classSubjectAssignments.filter(
            (assignment) => assignment.subjectId === where.subjectId,
          ).length,
      ),
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: { classId_subjectId: { classId: string; subjectId: string } };
        }) => {
          const { classId, subjectId } = where.classId_subjectId;
          const assignment = classSubjectAssignments.find(
            (item) => item.classId === classId && item.subjectId === subjectId,
          );
          return assignment
            ? {
                ...assignment,
                subject: {
                  name: subjectId === mathSubjectId ? 'Toán Học' : 'Hóa Học',
                },
              }
            : null;
        },
      ),
      upsert: vi.fn(
        async ({
          create,
        }: {
          create: { classId: string; subjectId: string };
        }) => {
          if (
            !classSubjectAssignments.some(
              (item) =>
                item.classId === create.classId &&
                item.subjectId === create.subjectId,
            )
          ) {
            classSubjectAssignments.push(create);
          }
          return create;
        },
      ),
      delete: vi.fn(
        async ({
          where,
        }: {
          where: { classId_subjectId: { classId: string; subjectId: string } };
        }) => {
          const { classId, subjectId } = where.classId_subjectId;
          classSubjectAssignments = classSubjectAssignments.filter(
            (item) => item.classId !== classId || item.subjectId !== subjectId,
          );
          return { classId, subjectId };
        },
      ),
    },
    cart: {
      findUnique: vi.fn(async () => null),
    },
  };

  beforeAll(async () => {
    student.passwordHash = await argon2.hash('correct-test-password');
    admin.passwordHash = await argon2.hash('correct-admin-password');
    testStorageDirectory = await mkdtemp(
      join(tmpdir(), 'hstudy-practice-materials-'),
    );
    process.env.PRIVATE_STORAGE_DIR = testStorageDirectory;
    await writeFile(
      join(testStorageDirectory, 'private-test-file.pdf'),
      Buffer.from('%PDF-test-content'),
    );
    const moduleBuilder = Test.createTestingModule({
      imports: [AppModule],
    });

    moduleBuilder.overrideProvider(PrismaService).useValue(prismaMock);
    const configuredModule: TestingModule = await moduleBuilder.compile();
    app = configuredModule.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    sessions.clear();
    registeredUsers.clear();
    activeFileGrant = false;
    subjectUsageCount = 0;
    schoolClasses = [];
    classSubjectAssignments = [];
  });

  afterAll(async () => {
    await app.close();
    if (originalStorageDirectory === undefined) {
      delete process.env.PRIVATE_STORAGE_DIR;
    } else {
      process.env.PRIVATE_STORAGE_DIR = originalStorageDirectory;
    }
    await rm(testStorageDirectory, { recursive: true, force: true });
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

  it('registers new accounts as students and starts an authenticated session', async () => {
    const agent = request.agent(app.getHttpServer());

    await agent
      .post('/api/auth/register')
      .send({
        name: 'New Student',
        email: 'new-student@example.test',
        password: 'a-secure-test-password',
      })
      .expect(201)
      .expect('set-cookie', /HttpOnly/i)
      .expect(({ body }) => {
        expect(body.user.role).toBe(UserRole.STUDENT);
        expect(body.user.passwordHash).toBeUndefined();
      });

    await agent
      .get('/api/auth/me')
      .expect(200)
      .expect(({ body }) => {
        expect(body.user.email).toBe('new-student@example.test');
        expect(body.user.role).toBe(UserRole.STUDENT);
      });
  });

  it('rejects attempts to select a privileged role during registration', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Untrusted User',
        email: 'untrusted@example.test',
        password: 'a-secure-test-password',
        role: UserRole.ADMIN,
      })
      .expect(400);
  });

  it('allows anonymous access to the published practice-material listing', async () => {
    await request(app.getHttpServer())
      .get('/api/practice-materials')
      .expect(200)
      .expect([]);
  });

  it('lists subjects publicly and allows only an Admin to add a subject', async () => {
    await request(app.getHttpServer())
      .get('/api/subjects')
      .expect(200)
      .expect(({ body }) => {
        expect(body.map((subject: { name: string }) => subject.name)).toEqual([
          'Toán Học',
          'Hóa Học',
          'Tiếng Anh',
          'Vật Lí',
        ]);
      });

    const studentAgent = request.agent(app.getHttpServer());
    await studentAgent
      .post('/api/auth/login')
      .send({ email: student.email, password: 'correct-test-password' })
      .expect(200);
    await studentAgent
      .post('/api/admin/subjects')
      .send({ name: 'Sinh Học' })
      .expect(403);
    await studentAgent
      .delete('/api/admin/subjects/22222222-2222-4222-8222-222222222222')
      .expect(403);

    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'correct-admin-password' })
      .expect(200);
    await adminAgent
      .post('/api/admin/subjects')
      .send({ name: 'Sinh Học' })
      .expect(201)
      .expect(({ body }) => {
        expect(body.name).toBe('Sinh Học');
        expect(body.normalizedName).toBeUndefined();
      });
    await adminAgent
      .delete('/api/admin/subjects/22222222-2222-4222-8222-222222222222')
      .expect(200)
      .expect({ deleted: true });

    subjectUsageCount = 2;
    await adminAgent
      .delete('/api/admin/subjects/44444444-4444-4444-8444-444444444444')
      .expect(409);
  });

  it('lets Admins create classes and manage the subjects shown for each class', async () => {
    await request(app.getHttpServer()).get('/api/classes').expect(200, []);

    const studentAgent = request.agent(app.getHttpServer());
    await studentAgent
      .post('/api/auth/login')
      .send({ email: student.email, password: 'correct-test-password' })
      .expect(200);
    await studentAgent
      .post('/api/admin/classes')
      .send({ name: 'Lớp 10' })
      .expect(403);

    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'correct-admin-password' })
      .expect(200);
    await adminAgent
      .post('/api/admin/classes')
      .send({ name: 'Lớp 10' })
      .expect(201)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          id: schoolClassId,
          name: 'Lớp 10',
        });
      });
    await adminAgent
      .post(`/api/admin/classes/${schoolClassId}/subjects`)
      .send({ subjectId: mathSubjectId })
      .expect(201)
      .expect(({ body }) => {
        expect(body.subject.name).toBe('Toán Học');
      });
    await request(app.getHttpServer())
      .get('/api/classes')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual([
          {
            id: schoolClassId,
            name: 'Lớp 10',
            sortOrder: 10,
            subjects: [
              {
                id: mathSubjectId,
                name: 'Toán Học',
                sortOrder: 10,
              },
            ],
          },
        ]);
      });
    await adminAgent
      .delete(`/api/admin/classes/${schoolClassId}`)
      .expect(200)
      .expect({ deleted: true });
  });

  it('requires an authenticated account to read a cart', async () => {
    await request(app.getHttpServer()).get('/api/cart').expect(401);
  });

  it('requires authentication to list purchased practice materials', async () => {
    await request(app.getHttpServer())
      .get('/api/practice-materials/purchased')
      .expect(401);
  });

  it('denies practice-material upload to students on the backend', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({
        email: student.email,
        password: 'correct-test-password',
      })
      .expect(200);

    await agent.post('/api/admin/practice-materials').expect(403);
  });

  it('rejects uploads for subjects outside the active catalog', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({
        email: admin.email,
        password: 'correct-admin-password',
      })
      .expect(200);

    await agent
      .post('/api/admin/practice-materials')
      .field('title', 'Unsupported subject')
      .field('subject', 'Vật Lý')
      .field('classId', '55555555-5555-4555-8555-555555555555')
      .field('priceType', 'FREE')
      .attach('file', Buffer.from('%PDF-1.7\n'), {
        filename: 'test.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
  });

  it('rejects an upload when its subject is not assigned to the selected class', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({
        email: admin.email,
        password: 'correct-admin-password',
      })
      .expect(200);

    await agent
      .post('/api/admin/practice-materials')
      .field('title', 'Class-specific material')
      .field('subject', 'Toán Học')
      .field('classId', schoolClassId)
      .field('priceType', 'FREE')
      .attach('file', Buffer.from('%PDF-1.7\n'), {
        filename: 'test.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
  });

  it('denies practice-material deletion to students on the backend', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({
        email: student.email,
        password: 'correct-test-password',
      })
      .expect(200);

    await agent
      .delete(`/api/admin/practice-materials/${paidMaterialId}`)
      .expect(403);
  });

  it('does not disclose paid files to anonymous visitors', async () => {
    await request(app.getHttpServer())
      .get(`/api/practice-materials/${paidMaterialId}/file`)
      .expect(401);
  });

  it('denies paid-file access to students without an access grant', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({
        email: student.email,
        password: 'correct-test-password',
      })
      .expect(200);

    await agent
      .get(`/api/practice-materials/${paidMaterialId}/file`)
      .expect(403);
  });

  it('reports the paid-download grant state to an authenticated student', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({
        email: student.email,
        password: 'correct-test-password',
      })
      .expect(200);

    await agent
      .get(`/api/practice-materials/${paidMaterialId}/access`)
      .expect(200)
      .expect({ canDownload: false });
    await agent
      .get('/api/practice-materials/purchased')
      .expect(200)
      .expect([]);
  });

  it('allows a student to download a paid material after an Admin grants access', async () => {
    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/auth/login')
      .send({
        email: admin.email,
        password: 'correct-admin-password',
      })
      .expect(200);

    await adminAgent
      .post(`/api/admin/practice-materials/${paidMaterialId}/grants`)
      .send({ userId: student.id })
      .expect(201);
    await adminAgent
      .get(`/api/admin/practice-materials/${paidMaterialId}/grants`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(1);
        expect(body[0].user.email).toBe(student.email);
      });

    const studentAgent = request.agent(app.getHttpServer());
    await studentAgent
      .post('/api/auth/login')
      .send({
        email: student.email,
        password: 'correct-test-password',
      })
      .expect(200);

    await studentAgent
      .get(`/api/practice-materials/${paidMaterialId}/access`)
      .expect(200)
      .expect({ canDownload: true });
    await studentAgent
      .get('/api/practice-materials/purchased')
      .expect(200)
      .expect('Cache-Control', 'private, no-store')
      .expect(({ body }) => {
        expect(body).toHaveLength(1);
        expect(body[0].id).toBe(paidMaterialId);
        expect(body[0].title).toBe('Paid Test Material');
        expect(body[0].answerKey).toBeUndefined();
      });
    await adminAgent
      .get('/api/practice-materials/purchased')
      .expect(200)
      .expect([]);

    await studentAgent
      .get(`/api/practice-materials/${paidMaterialId}/file`)
      .expect(200)
      .expect('Content-Type', 'application/pdf')
      .expect('Content-Disposition', /attachment/);

    await adminAgent
      .delete(`/api/admin/practice-materials/${paidMaterialId}/grants/${student.id}`)
      .expect(200)
      .expect({ revoked: true });
    await studentAgent
      .get(`/api/practice-materials/${paidMaterialId}/access`)
      .expect(200)
      .expect({ canDownload: false });
    await studentAgent
      .get('/api/practice-materials/purchased')
      .expect(200)
      .expect([]);
  });

  it('denies students the Admin-only paid-access grant endpoint', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({
        email: student.email,
        password: 'correct-test-password',
      })
      .expect(200);

    await agent
      .post(`/api/admin/practice-materials/${paidMaterialId}/grants`)
      .send({ userId: student.id })
      .expect(403);
  });

  it('serves the paid-material preview without a login', async () => {
    await request(app.getHttpServer())
      .get(`/api/practice-materials/${paidMaterialId}/preview`)
      .expect(200)
      .expect('Content-Type', 'application/pdf')
      .expect('Content-Disposition', 'inline');
  });

  it('allows an Admin to delete a material and removes its unreferenced file', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({
        email: admin.email,
        password: 'correct-admin-password',
      })
      .expect(200);

    await agent
      .delete(`/api/admin/practice-materials/${paidMaterialId}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual({ deleted: true, storedFileDeleted: true });
      });

    await expect(
      access(join(testStorageDirectory, 'private-test-file.pdf')),
    ).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
