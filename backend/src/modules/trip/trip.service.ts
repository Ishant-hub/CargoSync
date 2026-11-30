import { randomUUID } from 'crypto';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { calculateHaversineDistanceKm } from '../../utils/distance';
import { broadcastTripStatusChange, broadcastStopProgress } from '../../socket';
import {
  CreateTripInput,
  AssignDriverInput,
  UpdateTripStatusInput,
  UpdateStopStatusInput,
  ListTripsQuery,
  TripStatus,
  StopStatus,
} from './trip.schema';

export interface ActorContext {
  userId: string;
  role: string;
  companyRole?: string | null;
  companyId?: string | null;
}

export function generateTripNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `TRP-${dateStr}-${rand}`;
}

const VALID_TRIP_TRANSITIONS: Record<TripStatus, TripStatus[]> = {
  PLANNED: ['ASSIGNED', 'CANCELLED'],
  ASSIGNED: ['PLANNED', 'STARTED', 'CANCELLED'],
  STARTED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function isValidTripTransition(current: TripStatus, target: TripStatus): boolean {
  if (current === target) return true;
  return VALID_TRIP_TRANSITIONS[current]?.includes(target) ?? false;
}

// ─── Verify Carrier Authorization ────────────────────────────────────

async function verifyCarrierAccess(truck: any, actor: ActorContext): Promise<boolean> {
  if (actor.role === 'PLATFORM_ADMIN') return true;
  if (truck.ownerId && truck.ownerId === actor.userId) return true;
  if (truck.companyId) {
    if (actor.companyId === truck.companyId) return true;
    const membership = await prisma.companyMembership.findFirst({
      where: { userId: actor.userId, companyId: truck.companyId, status: 'ACTIVE' },
    });
    if (membership && ['ADMIN', 'MANAGER', 'FLEET_MANAGER', 'DISPATCHER'].includes(membership.role)) {
      return true;
    }
  }
  return false;
}

// ─── 1. Create Trip ──────────────────────────────────────────────────

export async function createTrip(actor: ActorContext, input: CreateTripInput) {
  const { bookingIds, driverId, plannedDeparture, plannedArrival, notes, stops } = input;

  if (actor.role === 'DRIVER') {
    throw new AppError('Drivers are not permitted to create trips', 403);
  }
  if (actor.role === 'SHIPPER') {
    throw new AppError('Shippers are not permitted to create trips. Only fleet operators can create trips.', 403);
  }

  // 1. Fetch Bookings and validate
  const bookings = await prisma.booking.findMany({
    where: { id: { in: bookingIds } },
    include: {
      shipment: true,
      truck: true,
    },
  });

  if (bookings.length !== bookingIds.length) {
    throw new AppError('One or more specified bookings could not be found', 404);
  }

  // Verify all bookings belong to the same truck
  const truckId = input.truckId || bookings[0].truckId;
  const differentTruckBookings = bookings.filter((b) => b.truckId !== truckId);
  if (differentTruckBookings.length > 0) {
    throw new AppError('All consolidated bookings in a trip must belong to the same truck', 400);
  }

  // Validate status of bookings
  const invalidBookings = bookings.filter((b) => !['CONFIRMED', 'ACCEPTED'].includes(b.status));
  if (invalidBookings.length > 0) {
    throw new AppError(
      `Cannot create trip with bookings not in ACCEPTED or CONFIRMED status. Found: ${invalidBookings.map((b) => b.status).join(', ')}`,
      400
    );
  }

  // Verify bookings are not already on an active trip
  const alreadyAssignedBookings = bookings.filter((b) => b.tripId !== null);
  if (alreadyAssignedBookings.length > 0) {
    throw new AppError(
      `Booking ${alreadyAssignedBookings[0].bookingNumber} is already linked to trip ${alreadyAssignedBookings[0].tripId}`,
      409
    );
  }

  // 2. Validate Truck and Carrier Access
  const truck = bookings[0].truck;
  const isCarrier = await verifyCarrierAccess(truck, actor);
  if (!isCarrier) {
    throw new AppError('You do not have permission to create trips for this fleet truck', 403);
  }

  // Check combined weight
  const totalWeightKg = bookings.reduce((sum, b) => sum + b.shipment.weightKg, 0);
  const totalWeightTonnes = totalWeightKg / 1000;
  if (totalWeightTonnes > truck.capacityTonnes) {
    throw new AppError(
      `Combined shipment weight (${totalWeightTonnes}T) exceeds maximum truck capacity (${truck.capacityTonnes}T)`,
      400
    );
  }

  // 3. Validate Driver if provided
  let initialStatus: TripStatus = 'PLANNED';
  if (driverId) {
    const driverUser = await prisma.user.findUnique({
      where: { id: driverId },
    });
    if (!driverUser) {
      throw new AppError('Assigned driver user not found', 404);
    }
    if (driverUser.role !== 'DRIVER') {
      throw new AppError(`User '${driverUser.name}' does not have the DRIVER role`, 400);
    }

    // Check for conflicting active trips for this driver
    const conflictingTrip = await prisma.trip.findFirst({
      where: {
        driverId,
        status: { in: ['ASSIGNED', 'STARTED'] },
      },
    });
    if (conflictingTrip) {
      throw new AppError(
        `Driver '${driverUser.name}' is already assigned to active trip '${conflictingTrip.tripNumber}'`,
        409
      );
    }

    initialStatus = 'ASSIGNED';
  }

  // 4. Determine Stops sequence
  let tripStopsData: any[] = [];
  if (stops && stops.length > 0) {
    tripStopsData = stops.map((s, idx) => ({
      shipmentId: s.shipmentId || null,
      stopNumber: s.stopNumber || idx + 1,
      stopType: s.stopType,
      city: s.city,
      state: s.state || null,
      address: s.address,
      latitude: s.latitude,
      longitude: s.longitude,
      contactName: s.contactName || null,
      contactPhone: s.contactPhone || null,
      plannedTime: s.plannedTime ? new Date(s.plannedTime) : null,
      notes: s.notes || null,
      status: 'PENDING',
    }));
  } else {
    // Automatically generate stops from shipments (Pickups first, then Deliveries)
    let stopIdx = 1;
    for (const b of bookings) {
      tripStopsData.push({
        shipmentId: b.shipment.id,
        stopNumber: stopIdx++,
        stopType: 'PICKUP',
        city: b.shipment.pickupCity,
        state: b.shipment.pickupState || null,
        address: b.shipment.pickupAddress,
        latitude: b.shipment.pickupLat,
        longitude: b.shipment.pickupLng,
        contactName: b.shipment.pickupContactName,
        contactPhone: b.shipment.pickupContactPhone,
        plannedTime: b.shipment.pickupWindowStart ? new Date(b.shipment.pickupWindowStart) : null,
        status: 'PENDING',
      });
    }
    for (const b of bookings) {
      tripStopsData.push({
        shipmentId: b.shipment.id,
        stopNumber: stopIdx++,
        stopType: 'DELIVERY',
        city: b.shipment.deliveryCity,
        state: b.shipment.deliveryState || null,
        address: b.shipment.deliveryAddress,
        latitude: b.shipment.deliveryLat,
        longitude: b.shipment.deliveryLng,
        contactName: b.shipment.deliveryContactName,
        contactPhone: b.shipment.deliveryContactPhone,
        plannedTime: b.shipment.deliveryWindowEnd ? new Date(b.shipment.deliveryWindowEnd) : null,
        status: 'PENDING',
      });
    }
  }

  // 5. Calculate total distance along stops
  let totalDistanceKm = 0;
  for (let i = 0; i < tripStopsData.length - 1; i++) {
    const s1 = tripStopsData[i];
    const s2 = tripStopsData[i + 1];
    totalDistanceKm += calculateHaversineDistanceKm(s1.latitude, s1.longitude, s2.latitude, s2.longitude);
  }
  totalDistanceKm = Math.round(totalDistanceKm * 100) / 100;

  // 6. Create Trip in Database
  const tripNumber = generateTripNumber();
  const trip = await prisma.trip.create({
    data: {
      tripNumber,
      truckId,
      driverId: driverId || null,
      companyId: truck.companyId || null,
      creatorId: actor.userId,
      status: initialStatus,
      plannedDeparture: plannedDeparture ? new Date(plannedDeparture) : null,
      plannedArrival: plannedArrival ? new Date(plannedArrival) : null,
      totalDistanceKm,
      notes,
      stops: {
        create: tripStopsData,
      },
      tripShipments: {
        create: bookings.map((b) => ({
          shipmentId: b.shipmentId,
          bookingId: b.id,
          loadedWeightKg: b.shipment.weightKg,
        })),
      },
    },
    include: {
      truck: true,
      driver: {
        select: { id: true, name: true, phone: true, email: true },
      },
      stops: {
        orderBy: { stopNumber: 'asc' },
      },
      tripShipments: {
        include: { shipment: true },
      },
    },
  });

  // 7. Update bookings with tripId and ensure status is CONFIRMED
  for (const b of bookings) {
    await prisma.booking.update({
      where: { id: b.id },
      data: {
        tripId: trip.id,
        status: 'CONFIRMED',
        confirmedAt: b.confirmedAt || new Date(),
      },
    });

    if (b.shipment.status === 'POSTED') {
      await prisma.shipment.update({
        where: { id: b.shipmentId },
        data: { status: 'BOOKED' },
      });
    }
  }

  return trip;
}

// ─── 2. Assign / Reassign Driver ─────────────────────────────────────

export async function assignDriver(actor: ActorContext, tripId: string, input: AssignDriverInput) {
  const { driverId } = input;

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: { truck: true },
  });

  if (!trip) {
    throw new AppError('Trip not found', 404);
  }

  const isCarrier = await verifyCarrierAccess(trip.truck, actor);
  if (!isCarrier) {
    throw new AppError('You do not have permission to assign drivers to this trip', 403);
  }

  if (['STARTED', 'COMPLETED', 'CANCELLED'].includes(trip.status)) {
    throw new AppError(
      `Cannot reassign driver on trip in '${trip.status}' status. Only PLANNED or ASSIGNED trips can be assigned.`,
      400
    );
  }

  const driverUser = await prisma.user.findUnique({
    where: { id: driverId },
  });

  if (!driverUser) {
    throw new AppError('Driver user not found', 404);
  }

  if (driverUser.role !== 'DRIVER') {
    throw new AppError(`User '${driverUser.name}' does not have the DRIVER role`, 400);
  }

  // Prevent conflicting active trips for this driver
  const conflictingTrip = await prisma.trip.findFirst({
    where: {
      driverId,
      status: { in: ['ASSIGNED', 'STARTED'] },
      id: { not: tripId },
    },
  });

  if (conflictingTrip) {
    throw new AppError(
      `Driver '${driverUser.name}' is already assigned to active trip '${conflictingTrip.tripNumber}'`,
      409
    );
  }

  const updatedTrip = await prisma.trip.update({
    where: { id: tripId },
    data: {
      driverId,
      status: 'ASSIGNED',
    },
    include: {
      truck: true,
      driver: {
        select: { id: true, name: true, phone: true, email: true },
      },
      stops: {
        orderBy: { stopNumber: 'asc' },
      },
    },
  });

  return updatedTrip;
}

