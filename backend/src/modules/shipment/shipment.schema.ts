import { z } from 'zod';

export const ShipmentStatusEnum = z.enum([
  'DRAFT',
  'POSTED',
  'BOOKED',
  'IN_TRANSIT',
  'DELIVERED',
  'CANCELLED',
]);
export type ShipmentStatus = z.infer<typeof ShipmentStatusEnum>;

export const ShipmentCategoryEnum = z.enum([
  'GENERAL_CARGO',
  'PERISHABLE',
  'FRAGILE',
  'HAZARDOUS',
  'ELECTRONICS',
  'HEAVY_MACHINERY',
  'AGRICULTURE',
  'TEXTILES',
  'PHARMACEUTICAL',
  'OTHER',
]);
export type ShipmentCategory = z.infer<typeof ShipmentCategoryEnum>;

export const TruckTypeEnum = z.enum([
  'OPEN_BODY',
  'CONTAINER',
  'TRAILER',
  'TANKER',
  'REFRIGERATED',
  'FLATBED',
  'ANY',
]);
export type TruckType = z.infer<typeof TruckTypeEnum>;

// Phone regex allowing Indian or international E.164 formats
const phoneRegex = /^(\+?\d{1,4}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?[\d]{7,12}$/;

export const createShipmentSchema = z.object({
  body: z
    .object({
      title: z.string().max(120).optional(),
      goodsDescription: z.string().min(3, 'Goods description must be at least 3 characters').max(1000),
      category: ShipmentCategoryEnum.default('GENERAL_CARGO'),

      // Pickup details
      pickupAddress: z.string().min(5, 'Pickup address is required'),
      pickupCity: z.string().min(2, 'Pickup city is required'),
      pickupState: z.string().max(100).optional(),
      pickupPincode: z.string().max(20).optional(),
      pickupLat: z.number().min(-90).max(90, 'Invalid latitude (-90 to 90)'),
      pickupLng: z.number().min(-180).max(180, 'Invalid longitude (-180 to 180)'),
      pickupContactName: z.string().min(2, 'Pickup contact name is required'),
      pickupContactPhone: z.string().regex(phoneRegex, 'Invalid pickup contact phone number'),
      pickupWindowStart: z.string().datetime({ message: 'pickupWindowStart must be an ISO datetime string' }),
      pickupWindowEnd: z.string().datetime({ message: 'pickupWindowEnd must be an ISO datetime string' }),

      // Delivery details
      deliveryAddress: z.string().min(5, 'Delivery address is required'),
      deliveryCity: z.string().min(2, 'Delivery city is required'),
      deliveryState: z.string().max(100).optional(),
      deliveryPincode: z.string().max(20).optional(),
      deliveryLat: z.number().min(-90).max(90, 'Invalid latitude (-90 to 90)'),
      deliveryLng: z.number().min(-180).max(180, 'Invalid longitude (-180 to 180)'),
      deliveryContactName: z.string().min(2, 'Delivery contact name is required'),
      deliveryContactPhone: z.string().regex(phoneRegex, 'Invalid delivery contact phone number'),
      deliveryWindowStart: z.string().datetime({ message: 'deliveryWindowStart must be an ISO datetime string' }).optional(),
      deliveryWindowEnd: z.string().datetime({ message: 'deliveryWindowEnd must be an ISO datetime string' }),

      // Specifications
      weightKg: z.number().positive('Weight must be greater than 0 kg'),
      quantity: z.number().int().positive().optional(),
      volumeCbm: z.number().positive().optional(),
      lengthCm: z.number().positive().optional(),
      widthCm: z.number().positive().optional(),
      heightCm: z.number().positive().optional(),

      // Vehicle
      requiredTruckType: TruckTypeEnum.default('ANY'),
      requiredCapacityTonnes: z.number().positive().optional(),

      // Handling & Special instructions
      specialInstructions: z.string().max(1000).optional(),
      fragile: z.boolean().default(false),
      requiresTemperatureControl: z.boolean().default(false),
      temperatureMin: z.number().optional(),
      temperatureMax: z.number().optional(),

      // Pricing & Financial
      estimatedPrice: z.number().positive().optional(),
      currency: z.string().length(3).default('INR'),

      // Tenancy & Initial State
      companyId: z.string().uuid().optional(),
      status: z.enum(['DRAFT', 'POSTED']).default('DRAFT'),
    })
    .refine(
      (data) => new Date(data.pickupWindowEnd) >= new Date(data.pickupWindowStart),
      {
        message: 'pickupWindowEnd must be greater than or equal to pickupWindowStart',
        path: ['pickupWindowEnd'],
      }
    )
    .refine(
      (data) => new Date(data.deliveryWindowEnd) >= new Date(data.pickupWindowStart),
      {
        message: 'deliveryWindowEnd must be after pickupWindowStart',
        path: ['deliveryWindowEnd'],
      }
    ),
});

export const updateShipmentSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid shipment ID format'),
  }),
  body: z
    .object({
      title: z.string().max(120).optional(),
      goodsDescription: z.string().min(3).max(1000).optional(),
      category: ShipmentCategoryEnum.optional(),

      // Pickup details
      pickupAddress: z.string().min(5).optional(),
      pickupCity: z.string().min(2).optional(),
      pickupState: z.string().max(100).optional(),
      pickupPincode: z.string().max(20).optional(),
      pickupLat: z.number().min(-90).max(90).optional(),
      pickupLng: z.number().min(-180).max(180).optional(),
      pickupContactName: z.string().min(2).optional(),
      pickupContactPhone: z.string().regex(phoneRegex).optional(),
      pickupWindowStart: z.string().datetime().optional(),
      pickupWindowEnd: z.string().datetime().optional(),

      // Delivery details
      deliveryAddress: z.string().min(5).optional(),
      deliveryCity: z.string().min(2).optional(),
      deliveryState: z.string().max(100).optional(),
      deliveryPincode: z.string().max(20).optional(),
      deliveryLat: z.number().min(-90).max(90).optional(),
      deliveryLng: z.number().min(-180).max(180).optional(),
      deliveryContactName: z.string().min(2).optional(),
      deliveryContactPhone: z.string().regex(phoneRegex).optional(),
      deliveryWindowStart: z.string().datetime().optional(),
      deliveryWindowEnd: z.string().datetime().optional(),

      // Specifications
      weightKg: z.number().positive().optional(),
      quantity: z.number().int().positive().optional(),
      volumeCbm: z.number().positive().optional(),
      lengthCm: z.number().positive().optional(),
      widthCm: z.number().positive().optional(),
      heightCm: z.number().positive().optional(),

      // Vehicle
      requiredTruckType: TruckTypeEnum.optional(),
      requiredCapacityTonnes: z.number().positive().optional(),

      // Handling & Special instructions
      specialInstructions: z.string().max(1000).optional(),
      fragile: z.boolean().optional(),
      requiresTemperatureControl: z.boolean().optional(),
      temperatureMin: z.number().optional(),
      temperatureMax: z.number().optional(),

      // Pricing & Commercial
      estimatedPrice: z.number().positive().optional(),
      currency: z.string().length(3).optional(),
    })
    .refine(
      (data) => {
        if (data.pickupWindowStart && data.pickupWindowEnd) {
          return new Date(data.pickupWindowEnd) >= new Date(data.pickupWindowStart);
        }
        return true;
      },
      {
        message: 'pickupWindowEnd must be greater than or equal to pickupWindowStart',
        path: ['pickupWindowEnd'],
      }
    ),
});

