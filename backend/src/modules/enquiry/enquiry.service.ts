import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

export class EnquiryService {
  // Public submission
  static async submitEnquiry(data: any, ipAddress?: string, userAgent?: string) {
    const enquiry = await prisma.enquiry.create({
      data: {
        companyName: data.companyName,
        contactPerson: data.contactPerson,
        email: data.email,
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
        // Find default system tenant or first tenant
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
    if (status) where.status = status;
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
    if (data.status !== undefined) updateData.status = data.status;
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

  static async convertToLead(enquiryId: string, tenantId: string) {
    const enquiry = await this.getEnquiryById(enquiryId);

    if (enquiry.status === 'CONVERTED') {
      throw AppError.badRequest('Enquiry has already been converted to a lead');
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
