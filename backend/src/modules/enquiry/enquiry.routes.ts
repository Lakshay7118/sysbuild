import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { EnquiryController } from './enquiry.controller';
import { authenticate, requireSuperAdmin, validate } from '../../shared/middlewares';
import { submitEnquirySchema, updateEnquirySchema } from './enquiry.schema';

// ─── Public Enquiry Router ──────────────────────────────────────────────────
const publicEnquiryRouter = Router();

const publicSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Max 30 enquiries per IP per 15 mins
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
adminEnquiryRouter.use(authenticate, requireSuperAdmin);

// GET enquiries directly from PostgreSQL database
adminEnquiryRouter.get('/', EnquiryController.listEnquiries);

// GET enquiry details by ID
adminEnquiryRouter.get('/:id', EnquiryController.getEnquiryById);

// PATCH enquiry status, notes, or assignment
adminEnquiryRouter.patch('/:id', validate(updateEnquirySchema), EnquiryController.updateEnquiry);

// DELETE enquiry
adminEnquiryRouter.delete('/:id', EnquiryController.deleteEnquiry);

// POST convert enquiry to CRM lead
adminEnquiryRouter.post('/:id/convert-to-lead', EnquiryController.convertToLead);

// POST approve enquiry (converts to Tenant Company & provisions Admin user)
adminEnquiryRouter.post('/:id/approve', EnquiryController.approveEnquiry);

// POST decline enquiry (records reason & sends warning email)
adminEnquiryRouter.post('/:id/decline', EnquiryController.declineEnquiry);

export { publicEnquiryRouter, adminEnquiryRouter };
