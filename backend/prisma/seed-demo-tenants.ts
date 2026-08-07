What's up, customer? Nineteen forty downward Say U pickup best.import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const ALL_PERMISSIONS = [
  'crm:read', 'crm:create', 'crm:update', 'crm:delete',
  'sales:read', 'sales:create', 'sales:update', 'sales:delete',
  'projects:read', 'projects:create', 'projects:update', 'projects:delete',
  'hr:read', 'hr:create', 'hr:update', 'hr:delete',
  'finance:read', 'finance:create', 'finance:update', 'finance:delete',
  'inventory:read', 'inventory:create', 'inventory:update', 'inventory:delete',
  'procurement:read', 'procurement:create', 'procurement:update', 'procurement:delete', 'procurement:approve',
  'site-ops:read', 'site-ops:create', 'site-ops:update', 'site-ops:delete',
  'planning:read', 'planning:create', 'planning:update', 'planning:delete',
  'documents:read', 'documents:create', 'documents:update', 'documents:delete', 'documents:approve',
  'admin:read', 'admin:create', 'admin:update', 'admin:delete', 'admin:manage-users', 'admin:view-audit', 'admin:settings',
  'resources:read', 'resources:create', 'resources:update', 'resources:delete',
];

const DEMO_PASSWORD = process.env.DEMO_COMPANY_PASSWORD || 'DemoAdmin@12345';

const DEMO_COMPANIES = [
  {
    name: 'Vortex Cubes CRM',
    slug: 'vortex-cubes',
    domain: 'vortexcubes.demo',
    subscriptionTier: 'enterprise',
    admin: {
      email: 'admin@vortexcubes.demo',
      firstName: 'Vortex',
      lastName: 'Admin',
      phone: '+91 90000 10001',
    },
  },
  {
    name: 'TaskFlow Suite',
    slug: 'taskflow-suite',
    domain: 'taskflow.demo',
    subscriptionTier: 'pro',
    admin: {
      email: 'admin@taskflow.demo',
      firstName: 'TaskFlow',
      lastName: 'Admin',
      phone: '+91 90000 10002',
    },
  },
  {
    name: 'BuildCore Contractors',
    slug: 'buildcore-contractors',
    domain: 'buildcore.demo',
    subscriptionTier: 'enterprise',
    admin: {
      email: 'admin@buildcore.demo',
      firstName: 'BuildCore',
      lastName: 'Admin',
      phone: '+91 90000 10003',
    },
  },
];

async function seedCompany(company: typeof DEMO_COMPANIES[number], passwordHash: string) {
  const tenant = await prisma.tenant.upsert({
    where: { slug: company.slug },
    update: {
      name: company.name,
      domain: company.domain,
      subscriptionTier: company.subscriptionTier,
      isActive: true,
      trialConverted: true,
      trialStartDate: new Date(),
      trialEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      settings: {
        demo: true,
        modules: ['dashboard', 'crm', 'projects', 'documents', 'hr', 'finance', 'procurement', 'resources'],
      },
      branding: {
        primaryColor: '#0F4C81',
        accentColor: '#14B8A6',
      },
    },
    create: {
      name: company.name,
      slug: company.slug,
      domain: company.domain,
      subscriptionTier: company.subscriptionTier,
      isActive: true,
      trialConverted: true,
      trialStartDate: new Date(),
      trialEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      settings: {
        demo: true,
        modules: ['dashboard', 'crm', 'projects', 'documents', 'hr', 'finance', 'procurement', 'resources'],
      },
      branding: {
        primaryColor: '#0F4C81',
        accentColor: '#14B8A6',
      },
    },
  });

  const adminRole = await prisma.role.upsert({
    where: { tenantId_slug: { tenantId: tenant.id, slug: 'company-admin' } },
    update: {
      name: 'Company Admin',
      description: 'Demo company administrator',
      permissions: ALL_PERMISSIONS,
      isSystem: true,
    },
    create: {
      tenantId: tenant.id,
      name: 'Company Admin',
      slug: 'company-admin',
      description: 'Demo company administrator',
      permissions: ALL_PERMISSIONS,
      isSystem: true,
    },
  });

  await prisma.role.upsert({
    where: { tenantId_slug: { tenantId: tenant.id, slug: 'hr-manager' } },
    update: {
      permissions: ['hr:read', 'hr:create', 'hr:update', 'hr:delete', 'finance:read', 'documents:read', 'documents:create'],
      isSystem: true,
    },
    create: {
      tenantId: tenant.id,
      name: 'HR Manager',
      slug: 'hr-manager',
      description: 'Demo HR manager role',
      permissions: ['hr:read', 'hr:create', 'hr:update', 'hr:delete', 'finance:read', 'documents:read', 'documents:create'],
      isSystem: true,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: company.admin.email },
    update: {
      passwordHash,
      firstName: company.admin.firstName,
      lastName: company.admin.lastName,
      phone: company.admin.phone,
      isEmailVerified: true,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      isSuperAdmin: false,
      status: 'active',
    },
    create: {
      email: company.admin.email,
      passwordHash,
      firstName: company.admin.firstName,
      lastName: company.admin.lastName,
      phone: company.admin.phone,
      isEmailVerified: true,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      isSuperAdmin: false,
      status: 'active',
    },
  });

  await prisma.tenantUser.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: user.id } },
    update: {
      roleId: adminRole.id,
      status: 'active',
      joinedAt: new Date(),
    },
    create: {
      tenantId: tenant.id,
      userId: user.id,
      roleId: adminRole.id,
      status: 'active',
      joinedAt: new Date(),
    },
  });

  return { tenant, user };
}

async function main() {
  const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });
  const seeded = [];

  for (const company of DEMO_COMPANIES) {
    seeded.push(await seedCompany(company, passwordHash));
  }

  console.log('Demo tenant companies ready:');
  for (const item of seeded) {
    console.log(`- ${item.tenant.name}: /${item.tenant.slug}`);
    console.log(`  Login: ${item.user.email}`);
  }
  console.log(`Password for all demo company admins: ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
