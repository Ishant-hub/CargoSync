import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { ListFleetTrucksQuery, ListFleetDriversQuery, ListActiveTripsQuery } from './fleet.schema';

export interface ActorContext {
  userId: string;
  role: string;
  companyRole?: string | null;
  companyId?: string | null;
}

/**
 * Helper to determine base fleet filter for trucks and trips
 */
function getFleetOwnerFilter(actor: ActorContext) {
  if (actor.role === 'PLATFORM_ADMIN') {
    return {};
  }
  if (actor.companyId) {
    return { companyId: actor.companyId };
  }
  return { ownerId: actor.userId };
}

/**
 * 1. Fleet Operational Summary & Overview
 * Real operational metrics derived from the database.
 */
export async function getFleetOverview(actor: ActorContext) {
  if (actor.role === 'SHIPPER' || actor.role === 'DRIVER') {
    throw new AppError('Only fleet operators and managers can access fleet overview', 403);
  }

  const truckWhere = getFleetOwnerFilter(actor);

  // Fetch all fleet trucks
  const trucks = await prisma.truck.findMany({
    where: truckWhere,
  });

  const totalTrucks = trucks.length;
  const availableTrucks = trucks.filter((t) => t.status === 'AVAILABLE').length;
  const onTripTrucks = trucks.filter((t) => t.status === 'ON_TRIP').length;
  const maintenanceTrucks = trucks.filter((t) => t.status === 'MAINTENANCE').length;
  const inactiveTrucks = trucks.filter((t) => t.status === 'INACTIVE').length;

  const totalCapacityTonnes = trucks.reduce((sum, t) => sum + t.capacityTonnes, 0);
  const availableCapacityTonnes = trucks.reduce((sum, t) => sum + t.availableCapacityTonnes, 0);
  const usedCapacityTonnes = Math.max(0, Math.round((totalCapacityTonnes - availableCapacityTonnes) * 100) / 100);

  const utilizationRate =
    totalTrucks > 0 ? Math.round((onTripTrucks / totalTrucks) * 10000) / 100 : 0;

  // Active trips for this fleet
  const tripWhere: any = {
    status: { in: ['ASSIGNED', 'STARTED'] },
  };
  if (actor.role !== 'PLATFORM_ADMIN') {
    if (actor.companyId) {
      tripWhere.companyId = actor.companyId;
    } else {
      const truckIds = trucks.map((t) => t.id);
      tripWhere.truckId = { in: truckIds };
    }
  }

  const activeTrips = await prisma.trip.findMany({
    where: tripWhere,
    include: {
      truck: true,
      driver: {
        select: { id: true, name: true, phone: true, rating: true },
      },
    },
  });

  // Drivers overview
  let totalDrivers = 0;
  let activeDriversCount = 0;

  if (actor.companyId) {
    const memberships = await prisma.companyMembership.findMany({
      where: {
        companyId: actor.companyId,
        role: 'DRIVER',
        status: 'ACTIVE',
      },
    });
    totalDrivers = memberships.length;

    const assignedDriverIds = new Set(
      activeTrips.map((tr) => tr.driverId).filter(Boolean)
    );
    activeDriversCount = assignedDriverIds.size;
  } else {
    // For individual owner, count distinct drivers assigned to active trips
    const assignedDriverIds = new Set(
      activeTrips.map((tr) => tr.driverId).filter(Boolean)
    );
    activeDriversCount = assignedDriverIds.size;
    totalDrivers = activeDriversCount;
  }

  const idleDrivers = Math.max(0, totalDrivers - activeDriversCount);

  return {
    totalTrucks,
    availableTrucks,
    onTripTrucks,
    maintenanceTrucks,
    inactiveTrucks,
    totalCapacityTonnes: Math.round(totalCapacityTonnes * 100) / 100,
    availableCapacityTonnes: Math.round(availableCapacityTonnes * 100) / 100,
    usedCapacityTonnes,
    utilizationRate,
    activeTripsCount: activeTrips.length,
    totalDrivers,
    activeDrivers: activeDriversCount,
    idleDrivers,
  };
}

/**
 * 2. List Fleet Trucks with Filters and Active Trip Information
 */
