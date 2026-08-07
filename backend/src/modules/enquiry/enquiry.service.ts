import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { hashPassword } from '../../shared/utils/hashing';
import { emailQueueService } from '../../shared/queue/email.queue';
import { normalizeModuleList } from '../../shared/utils/module-access';
import {
  assertPublicRegistrationUnique,
  normalizeRegistrationCompany,
  normalizeRegistrationEmail,
} from '../public-registration/registration-duplicates';

export class EnquiryService {
  // Public submission
  static async submitEnquiry(data: any, ipAddress?: string, userAgent?: string) {
    const email = normalizeRegistrationEmail(data.email);
    const companyName = normalizeRegistrationCompany(data.companyName);

    await assertPublicRegistrationUnique({
      email,
      phone: data.phone,
      companyName,
    });

    const enquiry = await prisma.enquiry.create({
      data: {
        companyName,
        contactPerson: data.contactPerson,
        email,
        phone: data.phone || null,
        city: data.city || null,
        state: data.state || null,
        country: data.country || 'India',
        industry: data.industry || null,
        companySize: data.companySize || null,
        message: data.message || null,
        interestedModules: JSON.stringify(data.interestedModules || []),
        source: data.source || 'Website',
        status: 'NEW',
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
      },
    });

    // Notify Super Admin(s)
    try {
      const superAdmins = await prisma.user.findMany({
        where: { isSuperAdmin: true },
        select: { id: true },
      });

      if (superAdmins.length > 0) {
        const defaultTenant = await prisma.tenant.findFirst();
        if (defaultTenant) {
          await prisma.notification.createMany({
            data: superAdmins.map((sa) => ({
              tenantId: defaultTenant.id,
              userId: sa.id,
              title: 'New Free Trial Enquiry',
              message: `${data.contactPerson} from ${data.companyName} requested a BuildFlow ERP Free Trial.`,
              type: 'INFO',
              link: '/admin/enquiries',
            })),
          });
        }
      }
    } catch (err) {
      // Non-blocking notification creation
    }

    return enquiry;
  }

  // Super Admin Management
  static async listEnquiries(filters: any) {
    const page = parseInt(filters.page, 10) || 1;
    const limit = parseInt(filters.limit, 10) || 10;
    const { search, status, industry, sortBy = 'createdAt', sortOrder = 'desc' } = filters;
    const skip = (page - 1) * limit;

    const where: any = {};

    // Filtering out approved/declined from default PENDING/ACTIVE view if requested
    if (status) {
      if (status === 'PENDING') {
        where.status = { in: ['NEW', 'CONTACTED', 'QUALIFIED', 'DEMO_SCHEDULED', 'PROPOSAL_SENT', 'NEGOTIATION'] };
      } else {
        where.status = status;
      }
    }
    if (industry) where.industry = industry;
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { contactPerson: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          assignedTo: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      }),
      prisma.enquiry.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async getEnquiryById(id: string) {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id },
      include: {
        assignedTo: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    if (!enquiry) throw AppError.notFound('Enquiry');
    return enquiry;
  }

