import { Request, Response, NextFunction } from 'express';
import { EnquiryService } from './enquiry.service';
import { sendSuccess, sendCreated, sendPaginated } from '../../shared/utils/response';
import { submitEnquirySchema, updateEnquirySchema, enquiryFilterSchema } from './enquiry.schema';

export class EnquiryController {
  // Public Endpoint: Submit Free Trial Enquiry
  static async submitEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      const data = submitEnquirySchema.parse(req.body);
      const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string);
      const userAgent = req.headers['user-agent'];

      const enquiry = await EnquiryService.submitEnquiry(data, ipAddress, userAgent);
      return sendCreated(res, {
        message: 'Thank you for your enquiry! Our team will contact you shortly.',
        enquiry,
      });
    } catch (error) {
      next(error);
    }
  }

  // Super Admin Endpoints
  static async listEnquiries(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = enquiryFilterSchema.parse(req.query);
      const result = await EnquiryService.listEnquiries(filters);
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getEnquiryById(req: Request, res: Response, next: NextFunction) {
    try {
      const enquiry = await EnquiryService.getEnquiryById(req.params.id as string);
      return sendSuccess(res, enquiry);
    } catch (error) {
      next(error);
    }
  }

  static async updateEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateEnquirySchema.parse(req.body);
      const enquiry = await EnquiryService.updateEnquiry(req.params.id as string, data);
      return sendSuccess(res, enquiry);
    } catch (error) {
      next(error);
    }
  }

  static async deleteEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      await EnquiryService.deleteEnquiry(req.params.id as string);
      return sendSuccess(res, { message: 'Enquiry deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async convertToLead(req: Request, res: Response, next: NextFunction) {
    try {
      const { tenantId } = req.body;
      const lead = await EnquiryService.convertToLead(req.params.id as string, tenantId || req.tenantId!);
      return sendCreated(res, lead);
    } catch (error) {
      next(error);
    }
  }

  static async approveEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      const adminUserId = (req as any).user?.id || 'Super Admin';
      const result = await EnquiryService.approveEnquiry(req.params.id as string, adminUserId);
      return sendSuccess(res, {
        message: 'Enquiry approved successfully. Tenant provisioned and credentials generated.',
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async declineEnquiry(req: Request, res: Response, next: NextFunction) {
    try {
      const { declineReason } = req.body;
      const adminUserId = (req as any).user?.id || 'Super Admin';
      const enquiry = await EnquiryService.declineEnquiry(req.params.id as string, declineReason, adminUserId);
      return sendSuccess(res, {
        message: 'Enquiry declined successfully.',
        enquiry,
      });
    } catch (error) {
      next(error);
    }
  }
}
