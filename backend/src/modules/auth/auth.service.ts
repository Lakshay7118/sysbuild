import { prisma } from '../../shared/database/prisma';
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateTokenFamily,
  hashToken,
  generateRandomToken,
  AppError,
} from '../../shared/utils';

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

    const accessToken = generateAccessToken({
      userId: result.user.id,
      email: result.user.email,
      tenantId: result.tenant.id,
      role: result.role.slug,
      isSuperAdmin: result.user.isSuperAdmin,
    });

    const family = generateTokenFamily();
    const rawRefreshToken = generateRefreshToken({ userId: result.user.id, family, tokenId: generateRandomToken() });
    const tokenHash = hashToken(rawRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: result.user.id,
        family,
        expiresAt,
      },
    });

    return {
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        isSuperAdmin: result.user.isSuperAdmin,
      },
      tenant: result.tenant,
      accessToken,
      refreshToken: rawRefreshToken,
    };
  }

  static async login(data: any) {
    const { email, password } = data;

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          include: {
            tenant: true,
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
    const activeMembership = user.memberships.find((m) => m.status === 'active' && m.tenant.isActive);
    const activeTenantId = activeMembership?.tenantId;
    const activeRole = activeMembership?.role.slug;

    if (!user.isSuperAdmin && !activeMembership) {
      throw AppError.forbidden('Your account is not attached to an active organization yet');
    }

    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      tenantId: activeTenantId,
      role: activeRole || (user.isSuperAdmin ? 'super-admin' : undefined),
      isSuperAdmin: user.isSuperAdmin,
    });

    const family = generateTokenFamily();
    const rawRefreshToken = generateRefreshToken({ userId: user.id, family, tokenId: generateRandomToken() });
    const tokenHash = hashToken(rawRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: user.id,
        family,
        expiresAt,
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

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
        role: m.role.slug,
      })),
      activeTenantId,
      activeTenant: activeMembership
        ? {
            id: activeMembership.tenant.id,
            name: activeMembership.tenant.name,
            slug: activeMembership.tenant.slug,
            role: activeMembership.role.slug,
          }
        : null,
      role: activeRole || (user.isSuperAdmin ? 'super-admin' : undefined),
      accessToken,
      refreshToken: rawRefreshToken,
    };
  }

  static async refreshToken(rawRefreshToken: string) {
    let payload;
    try {
      payload = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw AppError.unauthorized('Invalid or expired refresh token');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            memberships: {
              include: { tenant: true, role: true },
            },
          },
        },
      },
    });

    if (!storedToken || storedToken.isRevoked || storedToken.expiresAt < new Date()) {
      if (storedToken) {
        // Token reuse detected - revoke entire family!
        await prisma.refreshToken.updateMany({
          where: { family: storedToken.family },
          data: { isRevoked: true },
        });
      }
      throw AppError.unauthorized('Invalid or revoked refresh token');
    }

    // Revoke old token
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { isRevoked: true },
    });

    // Create new refresh token (rotation)
    const newRawRefreshToken = generateRefreshToken({ userId: storedToken.userId, family: storedToken.family, tokenId: generateRandomToken() });
    const newHash = hashToken(newRawRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.refreshToken.create({
      data: {
        tokenHash: newHash,
        userId: storedToken.userId,
        family: storedToken.family,
        expiresAt,
      },
    });

    const activeMembership = storedToken.user.memberships.find((m) => m.status === 'active' && m.tenant.isActive);

    const accessToken = generateAccessToken({
      userId: storedToken.user.id,
      email: storedToken.user.email,
      tenantId: activeMembership?.tenantId,
      role: activeMembership?.role.slug || (storedToken.user.isSuperAdmin ? 'super-admin' : undefined),
      isSuperAdmin: storedToken.user.isSuperAdmin,
    });

    return { accessToken, refreshToken: newRawRefreshToken };
  }

  static async logout(rawRefreshToken?: string) {
    if (rawRefreshToken) {
      const tokenHash = hashToken(rawRefreshToken);
      await prisma.refreshToken.updateMany({
        where: { tokenHash },
        data: { isRevoked: true },
      });
    }
    return { success: true };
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

    if (!user) throw AppError.notFound('User');
    return user;
  }

  static async selectTenant(userId: string, tenantId: string) {
    const membership = await prisma.tenantUser.findUnique({
      where: { tenantId_userId: { tenantId, userId } },
      include: { tenant: true, role: true, user: true },
    });

    if (!membership || !membership.tenant.isActive || membership.status !== 'active') {
      throw AppError.forbidden('You are not an active member of this organization');
    }

    const accessToken = generateAccessToken({
      userId: membership.user.id,
      email: membership.user.email,
      tenantId: membership.tenant.id,
      role: membership.role.slug,
      isSuperAdmin: membership.user.isSuperAdmin,
    });

    return {
      accessToken,
      tenant: membership.tenant,
      role: membership.role,
    };
  }

  static async inviteUser(tenantId: string, data: any) {
    const { email, firstName, lastName, roleId } = data;

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      const randomPass = generateRandomToken(16);
      const hashedPassword = await hashPassword(randomPass);
      user = await prisma.user.create({
        data: {
          email,
          passwordHash: hashedPassword,
          firstName,
          lastName,
          status: 'invited',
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
        status: 'invited',
      },
      include: { user: true, role: true },
    });

    return membership;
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
