import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePermission } from '../../middlewares/role.middleware';
import { Permission } from '../../utils/permissions';
import {
  createBookingHandler,
  listBookingsHandler,
  getBookingByIdHandler,
  acceptBookingHandler,
  rejectBookingHandler,
  confirmBookingHandler,
  cancelBookingHandler,
} from './booking.controller';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.post(
  '/',
  requirePermission(Permission.BOOKING_CREATE),
  createBookingHandler
);

bookingRouter.get(
  '/',
  requirePermission(Permission.BOOKING_READ),
  listBookingsHandler
);

bookingRouter.get(
  '/:id',
  requirePermission(Permission.BOOKING_READ),
  getBookingByIdHandler
);

bookingRouter.post(
  '/:id/accept',
  requirePermission(Permission.BOOKING_MANAGE),
  acceptBookingHandler
);

bookingRouter.post(
  '/:id/reject',
  requirePermission(Permission.BOOKING_MANAGE),
  rejectBookingHandler
);

bookingRouter.post(
  '/:id/confirm',
  requirePermission(Permission.BOOKING_READ),
  confirmBookingHandler
);

bookingRouter.post(
  '/:id/cancel',
  requirePermission(Permission.BOOKING_CANCEL),
  cancelBookingHandler
);
