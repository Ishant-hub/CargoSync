import { z } from 'zod';
import { StopStatus } from '@prisma/client';

export const createLocationUpdateSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid trip ID format'),
  }),
  body: z.object({
    latitude: z.number().min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90'),
    longitude: z.number().min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180'),
    heading: z.number().min(0, 'Heading must be between 0 and 360').max(360, 'Heading must be between 0 and 360').optional(),
    speed: z.number().min(0, 'Speed must be non-negative').optional(),
    accuracy: z.number().min(0, 'Accuracy must be non-negative').optional(),
    timestamp: z.string().datetime({ message: 'timestamp must be an ISO datetime string' }).optional(),
  }),
});

export const getTripTrackingParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid trip ID format'),
  }),
});

export const updateStopProgressSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid trip ID format'),
    stopId: z.string().uuid('Invalid stop ID format'),
  }),
  body: z.object({
    status: z.enum(['PENDING', 'ARRIVED', 'COMPLETED', 'SKIPPED'] as const),
    notes: z.string().max(500).optional(),
  }),
});

export type CreateLocationUpdateInput = z.infer<typeof createLocationUpdateSchema>['body'];
export type UpdateStopProgressInput = z.infer<typeof updateStopProgressSchema>['body'];
