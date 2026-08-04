import { z } from 'zod';

export const createAssetSchema = z.object({
  name: z.string().min(2, 'Asset name is required'),
  serialNumber: z.string().min(1, 'Serial number is required'),
  category: z.enum(['ASSET', 'FLEET', 'MACHINERY']).default('ASSET'),
  purchaseDate: z.string().or(z.date()),
  acquisitionCost: z.number().positive('Cost must be positive'),
  warrantyMonths: z.number().int().min(0).default(12),
  depreciationRate: z.number().min(0).max(100).default(10),
  status: z.enum(['AVAILABLE', 'IN_USE', 'MAINTENANCE', 'DISPOSED']).default('AVAILABLE'),
  notes: z.string().optional(),
});

export const updateAssetSchema = createAssetSchema.partial();

export const createFleetSchema = z.object({
  assetId: z.string().optional(),
  name: z.string().min(2, 'Vehicle name is required'),
  serialNumber: z.string().min(1, 'Serial number is required'),
  licensePlate: z.string().min(1, 'License plate is required'),
  gpsCoordinates: z.string().optional(),
  driverName: z.string().optional(),
  insurancePolicy: z.string().optional(),
  insuranceExpiry: z.string().or(z.date()).optional(),
  odometerKm: z.number().int().min(0).default(0),
  nextServiceKm: z.number().int().positive('Next service target must be greater than zero'),
  acquisitionCost: z.number().positive('Acquisition cost must be greater than zero'),
});

export const updateFleetSchema = z.object({
  licensePlate: z.string().optional(),
  gpsCoordinates: z.string().optional(),
  driverName: z.string().optional(),
  insurancePolicy: z.string().optional(),
  insuranceExpiry: z.string().or(z.date()).optional(),
  odometerKm: z.number().int().min(0).optional(),
  nextServiceKm: z.number().int().min(0).optional(),
  status: z.enum(['AVAILABLE', 'IN_USE', 'MAINTENANCE', 'DISPOSED']).optional(),
});

export const createMachinerySchema = z.object({
  assetId: z.string().optional(),
  name: z.string().min(2, 'Machinery name is required'),
  serialNumber: z.string().min(1, 'Serial number is required'),
  operatorName: z.string().optional(),
  runningHours: z.number().int().min(0).default(0),
  fuelLevelPercent: z.number().min(0).max(100).default(100),
  lastServiceDate: z.string().or(z.date()).optional(),
  nextServiceDate: z.string().or(z.date()).optional(),
  acquisitionCost: z.number().positive('Acquisition cost must be greater than zero'),
  status: z.enum(['AVAILABLE', 'IN_USE', 'MAINTENANCE', 'DISPOSED']).default('AVAILABLE'),
});

export const updateMachinerySchema = z.object({
  operatorName: z.string().optional(),
  runningHours: z.number().int().min(0).optional(),
  fuelLevelPercent: z.number().min(0).max(100).optional(),
  lastServiceDate: z.string().or(z.date()).optional(),
  nextServiceDate: z.string().or(z.date()).optional(),
  status: z.enum(['AVAILABLE', 'IN_USE', 'MAINTENANCE', 'DISPOSED']).optional(),
});

export const createAllocationSchema = z.object({
  assetId: z.string().min(1, 'Asset is required'),
  projectId: z.string().optional(),
  allocatedBy: z.string().optional(),
  startDate: z.string().or(z.date()),
  endDate: z.string().or(z.date()).optional(),
  notes: z.string().optional(),
}).refine((data) => {
  if (!data.endDate) return true;
  return new Date(data.endDate).getTime() >= new Date(data.startDate).getTime();
}, { message: 'End date must be on or after the start date', path: ['endDate'] });

export const updateAllocationSchema = z.object({
  status: z.enum(['SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
  endDate: z.string().or(z.date()).optional(),
  notes: z.string().optional(),
});

export const createFuelLogSchema = z.object({
  assetId: z.string().min(1, 'Asset is required'),
  projectId: z.string().optional(),
  logDate: z.string().or(z.date()).optional(),
  fuelLiters: z.number().positive('Fuel liters must be positive'),
  costPerLiter: z.number().positive('Cost per liter must be positive'),
  odometerOrHours: z.number().int().min(0).optional(),
  notes: z.string().optional(),
});

export const createWorkOrderSchema = z.object({
  assetId: z.string().min(1, 'Asset is required'),
  workOrderNumber: z.string().min(1).optional(),
  title: z.string().min(2, 'Title is required'),
  description: z.string().optional(),
  serviceType: z.string().default('PREVENTIVE'),
  priority: z.string().default('MEDIUM'),
  cost: z.number().min(0).default(0),
  scheduledDate: z.string().or(z.date()),
  assignedTo: z.string().optional(),
});

export const updateWorkOrderSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  cost: z.number().min(0).optional(),
  completedDate: z.string().or(z.date()).optional(),
  assignedTo: z.string().optional(),
});
