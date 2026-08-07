import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';
import { env } from '../../shared/config/env';

function isAuthDisabled() {
  return env.DISABLE_AUTH && env.NODE_ENV !== 'production';
}

export class CrmService {
  // Leads
  static async getLeads(tenantId: string, filters: any) {
    const page = parseInt(filters.page, 10) || 1;
    const limit = parseInt(filters.limit, 10) || 10;
    const { sortBy = 'createdAt', sortOrder = 'desc', search, stage, source, priority } = filters;
    const skip = (page - 1) * limit;

    const where: any = { tenantId, deletedAt: null };
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { contactPerson: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (stage) where.stage = stage;
    if (source) where.source = source;
    if (priority) where.priority = priority;

    const [data, total] = await Promise.all([
      prisma.crmLead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: { owner: { select: { id: true, firstName: true, lastName: true, email: true } } },
      }),
      prisma.crmLead.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  static async getLeadById(tenantId: string, id: string) {
    const lead = await prisma.crmLead.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, email: true } },
        activities: { orderBy: { createdAt: 'desc' } },
        crmNotes: { orderBy: { createdAt: 'desc' }, include: { author: true } },
        opportunities: true,
      },
    });
    if (!lead) throw AppError.notFound('Lead');
    return lead;
  }

  static async createLead(tenantId: string, data: any, ownerId?: string) {
    let validOwnerId: string | undefined = undefined;
    if (ownerId) {
      const existingUser = await prisma.user.findUnique({ where: { id: ownerId } });
      if (existingUser) {
        validOwnerId = existingUser.id;
      }
    }

    const { ownerName, value, employee, ...cleanData } = data;

    return prisma.crmLead.create({
      data: {
        ...cleanData,
        companyName: data.companyName,
        contactPerson: data.contactPerson || data.ownerName || 'Unassigned',
        email: data.email,
        estimatedValue: data.estimatedValue ? Number(data.estimatedValue) : data.value ? Number(data.value) : undefined,
        tenantId,
        ownerId: validOwnerId,
      },
    });
  }

  static async updateLead(tenantId: string, id: string, data: any) {
    await this.getLeadById(tenantId, id);
    return prisma.crmLead.update({
      where: { id },
      data: {
        ...data,
        estimatedValue: data.estimatedValue ? Number(data.estimatedValue) : undefined,
      },
    });
  }

  static async deleteLead(tenantId: string, id: string) {
    await this.getLeadById(tenantId, id);
    return prisma.crmLead.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  static async convertLeadToOpportunity(tenantId: string, leadId: string) {
    const lead = await this.getLeadById(tenantId, leadId);

    if (lead.stage === 'WON' || lead.stage === 'CONVERTED') {
      throw AppError.badRequest('Lead is already converted');
    }

    return prisma.$transaction(async (tx) => {
      const opportunity = await tx.crmOpportunity.create({
        data: {
          tenantId,
          leadId,
          title: lead.companyName,
          expectedRevenue: lead.estimatedValue || 0,
          stage: 'QUALIFICATION',
        },
      });

      await tx.crmLead.update({
        where: { id: lead.id },
        data: { stage: 'WON' },
      });

      return opportunity;
    });
  }

  static async convertLeadToCustomer(tenantId: string, leadId: string) {
    const lead = await this.getLeadById(tenantId, leadId);

    if (lead.stage === 'CONVERTED') {
      throw AppError.badRequest('Lead is already converted to customer');
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await prisma.crmCustomer.count({ where: { tenantId } });
    const code = `CUST-${dateStr}-${(count + 1).toString().padStart(3, '0')}`;

    return prisma.$transaction(async (tx) => {
      const customer = await tx.crmCustomer.create({
        data: {
          tenantId,
          name: lead.companyName,
          code,
          email: lead.email,
          phone: lead.phone,
          notes: lead.notes,
        },
      });

      await tx.crmLead.update({
        where: { id: lead.id },
        data: { stage: 'WON' },
      });

      return customer;
    });
  }

  // Opportunities
  static async getOpportunities(tenantId: string, filters: any) {
    const page = parseInt(filters.page, 10) || 1;
    const limit = parseInt(filters.limit, 10) || 10;
    const { stage, search } = filters;
    const skip = (page - 1) * limit;

    const where: any = { tenantId, deletedAt: null };
    if (stage) where.stage = stage;
    if (search) {
      where.title = { contains: search, mode: 'insensitive' };
    }

    const [data, total] = await Promise.all([
      prisma.crmOpportunity.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { customer: true, lead: true },
      }),
      prisma.crmOpportunity.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  static async getOpportunityById(tenantId: string, id: string) {
    const opportunity = await prisma.crmOpportunity.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { customer: true, lead: true, activities: true },
    });
    if (!opportunity) throw AppError.notFound('Opportunity');
    return opportunity;
  }

  static async createOpportunity(tenantId: string, data: any) {
    return prisma.crmOpportunity.create({
      data: {
        ...data,
        expectedRevenue: data.expectedRevenue ? Number(data.expectedRevenue) : undefined,
        closeDate: data.closeDate ? new Date(data.closeDate) : undefined,
        tenantId,
      },
    });
  }

  static async updateOpportunity(tenantId: string, id: string, data: any) {
    await this.getOpportunityById(tenantId, id);
    return prisma.crmOpportunity.update({
      where: { id },
      data: {
        ...data,
        expectedRevenue: data.expectedRevenue ? Number(data.expectedRevenue) : undefined,
        closeDate: data.closeDate ? new Date(data.closeDate) : undefined,
      },
    });
  }

  static async deleteOpportunity(tenantId: string, id: string) {
    await this.getOpportunityById(tenantId, id);
    return prisma.crmOpportunity.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  // Customers
  static async getCustomers(tenantId: string, filters: any) {
    const page = parseInt(filters.page, 10) || 1;
    const limit = parseInt(filters.limit, 10) || 10;
    const { search } = filters;
    const skip = (page - 1) * limit;

    const where: any = { tenantId, deletedAt: null };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.crmCustomer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: { contacts: true, opportunities: true, projects: true, invoices: true },
      }),
      prisma.crmCustomer.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  static async getCustomerById(tenantId: string, id: string) {
    const customer = await prisma.crmCustomer.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { contacts: true, opportunities: true, projects: true, invoices: true },
    });
    if (!customer) throw AppError.notFound('Customer');
    return customer;
  }

  static async createCustomer(tenantId: string, data: any) {
    return prisma.crmCustomer.create({
      data: { ...data, tenantId },
    });
  }

  static async updateCustomer(tenantId: string, id: string, data: any) {
    await this.getCustomerById(tenantId, id);
    return prisma.crmCustomer.update({
      where: { id },
      data,
    });
  }

  // Contacts
  static async getContacts(tenantId: string, filters: any) {
    const { customerId } = filters;
    const where: any = { tenantId };
    if (customerId) where.customerId = customerId;

    return prisma.crmContact.findMany({
      where,
      orderBy: { name: 'asc' },
      include: { customer: true },
    });
  }

  static async createContact(tenantId: string, data: any) {
    return prisma.crmContact.create({
      data: { ...data, tenantId },
    });
  }

  // Activities
  static async getActivities(tenantId: string, filters: any) {
    const { leadId, opportunityId } = filters;
    const where: any = { tenantId };
    if (leadId) where.leadId = leadId;
    if (opportunityId) where.opportunityId = opportunityId;

    return prisma.crmActivity.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  static async getMyMeetings(tenantId: string, user: { userId?: string; email?: string } = {}) {
    const email = (user.email || '').trim();
    const userId = user.userId;

    if (!email && !userId) {
      throw AppError.unauthorized('A logged-in user is required to view invited meetings.');
    }

    const inviteFilters: any[] = [];
    if (userId) inviteFilters.push({ userId });
    if (email) inviteFilters.push({ description: { contains: email, mode: 'insensitive' } });

    return prisma.crmActivity.findMany({
      where: {
        tenantId,
        type: 'MEETING',
        status: { not: 'CANCELLED' },
        OR: inviteFilters,
      },
      orderBy: [
        { dueDate: 'asc' },
        { createdAt: 'desc' },
      ],
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  static async createActivity(tenantId: string, data: any, userId?: string) {
    let validUserId: string | undefined = undefined;
    if (userId) {
      const existingUser = await prisma.user.findUnique({ where: { id: userId } });
      if (existingUser) {
        validUserId = existingUser.id;
      }
    }

    if (!validUserId && isAuthDisabled()) {
      const tenantUser = await prisma.tenantUser.findFirst({
        where: { tenantId, status: 'active' },
        select: { userId: true },
      });
      validUserId = tenantUser?.userId;
    }

    if (!validUserId) {
      throw AppError.badRequest('A valid user is required to record a CRM activity.');
    }

    const descriptionText = [
      data.description || '',
      data.contactName ? `Client Contact: ${data.contactName}` : '',
      data.meetLink ? `Meeting Link: ${data.meetLink}` : '',
      data.members ? `Members: ${Array.isArray(data.members) ? data.members.join(', ') : data.members}` : ''
    ].filter(Boolean).join(' | ');

    return prisma.crmActivity.create({
      data: {
        tenantId,
        subject: data.subject || 'Client Meeting',
        type: data.type || 'MEETING',
        description: descriptionText || undefined,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        status: data.status || 'PENDING',
        userId: validUserId,
        leadId: data.leadId || undefined,
        opportunityId: data.opportunityId || undefined,
      },
    });
  }

  static async completeActivity(tenantId: string, id: string) {
    const act = await prisma.crmActivity.findFirst({ where: { id, tenantId } });
    if (!act) throw AppError.notFound('Activity');

    return prisma.crmActivity.update({
      where: { id },
      data: { status: 'COMPLETED' },
    });
  }

  static async updateActivity(tenantId: string, id: string, data: any) {
    const activity = await prisma.crmActivity.findFirst({ where: { id, tenantId } });
    if (!activity) throw AppError.notFound('Activity');

    const descriptionText = [
      data.description || '',
      data.contactName ? `Client Contact: ${data.contactName}` : '',
      data.meetLink ? `Meeting Link: ${data.meetLink}` : '',
      data.members ? `Members: ${Array.isArray(data.members) ? data.members.join(', ') : data.members}` : ''
    ].filter(Boolean).join(' | ');

    return prisma.crmActivity.update({
      where: { id },
      data: {
        subject: data.subject || undefined,
        type: data.type || undefined,
        description: descriptionText || undefined,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        status: data.status || undefined,
      },
    });
  }

  static async deleteActivity(tenantId: string, id: string) {
    const activity = await prisma.crmActivity.findFirst({ where: { id, tenantId } });
    if (!activity) throw AppError.notFound('Activity');

    return prisma.crmActivity.delete({
      where: { id },
    });
  }

  // Notes
  static async getNotes(tenantId: string, filters: any) {
    const { leadId, opportunityId } = filters;
    const where: any = { tenantId };
    if (leadId) where.leadId = leadId;
    if (opportunityId) where.opportunityId = opportunityId;

    return prisma.crmNote.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  static async createNote(tenantId: string, data: any, authorId: string) {
    let validAuthorId = authorId;
    const existingAuthor = await prisma.user.findUnique({ where: { id: authorId } });
    if (!existingAuthor && isAuthDisabled()) {
      const tenantUser = await prisma.tenantUser.findFirst({
        where: { tenantId, status: 'active' },
        select: { userId: true },
      });
      if (tenantUser?.userId) {
        validAuthorId = tenantUser.userId;
      }
    }

    return prisma.crmNote.create({
      data: {
        ...data,
        authorId: validAuthorId,
        tenantId,
      },
    });
  }

  // Dashboard Stats
  static async getDashboardStats(tenantId: string) {
    const [leadsByStage, pipelineRes, recentActivities] = await Promise.all([
      prisma.crmLead.groupBy({
        by: ['stage'],
        where: { tenantId, deletedAt: null },
        _count: { _all: true },
      }),
      prisma.crmOpportunity.aggregate({
        where: { tenantId, deletedAt: null },
        _sum: { expectedRevenue: true },
      }),
      prisma.crmActivity.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { user: { select: { id: true, firstName: true, lastName: true } } },
      }),
    ]);

    const leadCounts = leadsByStage.reduce((acc, curr) => {
      acc[curr.stage] = curr._count._all;
      return acc;
    }, {} as Record<string, number>);

    return {
      leadCounts,
      totalPipelineValue: Number(pipelineRes._sum.expectedRevenue || 0),
      recentActivities,
    };
  }
}