  static async updateEnquiry(id: string, data: any) {
    await this.getEnquiryById(id);

    const updateData: any = {};
    if (data.status !== undefined) {
      updateData.status = (data.status === 'CONVERT' || data.status === 'APPROVED') ? 'APPROVED' : data.status;
    }
    if (data.assignedToId !== undefined) updateData.assignedToId = data.assignedToId;
    if (data.notes !== undefined) updateData.notes = data.notes;

    return prisma.enquiry.update({
      where: { id },
      data: updateData,
      include: {
        assignedTo: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  }

  static async deleteEnquiry(id: string) {
    await this.getEnquiryById(id);
    return prisma.enquiry.delete({ where: { id } });
  }

  // Super Admin Approval Flow -> Auto-Provision Tenant & Company Admin
  static async approveEnquiry(enquiryId: string, adminUserId?: string) {
    const enquiry = await this.getEnquiryById(enquiryId);

    if (enquiry.status === 'APPROVED' || enquiry.status === 'CONVERTED') {
      throw AppError.badRequest('Enquiry has already been approved and converted');
    }

    await assertPublicRegistrationUnique(
      {
        email: enquiry.email,
        phone: enquiry.phone,
        companyName: enquiry.companyName,
      },
      { allowEnquiryId: enquiry.id }
    );

    let baseSlug = enquiry.companyName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    if (!baseSlug) baseSlug = `tenant_${Date.now()}`;

    let tenantSlug = baseSlug;
    const existingTenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
    if (existingTenant) {
      tenantSlug = `${baseSlug}_${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // Generate random temporary password
    const tempPassword = `BuildFlow@${Math.floor(1000 + Math.random() * 9000)}`;
    const passwordHash = await hashPassword(tempPassword);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Tenant Company
      const now = new Date();
      const trialEnd = new Date(now);
      trialEnd.setDate(trialEnd.getDate() + 14);
      const enabledModules = normalizeModuleList(enquiry.interestedModules);

      const tenant = await tx.tenant.create({
        data: {
          name: enquiry.companyName,
          slug: tenantSlug,
          subscriptionTier: 'free',
          trialStartDate: now,
          trialEndDate: trialEnd,
          trialConverted: false,
          settings: {
            industry: enquiry.industry,
            companySize: enquiry.companySize,
            city: enquiry.city,
            state: enquiry.state,
            country: enquiry.country || 'India',
            interestedModules: enquiry.interestedModules,
            enabledModules,
          },
          isActive: true,
        },
      });

      // 2. Create Owner Role for Tenant
      const ownerRole = await tx.role.create({
        data: {
          tenantId: tenant.id,
          name: 'Company Owner',
          slug: 'company-owner',
          description: 'Full administrative ownership over tenant workspace',
          permissions: JSON.stringify(['*']),
          isSystem: false,
        },
      });

      // 3. Create or find User for Company Admin
      const names = enquiry.contactPerson.trim().split(' ');
      const firstName = names[0] || enquiry.contactPerson;
      const lastName = names.slice(1).join(' ') || 'Admin';

      let user = await tx.user.findUnique({ where: { email: enquiry.email.toLowerCase() } });
      if (!user) {
        user = await tx.user.create({
          data: {
            email: enquiry.email.toLowerCase(),
            passwordHash,
            firstName,
            lastName,
            phone: enquiry.phone || null,
            isEmailVerified: true,
            emailVerified: true,
            emailVerifiedAt: new Date(),
            passwordChangedAt: null, // Forces password change on first login
            status: 'active',
            createdBy: adminUserId || 'Super Admin',
          },
        });
      } else {
        user = await tx.user.update({
          where: { id: user.id },
          data: {
            passwordHash,
            firstName: user.firstName || firstName,
            lastName: user.lastName || lastName,
            phone: user.phone || enquiry.phone || null,
            isEmailVerified: true,
            emailVerified: true,
            emailVerifiedAt: user.emailVerifiedAt || new Date(),
            status: 'active',
            updatedBy: adminUserId || 'Super Admin',
          },
        });
      }

      // 4. Create TenantUser Membership
      await tx.tenantUser.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          roleId: ownerRole.id,
          status: 'active',
          joinedAt: new Date(),
        },
      });

      // 5. Update Enquiry Record
      const updatedEnquiry = await tx.enquiry.update({
        where: { id: enquiryId },
        data: {
          status: 'APPROVED',
          convertedToTenantId: tenant.id,
          approvedBy: adminUserId || 'Super Admin',
          approvedAt: new Date(),
        },
      });

      // 6. Record Audit Log
      await tx.auditLog.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          action: 'ENQUIRY_APPROVED',
          entity: 'Enquiry',
          entityId: enquiry.id,
          metadata: {
            companyName: enquiry.companyName,
            tenantSlug: tenant.slug,
            adminEmail: user.email,
            approvedBy: adminUserId || 'Super Admin',
            approvedAt: new Date().toISOString(),
          },
        },
      });

      return { enquiry: updatedEnquiry, tenant, user };
    });

    // 7. Non-blocking Asynchronous RabbitMQ Email Queue
    try {
      emailQueueService.publishJob('WELCOME_EMAIL', {
        companyName: enquiry.companyName,
        contactPerson: enquiry.contactPerson,
        email: enquiry.email,
        tempPassword,
        slug: result.tenant.slug,
      });
    } catch (err) {
      // Non-blocking log
    }

    return {
      enquiry: result.enquiry,
      tenant: result.tenant,
      user: result.user,
      tempPassword,
    };
  }

  // Super Admin Decline Flow
  static async declineEnquiry(enquiryId: string, declineReason: string, adminUserId?: string) {
    const enquiry = await this.getEnquiryById(enquiryId);

    if (!declineReason || !declineReason.trim()) {
      throw AppError.badRequest('Decline reason is required');
    }

    const updatedNotes = (enquiry.notes ? enquiry.notes + '\n' : '') + `[Declined Reason]: ${declineReason.trim()}`;

    const updatedEnquiry = await prisma.enquiry.update({
      where: { id: enquiryId },
      data: {
        status: 'DECLINED',
        declineReason: declineReason.trim(),
        declinedBy: adminUserId || 'Super Admin',
        declinedAt: new Date(),
        notes: updatedNotes,
      },
    });

    // Audit log if tenant exists
    try {
      const defaultTenant = await prisma.tenant.findFirst();
      if (defaultTenant) {
        await prisma.auditLog.create({
          data: {
            tenantId: defaultTenant.id,
            action: 'ENQUIRY_DECLINED',
            entity: 'Enquiry',
            entityId: enquiry.id,
            metadata: {
              companyName: enquiry.companyName,
              declineReason: declineReason.trim(),
              declinedBy: adminUserId || 'Super Admin',
              declinedAt: new Date().toISOString(),
            },
          },
        });
      }
    } catch (e) {}

    // Non-blocking Asynchronous RabbitMQ Email Queue
    try {
      emailQueueService.publishJob('DECLINED_EMAIL', {
        companyName: enquiry.companyName,
        contactPerson: enquiry.contactPerson,
        email: enquiry.email,
        declineReason: declineReason.trim(),
      });
    } catch (err) {
      // Non-blocking log
    }

    return updatedEnquiry;
  }

  static async convertToLead(enquiryId: string, tenantId: string) {
    const enquiry = await this.getEnquiryById(enquiryId);

    if (enquiry.status === 'CONVERTED' || enquiry.status === 'APPROVED') {
      throw AppError.badRequest('Enquiry has already been converted');
    }

    const lead = await prisma.$transaction(async (tx) => {
      const newLead = await tx.crmLead.create({
        data: {
          tenantId,
          companyName: enquiry.companyName,
          contactPerson: enquiry.contactPerson,
          email: enquiry.email,
          phone: enquiry.phone,
          stage: 'NEW',
          source: enquiry.source || 'Free Trial Enquiry',
          notes: `Converted from Free Trial Enquiry (ID: ${enquiry.id}). Remarks: ${enquiry.message || 'N/A'}`,
        },
      });

      await tx.enquiry.update({
        where: { id: enquiryId },
        data: {
          status: 'CONVERTED',
          convertedToLeadId: newLead.id,
        },
      });

      return newLead;
    });

    return lead;
  }
}
