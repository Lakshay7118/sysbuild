/// <reference types="node" />
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL || 'lakshyamehra321@gmail.com';
  const password = process.env.SUPER_ADMIN_PASSWORD || '1234567891011';
  const firstName = process.env.SUPER_ADMIN_FIRST_NAME || 'Lakshya';
  const lastName = process.env.SUPER_ADMIN_LAST_NAME || 'Mehra';

  if (!password || password.length < 12) {
    throw new Error('Set SUPER_ADMIN_PASSWORD in backend/.env with at least 12 characters before running this seed.');
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  const existingRole = await prisma.role.findFirst({
    where: { tenantId: null, slug: 'super-admin' },
  });

  if (existingRole) {
    await prisma.role.update({
      where: { id: existingRole.id },
      data: {
        name: 'Super Admin',
        description: 'Platform-wide super administrator',
        permissions: ['*'],
        isSystem: true,
      },
    });
  } else {
    await prisma.role.create({
      data: {
        tenantId: null,
        name: 'Super Admin',
        slug: 'super-admin',
        description: 'Platform-wide super administrator',
        permissions: ['*'],
        isSystem: true,
      },
    });
  }

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      firstName,
      lastName,
      isSuperAdmin: true,
      isEmailVerified: true,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      status: 'active',
    },
    create: {
      email,
      passwordHash,
      firstName,
      lastName,
      isSuperAdmin: true,
      isEmailVerified: true,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      status: 'active',
    },
  });

  console.log(`Super admin ready: ${user.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
