import { z } from 'zod';
import { TruckTypeEnum } from '../shipment/shipment.schema';

export const TruckStatusEnum = z.enum(['AVAILABLE', 'ON_TRIP', 'MAINTENANCE', 'INACTIVE']);

export const listFleetTrucksQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: TruckStatusEnum.optional(),
    truckType: TruckTypeEnum.optional(),
    currentCity: z.string().optional(),
    hasGpsTracking: z
      .union([z.boolean(), z.string().transform((v) => v === 'true')])
      .optional(),
    search: z.string().optional(),
  }),
});

export const getFleetTruckParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid truck ID format'),
  }),
});

export const listFleetDriversQuerySchema = z.object({
  query: z.object({
    isAssigned: z
      .union([z.boolean(), z.string().transform((v) => v === 'true')])
      .optional(),
    search: z.string().optional(),
  }),
});

export const listActiveTripsQuerySchema = z.object({
  query: z.object({
    driverId: z.string().uuid('Invalid driver ID format').optional(),
    truckId: z.string().uuid('Invalid truck ID format').optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export type ListFleetTrucksQuery = z.infer<typeof listFleetTrucksQuerySchema>['query'];
export type ListFleetDriversQuery = z.infer<typeof listFleetDriversQuerySchema>['query'];
export type ListActiveTripsQuery = z.infer<typeof listActiveTripsQuerySchema>['query'];
