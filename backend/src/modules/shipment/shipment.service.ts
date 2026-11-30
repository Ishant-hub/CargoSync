import { randomUUID } from 'crypto';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import {
  CreateShipmentInput,
  UpdateShipmentInput,
  ListShipmentsQuery,
  ShipmentStatus,
} from './shipment.schema';

export interface ActorContext {
  userId: string;
  role: string;
  companyRole?: string | null;
  companyId?: string | null;
}

// ─── Lifecycle State Machine ─────────────────────────────────────────

const VALID_TRANSITIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  DRAFT: ['POSTED', 'CANCELLED'],
  POSTED: ['DRAFT', 'BOOKED', 'CANCELLED'],
  BOOKED: ['IN_TRANSIT', 'CANCELLED'],
  IN_TRANSIT: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export function isValidTransition(current: ShipmentStatus, target: ShipmentStatus): boolean {
  if (current === target) return true;
  return VALID_TRANSITIONS[current]?.includes(target) ?? false;
}

export function generateShipmentNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `SHP-${dateStr}-${rand}`;
}

// ─── Access Control & Ownership Helper ──────────────────────────────

export async function verifyShipmentAccess(
  shipment: any,
  actor: ActorContext,
  action: 'view' | 'update' | 'cancel' | 'status_change' | 'delete'
): Promise<void> {
  // Platform admin has universal access
  if (actor.role === 'PLATFORM_ADMIN') {
    return;
  }

  // Drivers and Fleet Managers cannot create or modify shipments
  if (['update', 'cancel', 'status_change', 'delete'].includes(action)) {
    if (actor.role === 'DRIVER' || actor.role === 'FLEET_MANAGER') {
      throw new AppError('Drivers and Fleet Managers are not permitted to modify shipments', 403);
    }
  }

  // Company Shipment check
  if (shipment.companyId) {
    const membership = await prisma.companyMembership.findFirst({
      where: {
        userId: actor.userId,
        companyId: shipment.companyId,
        status: 'ACTIVE',
      },
    });

    if (!membership) {
      throw new AppError('You do not have access to shipments belonging to this company', 403);
    }

    if (['update', 'cancel', 'status_change', 'delete'].includes(action)) {
      const isCompanyPrivileged = ['ADMIN', 'DISPATCHER'].includes(membership.role);
      const isCreator = shipment.shipperId === actor.userId;
      if (!isCompanyPrivileged && !isCreator) {
        throw new AppError('Only company admins, dispatchers, or the creator can modify company shipments', 403);
      }
    }
    return;
  }

  // Individual Shipment check
  if (shipment.shipperId !== actor.userId) {
    throw new AppError(
      action === 'view'
        ? 'You do not have permission to view this shipment'
        : 'You do not have permission to modify this shipment',
      403
    );
  }
}

// ─── Service Methods ─────────────────────────────────────────────────

export async function createShipment(actor: ActorContext, input: CreateShipmentInput) {
  if (actor.role === 'DRIVER') {
    throw new AppError('Drivers are not permitted to create shipments', 403);
  }
  if (actor.role === 'FLEET_MANAGER') {
    throw new AppError('Fleet Managers are not permitted to create shipments', 403);
  }

  let targetCompanyId: string | null = null;

  if (input.companyId) {
    // Verify company membership
    if (actor.role !== 'PLATFORM_ADMIN') {
      const membership = await prisma.companyMembership.findFirst({
        where: {
          userId: actor.userId,
          companyId: input.companyId,
          status: 'ACTIVE',
        },
      });

      if (!membership) {
        throw new AppError('You are not authorized to create shipments for this company', 403);
      }
    }
    targetCompanyId = input.companyId;
  }

  const shipmentNumber = generateShipmentNumber();

  const shipment = await prisma.shipment.create({
    data: {
      shipmentNumber,
      title: input.title || null,
      goodsDescription: input.goodsDescription,
      category: input.category,
      status: input.status,

      pickupAddress: input.pickupAddress,
      pickupCity: input.pickupCity,
      pickupState: input.pickupState || null,
      pickupPincode: input.pickupPincode || null,
      pickupLat: input.pickupLat,
      pickupLng: input.pickupLng,
      pickupContactName: input.pickupContactName,
      pickupContactPhone: input.pickupContactPhone,
      pickupWindowStart: new Date(input.pickupWindowStart),
      pickupWindowEnd: new Date(input.pickupWindowEnd),

      deliveryAddress: input.deliveryAddress,
      deliveryCity: input.deliveryCity,
      deliveryState: input.deliveryState || null,
      deliveryPincode: input.deliveryPincode || null,
      deliveryLat: input.deliveryLat,
      deliveryLng: input.deliveryLng,
      deliveryContactName: input.deliveryContactName,
      deliveryContactPhone: input.deliveryContactPhone,
      deliveryWindowStart: input.deliveryWindowStart ? new Date(input.deliveryWindowStart) : null,
      deliveryWindowEnd: new Date(input.deliveryWindowEnd),

      weightKg: input.weightKg,
      quantity: input.quantity || null,
      volumeCbm: input.volumeCbm || null,
      lengthCm: input.lengthCm || null,
      widthCm: input.widthCm || null,
      heightCm: input.heightCm || null,

      requiredTruckType: input.requiredTruckType,
      requiredCapacityTonnes: input.requiredCapacityTonnes || null,

      specialInstructions: input.specialInstructions || null,
      fragile: input.fragile,
      requiresTemperatureControl: input.requiresTemperatureControl,
      temperatureMin: input.temperatureMin || null,
      temperatureMax: input.temperatureMax || null,

      estimatedPrice: input.estimatedPrice || null,
      currency: input.currency,

      shipperId: actor.userId,
      companyId: targetCompanyId,
    },
  });

  return shipment;
}

