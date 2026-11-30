import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaClient, UserRole } from '@prisma/client';

async function bootstrapAdmin(): Promise<void> {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || 'H-STUDY Admin';

  if (!email || !password) {
    throw new Error(
      'Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD in the environment before running this command',
    );
  }
  if (password.length < 14) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be at least 14 characters');
  }

  const prisma = new PrismaClient();
  try {
    const existingAdmin = await prisma.user.findFirst({
      where: { role: UserRole.ADMIN },
      select: { id: true },
    });
    if (existingAdmin) {
      throw new Error(
        'An admin account already exists; bootstrap is one-time only',
      );
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });
    await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: UserRole.ADMIN,
      },
    });

    console.info(`Bootstrap admin created for ${email}`);
  } finally {
    await prisma.$disconnect();
  }
}

bootstrapAdmin().catch((error: unknown) => {
  console.error(
    'Admin bootstrap failed:',
    error instanceof Error ? error.message : 'Unknown error',
  );
  process.exitCode = 1;
});
