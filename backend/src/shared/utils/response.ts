import { Response } from 'express';

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface SuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta | Record<string, any>;
}

interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

export function sendSuccess<T>(res: Response, data: T, status = 200, meta?: Record<string, any>) {
  const response: SuccessResponse<T> = { success: true, data };
  if (meta) {
    response.meta = meta;
  }
  return res.status(status).json(response);
}

export function sendPaginated<T>(
  res: Response,
  data: T[],
  total: number,
  page: number,
  limit: number
) {
  const totalPages = Math.ceil(total / limit);
  const meta: PaginationMeta = {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };

  return res.status(200).json({
    success: true,
    data,
    meta,
  });
}

export function sendError(res: Response, code: string, message: string, status = 400, details?: any) {
  const response: ErrorResponse = {
    success: false,
    error: { code, message },
  };
  if (details) {
    response.error.details = details;
  }
  return res.status(status).json(response);
}

export function sendCreated<T>(res: Response, data: T) {
  return sendSuccess(res, data, 201);
}

export function sendNoContent(res: Response) {
  return res.status(204).send();
}

// Pagination helpers
export function parsePagination(query: any): { page: number; limit: number; skip: number } {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function parseSorting(query: any, allowedFields: string[]): { orderBy: Record<string, 'asc' | 'desc'> } {
  const sortBy = query.sortBy || 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';

  if (!allowedFields.includes(sortBy)) {
    return { orderBy: { createdAt: 'desc' } };
  }

  return { orderBy: { [sortBy]: sortOrder } };
}
