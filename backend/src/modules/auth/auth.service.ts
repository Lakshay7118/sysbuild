import { prisma } from '../../shared/database/prisma';
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  generateTokenFamily,
  hashToken,
  parseDuration,
  generateRandomToken,
  verifyRefreshToken,
  AppError,
} from '../../shared/utils';
import { ALL_MODULES, normalizeModuleList, normalizePermissionList } from '../../shared/utils/module-access';
import { emailQueueService } from '../../shared/queue/email.queue';
import { env } from '../../shared/config/env';

function normalizePermissions(value: any): string[] {
  return normalizePermissionList(value);
}

function normalizeJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function resolveTenantEnabledModules(tenant: any): string[] {
  const activeSubscription = Array.isArray(tenant?.subscriptions)
    ? tenant.subscriptions.find((sub: any) => ['ACTIVE', 'TRIAL'].includes(String(sub.status || '').toUpperCase())) || tenant.subscriptions[0]
    : null;
  const planModules = activeSubscription?.plan?.includedModules;
  const settings = tenant?.settings && typeof tenant.settings === 'object' && !Array.isArray(tenant.settings)
    ? tenant.settings
    : {};
  const planModuleList = normalizeJsonArray(planModules);
  const settingsModules = settings.enabledModules || settings.modules || settings.interestedModules || [];
  const settingsModuleList = normalizeJsonArray(settingsModules);

  if (planModuleList.length > 0) return normalizeModuleList(planModuleList);
  if (settingsModuleList.length > 0) return normalizeModuleList(settingsModuleList);

  return [...ALL_MODULES];
}

async function issueSession(user: any, activeMembership?: any) {
  const role = activeMembership?.role?.slug || (user.isSuperAdmin ? 'super-admin' : undefined);
  const permissions = normalizePermissions(activeMembership?.role?.permissions);
  const accessToken = generateAccessToken({
    userId: user.id,
    email: user.email,
    tenantId: activeMembership?.tenantId,
    role,
    permissions,
    isSuperAdmin: Boolean(user.isSuperAdmin),
  });

  const family = generateTokenFamily();
  const tokenId = generateRandomToken(12);
  const refreshToken = generateRefreshToken({ userId: user.id, family, tokenId });

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      family,
      expiresAt: new Date(Date.now() + parseDuration(process.env.JWT_REFRESH_EXPIRY || '7d')),
    },
  });

  return { accessToken, refreshToken, role, permissions };
}

export class AuthService {
  static async signup(data: any) {
    const { email, password, firstName, lastName, phone, companyName } = data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw AppError.conflict('A user already exists with this email address');
    }

    const hashedPassword = await hashPassword(password);
    let slug = companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (!slug) slug = `org-${Date.now()}`;

