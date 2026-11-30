import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePermission } from '../../middlewares/role.middleware';
import { validateRequest } from '../../middlewares/validate.middleware';
import { Permission } from '../../utils/permissions';
import {
  createShipmentSchema,
  updateShipmentSchema,
  cancelShipmentSchema,
  transitionStatusSchema,
  getShipmentParamSchema,
  listShipmentsQuerySchema,
} from './shipment.schema';
import {
  createShipmentHandler,
  getShipmentHandler,
  listShipmentsHandler,
  updateShipmentHandler,
  cancelShipmentHandler,
  publishShipmentHandler,
  transitionStatusHandler,
} from './shipment.controller';

const router = Router();

// All shipment operations require authentication
router.use(authenticate);

// Create a new shipment
router.post(
  '/',
  requirePermission(Permission.SHIPMENT_CREATE),
  validateRequest(createShipmentSchema),
  createShipmentHandler
);

// List and filter shipments (paginated)
router.get(
  '/',
  requirePermission(Permission.SHIPMENT_VIEW),
  validateRequest(listShipmentsQuerySchema),
  listShipmentsHandler
);

// Get shipment details by ID
router.get(
  '/:id',
  requirePermission(Permission.SHIPMENT_VIEW),
  validateRequest(getShipmentParamSchema),
  getShipmentHandler
);

// Update shipment details (allowed only in DRAFT or POSTED status)
router.put(
  '/:id',
  requirePermission(Permission.SHIPMENT_UPDATE),
  validateRequest(updateShipmentSchema),
  updateShipmentHandler
);

// Publish shipment (transition DRAFT -> POSTED)
router.post(
  '/:id/publish',
  requirePermission(Permission.SHIPMENT_UPDATE),
  validateRequest(getShipmentParamSchema),
  publishShipmentHandler
);

// Transition shipment lifecycle status with validation
router.patch(
  '/:id/status',
  requirePermission(Permission.SHIPMENT_UPDATE),
  validateRequest(transitionStatusSchema),
  transitionStatusHandler
);

// Cancel a shipment (allowed only if DRAFT, POSTED, or BOOKED)
router.post(
  '/:id/cancel',
  requirePermission(Permission.SHIPMENT_CANCEL),
  validateRequest(cancelShipmentSchema),
  cancelShipmentHandler
);

export const shipmentRouter = router;

