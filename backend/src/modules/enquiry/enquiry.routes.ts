import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { EnquiryController } from './enquiry.controller';
import {
  authenticate,
  requirePermission,
  requireRole,
  PERMISSIONS,
  validate,
  auditLog,
} from '../../shared/middlewares';
import { submitEnquirySchema, updateEnquirySchema } from './enquiry.schema';

// ─── Public Enquiry Router ──────────────────────────────────────────────────
const publicEnquiryRouter = Router();

const publicSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 enquiries per IP per 15 mins
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many enquiry submissions from this IP, please try again later.',
    },
  },
});

publicEnquiryRouter.post(
  '/',
  publicSubmissionLimiter,
  validate(submitEnquirySchema),
  EnquiryController.submitEnquiry
);

// ─── Super Admin Enquiry Router ──────────────────────────────────────────────
const adminEnquiryRouter = Router();

adminEnquiryRouter.use(authenticate);

adminEnquiryRouter.get(
  '/',
  requirePermission(PERMISSIONS.ADMIN_READ),
  EnquiryController.listEnquiries
);

adminEnquiryRouter.get(
  '/:id',
  requirePermission(PERMISSIONS.ADMIN_READ),
  EnquiryController.getEnquiryById
);

adminEnquiryRouter.patch(
  '/:id',
  requirePermission(PERMISSIONS.ADMIN_READ, PERMISSIONS.ADMIN_MANAGE_USERS),
  validate(updateEnquirySchema),
  auditLog('Enquiry'),
  EnquiryController.updateEnquiry
);

adminEnquiryRouter.delete(
  '/:id',
  requireRole('company-owner', 'company-admin'),
  auditLog('Enquiry'),
  EnquiryController.deleteEnquiry
);

adminEnquiryRouter.post(
  '/:id/convert-to-lead',
  requirePermission(PERMISSIONS.CRM_WRITE),
  auditLog('CrmLead'),
  EnquiryController.convertToLead
);

export { publicEnquiryRouter, adminEnquiryRouter };
