import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePermission } from '../../middlewares/role.middleware';
import { validateRequest } from '../../middlewares/validate.middleware';
import { Permission } from '../../utils/permissions';
import {
  listFleetTrucksQuerySchema,
  getFleetTruckParamSchema,
  listFleetDriversQuerySchema,
  listActiveTripsQuerySchema,
} from './fleet.schema';
import {
  getFleetOverviewHandler,
  listFleetTrucksHandler,
  getFleetTruckDetailsHandler,
  listFleetDriversHandler,
  listFleetActiveTripsHandler,
} from './fleet.controller';

const router = Router();

router.use(authenticate);

// 1. Fleet Overview & Summary
router.get(
  '/overview',
  requirePermission(Permission.FLEET_READ),
  getFleetOverviewHandler
);

// 2. List Fleet Trucks
router.get(
  '/trucks',
  requirePermission(Permission.FLEET_READ),
  validateRequest(listFleetTrucksQuerySchema),
  listFleetTrucksHandler
);

// 3. Get Fleet Truck Details
router.get(
  '/trucks/:id',
  requirePermission(Permission.FLEET_READ),
  validateRequest(getFleetTruckParamSchema),
  getFleetTruckDetailsHandler
);

// 4. List Fleet Drivers
router.get(
  '/drivers',
  requirePermission(Permission.FLEET_READ),
  validateRequest(listFleetDriversQuerySchema),
  listFleetDriversHandler
);

// 5. List Active Trips
router.get(
  '/active-trips',
  requirePermission(Permission.FLEET_READ),
  validateRequest(listActiveTripsQuerySchema),
  listFleetActiveTripsHandler
);

export const fleetRouter = router;
