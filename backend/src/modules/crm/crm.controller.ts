import { Request, Response, NextFunction } from 'express';
import { CrmService } from './crm.service';
import { sendSuccess, sendPaginated, sendCreated } from '../../shared/utils/response';

export class CrmController {
  // Leads
  static async getLeads(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await CrmService.getLeads(req.tenantId!, req.query);
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getLeadById(req: Request, res: Response, next: NextFunction) {
    try {
      const lead = await CrmService.getLeadById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, lead);
    } catch (error) {
      next(error);
    }
  }

  static async createLead(req: Request, res: Response, next: NextFunction) {
    try {
      const ownerId = req.user?.userId;
      const lead = await CrmService.createLead(req.tenantId!, req.body, ownerId);
      return sendCreated(res, lead);
    } catch (error) {
      next(error);
    }
  }

  static async updateLead(req: Request, res: Response, next: NextFunction) {
    try {
      const lead = await CrmService.updateLead(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, lead);
    } catch (error) {
      next(error);
    }
  }

  static async deleteLead(req: Request, res: Response, next: NextFunction) {
    try {
      await CrmService.deleteLead(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Lead deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  static async convertLeadToOpportunity(req: Request, res: Response, next: NextFunction) {
    try {
      const opportunity = await CrmService.convertLeadToOpportunity(req.tenantId!, req.params.id as string);
      return sendSuccess(res, opportunity);
    } catch (error) {
      next(error);
    }
  }

  static async convertLeadToCustomer(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await CrmService.convertLeadToCustomer(req.tenantId!, req.params.id as string);
      return sendSuccess(res, customer);
    } catch (error) {
      next(error);
    }
  }

  // Opportunities
  static async getOpportunities(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await CrmService.getOpportunities(req.tenantId!, req.query);
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getOpportunityById(req: Request, res: Response, next: NextFunction) {
    try {
      const opportunity = await CrmService.getOpportunityById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, opportunity);
    } catch (error) {
      next(error);
    }
  }

  static async createOpportunity(req: Request, res: Response, next: NextFunction) {
    try {
      const opportunity = await CrmService.createOpportunity(req.tenantId!, req.body);
      return sendCreated(res, opportunity);
    } catch (error) {
      next(error);
    }
  }

  static async updateOpportunity(req: Request, res: Response, next: NextFunction) {
    try {
      const opportunity = await CrmService.updateOpportunity(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, opportunity);
    } catch (error) {
      next(error);
    }
  }

  static async deleteOpportunity(req: Request, res: Response, next: NextFunction) {
    try {
      await CrmService.deleteOpportunity(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Opportunity deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Customers
  static async getCustomers(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await CrmService.getCustomers(req.tenantId!, req.query);
      return sendPaginated(res, result.data, result.total, result.page, result.limit);
    } catch (error) {
      next(error);
    }
  }

  static async getCustomerById(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await CrmService.getCustomerById(req.tenantId!, req.params.id as string);
      return sendSuccess(res, customer);
    } catch (error) {
      next(error);
    }
  }

  static async createCustomer(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await CrmService.createCustomer(req.tenantId!, req.body);
      return sendCreated(res, customer);
    } catch (error) {
      next(error);
    }
  }

  static async updateCustomer(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await CrmService.updateCustomer(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, customer);
    } catch (error) {
      next(error);
    }
  }

  // Contacts
  static async getContacts(req: Request, res: Response, next: NextFunction) {
    try {
      const contacts = await CrmService.getContacts(req.tenantId!, req.query);
      return sendSuccess(res, contacts);
    } catch (error) {
      next(error);
    }
  }

  static async createContact(req: Request, res: Response, next: NextFunction) {
    try {
      const contact = await CrmService.createContact(req.tenantId!, req.body);
      return sendCreated(res, contact);
    } catch (error) {
      next(error);
    }
  }

  // Activities
  static async getActivities(req: Request, res: Response, next: NextFunction) {
    try {
      const activities = await CrmService.getActivities(req.tenantId!, req.query);
      return sendSuccess(res, activities);
    } catch (error) {
      next(error);
    }
  }

  static async getMyMeetings(req: Request, res: Response, next: NextFunction) {
    try {
      const meetings = await CrmService.getMyMeetings(req.tenantId!, req.user);
      return sendSuccess(res, meetings);
    } catch (error) {
      next(error);
    }
  }

  static async createActivity(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      const activity = await CrmService.createActivity(req.tenantId!, req.body, userId);
      return sendCreated(res, activity);
    } catch (error) {
      next(error);
    }
  }

  static async completeActivity(req: Request, res: Response, next: NextFunction) {
    try {
      const activity = await CrmService.completeActivity(req.tenantId!, req.params.id as string);
      return sendSuccess(res, activity);
    } catch (error) {
      next(error);
    }
  }

  static async updateActivity(req: Request, res: Response, next: NextFunction) {
    try {
      const activity = await CrmService.updateActivity(req.tenantId!, req.params.id as string, req.body);
      return sendSuccess(res, activity);
    } catch (error) {
      next(error);
    }
  }

  static async deleteActivity(req: Request, res: Response, next: NextFunction) {
    try {
      await CrmService.deleteActivity(req.tenantId!, req.params.id as string);
      return sendSuccess(res, { message: 'Activity deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Notes
  static async getNotes(req: Request, res: Response, next: NextFunction) {
    try {
      const notes = await CrmService.getNotes(req.tenantId!, req.query);
      return sendSuccess(res, notes);
    } catch (error) {
      next(error);
    }
  }

  static async createNote(req: Request, res: Response, next: NextFunction) {
    try {
      const note = await CrmService.createNote(req.tenantId!, req.body, req.user!.userId);
      return sendCreated(res, note);
    } catch (error) {
      next(error);
    }
  }

  // Dashboard
  static async getDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await CrmService.getDashboardStats(req.tenantId!);
      return sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}
