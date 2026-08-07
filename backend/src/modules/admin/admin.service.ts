import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { Prisma } from '@prisma/client';
import { normalizePermissionList } from '../../shared/utils/module-access';

export class AdminService {
  static async getUsers(tenantId: string, filters: { page: number; limit: number; search?: string; roleId?: string }) {
    const skip = (filters.page - 1) * filters.limit;

    const where: Prisma.TenantUserWhereInput = {
      tenantId,
      ...(filters.roleId ? { roleId: filters.roleId } : {}),
      ...(filters.search
        ? {
            user: {
              OR: [
                { firstName: { contains: filters.search, mode: 'insensitive' } },
                { lastName: { contains: filters.search, mode: 'insensitive' } },
                { email: { contains: filters.search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.tenantUser.findMany({
        where,
        skip,
        take: filters.limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              avatar: true,
              phone: true,
              createdAt: true,
            },
          },
          role: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.tenantUser.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  static async getUserById(tenantId: string, userId: string) {
    const user = await prisma.tenantUser.findUnique({
      where: {
        tenantId_userId: { tenantId, userId },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
            phone: true,
            createdAt: true,
          },
        },
        role: true,
      },
    });

    if (!user) {
      throw AppError.notFound('User in this organization');
    }

    return user;
  }

  static async updateUser(tenantId: string, userId: string, data: { firstName?: string; lastName?: string; phone?: string; avatar?: string; status?: string }) {
    await this.getUserById(tenantId, userId);

    const userUpdate: Prisma.UserUpdateInput = {};
    if (data.firstName !== undefined) userUpdate.firstName = data.firstName;
    if (data.lastName !== undefined) userUpdate.lastName = data.lastName;
    if (data.phone !== undefined) userUpdate.phone = data.phone;
    if (data.avatar !== undefined) userUpdate.avatar = data.avatar;

    if (Object.keys(userUpdate).length > 0) {
      await prisma.user.update({
        where: { id: userId },
        data: userUpdate,
      });
    }

    if (data.status !== undefined) {
      await prisma.tenantUser.update({
        where: { tenantId_userId: { tenantId, userId } },
        data: { status: data.status },
      });
    }

    return this.getUserById(tenantId, userId);
  }

  static async changeUserRole(tenantId: string, userId: string, roleId: string) {
    await this.getUserById(tenantId, userId);

    const role = await prisma.role.findFirst({
      where: {
        id: roleId,
        OR: [{ tenantId }, { tenantId: null }],
      },
    });

    if (!role) {
      throw AppError.notFound('Role');
    }

    await prisma.tenantUser.update({
      where: { tenantId_userId: { tenantId, userId } },
      data: { roleId },
    });

    return this.getUserById(tenantId, userId);
  }

  static async suspendUser(tenantId: string, userId: string) {
    await this.getUserById(tenantId, userId);

    await prisma.tenantUser.update({
      where: { tenantId_userId: { tenantId, userId } },
      data: { status: 'suspended' },
    });

    return this.getUserById(tenantId, userId);
  }

  static async activateUser(tenantId: string, userId: string) {
    await this.getUserById(tenantId, userId);

    await prisma.tenantUser.update({
      where: { tenantId_userId: { tenantId, userId } },
      data: { status: 'active' },
    });

    return this.getUserById(tenantId, userId);
  }

  static async removeUser(tenantId: string, userId: string) {
    await this.getUserById(tenantId, userId);

    await prisma.tenantUser.delete({
      where: { tenantId_userId: { tenantId, userId } },
    });

    return { success: true, message: 'User removed from organization successfully' };
  }

  // Roles
  static async getRoles(tenantId: string) {
    return prisma.role.findMany({
      where: {
        OR: [{ tenantId }, { tenantId: null }],
      },
      orderBy: { name: 'asc' },
    });
  }

  static async createRole(tenantId: string, data: { name: string; slug: string; description?: string; permissions: string[] }) {
    const existing = await prisma.role.findUnique({
      where: { tenantId_slug: { tenantId, slug: data.slug } },
    });

    if (existing) {
      throw AppError.conflict(`Role with slug '${data.slug}' already exists`);
    }

    return prisma.role.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        permissions: normalizePermissionList(data.permissions),
        isSystem: false,
        tenantId,
      },
    });
  }

  static async updateRole(tenantId: string, roleId: string, data: { name?: string; description?: string; permissions?: string[] }) {
    const role = await prisma.role.findFirst({
      where: { id: roleId, tenantId },
    });

    if (!role) {
      throw AppError.notFound('Role');
    }

    if (role.isSystem) {
      throw AppError.badRequest('System roles cannot be modified');
    }

    const updateData: Prisma.RoleUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.permissions !== undefined) updateData.permissions = normalizePermissionList(data.permissions);

    return prisma.role.update({
      where: { id: roleId },
      data: updateData,
    });
  }

  static async deleteRole(tenantId: string, roleId: string) {
    const role = await prisma.role.findFirst({
      where: { id: roleId, tenantId },
    });

    if (!role) {
      throw AppError.notFound('Role');
    }

    if (role.isSystem) {
      throw AppError.badRequest('System roles cannot be deleted');
    }

    const assignedUsersCount = await prisma.tenantUser.count({
      where: { roleId },
    });

    if (assignedUsersCount > 0) {
      throw AppError.badRequest(`Cannot delete role. It is currently assigned to ${assignedUsersCount} user(s).`);
    }

    await prisma.role.delete({
      where: { id: roleId },
    });

    return { success: true, message: 'Role deleted successfully' };
  }

  // Tenant Settings
  static async getTenantSettings(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw AppError.notFound('Organization');
    }

    return tenant;
  }

  static async updateTenantSettings(tenantId: string, data: { name?: string; logo?: string; settings?: any; branding?: any; subscriptionTier?: string }) {
    await this.getTenantSettings(tenantId);

    const updateData: Prisma.TenantUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.logo !== undefined) updateData.logo = data.logo;
    if (data.subscriptionTier !== undefined) updateData.subscriptionTier = data.subscriptionTier;
    if (data.settings !== undefined) updateData.settings = JSON.stringify(data.settings);
    if (data.branding !== undefined) updateData.branding = JSON.stringify(data.branding);

    return prisma.tenant.update({
      where: { id: tenantId },
      data: updateData,
    });
  }

