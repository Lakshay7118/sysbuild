import { Router } from 'express';
import { CrmController } from './crm.controller';
import {
  authenticate,
  resolveTenant,
  verifyTenantMembership,
  requirePermission,
  requireEnabledModule,
  PERMISSIONS,
  validate,
  auditLog,
} from '../../shared/middlewares';
import {
  createLeadSchema,
  updateLeadSchema,
  createOpportunitySchema,
  updateOpportunitySchema,
  createCustomerSchema,
  updateCustomerSchema,
  createContactSchema,
  createActivitySchema,
  createNoteSchema,
} from './crm.schema';

const router = Router();

router.use(authenticate, resolveTenant, verifyTenantMembership);
router.use(requireEnabledModule('crm'));

// Dashboard
router.get('/dashboard', requirePermission(PERMISSIONS.CRM_READ), CrmController.getDashboard);

// Leads
router.get('/leads', requirePermission(PERMISSIONS.CRM_READ), CrmController.getLeads);
router.get('/leads/:id', requirePermission(PERMISSIONS.CRM_READ), CrmController.getLeadById);
router.post(
  '/leads',
  requirePermission(PERMISSIONS.CRM_CREATE, PERMISSIONS.CRM_WRITE),
  validate(createLeadSchema),
  auditLog('CrmLead'),
  CrmController.createLead
);
router.patch(
  '/leads/:id',
  requirePermission(PERMISSIONS.CRM_WRITE),
  validate(updateLeadSchema),
  auditLog('CrmLead'),
  CrmController.updateLead
);
router.delete('/leads/:id', requirePermission(PERMISSIONS.CRM_DELETE), auditLog('CrmLead'), CrmController.deleteLead);

router.post(
  '/leads/:id/convert-to-opportunity',
  requirePermission(PERMISSIONS.CRM_WRITE),
  auditLog('CrmOpportunity'),
  CrmController.convertLeadToOpportunity
);
router.post(
  '/leads/:id/convert-to-customer',
  requirePermission(PERMISSIONS.CRM_WRITE),
  auditLog('CrmCustomer'),
  CrmController.convertLeadToCustomer
);

// Opportunities
router.get('/opportunities', requirePermission(PERMISSIONS.CRM_READ), CrmController.getOpportunities);
router.get('/opportunities/:id', requirePermission(PERMISSIONS.CRM_READ), CrmController.getOpportunityById);
router.post(
  '/opportunities',
  requirePermission(PERMISSIONS.CRM_WRITE),
  validate(createOpportunitySchema),
  auditLog('CrmOpportunity'),
  CrmController.createOpportunity
);
router.patch(
  '/opportunities/:id',
  requirePermission(PERMISSIONS.CRM_WRITE),
  validate(updateOpportunitySchema),
  auditLog('CrmOpportunity'),
  CrmController.updateOpportunity
);
router.delete(
  '/opportunities/:id',
  requirePermission(PERMISSIONS.CRM_DELETE),
  auditLog('CrmOpportunity'),
  CrmController.deleteOpportunity
);

// Customers
router.get('/customers', requirePermission(PERMISSIONS.CRM_READ), CrmController.getCustomers);
router.get('/customers/:id', requirePermission(PERMISSIONS.CRM_READ), CrmController.getCustomerById);
router.post(
  '/customers',
  requirePermission(PERMISSIONS.CRM_WRITE),
  validate(createCustomerSchema),
  auditLog('CrmCustomer'),
  CrmController.createCustomer
);
router.patch(
  '/customers/:id',
  requirePermission(PERMISSIONS.CRM_WRITE),
  validate(updateCustomerSchema),
  auditLog('CrmCustomer'),
  CrmController.updateCustomer
);

// Contacts
router.get('/contacts', requirePermission(PERMISSIONS.CRM_READ), CrmController.getContacts);
router.post(
  '/contacts',
  requirePermission(PERMISSIONS.CRM_WRITE),
  validate(createContactSchema),
  auditLog('CrmContact'),
  CrmController.createContact
);

// Activities
router.get('/my-meetings', CrmController.getMyMeetings);
router.get('/activities', requirePermission(PERMISSIONS.CRM_READ), CrmController.getActivities);
router.post(
  '/activities',
  requirePermission(PERMISSIONS.CRM_WRITE),
  auditLog('CrmActivity'),
  CrmController.createActivity
);
router.patch(
  '/activities/:id/complete',
  requirePermission(PERMISSIONS.CRM_WRITE),
  auditLog('CrmActivity'),
  CrmController.completeActivity
);
router.patch(
  '/activities/:id',
  requirePermission(PERMISSIONS.CRM_WRITE),
  auditLog('CrmActivity'),
  CrmController.updateActivity
);
router.delete(
  '/activities/:id',
  requirePermission(PERMISSIONS.CRM_DELETE),
  auditLog('CrmActivity'),
  CrmController.deleteActivity
);

// Notes
router.get('/notes', requirePermission(PERMISSIONS.CRM_READ), CrmController.getNotes);
router.post(
  '/notes',
  requirePermission(PERMISSIONS.CRM_WRITE),
  validate(createNoteSchema),
  auditLog('CrmNote'),
  CrmController.createNote
);

export const crmRoutes = router;