export async function getShipmentById(actor: ActorContext, shipmentId: string) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
  });

  if (!shipment) {
    throw new AppError('Shipment not found', 404);
  }

  await verifyShipmentAccess(shipment, actor, 'view');

  return shipment;
}

export async function listShipments(actor: ActorContext, query: ListShipmentsQuery) {
  const {
    status,
    category,
    pickupCity,
    deliveryCity,
    search,
    companyId,
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  // Drivers and Fleet Managers cannot view shipments unless platform admin
  if (actor.role === 'DRIVER') {
    throw new AppError('Drivers are not permitted to view shipment listings', 403);
  }
  if (actor.role === 'FLEET_MANAGER') {
    throw new AppError('Fleet Managers are not permitted to view shipment listings without operational authorization', 403);
  }

  const where: any = {};

  // Ownership filtering
  if (actor.role !== 'PLATFORM_ADMIN') {
    const userMemberships = await prisma.companyMembership.findMany({
      where: { userId: actor.userId, status: 'ACTIVE' },
    });
    const userCompanyIds = userMemberships.map((m) => m.companyId);

    if (companyId) {
      if (!userCompanyIds.includes(companyId)) {
        throw new AppError('You do not belong to the requested company', 403);
      }
      where.companyId = companyId;
    } else if (userCompanyIds.length > 0) {
      where.OR = [
        { shipperId: actor.userId },
        { companyId: { in: userCompanyIds } },
      ];
    } else {
      where.shipperId = actor.userId;
      where.companyId = null;
    }
  } else if (companyId) {
    where.companyId = companyId;
  }

  if (status) {
    where.status = status;
  }

  if (category) {
    where.category = category;
  }

  if (pickupCity) {
    where.pickupCity = { contains: pickupCity, mode: 'insensitive' };
  }

  if (deliveryCity) {
    where.deliveryCity = { contains: deliveryCity, mode: 'insensitive' };
  }

  if (search) {
    const searchFilter = [
      { shipmentNumber: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { goodsDescription: { contains: search, mode: 'insensitive' } },
      { pickupCity: { contains: search, mode: 'insensitive' } },
      { deliveryCity: { contains: search, mode: 'insensitive' } },
    ];
    if (where.OR) {
      where.AND = [{ OR: where.OR }, { OR: searchFilter }];
      delete where.OR;
    } else {
      where.OR = searchFilter;
    }
  }

  const skip = (page - 1) * limit;
  const take = limit;

  const [total, shipments] = await Promise.all([
    prisma.shipment.count({ where }),
    prisma.shipment.findMany({
      where,
      skip,
      take,
      orderBy: { [sortBy]: sortOrder },
    }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    items: shipments,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function updateShipment(
  actor: ActorContext,
  shipmentId: string,
  input: UpdateShipmentInput
) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
  });

  if (!shipment) {
    throw new AppError('Shipment not found', 404);
  }

  await verifyShipmentAccess(shipment, actor, 'update');

  // Lifecycle check: Only DRAFT and POSTED shipments can be modified
  if (['BOOKED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'].includes(shipment.status)) {
    throw new AppError(
      `Cannot update shipment in '${shipment.status}' status. Only DRAFT and POSTED shipments can be modified.`,
      400
    );
  }

  const updateData: any = {};

  if (input.title !== undefined) updateData.title = input.title;
  if (input.goodsDescription !== undefined) updateData.goodsDescription = input.goodsDescription;
  if (input.category !== undefined) updateData.category = input.category;

  if (input.pickupAddress !== undefined) updateData.pickupAddress = input.pickupAddress;
  if (input.pickupCity !== undefined) updateData.pickupCity = input.pickupCity;
  if (input.pickupState !== undefined) updateData.pickupState = input.pickupState;
  if (input.pickupPincode !== undefined) updateData.pickupPincode = input.pickupPincode;
  if (input.pickupLat !== undefined) updateData.pickupLat = input.pickupLat;
  if (input.pickupLng !== undefined) updateData.pickupLng = input.pickupLng;
  if (input.pickupContactName !== undefined) updateData.pickupContactName = input.pickupContactName;
  if (input.pickupContactPhone !== undefined) updateData.pickupContactPhone = input.pickupContactPhone;
  if (input.pickupWindowStart !== undefined) updateData.pickupWindowStart = new Date(input.pickupWindowStart);
  if (input.pickupWindowEnd !== undefined) updateData.pickupWindowEnd = new Date(input.pickupWindowEnd);

  if (input.deliveryAddress !== undefined) updateData.deliveryAddress = input.deliveryAddress;
  if (input.deliveryCity !== undefined) updateData.deliveryCity = input.deliveryCity;
  if (input.deliveryState !== undefined) updateData.deliveryState = input.deliveryState;
  if (input.deliveryPincode !== undefined) updateData.deliveryPincode = input.deliveryPincode;
  if (input.deliveryLat !== undefined) updateData.deliveryLat = input.deliveryLat;
  if (input.deliveryLng !== undefined) updateData.deliveryLng = input.deliveryLng;
  if (input.deliveryContactName !== undefined) updateData.deliveryContactName = input.deliveryContactName;
  if (input.deliveryContactPhone !== undefined) updateData.deliveryContactPhone = input.deliveryContactPhone;
  if (input.deliveryWindowStart !== undefined) updateData.deliveryWindowStart = new Date(input.deliveryWindowStart);
  if (input.deliveryWindowEnd !== undefined) updateData.deliveryWindowEnd = new Date(input.deliveryWindowEnd);

  if (input.weightKg !== undefined) updateData.weightKg = input.weightKg;
  if (input.quantity !== undefined) updateData.quantity = input.quantity;
  if (input.volumeCbm !== undefined) updateData.volumeCbm = input.volumeCbm;
  if (input.lengthCm !== undefined) updateData.lengthCm = input.lengthCm;
  if (input.widthCm !== undefined) updateData.widthCm = input.widthCm;
  if (input.heightCm !== undefined) updateData.heightCm = input.heightCm;

  if (input.requiredTruckType !== undefined) updateData.requiredTruckType = input.requiredTruckType;
  if (input.requiredCapacityTonnes !== undefined) updateData.requiredCapacityTonnes = input.requiredCapacityTonnes;

  if (input.specialInstructions !== undefined) updateData.specialInstructions = input.specialInstructions;
  if (input.fragile !== undefined) updateData.fragile = input.fragile;
  if (input.requiresTemperatureControl !== undefined) updateData.requiresTemperatureControl = input.requiresTemperatureControl;
  if (input.temperatureMin !== undefined) updateData.temperatureMin = input.temperatureMin;
  if (input.temperatureMax !== undefined) updateData.temperatureMax = input.temperatureMax;

  if (input.estimatedPrice !== undefined) updateData.estimatedPrice = input.estimatedPrice;
  if (input.currency !== undefined) updateData.currency = input.currency;

  const updated = await prisma.shipment.update({
    where: { id: shipmentId },
    data: updateData,
  });

  return updated;
}

export async function cancelShipment(
  actor: ActorContext,
  shipmentId: string,
  reason?: string
) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
  });

  if (!shipment) {
    throw new AppError('Shipment not found', 404);
  }

  await verifyShipmentAccess(shipment, actor, 'cancel');

  if (shipment.status === 'CANCELLED') {
    throw new AppError('Shipment is already cancelled', 400);
  }

  if (['IN_TRANSIT', 'DELIVERED'].includes(shipment.status)) {
    throw new AppError(
      `Cannot cancel shipment in '${shipment.status}' status. Shipments in transit or already delivered cannot be cancelled.`,
      400
    );
  }

  const updated = await prisma.shipment.update({
    where: { id: shipmentId },
    data: {
      status: 'CANCELLED',
      cancelledAt: new Date(),
      cancellationReason: reason || 'Cancelled by user',
    },
  });

  return updated;
}

export async function transitionStatus(
  actor: ActorContext,
  shipmentId: string,
  targetStatus: ShipmentStatus,
  reason?: string
) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
  });

  if (!shipment) {
    throw new AppError('Shipment not found', 404);
  }

  await verifyShipmentAccess(shipment, actor, 'status_change');

  if (!isValidTransition(shipment.status, targetStatus)) {
    throw new AppError(
      `Invalid status transition from '${shipment.status}' to '${targetStatus}'`,
      400
    );
  }

  const updateData: any = {
    status: targetStatus,
  };

  if (targetStatus === 'CANCELLED') {
    updateData.cancelledAt = new Date();
    updateData.cancellationReason = reason || 'Cancelled';
  }

  const updated = await prisma.shipment.update({
    where: { id: shipmentId },
    data: updateData,
  });

  return updated;
}