  // Audit Logs
  static async getAuditLogs(
    tenantId: string,
    filters: {
      page: number;
      limit: number;
      action?: string;
      entity?: string;
      userId?: string;
      startDate?: Date;
      endDate?: Date;
    }
  ) {
    const skip = (filters.page - 1) * filters.limit;

    const where: Prisma.AuditLogWhereInput = {
      tenantId,
      ...(filters.action ? { action: filters.action } : {}),
      ...(filters.entity ? { entity: filters.entity } : {}),
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.startDate || filters.endDate
        ? {
            createdAt: {
              ...(filters.startDate ? { gte: filters.startDate } : {}),
              ...(filters.endDate ? { lte: filters.endDate } : {}),
            },
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: filters.limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { data, total, page: filters.page, limit: filters.limit };
  }

  static async getAuditLogById(tenantId: string, logId: string) {
    const log = await prisma.auditLog.findFirst({
      where: { id: logId, tenantId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!log) {
      throw AppError.notFound('Audit log entry');
    }

    return log;
  }

  // Dashboard
  static async getDashboardStats(tenantId: string) {
    const [totalUsers, totalRoles, recentAudits] = await Promise.all([
      prisma.tenantUser.count({ where: { tenantId } }),
      prisma.role.count({ where: { OR: [{ tenantId }, { tenantId: null }] } }),
      prisma.auditLog.findMany({
        where: { tenantId },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { firstName: true, lastName: true } } },
      }),
    ]);

    return { totalUsers, totalRoles, recentAudits };
  }

  // Super Admin Tenant Management
  static async getTenants() {
    const tenants = await prisma.tenant.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        memberships: {
          include: {
            user: {
              select: { id: true, email: true, firstName: true, lastName: true },
            },
          },
          take: 1,
        },
      },
    });

    return tenants.map((t) => {
      const owner = t.memberships[0]?.user;
      return {
        id: t.id,
        name: t.name,
        slug: t.slug,
        ownerName: owner ? `${owner.firstName} ${owner.lastName}`.trim() : 'Company Admin',
        ownerEmail: owner ? owner.email : 'N/A',
        plan: (t.subscriptionTier || 'PRO').toUpperCase(),
        status: t.isActive ? 'ACTIVE' : 'SUSPENDED',
        totalPaid: t.subscriptionTier === 'enterprise' ? 4999 : 1499,
        createdAt: t.createdAt,
      };
    });
  }

  static async toggleTenantStatus(id: string, status: string) {
    const isActive = status === 'ACTIVE';
    return prisma.tenant.update({
      where: { id },
      data: { isActive },
    });
  }
}
