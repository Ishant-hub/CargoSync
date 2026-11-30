import { z } from 'zod';

export const matchingTrucksQuerySchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid shipment ID format'),
  }),
  query: z.object({
    maxDeadheadKm: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(10, parseFloat(val)) : 300)),
    capacityWeight: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(0, Math.min(1, parseFloat(val))) : 0.35)),
    distanceWeight: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(0, Math.min(1, parseFloat(val))) : 0.35)),
    timingWeight: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(0, Math.min(1, parseFloat(val))) : 0.20)),
    featureWeight: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(0, Math.min(1, parseFloat(val))) : 0.10)),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? Math.min(50, Math.max(1, parseInt(val, 10))) : 10)),
  }),
});

export const truckMatchDetailsParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid shipment ID format'),
    truckId: z.string().uuid('Invalid truck ID format'),
  }),
});

export const consolidationQuerySchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid shipment ID format'),
  }),
  query: z.object({
    maxDetourKm: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(10, parseFloat(val)) : 200)),
    maxOriginRadiusKm: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(10, parseFloat(val)) : 100)),
    maxDestinationRadiusKm: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(10, parseFloat(val)) : 150)),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? Math.min(50, Math.max(1, parseInt(val, 10))) : 10)),
  }),
});

export const consolidationDetailsParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid shipment ID format'),
    candidateId: z.string().uuid('Invalid candidate shipment ID format'),
  }),
});

export const evaluateConsolidationSchema = z.object({
  body: z.object({
    shipmentIds: z
      .array(z.string().uuid('Invalid shipment ID format'))
      .min(2, 'At least 2 shipments are required for consolidation evaluation')
      .max(10, 'Maximum 10 shipments can be evaluated simultaneously'),
    truckId: z.string().uuid('Invalid truck ID format').optional(),
  }),
});

export type MatchingTrucksQuery = z.infer<typeof matchingTrucksQuerySchema>['query'];
export type ConsolidationQuery = z.infer<typeof consolidationQuerySchema>['query'];
export type EvaluateConsolidationInput = z.infer<typeof evaluateConsolidationSchema>['body'];