export async function listFleetTrucks(actor: ActorContext, query: ListFleetTrucksQuery) {
  if (actor.role === 'SHIPPER' || actor.role === 'DRIVER') {
    throw new AppError('Only fleet operators and managers can access fleet truck list', 403);
  }

  const baseWhere = getFleetOwnerFilter(actor);
  const where: any = { ...baseWhere };

  if (query.status) {
    where.status = query.status;
  }
  if (query.truckType) {
    where.truckType = query.truckType;
  }
  if (query.currentCity) {
    where.currentCity = { contains: query.currentCity, mode: 'insensitive' };
  }
  if (query.hasGpsTracking !== undefined) {
    where.hasGpsTracking = query.hasGpsTracking;
  }
  if (query.search) {
    where.OR = [
      { registrationNumber: { contains: query.search, mode: 'insensitive' } },
      { currentCity: { contains: query.search, mode: 'insensitive' } },
      { driverName: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const [trucks, total] = await Promise.all([
    prisma.truck.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        trips: {
          where: { status: { in: ['ASSIGNED', 'STARTED'] } },
          include: {
            driver: {
              select: { id: true, name: true, phone: true, rating: true },
            },
          },
          take: 1,
        },
      },
    }),
    prisma.truck.count({ where }),
  ]);

  // Enrich with activeTrip field
  const enriched = trucks.map((truck: any) => {
    const activeTrip = truck.trips && truck.trips[0] ? truck.trips[0] : null;
    const { trips, ...truckData } = truck;
    return {
      ...truckData,
      activeTrip: activeTrip
        ? {
            id: activeTrip.id,
            tripNumber: activeTrip.tripNumber,
            status: activeTrip.status,
            driver: activeTrip.driver,
            plannedDeparture: activeTrip.plannedDeparture,
            plannedArrival: activeTrip.plannedArrival,
          }
        : null,
    };
  });

  return {
    trucks: enriched,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * 3. Get Fleet Truck Details and Operational Status
 */
export async function getFleetTruckDetails(actor: ActorContext, truckId: string) {
  if (actor.role === 'SHIPPER' || actor.role === 'DRIVER') {
    throw new AppError('Only fleet operators and managers can access fleet truck details', 403);
  }

  const truck = await prisma.truck.findUnique({
    where: { id: truckId },
    include: {
      trips: {
        where: { status: { in: ['ASSIGNED', 'STARTED'] } },
        include: {
          driver: {
            select: { id: true, name: true, phone: true, rating: true },
          },
          stops: {
            orderBy: { stopNumber: 'asc' },
          },
        },
        take: 1,
      },
    },
  });

  if (!truck) {
    throw new AppError('Truck not found', 404);
  }

  // Enforce company or individual ownership
  const isOwner = truck.ownerId === actor.userId;
  const isCompanyMember = truck.companyId && actor.companyId === truck.companyId;
  const isPlatformAdmin = actor.role === 'PLATFORM_ADMIN';

  if (!isOwner && !isCompanyMember && !isPlatformAdmin) {
    throw new AppError('You do not have permission to view this fleet truck', 403);
  }

  const activeTrip = (truck as any).trips?.[0] || null;
  const { trips, ...truckData } = truck as any;

  return {
    ...truckData,
    activeTrip,
  };
}

/**
 * 4. List Fleet Drivers and Current Assignment Status
 */
export async function listFleetDrivers(actor: ActorContext, query: ListFleetDriversQuery) {
  if (actor.role === 'SHIPPER' || actor.role === 'DRIVER') {
    throw new AppError('Only fleet operators and managers can view fleet driver directory', 403);
  }

  let drivers: any[] = [];

  if (actor.companyId) {
    const memberships = await prisma.companyMembership.findMany({
      where: {
        companyId: actor.companyId,
        role: 'DRIVER',
        status: 'ACTIVE',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            rating: true,
            verificationStatus: true,
            cityHub: true,
          },
        },
      },
    });
    drivers = memberships.map((m) => m.user);
  } else if (actor.role === 'PLATFORM_ADMIN') {
    drivers = await prisma.user.findMany({
      where: { role: 'DRIVER' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        rating: true,
        verificationStatus: true,
        cityHub: true,
      },
    });
  } else {
    // Individual fleet owner: look for drivers with companyId matching or on trips created by user
    const userTrips = await prisma.trip.findMany({
      where: { creatorId: actor.userId },
      select: { driverId: true },
    });
    const driverIds = userTrips.map((t) => t.driverId).filter(Boolean) as string[];
    drivers = await prisma.user.findMany({
      where: { id: { in: driverIds } },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        rating: true,
        verificationStatus: true,
        cityHub: true,
      },
    });
  }

  // Check active trips for each driver
  const driverIds = drivers.map((d) => d.id);
  const activeTrips = await prisma.trip.findMany({
    where: {
      driverId: { in: driverIds },
      status: { in: ['ASSIGNED', 'STARTED'] },
    },
    include: {
      truck: {
        select: {
          id: true,
          registrationNumber: true,
          truckType: true,
          currentCity: true,
        },
      },
    },
  });

  const tripByDriverId = new Map(activeTrips.map((tr) => [tr.driverId, tr]));

  let enriched = drivers.map((d) => {
    const activeTrip = tripByDriverId.get(d.id);
    return {
      ...d,
      isAssigned: !!activeTrip,
      activeTrip: activeTrip
        ? {
            id: activeTrip.id,
            tripNumber: activeTrip.tripNumber,
            status: activeTrip.status,
            truck: activeTrip.truck,
            plannedDeparture: activeTrip.plannedDeparture,
            plannedArrival: activeTrip.plannedArrival,
          }
        : null,
    };
  });

  if (query.isAssigned !== undefined) {
    enriched = enriched.filter((d) => d.isAssigned === query.isAssigned);
  }
  if (query.search) {
    const s = query.search.toLowerCase();
    enriched = enriched.filter(
      (d) => d.name.toLowerCase().includes(s) || d.email.toLowerCase().includes(s)
    );
  }

  return enriched;
}

/**
 * 5. List Active Trips for Authorised Fleet Members
 */
export async function listFleetActiveTrips(actor: ActorContext, query: ListActiveTripsQuery) {
  if (actor.role === 'SHIPPER' || actor.role === 'DRIVER') {
    throw new AppError('Only fleet operators and managers can view fleet active trips', 403);
  }

  const where: any = {
    status: { in: ['ASSIGNED', 'STARTED'] },
  };

  if (actor.role !== 'PLATFORM_ADMIN') {
    if (actor.companyId) {
      where.companyId = actor.companyId;
    } else {
      where.creatorId = actor.userId;
    }
  }

  if (query.driverId) {
    where.driverId = query.driverId;
  }
  if (query.truckId) {
    where.truckId = query.truckId;
  }

  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const [trips, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        truck: true,
        driver: {
          select: { id: true, name: true, phone: true, rating: true },
        },
        stops: {
          orderBy: { stopNumber: 'asc' },
        },
        tripShipments: {
          include: {
            shipment: {
              select: {
                id: true,
                shipmentNumber: true,
                title: true,
                weightKg: true,
                category: true,
                status: true,
              },
            },
          },
        },
      },
    }),
    prisma.trip.count({ where }),
  ]);

  return {
    trips,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}
