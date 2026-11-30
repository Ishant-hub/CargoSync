import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { requirePermission } from '../../middlewares/role.middleware';
import { validateRequest } from '../../middlewares/validate.middleware';
import { Permission } from '../../utils/permissions';
import {
  matchingTrucksQuerySchema,
  truckMatchDetailsParamSchema,
  consolidationQuerySchema,
  consolidationDetailsParamSchema,
  evaluateConsolidationSchema,
} from './matching.schema';
import {
  findMatchingTrucksHandler,
  getTruckMatchDetailsHandler,
  findConsolidationsHandler,
  getConsolidationDetailsHandler,
  evaluateConsolidationHandler,
} from './matching.controller';

const router = Router();

router.use(authenticate);

// Find matching available trucks for a POSTED shipment
router.get(
  '/shipments/:id/trucks',
  requirePermission(Permission.MATCHING_VIEW),
  validateRequest(matchingTrucksQuerySchema),
  findMatchingTrucksHandler
);

// View detailed truck match results & score breakdown
router.get(
  '/shipments/:id/trucks/:truckId',
  requirePermission(Permission.MATCHING_VIEW),
  validateRequest(truckMatchDetailsParamSchema),
  getTruckMatchDetailsHandler
);

// Find compatible shipments for consolidation
router.get(
  '/shipments/:id/consolidations',
  requirePermission(Permission.CONSOLIDATION_VIEW),
  validateRequest(consolidationQuerySchema),
  findConsolidationsHandler
);

// View consolidation recommendations between two shipments
router.get(
  '/shipments/:id/consolidations/:candidateId',
  requirePermission(Permission.CONSOLIDATION_VIEW),
  validateRequest(consolidationDetailsParamSchema),
  getConsolidationDetailsHandler
);

// Evaluate an arbitrary consolidation group of shipments against optional truck
router.post(
  '/consolidations/evaluate',
  requirePermission(Permission.CONSOLIDATION_VIEW),
  validateRequest(evaluateConsolidationSchema),
  evaluateConsolidationHandler
);

export const matchingRouter = router;

