import { z } from 'zod';

export const BookingStatusEnum = z.enum([
  'PENDING',
  'ACCEPTED',
  'CONFIRMED',
  'REJECTED',
  'CANCELLED',
]);

export type BookingStatus = z.infer<typeof BookingStatusEnum>;

export const CreateBookingSchema = z.object({
  shipmentId: z.string().uuid('Invalid shipment ID'),
  truckId: z.string().uuid('Invalid truck ID'),
  agreedPrice: z.number().positive('Agreed price must be positive').optional(),
  currency: z.string().min(3).max(3).default('INR').optional(),
  notes: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional(),
});

export type CreateBookingInput = z.infer<typeof CreateBookingSchema>;

export const RejectBookingSchema = z.object({
  rejectionReason: z.string().min(3, 'Rejection reason must be at least 3 characters').max(500),
});

export type RejectBookingInput = z.infer<typeof RejectBookingSchema>;

export const CancelBookingSchema = z.object({
  cancellationReason: z.string().min(3, 'Cancellation reason must be at least 3 characters').max(500),
});

export type CancelBookingInput = z.infer<typeof CancelBookingSchema>;

export const ListBookingsQuerySchema = z.object({
  status: BookingStatusEnum.optional(),
  shipmentId: z.string().uuid().optional(),
  truckId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListBookingsQuery = z.infer<typeof ListBookingsQuerySchema>;
