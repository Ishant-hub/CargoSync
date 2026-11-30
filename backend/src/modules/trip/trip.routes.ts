import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePermission } from '../../middlewares/role.middleware';
import { Permission } from '../../utils/permissions';
import {
  createTripHandler,
  listTripsHandler,
  getTripByIdHandler,
  assignDriverHandler,
  unassignDriverHandler,
  updateTripStatusHandler,
  updateStopStatusHandler,
} from './trip.controller';
import {
  submitLocationUpdateHandler,
  getTripTrackingHandler,
} from '../tracking/tracking.controller';
import { validateRequest } from '../../middlewares/validate.middleware';
import { createLocationUpdateSchema } from '../tracking/tracking.schema';

export const tripRouter = Router();

tripRouter.use(authenticate);

tripRouter.post(
  '/',
  requirePermission(Permission.TRIP_CREATE),
  createTripHandler
);

tripRouter.get(
  '/',
  requirePermission(Permission.TRIP_READ),
  listTripsHandler
);

tripRouter.get(
  '/:id',
  requirePermission(Permission.TRIP_READ),
  getTripByIdHandler
);

tripRouter.post(
  '/:id/assign-driver',
  requirePermission(Permission.TRIP_ASSIGN_DRIVER),
  assignDriverHandler
);

tripRouter.post(
  '/:id/unassign-driver',
  requirePermission(Permission.TRIP_ASSIGN_DRIVER),
  unassignDriverHandler
);

tripRouter.patch(
  '/:id/status',
  requirePermission(Permission.TRIP_READ),
  updateTripStatusHandler
);

tripRouter.patch(
  '/:id/stops/:stopId',
  requirePermission(Permission.TRIP_READ),
  updateStopStatusHandler
);

// Phase 9: Live Tracking endpoints
tripRouter.post(
  '/:id/locations',
  requirePermission(Permission.TRACKING_UPDATE),
  validateRequest(createLocationUpdateSchema),
  submitLocationUpdateHandler
);

tripRouter.get(
  '/:id/tracking',
  requirePermission(Permission.TRACKING_READ),
  getTripTrackingHandler
);
