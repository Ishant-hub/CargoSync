import { z } from 'zod';

export const TripStatusEnum = z.enum([
  'PLANNED',
  'ASSIGNED',
  'STARTED',
  'COMPLETED',
  'CANCELLED',
]);

export type TripStatus = z.infer<typeof TripStatusEnum>;

export const StopTypeEnum = z.enum(['PICKUP', 'DELIVERY']);
export type StopType = z.infer<typeof StopTypeEnum>;

export const StopStatusEnum = z.enum(['PENDING', 'ARRIVED', 'COMPLETED', 'SKIPPED']);
export type StopStatus = z.infer<typeof StopStatusEnum>;

export const CreateTripStopSchema = z.object({
  shipmentId: z.string().uuid().optional(),
  stopNumber: z.number().int().min(1),
  stopType: StopTypeEnum,
  city: z.string().min(1),
  state: z.string().optional(),
  address: z.string().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  plannedTime: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
});

export type CreateTripStopInput = z.infer<typeof CreateTripStopSchema>;

export const CreateTripSchema = z.object({
  bookingIds: z.array(z.string().uuid('Invalid booking ID')).min(1, 'At least one booking is required'),
  truckId: z.string().uuid('Invalid truck ID').optional(),
  driverId: z.string().uuid('Invalid driver ID').optional(),
  plannedDeparture: z.string().datetime().optional(),
  plannedArrival: z.string().datetime().optional(),
  notes: z.string().max(1000).optional(),
  stops: z.array(CreateTripStopSchema).optional(),
});

export type CreateTripInput = z.infer<typeof CreateTripSchema>;

export const AssignDriverSchema = z.object({
  driverId: z.string().uuid('Driver user ID is required'),
});

export type AssignDriverInput = z.infer<typeof AssignDriverSchema>;

export const UpdateTripStatusSchema = z.object({
  status: z.enum(['STARTED', 'COMPLETED', 'CANCELLED']),
  cancellationReason: z.string().min(3).max(500).optional(),
});

export type UpdateTripStatusInput = z.infer<typeof UpdateTripStatusSchema>;

export const UpdateStopStatusSchema = z.object({
  status: z.enum(['ARRIVED', 'COMPLETED', 'SKIPPED']),
  notes: z.string().max(500).optional(),
});

export type UpdateStopStatusInput = z.infer<typeof UpdateStopStatusSchema>;

export const ListTripsQuerySchema = z.object({
  status: TripStatusEnum.optional(),
  truckId: z.string().uuid().optional(),
  driverId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListTripsQuery = z.infer<typeof ListTripsQuerySchema>;
