import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { CreateTruckInput, UpdateTruckInput, ListTrucksQuery } from './truck.schema';

export interface ActorContext {
  userId: string;
  role: string;
  companyRole?: string | null;
  companyId?: string | null;
}

export async function createTruck(actor: ActorContext, input: CreateTruckInput) {
  // Shippers are not allowed to register trucks
  if (actor.role === 'SHIPPER') {
    throw new AppError('Shippers are not permitted to register trucks', 403);
  }

  // Check unique registration
  const existing = await prisma.truck.findUnique({
    where: { registrationNumber: input.registrationNumber },
  });
  if (existing) {
    throw new AppError(`A truck with registration '${input.registrationNumber}' already exists`, 409);
  }

  let companyId: string | null = null;
  if (input.companyId) {
    if (actor.role !== 'PLATFORM_ADMIN') {
      const membership = await prisma.companyMembership.findFirst({
        where: {
          userId: actor.userId,
          companyId: input.companyId,
          status: 'ACTIVE',
        },
      });
      if (!membership || !['ADMIN', 'FLEET_MANAGER'].includes(membership.role)) {
        throw new AppError('You are not authorized to register trucks for this company', 403);
      }
    }
    companyId = input.companyId;
  }

  const truck = await prisma.truck.create({
    data: {
      registrationNumber: input.registrationNumber,
      truckType: input.truckType,
      capacityTonnes: input.capacityTonnes,
      availableCapacityTonnes: input.availableCapacityTonnes ?? input.capacityTonnes,
      volumeCapacityCbm: input.volumeCapacityCbm || null,
      lengthMeters: input.lengthMeters || null,
      widthMeters: input.widthMeters || null,
      heightMeters: input.heightMeters || null,
      status: input.status,

      currentCity: input.currentCity,
      currentState: input.currentState || null,
      currentLat: input.currentLat,
      currentLng: input.currentLng,

      destinationCity: input.destinationCity || null,
      destinationLat: input.destinationLat || null,
      destinationLng: input.destinationLng || null,

      availableFrom: input.availableFrom ? new Date(input.availableFrom) : new Date(),
      availableUntil: input.availableUntil ? new Date(input.availableUntil) : null,

      hasRefrigeration: input.hasRefrigeration,
      hasLiftgate: input.hasLiftgate,
      hasGpsTracking: input.hasGpsTracking,
      hazmatCertified: input.hazmatCertified,
      temperatureMin: input.temperatureMin || null,
      temperatureMax: input.temperatureMax || null,

      driverName: input.driverName || null,
      driverPhone: input.driverPhone || null,

      ownerId: actor.userId,
      companyId,
    },
  });

  return truck;
}

export async function getTruckById(actor: ActorContext, truckId: string) {
  const truck = await prisma.truck.findUnique({
    where: { id: truckId },
  });
  if (!truck) {
    throw new AppError('Truck not found', 404);
  }

  // If caller is external (not the owner, not company member, not platform admin), sanitize private contact details
  const isOwner = truck.ownerId === actor.userId;
  const isCompanyMember =
    truck.companyId && actor.companyId === truck.companyId;
  const isPlatformAdmin = actor.role === 'PLATFORM_ADMIN';

  if (!isOwner && !isCompanyMember && !isPlatformAdmin) {
    const { driverPhone, ...sanitized } = truck;
    return sanitized;
  }

  return truck;
}

export async function listTrucks(actor: ActorContext, query: ListTrucksQuery) {
  const {
    truckType,
    status,
    city,
    hasRefrigeration,
    hazmatCertified,
    minCapacityTonnes,
    companyId,
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const where: any = {};

  if (truckType) where.truckType = truckType;
  if (status) where.status = status;
  if (city) where.currentCity = { contains: city, mode: 'insensitive' };
  if (hasRefrigeration !== undefined) where.hasRefrigeration = hasRefrigeration;
  if (hazmatCertified !== undefined) where.hazmatCertified = hazmatCertified;
  if (minCapacityTonnes) where.availableCapacityTonnes = { gte: minCapacityTonnes };
  if (companyId) where.companyId = companyId;

  // Fleet managers / Company admins listing trucks default to their company or owned
  if (actor.role === 'FLEET_MANAGER' || actor.role === 'COMPANY_ADMIN') {
    if (!companyId && actor.companyId) {
      where.OR = [{ companyId: actor.companyId }, { ownerId: actor.userId }];
    }
  }

  const skip = (page - 1) * limit;
  const take = limit;

  const [total, trucks] = await Promise.all([
    prisma.truck.count({ where }),
    prisma.truck.findMany({
      where,
      skip,
      take,
      orderBy: { [sortBy]: sortOrder },
    }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  // Mask private contacts for non-privileged viewers
  const items = trucks.map((t) => {
    const canSeePrivate =
      t.ownerId === actor.userId ||
      (t.companyId && t.companyId === actor.companyId) ||
      actor.role === 'PLATFORM_ADMIN';

    if (!canSeePrivate) {
      const { driverPhone, ...safe } = t;
      return safe;
    }
    return t;
  });

  return {
    items,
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

export async function updateTruck(actor: ActorContext, truckId: string, input: UpdateTruckInput) {
  const truck = await prisma.truck.findUnique({ where: { id: truckId } });
  if (!truck) {
    throw new AppError('Truck not found', 404);
  }

  // Authorization check
  const isOwner = truck.ownerId === actor.userId;
  const isCompanyManager =
    truck.companyId &&
    actor.companyId === truck.companyId &&
    ['ADMIN', 'FLEET_MANAGER'].includes(actor.companyRole || '');
  const isPlatformAdmin = actor.role === 'PLATFORM_ADMIN';

  if (!isOwner && !isCompanyManager && !isPlatformAdmin) {
    throw new AppError('You are not authorized to update this truck', 403);
  }

  const data: any = { ...input };
  if (input.availableFrom) data.availableFrom = new Date(input.availableFrom);
  if (input.availableUntil) data.availableUntil = new Date(input.availableUntil);

  const updated = await prisma.truck.update({
    where: { id: truckId },
    data,
  });

  return updated;
}