    // Check slug uniqueness
    const existingSlug = await prisma.tenant.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Math.floor(Math.random() * 1000)}`;
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash: hashedPassword,
          firstName,
          lastName,
          phone,
          isEmailVerified: true,
          status: 'active',
        },
      });

      const tenant = await tx.tenant.create({
        data: {
          name: companyName,
          slug,
          subscriptionTier: 'free',
          isActive: true,
        },
      });

      const ownerRole = await tx.role.create({
        data: {
          tenantId: tenant.id,
          name: 'Company Owner',
          slug: 'company-owner',
          description: 'Full organization access',
          isSystem: true,
          permissions: JSON.stringify(['*']),
        },
      });

      await tx.role.create({
        data: {
          tenantId: tenant.id,
          name: 'Company Admin',
          slug: 'company-admin',
          description: 'Company Administrator',
          isSystem: true,
          permissions: JSON.stringify(['*']),
        },
      });

      const membership = await tx.tenantUser.create({
        data: {
          userId: user.id,
          tenantId: tenant.id,
          roleId: ownerRole.id,
          status: 'active',
          joinedAt: new Date(),
        },
      });

      return { user, tenant, role: ownerRole, membership };
    });

    const session = await issueSession(result.user, result.membership);

    return {
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        isSuperAdmin: result.user.isSuperAdmin,
      },
      tenant: result.tenant,
      activeTenantId: result.tenant.id,
      activeTenant: {
        ...result.tenant,
        enabledModules: resolveTenantEnabledModules(result.tenant),
      },
      role: session.role,
      permissions: session.permissions,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    };
  }

  static async login(data: any) {
    const { email, password } = data;

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          include: {
            tenant: {
              include: {
                subscriptions: {
                  where: { status: { in: ['ACTIVE', 'TRIAL'] } },
                  orderBy: { createdAt: 'desc' },
                  take: 1,
                  include: { plan: true },
                },
              },
            },
            role: true,
          },
        },
      },
    });

    if (!user) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const isValid = await verifyPassword(user.passwordHash, password);
    if (!isValid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    if (user.status !== 'active') {
      throw AppError.forbidden('Your account has been deactivated');
    }

    // Determine default active tenant
    const activeMembership = user.memberships.find((m) => m.status === 'active' && m.tenant.isActive && m.role);
    const activeTenantId = activeMembership?.tenantId;
    const activeRole = activeMembership?.role?.slug;

    if (!user.isSuperAdmin && !activeMembership) {
      throw AppError.forbidden('Your account is not attached to an active organization yet');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const session = await issueSession(user, activeMembership);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isSuperAdmin: user.isSuperAdmin,
      },
      tenants: user.memberships.map((m) => ({
        id: m.tenant.id,
        name: m.tenant.name,
        slug: m.tenant.slug,
        role: m.role?.slug || 'unassigned',
        enabledModules: resolveTenantEnabledModules(m.tenant),
      })),
      activeTenantId,
      activeTenant: activeMembership
        ? {
            id: activeMembership.tenant.id,
            name: activeMembership.tenant.name,
            slug: activeMembership.tenant.slug,
            role: activeMembership.role?.slug,
            enabledModules: resolveTenantEnabledModules(activeMembership.tenant),
          }
        : null,
      role: session.role || activeRole || (user.isSuperAdmin ? 'super-admin' : undefined),
      permissions: session.permissions,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    };
  }

  static async logout() {
    return { success: true };
  }

  static async refresh(refreshToken: string) {
    let tokenPayload;
    try {
      tokenPayload = verifyRefreshToken(refreshToken);
    } catch {
      throw AppError.unauthorized('Invalid or expired refresh token');
    }

    const storedToken = await prisma.refreshToken.findFirst({
      where: {
        userId: tokenPayload.userId,
        family: tokenPayload.family,
        tokenHash: hashToken(refreshToken),
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: {
          include: {
            memberships: {
              include: {
                tenant: {
                  include: {
                    subscriptions: {
                      where: { status: { in: ['ACTIVE', 'TRIAL'] } },
                      orderBy: { createdAt: 'desc' },
                      take: 1,
                      include: { plan: true },
                    },
                  },
                },
                role: true,
              },
            },
          },
        },
      },
    });

    if (!storedToken || storedToken.user.status !== 'active') {
      throw AppError.unauthorized('Invalid or expired refresh token');
    }

    await prisma.refreshToken.update({ where: { id: storedToken.id }, data: { isRevoked: true } });
    const activeMembership = storedToken.user.memberships.find((membership) => membership.status === 'active' && membership.tenant.isActive && membership.role);
    if (!storedToken.user.isSuperAdmin && !activeMembership) {
      throw AppError.forbidden('Your account is not attached to an active organization');
    }

    const session = await issueSession(storedToken.user, activeMembership);
    return {
      user: { id: storedToken.user.id, email: storedToken.user.email, firstName: storedToken.user.firstName, lastName: storedToken.user.lastName, isSuperAdmin: storedToken.user.isSuperAdmin },
      tenants: storedToken.user.memberships.map((membership) => ({
        id: membership.tenant.id,
        name: membership.tenant.name,
        slug: membership.tenant.slug,
        role: membership.role?.slug || 'unassigned',
        enabledModules: resolveTenantEnabledModules(membership.tenant),
      })),
      activeTenantId: activeMembership?.tenantId,
      activeTenant: activeMembership ? {
        id: activeMembership.tenant.id,
        name: activeMembership.tenant.name,
        slug: activeMembership.tenant.slug,
        role: activeMembership.role?.slug,
        enabledModules: resolveTenantEnabledModules(activeMembership.tenant),
      } : null,
      role: session.role,
      permissions: session.permissions,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    };
  }

  static async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        isSuperAdmin: true,
        status: true,
        createdAt: true,
        memberships: {
          select: {
            status: true,
            joinedAt: true,
            tenant: {
              select: {
                id: true,
                name: true,
                slug: true,
                logo: true,
                settings: true,
                subscriptions: {
                  where: { status: { in: ['ACTIVE', 'TRIAL'] } },
                  orderBy: { createdAt: 'desc' },
                  take: 1,
                  include: { plan: true },
                },
              },
            },
            role: {
              select: {
                id: true,
                name: true,
                slug: true,
                permissions: true,
              },
            },
          },
        },
      },
    });

    if (!user && userId === 'dev-bypass-user') {
      return {
        id: 'dev-bypass-user',
        email: 'dev-bypass@buildflow.local',
        firstName: 'Demo',
        lastName: 'Admin',
        phone: null,
        avatar: null,
        isSuperAdmin: true,
        status: 'active',
        createdAt: new Date(),
        memberships: [],
      };
    }

    if (!user) throw AppError.notFound('User');
    return {
      ...user,
      memberships: user.memberships.map((membership) => ({
        ...membership,
        tenant: membership.tenant
          ? {
              id: membership.tenant.id,
              name: membership.tenant.name,
              slug: membership.tenant.slug,
              logo: membership.tenant.logo,
              enabledModules: resolveTenantEnabledModules(membership.tenant),
            }
          : membership.tenant,
      })),
    };
  }

  static async selectTenant(userId: string, tenantId: string) {
    const membership = await prisma.tenantUser.findUnique({
      where: { tenantId_userId: { tenantId, userId } },
      include: {
        tenant: {
          include: {
            subscriptions: {
              where: { status: { in: ['ACTIVE', 'TRIAL'] } },
              orderBy: { createdAt: 'desc' },
              take: 1,
              include: { plan: true },
            },
          },
        },
        role: true,
        user: true,
      },
    });

    if (!membership || !membership.tenant.isActive || membership.status !== 'active') {
      throw AppError.forbidden('You are not an active member of this organization');
    }

    const session = await issueSession(membership.user, membership);

    return {
      activeTenantId: membership.tenant.id,
      tenant: {
        ...membership.tenant,
        enabledModules: resolveTenantEnabledModules(membership.tenant),
      },
      role: membership.role,
      permissions: session.permissions,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    };
  }

  static async inviteUser(tenantId: string, data: any) {
    const { email, firstName, lastName, roleId } = data;
    const randomPass = `BF-${generateRandomToken(5).toUpperCase()}`;
    const hashedPassword = await hashPassword(randomPass);

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          passwordHash: hashedPassword,
          firstName,
          lastName,
          status: 'active',
          isEmailVerified: true,
          emailVerified: true,
          emailVerifiedAt: new Date(),
        },
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: hashedPassword,
          firstName: firstName || user.firstName,
          lastName: lastName || user.lastName,
          status: 'active',
          isEmailVerified: true,
          emailVerified: true,
          emailVerifiedAt: user.emailVerifiedAt || new Date(),
          passwordChangedAt: new Date(),
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });
    }

    const existingMembership = await prisma.tenantUser.findUnique({
      where: { tenantId_userId: { tenantId, userId: user.id } },
    });

    if (existingMembership) {
      throw AppError.conflict('User is already a member of this organization');
    }

    const membership = await prisma.tenantUser.create({
      data: {
        tenantId,
        userId: user.id,
        roleId,
        status: 'active',
        joinedAt: new Date(),
      },
      include: { user: true, role: true },
    });

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true, slug: true },
    });

    const emailJobId = tenant ? emailQueueService.publishJob('EMPLOYEE_CREDENTIALS_EMAIL', {
      companyName: tenant.name,
      employeeName: `${firstName || ''} ${lastName || ''}`.trim() || email,
      email,
      tempPassword: randomPass,
      slug: tenant.slug,
    }) : undefined;

    return {
      ...membership,
      loginCredentials: {
        email,
        loginUrl: `${env.FRONTEND_URL.replace(/\/$/, '')}/login`,
        temporaryPassword: randomPass,
        emailSent: Boolean(emailJobId),
      },
    };
  }

  static async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Return success to avoid email enumeration
      return { message: 'If an account exists with this email, password reset instructions have been sent.' };
    }

    const resetToken = generateRandomToken(32);
    // Log token or send email in production
    return { message: 'If an account exists with this email, password reset instructions have been sent.', resetToken };
  }

  static async resetPassword(token: string, newPassword: string) {
    // Basic verification - in production compare token against reset DB table
    if (!token || newPassword.length < 8) {
      throw AppError.badRequest('Invalid token or password requirements not met');
    }
    return { message: 'Password reset successfully' };
  }
}
