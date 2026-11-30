import { z } from 'zod';
import { TruckTypeEnum } from '../shipment/shipment.schema';

export const TruckStatusEnum = z.enum([
  'AVAILABLE',
  'ON_TRIP',
  'MAINTENANCE',
  'INACTIVE',
]);
export type TruckStatus = z.infer<typeof TruckStatusEnum>;

const phoneRegex = /^(\+?\d{1,4}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?[\d]{7,12}$/;

export const createTruckSchema = z.object({
  body: z.object({
    registrationNumber: z
      .string()
      .min(4, 'Registration number must be at least 4 characters')
      .max(25)
      .transform((val) => val.toUpperCase().replace(/\s+/g, '')),
    truckType: TruckTypeEnum.default('OPEN_BODY'),
    capacityTonnes: z.number().positive('Capacity must be greater than 0 tonnes'),
    availableCapacityTonnes: z.number().positive().optional(),
    volumeCapacityCbm: z.number().positive().optional(),
    lengthMeters: z.number().positive().optional(),
    widthMeters: z.number().positive().optional(),
    heightMeters: z.number().positive().optional(),
    status: TruckStatusEnum.default('AVAILABLE'),

    currentCity: z.string().min(2, 'Current city is required'),
    currentState: z.string().max(100).optional(),
    currentLat: z.number().min(-90).max(90, 'Invalid latitude'),
    currentLng: z.number().min(-180).max(180, 'Invalid longitude'),

    destinationCity: z.string().max(100).optional(),
    destinationLat: z.number().min(-90).max(90).optional(),
    destinationLng: z.number().min(-180).max(180).optional(),

    availableFrom: z.string().datetime().optional(),
    availableUntil: z.string().datetime().optional(),

    hasRefrigeration: z.boolean().default(false),
    hasLiftgate: z.boolean().default(false),
    hasGpsTracking: z.boolean().default(false),
    hazmatCertified: z.boolean().default(false),
    temperatureMin: z.number().optional(),
    temperatureMax: z.number().optional(),

    driverName: z.string().max(100).optional(),
    driverPhone: z.string().regex(phoneRegex).optional(),

    companyId: z.string().uuid().optional(),
  }),
});

export const updateTruckSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid truck ID format'),
  }),
  body: z.object({
    truckType: TruckTypeEnum.optional(),
    capacityTonnes: z.number().positive().optional(),
    availableCapacityTonnes: z.number().positive().optional(),
    volumeCapacityCbm: z.number().positive().optional(),
    status: TruckStatusEnum.optional(),

    currentCity: z.string().min(2).optional(),
    currentState: z.string().max(100).optional(),
    currentLat: z.number().min(-90).max(90).optional(),
    currentLng: z.number().min(-180).max(180).optional(),

    destinationCity: z.string().max(100).optional(),
    destinationLat: z.number().min(-90).max(90).optional(),
    destinationLng: z.number().min(-180).max(180).optional(),

    availableFrom: z.string().datetime().optional(),
    availableUntil: z.string().datetime().optional(),

    hasRefrigeration: z.boolean().optional(),
    hasLiftgate: z.boolean().optional(),
    hasGpsTracking: z.boolean().optional(),
    hazmatCertified: z.boolean().optional(),
    temperatureMin: z.number().optional(),
    temperatureMax: z.number().optional(),

    driverName: z.string().max(100).optional(),
    driverPhone: z.string().regex(phoneRegex).optional(),
  }),
});

export const getTruckParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid truck ID format'),
  }),
});

export const listTrucksQuerySchema = z.object({
  query: z.object({
    truckType: TruckTypeEnum.optional(),
    status: TruckStatusEnum.optional(),
    city: z.string().optional(),
    hasRefrigeration: z.string().optional().transform((v) => (v === 'true' ? true : v === 'false' ? false : undefined)),
    hazmatCertified: z.string().optional().transform((v) => (v === 'true' ? true : v === 'false' ? false : undefined)),
    minCapacityTonnes: z.string().optional().transform((v) => (v ? parseFloat(v) : undefined)),
    companyId: z.string().uuid().optional(),
    page: z.string().optional().transform((v) => (v ? Math.max(1, parseInt(v, 10)) : 1)),
    limit: z.string().optional().transform((v) => (v ? Math.min(100, Math.max(1, parseInt(v, 10))) : 10)),
    sortBy: z.enum(['createdAt', 'capacityTonnes', 'availableCapacityTonnes', 'availableFrom']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }),
});

export type CreateTruckInput = z.infer<typeof createTruckSchema>['body'];
export type UpdateTruckInput = z.infer<typeof updateTruckSchema>['body'];
export type ListTrucksQuery = z.infer<typeof listTrucksQuerySchema>['query'];