export const cancelShipmentSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid shipment ID format'),
  }),
  body: z
    .object({
      reason: z.string().min(3, 'Cancellation reason must be at least 3 characters').max(500).optional(),
    })
    .optional(),
});

export const transitionStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid shipment ID format'),
  }),
  body: z.object({
    status: ShipmentStatusEnum,
    reason: z.string().max(500).optional(),
  }),
});

export const getShipmentParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid shipment ID format'),
  }),
});

export const listShipmentsQuerySchema = z.object({
  query: z.object({
    status: ShipmentStatusEnum.optional(),
    category: ShipmentCategoryEnum.optional(),
    pickupCity: z.string().optional(),
    deliveryCity: z.string().optional(),
    search: z.string().optional(),
    companyId: z.string().uuid().optional(),
    page: z
      .string()
      .optional()
      .transform((val) => (val ? Math.max(1, parseInt(val, 10) || 1) : 1)),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? Math.min(100, Math.max(1, parseInt(val, 10) || 10)) : 10)),
    sortBy: z
      .enum(['createdAt', 'pickupWindowStart', 'deliveryWindowEnd', 'weightKg', 'estimatedPrice', 'status'])
      .default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }),
});

export type CreateShipmentInput = z.infer<typeof createShipmentSchema>['body'];
export type UpdateShipmentInput = z.infer<typeof updateShipmentSchema>['body'];
export type ListShipmentsQuery = z.infer<typeof listShipmentsQuerySchema>['query'];