// ─── 3. Unassign Driver ──────────────────────────────────────────────

export async function unassignDriver(actor: ActorContext, tripId: string) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: { truck: true },
  });

  if (!trip) {
    throw new AppError('Trip not found', 404);
  }

  const isCarrier = await verifyCarrierAccess(trip.truck, actor);
  if (!isCarrier) {
    throw new AppError('You do not have permission to unassign drivers on this trip', 403);
  }

  if (trip.status !== 'ASSIGNED') {
    throw new AppError(
      `Cannot unassign driver on trip in '${trip.status}' status. Only ASSIGNED trips can be unassigned.`,
      400
    );
  }

  const updatedTrip = await prisma.trip.update({
    where: { id: tripId },
    data: {
      driverId: null,
      status: 'PLANNED',
    },
    include: {
      truck: true,
      stops: {
        orderBy: { stopNumber: 'asc' },
      },
    },
  });

  return updatedTrip;
}

// ─── 4. Update Trip Status (Lifecycle State Transitions) ─────────────

export async function updateTripStatus(
  actor: ActorContext,
  tripId: string,
  input: UpdateTripStatusInput
) {
  const { status: targetStatus, cancellationReason } = input;

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      truck: true,
      tripShipments: { include: { shipment: true } },
      stops: true,
    },
  });

  if (!trip) {
    throw new AppError('Trip not found', 404);
  }

  // Authorization check
  const isCarrier = await verifyCarrierAccess(trip.truck, actor);
  const isAssignedDriver = trip.driverId === actor.userId;

  if (!isCarrier && !isAssignedDriver && actor.role !== 'PLATFORM_ADMIN') {
    throw new AppError('You do not have permission to update status for this trip', 403);
  }

  // Strict state machine validation
  if (!isValidTripTransition(trip.status, targetStatus)) {
    throw new AppError(
      `Invalid trip status transition from '${trip.status}' to '${targetStatus}'`,
      400
    );
  }

  const updateData: any = {
    status: targetStatus,
  };

  // Status-specific effects:
  if (targetStatus === 'STARTED') {
    updateData.actualDeparture = new Date();

    // 1. Move all linked shipments to IN_TRANSIT
    for (const ts of trip.tripShipments) {
      await prisma.shipment.update({
        where: { id: ts.shipmentId },
        data: { status: 'IN_TRANSIT' },
      });
    }

    // 2. Set truck status to ON_TRIP
    await prisma.truck.update({
      where: { id: trip.truckId },
      data: { status: 'ON_TRIP' },
    });
  } else if (targetStatus === 'COMPLETED') {
    updateData.actualArrival = new Date();

    // 1. Move all linked shipments to DELIVERED
    for (const ts of trip.tripShipments) {
      await prisma.shipment.update({
        where: { id: ts.shipmentId },
        data: { status: 'DELIVERED' },
      });
    }

    // 2. Mark any remaining stops as COMPLETED
    await prisma.tripStop.updateMany({
      where: { tripId, status: { in: ['PENDING', 'ARRIVED'] } },
      data: { status: 'COMPLETED', actualTime: new Date() },
    });

    // 3. Revert truck to AVAILABLE and restore capacity
    await prisma.truck.update({
      where: { id: trip.truckId },
      data: {
        status: 'AVAILABLE',
        availableCapacityTonnes: trip.truck.capacityTonnes,
      },
    });
  } else if (targetStatus === 'CANCELLED') {
    if (!cancellationReason) {
      throw new AppError('Cancellation reason is required when cancelling a trip', 400);
    }
    updateData.cancellationReason = cancellationReason;
    updateData.cancelledAt = new Date();

    // Revert shipments
    for (const ts of trip.tripShipments) {
      await prisma.shipment.update({
        where: { id: ts.shipmentId },
        data: { status: 'POSTED' },
      });
    }

    // Revert truck
    await prisma.truck.update({
      where: { id: trip.truckId },
      data: {
        status: 'AVAILABLE',
        availableCapacityTonnes: trip.truck.capacityTonnes,
      },
    });
  }

  const updatedTrip = await prisma.trip.update({
    where: { id: tripId },
    data: updateData,
    include: {
      truck: true,
      driver: {
        select: { id: true, name: true, phone: true, email: true },
      },
      stops: {
        orderBy: { stopNumber: 'asc' },
      },
      tripShipments: {
        include: { shipment: true },
      },
    },
  });

  // Broadcast trip status change via Socket.IO
  broadcastTripStatusChange(tripId, {
    status: updatedTrip.status,
    tripNumber: updatedTrip.tripNumber,
    actualDeparture: updatedTrip.actualDeparture,
    actualArrival: updatedTrip.actualArrival,
  });

  return updatedTrip;
}

