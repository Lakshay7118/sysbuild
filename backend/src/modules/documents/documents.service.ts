import { prisma } from '../../shared/database/prisma';
import { AppError } from '../../shared/utils/errors';

export class DocumentsService {
  private static async ensureProject(tenantId: string, projectId?: string | null) {
    if (!projectId) return;
    const project = await prisma.project.findFirst({
      where: { id: projectId, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!project) throw AppError.notFound('Project');
  }

  static async list(tenantId: string, projectId?: string, type?: string, category?: string, search?: string) {
    const where: any = { tenantId, deletedAt: null };
    if (projectId) where.projectId = projectId;
    if (type) where.type = type;
    if (category) where.category = category;
    if (search) where.name = { contains: search, mode: 'insensitive' };
    return prisma.document.findMany({ where, orderBy: { createdAt: 'desc' }, include: { uploadedBy: true, project: true } });
  }

  static async getById(tenantId: string, id: string) {
    const doc = await prisma.document.findFirst({ where: { id, tenantId, deletedAt: null }, include: { uploadedBy: true, project: true } });
    if (!doc) throw AppError.notFound('Document');
    return doc;
  }

  static async create(tenantId: string, uploadedById: string, data: any) {
    await DocumentsService.ensureProject(tenantId, data.projectId);

    let uploader = await prisma.user.findFirst({
      where: {
        id: uploadedById,
        memberships: { some: { tenantId } },
      },
      select: { id: true },
    });

    if (!uploader && uploadedById === 'dev-bypass-user') {
      uploader = await prisma.user.findFirst({
        where: { memberships: { some: { tenantId } } },
        select: { id: true },
      });
    }

    if (!uploader) {
      throw AppError.badRequest('A valid uploader is required to create a document');
    }

    return prisma.document.create({
      data: { ...data, tenantId, uploadedById: uploader.id, status: 'PENDING' },
      include: { uploadedBy: true, project: true },
    });
  }

  static async update(tenantId: string, id: string, data: any) {
    const doc = await prisma.document.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!doc) throw AppError.notFound('Document');
    await DocumentsService.ensureProject(tenantId, data.projectId);
    return prisma.document.update({ where: { id }, data });
  }

  static async delete(tenantId: string, id: string) {
    const doc = await prisma.document.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!doc) throw AppError.notFound('Document');
    return prisma.document.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  static async approve(tenantId: string, id: string) {
    const doc = await prisma.document.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!doc) throw AppError.notFound('Document');
    return prisma.document.update({
      where: { id },
      data: { status: 'APPROVED' },
    });
  }

  static async reject(tenantId: string, id: string) {
    const doc = await prisma.document.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!doc) throw AppError.notFound('Document');
    return prisma.document.update({ where: { id }, data: { status: 'REJECTED' } });
  }

  static async getStats(tenantId: string) {
    const docs = await prisma.document.findMany({ where: { tenantId, deletedAt: null }, select: { type: true, category: true } });
    const byType = docs.reduce((acc: any, doc: any) => {
      const type = doc.type || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
    const byCategory = docs.reduce((acc: any, doc: any) => {
      const cat = doc.category || 'unknown';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});
    return { byType, byCategory, total: docs.length };
  }
}
