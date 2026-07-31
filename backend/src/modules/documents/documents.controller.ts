import { Request, Response, NextFunction } from 'express';
import { DocumentsService } from './documents.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';
import { createDocumentSchema, updateDocumentSchema } from './documents.schema';
import { uploadDocumentToCloudinary } from '../../shared/utils/cloudinary';

export class DocumentsController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { projectId, type, category, search } = req.query as any;
      const docs = await DocumentsService.list(req.tenantId!, projectId, type, category, search);
      return sendSuccess(res, docs);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await DocumentsService.getById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, doc);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const body = { ...req.body };

      if (req.file) {
        const upload = await uploadDocumentToCloudinary(req.file, req.tenantId!);
        body.name = body.name || req.file.originalname;
        body.fileUrl = upload.secure_url;
        body.fileSize = req.file.size;
        body.mimeType = req.file.mimetype;
      }

      const data = createDocumentSchema.parse(body);
      const doc = await DocumentsService.create(req.tenantId!, req.user!.userId, data);
      return sendCreated(res, doc);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateDocumentSchema.parse(req.body);
      const doc = await DocumentsService.update(req.tenantId!, req.params.id as string, data);
      return sendSuccess(res, doc);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await DocumentsService.delete(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Document deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await DocumentsService.approve(req.tenantId!, req.params.id as string);
      return sendSuccess(res, doc);
    } catch (error) {
      next(error);
    }
  }

  static async reject(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await DocumentsService.reject(req.tenantId!, req.params.id as string);
      return sendSuccess(res, doc);
    } catch (error) {
      next(error);
    }
  }

  static async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await DocumentsService.getStats(req.tenantId!);
      return sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}
