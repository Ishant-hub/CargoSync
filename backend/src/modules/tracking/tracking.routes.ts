import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePermission } from '../../middlewares/role.middleware';
import { validateRequest } from '../../middlewares/validate.middleware';
import { Permission } from '../../utils/permissions';
import {
  createLocationUpdateSchema,
  getTripTrackingParamSchema,
  updateStopProgressSchema,
} from './tracking.schema';
import {
  submitLocationUpdateHandler,
  getTripTrackingHandler,
  updateStopProgressHandler,
} from './tracking.controller';

const router = Router();

router.use(authenticate);

// 1. Submit Driver Location Update
router.post(
  '/trips/:id/locations',
  requirePermission(Permission.TRACKING_UPDATE),
  validateRequest(createLocationUpdateSchema),
  submitLocationUpdateHandler
);

// 2. Get Live Trip Tracking
router.get(
  '/trips/:id',
  requirePermission(Permission.TRACKING_READ),
  validateRequest(getTripTrackingParamSchema),
  getTripTrackingHandler
);

// 3. Update Stop Progress (Arrived, Completed, etc.)
router.patch(
  '/trips/:id/stops/:stopId',
  requirePermission(Permission.TRACKING_UPDATE),
  validateRequest(updateStopProgressSchema),
  updateStopProgressHandler
);

export const trackingRouter = router;