// ─── 5. Update Stop Status ───────────────────────────────────────────

export async function updateStopStatus(
  actor: ActorContext,
  tripId: string,
  stopId: string,
  input: UpdateStopStatusInput
) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      truck: true,
      stops: { orderBy: { stopNumber: 'asc' } },
    },
  });

  if (!trip) {
    throw new AppError('Trip not found', 404);
  }

  const isCarrier = await verifyCarrierAccess(trip.truck, actor);
  const isAssignedDriver = trip.driverId === actor.userId;

  if (!isCarrier && !isAssignedDriver && actor.role !== 'PLATFORM_ADMIN') {
    throw new AppError('You do not have permission to update stops on this trip', 403);
  }

  const currentStop = trip.stops.find((s) => s.id === stopId);

  if (!currentStop || currentStop.tripId !== tripId) {
    throw new AppError('Trip stop not found', 404);
  }

  // Sequential Stop Validation: all stops before this one must be COMPLETED or SKIPPED
  if (input.status === 'ARRIVED' || input.status === 'COMPLETED') {
    const precedingStops = trip.stops.filter((s) => s.stopNumber < currentStop.stopNumber);
    const incompletePreceding = precedingStops.find(
      (s) => s.status !== 'COMPLETED' && s.status !== 'SKIPPED'
    );

    if (incompletePreceding) {
      throw new AppError(
        `Cannot update stop ${currentStop.stopNumber} to '${input.status}': Preceding stop ${incompletePreceding.stopNumber} (${incompletePreceding.city}) is still in '${incompletePreceding.status}' status. Stops must be completed in order.`,
        400
      );
    }
  }

  const updateData: any = {
    status: input.status,
    notes: input.notes !== undefined ? input.notes : currentStop.notes,
  };

  if (input.status === 'COMPLETED' || input.status === 'ARRIVED') {
    updateData.actualTime = new Date();
  }

  const updatedStop = await prisma.tripStop.update({
    where: { id: stopId },
    data: updateData,
  });

  // Broadcast stop progress via Socket.IO
  broadcastStopProgress(tripId, {
    stopId,
    stopNumber: currentStop.stopNumber,
    status: input.status,
    actualTime: updateData.actualTime ? updateData.actualTime.toISOString() : null,
  });

  return updatedStop;
}

