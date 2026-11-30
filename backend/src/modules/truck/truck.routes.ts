import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePermission } from '../../middlewares/role.middleware';
import { validateRequest } from '../../middlewares/validate.middleware';
import { Permission } from '../../utils/permissions';
import {
  createTruckSchema,
  updateTruckSchema,
  getTruckParamSchema,
  listTrucksQuerySchema,
} from './truck.schema';
import {
  createTruckHandler,
  getTruckHandler,
  listTrucksHandler,
  updateTruckHandler,
} from './truck.controller';

const router = Router();

router.use(authenticate);

// Create truck (Fleet Manager, Company Admin, Platform Admin)
router.post(
  '/',
  requirePermission(Permission.TRUCK_CREATE),
  validateRequest(createTruckSchema),
  createTruckHandler
);

// List trucks
router.get(
  '/',
  requirePermission(Permission.TRUCK_READ),
  validateRequest(listTrucksQuerySchema),
  listTrucksHandler
);

// Get truck details
router.get(
  '/:id',
  requirePermission(Permission.TRUCK_READ),
  validateRequest(getTruckParamSchema),
  getTruckHandler
);

// Update truck details
router.put(
  '/:id',
  requirePermission(Permission.TRUCK_UPDATE),
  validateRequest(updateTruckSchema),
  updateTruckHandler
);

export const truckRouter = router;