// ─── 6. View Trip Details ────────────────────────────────────────────

export async function getTripById(actor: ActorContext, tripId: string) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      truck: true,
      driver: {
        select: { id: true, name: true, phone: true, email: true },
      },
      stops: {
        orderBy: { stopNumber: 'asc' },
      },
      tripShipments: {
        include: { shipment: true },
      },
      bookings: true,
    },
  });

  if (!trip) {
    throw new AppError('Trip not found', 404);
  }

  // Access validation:
  if (actor.role === 'PLATFORM_ADMIN') return trip;
  if (actor.role === 'DRIVER') {
    if (trip.driverId !== actor.userId) {
      throw new AppError('Drivers can only access trips assigned to them', 403);
    }
    return trip;
  }

  const isCarrier = await verifyCarrierAccess(trip.truck, actor);
  if (isCarrier) return trip;

  // Shippers can view if one of their shipments is in the trip
  const isShipper = trip.tripShipments.some(
    (ts) => ts.shipment.shipperId === actor.userId || (actor.companyId && ts.shipment.companyId === actor.companyId)
  );

  if (!isShipper) {
    throw new AppError('You do not have permission to view this trip', 403);
  }

  return trip;
}

// ─── 7. List Trips ───────────────────────────────────────────────────

export async function listTrips(actor: ActorContext, query: ListTripsQuery) {
  const { status, truckId, driverId, page = 1, limit = 20 } = query;
  const skip = (page - 1) * limit;

  const where: any = {};
  if (status) where.status = status;
  if (truckId) where.truckId = truckId;

  // Strict role-based isolation
  if (actor.role === 'DRIVER') {
    // Drivers can only list trips assigned to them
    where.driverId = actor.userId;
  } else if (actor.role === 'FLEET_MANAGER') {
    const fleetTrucks = await prisma.truck.findMany({
      where: {
        OR: [
          { ownerId: actor.userId },
          ...(actor.companyId ? [{ companyId: actor.companyId }] : []),
        ],
      },
      select: { id: true },
    });
    where.truckId = { in: fleetTrucks.map((t) => t.id) };
    if (driverId) where.driverId = driverId;
  } else if (actor.role === 'COMPANY_ADMIN') {
    if (actor.companyId) {
      where.companyId = actor.companyId;
    }
    if (driverId) where.driverId = driverId;
  } else if (actor.role === 'SHIPPER') {
    // Find trips containing shipper's shipments
    const shipperShipments = await prisma.shipment.findMany({
      where: { shipperId: actor.userId },
      select: { id: true },
    });
    const shipmentIds = shipperShipments.map((s) => s.id);
    where.tripShipments = {
      some: { shipmentId: { in: shipmentIds } },
    };
  } else if (driverId) {
    where.driverId = driverId;
  }

  const [total, trips] = await Promise.all([
    prisma.trip.count({ where }),
    prisma.trip.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        truck: {
          select: {
            id: true,
            registrationNumber: true,
            truckType: true,
            status: true,
          },
        },
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        stops: {
          orderBy: { stopNumber: 'asc' },
        },
      },
    }),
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
